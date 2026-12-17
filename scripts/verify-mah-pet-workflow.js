// Live integration verification only: synthetic files, isolated pet storage, no image generation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createMahPetCreation } = require('../src/mah-pet-creation');
const { runMahCli } = require('../src/mah-project');
const { writeFixturePack, sha } = require('./pet-test-fixture');

const projectRoot = process.argv[2];
if (!projectRoot) throw new Error('Supply the existing MAH project root.');
const cli = '/Applications/MAH.app/Contents/Resources/bin/mah';
const directory = path.resolve(__dirname, '../work/mah-pet-live-verification');
const userDataPath = path.join(directory, 'isolated-pet-data');
const options = { userDataPath, skillPath: path.resolve(__dirname, '../skills/pet-action-pack/SKILL.md') };
const manager = createMahPetCreation(options);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const evidenceFile = path.join(directory, 'evidence.json');
const evidence = fs.existsSync(evidenceFile) ? JSON.parse(fs.readFileSync(evidenceFile))
  : { fixtureOnly: true, realPhotos: false, imageGenerationRequested: false, nativeStages: [] };
let request;

function record() {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'evidence.json'), JSON.stringify(evidence, null, 2));
}

async function state() {
  return runMahCli(cli, ['task', 'show', request.taskId, '--cwd', projectRoot, '--format', 'json']);
}

async function waitFor(expected, previousRequestId) {
  const deadline = Date.now() + 12 * 60 * 1000;
  while (Date.now() < deadline) {
    const canonical = await state();
    if (canonical.ok && canonical.task?.last_request_id !== previousRequestId) {
      if (['failed', 'cancelled'].includes(canonical.task.status)) throw new Error(`Live stage failed: ${canonical.task.error_message || canonical.task.status}`);
      const result = await manager.check(cli);
      if (result.state === expected) return { result, canonical };
      if (canonical.task.status === 'completed') throw new Error(`Expected ${expected}; actual validated result: ${result.state}`);
    }
    await sleep(8000);
  }
  throw new Error(`Timed out waiting for ${expected}.`);
}

async function verifyIdle(expected, observed) {
  assert.equal(observed.canonical.task.status, 'completed', 'the bounded Request must be accepted, not failed or still running');
  const restarted = createMahPetCreation(options);
  assert.equal((await restarted.check(cli)).state, expected);
  await sleep(8000);
  const unchanged = await state();
  assert.equal(unchanged.task.last_request_id, observed.canonical.task.last_request_id, 'no next Request without owner input');
  assert.equal(unchanged.task.status, 'completed');
  evidence.nativeStages.push({ state: expected, taskStatus: unchanged.task.status, requestId: unchanged.task.last_request_id, idleReadbackVerified: true, restartVerified: true });
  record();
}

function followUp(name, text, attachment) {
  const prompt = path.join(directory, `${name}.txt`);
  fs.writeFileSync(prompt, text);
  const log = fs.openSync(path.join(directory, `${name}.jsonl`), 'a');
  const args = ['follow-up', request.taskId, '--cwd', projectRoot, '--stream', 'jsonl', '--instruction-file', prompt, '--attach', attachment];
  const child = spawn(cli, args, { stdio: ['ignore', log, log] });
  fs.closeSync(log);
  const completed = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(`MAH follow-up exited ${code}; inspect ${name}.jsonl`)));
  });
  // Handle an early rejection while the canonical state readback is still pending.
  completed.catch(() => {});
  return completed;
}

async function main() {
  if (evidence.complete || manager.current()?.state === 'imported') { console.log('LIVE: this isolated verification has already completed; no new task was created.'); return; }
  delete evidence.error;
  request = manager.prepare(projectRoot);
  request.title = 'TEST: Pet workflow checkpoints (no image generation)';
  fs.writeFileSync(path.join(userDataPath, 'mah-pets/current.json'), JSON.stringify(request, null, 2));
  evidence.taskId = request.taskId;
  evidence.jobId = request.jobId;
  record();
  try { await manager.submit(projectRoot, cli); }
  catch (error) {
    const admitted = await state();
    if (!admitted.ok || admitted.task?.task_id !== request.taskId) throw error;
    console.log('LIVE: recovered the same admitted task after a missing submission receipt.');
  }
  const resumed = await manager.check(cli);
  let photosWait;
  let approvalWait;
  let ready = resumed.state === 'ready' ? { result: resumed, canonical: await state() } : null;
  if (resumed.state === 'waiting_approval') {
    approvalWait = { result: resumed, canonical: await state() };
    console.log('LIVE: resumed the existing accepted approval wait; no duplicate preparation or identity Request.');
  } else if (!ready) {
    photosWait = await waitFor('waiting_photos');
    await verifyIdle('waiting_photos', photosWait);
    console.log('LIVE: accepted photo checkpoint, idle without input, and restart readback verified.');
  }

  const fixtureOutput = path.join(directory, 'fixture-output');
  const job = JSON.parse(fs.readFileSync(path.join(request.jobDir, 'job.json')));
  writeFixturePack(fixtureOutput, job.poseGuideManifestSha256);
  const files = fs.readdirSync(fixtureOutput).filter(name => fs.statSync(path.join(fixtureOutput, name)).isFile()).map(name => {
    const bytes = fs.readFileSync(path.join(fixtureOutput, name));
    return { name, data: bytes.toString('base64'), sha256: sha(bytes) };
  });
  const transport = path.join(directory, 'synthetic-verification-files.json');
  fs.writeFileSync(transport, JSON.stringify({ fixtureOnly: true, files }));
  const previewHash = files.find(file => file.name === 'character-sheet.png').sha256;
  if (!approvalWait && !ready) {
  const identityRun = followUp('identity-checkpoint', [
    'LIVE WORKFLOW VERIFICATION ONLY. This input is a synthetic photo-arrival event, not owner photos. NO image-generation calls or real animal generation are authorized.',
    'For THIS Request only, emulate the Identity stage by decoding ONLY character-sheet.png from the attached synthetic-verification-files.json. Verify its sha256. It is a labelled test pattern, not a real pet preview. Do not decode or create any motion sheets yet.',
    'Use this task’s canonical artifacts/opportunity-pet/output/character-sheet.png. Deliver waiting_approval checkpoint revision 2 and checkpoints/0002.json, bound to the real CURRENT MAH Request (active_request_id while executing, not the previous last_request_id) and the decoded preview hash. Show/link the fixture preview labelled TEST ONLY, then ask for simulated approval and finish.',
    'Acceptance of THIS Request is only that fixture preview and accepted waiting_approval checkpoint. Final pet frames and real owner approval are not required at this wait point. Do not start another Request or any further work until the next test Follow Up.'
  ].join('\n\n'), transport);
  approvalWait = await Promise.race([waitFor('waiting_approval', photosWait.canonical.task.last_request_id), identityRun.then(() => new Promise(() => {}))]);
  await identityRun;
  await verifyIdle('waiting_approval', approvalWait);
  console.log('LIVE: synthetic input resumed the same Task, accepted preview checkpoint, idle and restart verified.');

  }

  if (!ready) {
  const actionsRun = followUp('actions-checkpoint', [
    'LIVE WORKFLOW VERIFICATION ONLY. This is a simulated approval of the test pattern in checkpoint revision 2. No owner photos or real pet likeness approval are involved. NO image generation is authorized.',
    `The exact test preview hash approved for this verification is ${previewHash}. Preserve it byte-for-byte. This Task and its isolated pet data are test-only and must not modify the user’s current desktop pet.`,
    'Decode the remaining prebuilt synthetic files from the attached JSON into this task’s artifacts/opportunity-pet/output/, verifying each sha256. These are explicitly fixtures for exercising the real importer, not a generated animal. Read their manifest and quality report; keep them unchanged.',
    'Deliver ready checkpoint revision 3, with approvedPreviewRevision 2, identityAnchorSha256 equal to the fixture preview hash, and approvalInputRef equal to THIS native MAH Request ID (active_request_id while executing, not the previous last_request_id). Write checkpoints/0003.json and checkpoint.json. Write version-2 ready.json last with the same approval binding, jobId/taskId from this workflow, and actual manifestSha256.',
    'Acceptance is the synthetic transport round-trip, the exact fixture hashes and the request-bound receipts. Do not claim a real pet was generated. No source edits, publishing, installs, contacting people, or modifying the user’s production pet storage.'
  ].join('\n\n'), transport);
  ready = await Promise.race([waitFor('ready', approvalWait.canonical.task.last_request_id), actionsRun.then(() => new Promise(() => {}))]);
  await actionsRun;
  }
  assert.equal(Object.values(ready.result.actions).flat().length, 80);
  manager.acknowledge(request.jobId);
  evidence.nativeStages.push({ state: 'ready', taskStatus: ready.canonical.task.status, requestId: ready.canonical.task.last_request_id, normalizedFrames: 80, importedOnlyInIsolatedTestStorage: true });
  evidence.complete = true;
  record();
  console.log(`LIVE: same-task resume, both waits, request-bound approval and fixture-only 80-frame import passed. Evidence: ${path.join(directory, 'evidence.json')}`);
}
main().catch(error => { evidence.error = error.message; record(); console.error(error.message); process.exitCode = 1; });
