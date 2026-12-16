const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const { Worker } = require('node:worker_threads');
const { PNG } = require('pngjs');
const { isDeepStrictEqual } = require('node:util');
const { runMahCli } = require('./mah-project');
const { writePoseGuides } = require('./pose-guides');
const { ACTION_PACK_VERSION, ACTION_SPECS } = require('./pet-generation');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const metadata = () => Object.fromEntries(Object.entries(ACTION_SPECS).map(([key, spec]) => [key, { fps: spec.fps, loop: spec.loop }]));
const outputFiles = ['character-sheet.png', ...Object.values(ACTION_SPECS).flatMap(spec => spec.files), 'manifest.json', 'quality-report.json'];

function save(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(temporary, file);
}

function read(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

function prepareDescription(request) {
  return [
    'CURRENT REQUEST: prepare a staged personal-pet workflow and its photo-collection checkpoint. This is NOT a request to generate a pet today. The owner is intentionally not uploading photos or approving an image in this Request.',
    'This bounded acceptance replaces any prior all-in-one request to deliver the entire pet immediately. Read pet-creation-contract.json, including its workflow text. Reconstruct job.json, SKILL.md and all pose guides in this task’s canonical user-visible artifacts/opportunity-pet/ area; verify the guide hashes.',
    `Deliver a version-2 checkpoint with jobId ${request.jobId}, taskId ${request.taskId}, the real current MAH Request identity, revision 1 and state waiting_photos. Write checkpoints/0001.json and checkpoint.json with identical contents. Do not overwrite existing checkpoint history; if this workflow already has a valid checkpoint, preserve it and report it.`,
    'Ask in English for 3–5 different clear photos and the pet name through this same MAH task’s Add Files and Follow Up. Do not ask the owner to open Codex, copy prompts or run commands. Then FINISH this Prepare Request. Acceptance is ONLY the reconstructed preparation files, verified guides, durable waiting_photos checkpoint and English question. Missing owner photos, an identity image, owner approval or motion frames are NOT failures of this Prepare Request.',
    'No image-generation calls, live photo upload, generated character or ready.json are authorized or required now. The execution must end and release its agent after the accepted checkpoint; do not sleep, poll for input, invent a pause command or mutate MAH runtime records.',
    'For future owner Follow Ups on THIS Task, use the saved workflow checkpoint to scope only the next phase. Adequate photos produce a multi-view preview and waiting_approval checkpoint, then finish that Request. Corrections produce a new preview/checkpoint and invalidate old approvals. Explicit owner approval of the latest preview permits the actions Request; bind that approval to its native Request UUID and immutable image hash. Each Request is accepted only for its own stage, not for future stages.',
    'Future image generation follows the supplied action-pack contract: nine behaviors, 80 frames, no photo cutouts or sample-pet substitution. Only a complete approved and audited pack may have a ready checkpoint and version-2 ready.json. Keep source-project access read-only, preserve task artifacts and do not publish, install software or contact anyone.'
  ].join('\n\n');
}

function loadPetFrames(outputDir) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, 'pet-frame-worker.js'), { workerData: { outputDir } });
    let delivered = false;
    worker.once('message', result => {
      delivered = true;
      if (result.ok) resolve();
      else reject(new Error(result.error));
    });
    worker.once('error', reject);
    worker.once('exit', code => { if (!delivered) reject(new Error(`Pet frame validation stopped (${code}).`)); });
  });
}

function continueMahTask(cli, args, logFile, onExit) {
  return new Promise((resolve, reject) => {
    const log = fs.openSync(logFile, 'a', 0o600);
    let child;
    try { child = spawn(cli, args, { detached: true, stdio: ['ignore', log, log], windowsHide: true }); }
    finally { fs.closeSync(log); }
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve({ pid: child.pid }); });
    child.once('exit', (code, signal) => onExit({ code, signal }));
  });
}

function checkpointAt(artifacts, checkpoint) {
  if (checkpoint.version !== 2 || !Number.isInteger(checkpoint.revision) || checkpoint.revision < 1 || checkpoint.revision > 9999 ||
      !['waiting_photos', 'waiting_approval', 'ready', 'blocked'].includes(checkpoint.state) ||
      typeof checkpoint.requestId !== 'string' || !checkpoint.requestId.trim()) throw new Error('Invalid pet checkpoint.');
  const historical = path.join(artifacts, 'checkpoints', `${String(checkpoint.revision).padStart(4, '0')}.json`);
  if (!isDeepStrictEqual(read(historical), checkpoint)) throw new Error('Pet checkpoint history mismatch.');
  return checkpoint;
}

function createMahPetCreation({ userDataPath, skillPath, run = runMahCli, loadActions = loadPetFrames, continueTask = continueMahTask }) {
  const root = path.join(userDataPath, 'mah-pets');
  const currentFile = path.join(root, 'current.json');
  const current = () => fs.existsSync(currentFile) ? read(currentFile) : null;
  let submitting;
  let checking;

  function writeContract(request) {
    const { taskId, jobId, jobDir } = request;
    const guideRoot = path.join(jobDir, 'pose-guides');
    const guideHash = writePoseGuides(guideRoot, ACTION_SPECS, ACTION_PACK_VERSION);
    const job = { version: ACTION_PACK_VERSION, jobId, taskId, stage: 'identity', requiredActions: ACTION_SPECS,
      poseGuideDirectory: 'pose-guides', poseGuideManifestSha256: guideHash, outputDirectory: 'output' };
    save(path.join(jobDir, 'job.json'), job);
    const guides = [];
    function collect(directory) {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) collect(file);
        else guides.push({ file: path.relative(jobDir, file).split(path.sep).join('/'), sha256: digest(fs.readFileSync(file)), data: fs.readFileSync(file).toString('base64') });
      }
    }
    collect(guideRoot);
    save(path.join(jobDir, 'pet-creation-contract.json'), {
      version: 2, job, actionPackSkill: fs.readFileSync(skillPath, 'utf8'),
      workflow: fs.readFileSync(path.join(path.dirname(skillPath), 'MAH-WORKFLOW.md'), 'utf8'), guides,
      completion: { directory: 'artifacts/opportunity-pet', output: 'output', receipt: 'ready.json',
        fields: { version: 2, jobId, taskId, manifestSha256: 'SHA-256 of output/manifest.json',
          identityAnchorSha256: 'SHA-256 of the approved character sheet', approvedPreviewRevision: 'latest preview checkpoint revision',
          approvalInputRef: 'native Request UUID containing owner approval' } }
    });
    request.workflowVersion = 2;
  }

  function prepare(projectRoot) {
    const previous = current();
    if (previous && previous.state !== 'imported') return previous;
    const taskId = randomUUID();
    const jobId = `mah-pet-${taskId}`;
    const jobDir = path.join(root, jobId);
    const request = { version: 1, jobId, taskId, projectRoot, jobDir, title: 'Create my Opportunity Pet', state: 'prepared' };
    writeContract(request);
    save(currentFile, request);
    return request;
  }

  async function submit(projectRoot, cli) {
    if (submitting) return submitting;
    submitting = (async () => {
      const request = prepare(projectRoot);
      if (!request.projectRoot) {
        request.projectRoot = projectRoot;
        save(currentFile, request);
      }
      if (!request.projectRoot) throw new Error('Choose a MAH project for your pet task.');
      const scope = ['--cwd', request.projectRoot, '--format', 'json'];
      const existing = await run(cli, ['task', 'show', request.taskId, ...scope]);
      if (existing.ok && existing.task?.task_id === request.taskId && request.workflowVersion !== 2) {
        if (!['completed', 'failed'].includes(existing.task.status)) throw new Error('The previous pet request is still running.');
        writeContract(request);
        const description = prepareDescription(request);
        const promptFile = path.join(request.jobDir, 'resume-workflow.txt');
        fs.writeFileSync(promptFile, description, { mode: 0o600 });
        request.continuation = { priorRequestId: existing.task.last_request_id, running: true };
        save(currentFile, request);
        try {
          const started = await continueTask(cli, ['follow-up', request.taskId, '--cwd', request.projectRoot, '--stream', 'jsonl',
            '--instruction-file', promptFile, '--attach', path.join(request.jobDir, 'pet-creation-contract.json')],
          path.join(request.jobDir, 'workflow-resume.log'), () => {
            const latest = current();
            if (latest?.jobId === request.jobId && latest.continuation?.priorRequestId === request.continuation.priorRequestId) {
              latest.continuation.running = false;
              save(currentFile, latest);
            }
          });
          request.continuation.pid = started.pid;
          save(currentFile, request);
        } catch (error) {
          request.workflowVersion = 1;
          request.continuation.running = false;
          save(currentFile, request);
          throw error;
        }
        return { taskId: request.taskId, jobId: request.jobId, title: request.title, state: 'resuming' };
      }
      if (!(existing.ok && existing.task?.task_id === request.taskId)) {
        if (existing.error?.code !== 'task_not_found') throw new Error('MAH could not check this pet task. Try again.');
        const description = prepareDescription(request);
        const receipt = await run(cli, ['task', 'submit', ...scope, '--task-id', request.taskId, '--title', request.title,
          '--description', description, '--attach', path.join(request.jobDir, 'pet-creation-contract.json'), '--no-write']);
        if (receipt.task_id !== request.taskId) throw new Error('MAH has not confirmed the pet task. Try again.');
      }
      if (request.state === 'prepared') request.state = 'submitted';
      save(currentFile, request);
      return { taskId: request.taskId, jobId: request.jobId, title: request.title, state: request.state };
    })();
    try { return await submitting; } finally { submitting = null; }
  }

  async function check(cli) {
    if (checking) return checking;
    checking = (async () => {
      const request = current();
      if (!request) return { state: 'none' };
      const info = { jobId: request.jobId, taskId: request.taskId, title: request.title };
      if (request.state === 'imported') return { ...info, state: 'imported' };
      if (request.state === 'ready') return readyResult(request, info);
      const response = await run(cli, ['task', 'show', request.taskId, '--cwd', request.projectRoot, '--format', 'json']);
      if (!response.ok || response.task?.task_id !== request.taskId) return { ...info, state: 'unavailable' };
      const task = response.task;
      // Official task artifacts are scoped by the saved project + UUID. Never accept a path from agent output.
      const activeArtifacts = path.join(request.projectRoot, '.mah', 'tasks', request.taskId, 'artifacts', 'opportunity-pet');
      const archivedArtifacts = path.join(request.projectRoot, '.mah', 'task-archive', 'tasks', request.taskId, 'artifacts', 'opportunity-pet');
      const artifacts = fs.existsSync(path.join(activeArtifacts, 'checkpoint.json')) ? activeArtifacts
        : fs.existsSync(path.join(archivedArtifacts, 'checkpoint.json')) ? archivedArtifacts : activeArtifacts;
      if (request.continuation?.running && task.last_request_id === request.continuation.priorRequestId) {
        let alive = false;
        try { if (request.continuation.pid) { process.kill(request.continuation.pid, 0); alive = true; } } catch { /* A stopped continuation is not a wait. */ }
        return { ...info, state: alive ? 'resuming' : 'failed' };
      }
      if (task.status !== 'completed') return { ...info, state: ['failed', 'cancelled', 'aborted'].includes(task.status) ? 'failed' : task.status || 'waiting' };
      if (request.workflowVersion !== 2) return { ...info, state: 'needs-workflow-update' };
      const checkpointPath = path.join(artifacts, 'checkpoint.json');
      if (!fs.existsSync(checkpointPath)) return { ...info, state: 'checkpoint-missing' };
      let checkpoint;
      try {
        checkpoint = checkpointAt(artifacts, read(checkpointPath));
        if (checkpoint.jobId !== request.jobId || checkpoint.taskId !== request.taskId || checkpoint.requestId !== task.last_request_id) throw new Error('Checkpoint is not bound to the accepted Request.');
        const hash = digest(fs.readFileSync(checkpointPath));
        if (checkpoint.revision < (request.checkpointRevision || 0) || (checkpoint.revision === request.checkpointRevision && hash !== request.checkpointHash)) throw new Error('Stale or rewritten checkpoint.');
        if (checkpoint.state === 'waiting_approval') {
          const preview = fs.readFileSync(path.join(artifacts, 'output', 'character-sheet.png'));
          if (checkpoint.identityAnchorSha256 !== digest(preview)) throw new Error('Preview hash mismatch.');
          PNG.sync.read(preview);
        }
        request.checkpointRevision = checkpoint.revision;
        request.checkpointHash = hash;
        save(currentFile, request);
      } catch { return { ...info, state: 'invalid-checkpoint' }; }
      if (checkpoint.state === 'waiting_photos' || checkpoint.state === 'waiting_approval') return { ...info, state: checkpoint.state, revision: checkpoint.revision };
      if (checkpoint.state === 'blocked') return { ...info, state: 'blocked' };
      if (fs.existsSync(path.join(artifacts, 'output', 'error.json'))) return { ...info, state: 'generation-failed' };
      const receiptPath = path.join(artifacts, 'ready.json');
      if (!fs.existsSync(receiptPath)) return { ...info, state: 'delivery-missing' };
      const receipt = read(receiptPath);
      const source = path.join(artifacts, 'output');
      if (receipt.version !== 2 || receipt.taskId !== request.taskId || receipt.jobId !== request.jobId ||
          receipt.manifestSha256 !== digest(fs.readFileSync(path.join(source, 'manifest.json')))) {
        return { ...info, state: 'invalid-result' };
      }
      try {
        if (!Number.isInteger(checkpoint.approvedPreviewRevision) || checkpoint.approvedPreviewRevision >= checkpoint.revision ||
            checkpoint.approvedPreviewRevision !== checkpoint.revision - 1) throw new Error('Approval must bind the latest preview.');
        const previous = checkpointAt(artifacts, read(path.join(artifacts, 'checkpoints', `${String(checkpoint.approvedPreviewRevision).padStart(4, '0')}.json`)));
        const anchorHash = digest(fs.readFileSync(path.join(source, 'character-sheet.png')));
        if (previous.state !== 'waiting_approval' || previous.jobId !== request.jobId || previous.taskId !== request.taskId ||
            previous.identityAnchorSha256 !== anchorHash || checkpoint.identityAnchorSha256 !== anchorHash ||
            checkpoint.approvalInputRef !== task.last_request_id || receipt.approvalInputRef !== checkpoint.approvalInputRef ||
            receipt.identityAnchorSha256 !== anchorHash || receipt.approvedPreviewRevision !== checkpoint.approvedPreviewRevision) throw new Error('Unapproved or changed pet identity.');
      } catch { return { ...info, state: 'invalid-approval' }; }
      const output = path.join(request.jobDir, 'output');
      fs.mkdirSync(output, { recursive: true });
      for (const file of outputFiles) {
        const input = path.join(source, file);
        if (!fs.lstatSync(input).isFile()) throw new Error('The pet delivery contains an invalid file.');
        fs.copyFileSync(input, path.join(output, file));
      }
      const manifest = read(path.join(output, 'manifest.json'));
      if (typeof manifest.petName !== 'string' || !manifest.petName.trim() || !Number.isInteger(manifest.sourcePhotoCount) || manifest.sourcePhotoCount < 3 || manifest.sourcePhotoCount > 5) {
        return { ...info, state: 'invalid-result' };
      }
      // The real loader validates the identity audit, guide binding, matte and motion before activation.
      await loadActions(output);
      request.state = 'ready';
      request.petName = manifest.petName.slice(0, 80);
      request.sourcePhotoCount = manifest.sourcePhotoCount;
      save(currentFile, request);
      return readyResult(request, info);
    })();
    try { return await checking; } finally { checking = null; }
  }

  function readyResult(request, info) {
    const actions = Object.fromEntries(Object.entries(ACTION_SPECS).map(([action, spec]) => [action,
      Array.from({ length: spec.files.length * spec.columns * spec.rows }, (_, index) =>
        pathToFileURL(path.join(request.jobDir, 'output', 'frames', action, `${action}_${String(index + 1).padStart(3, '0')}.png`)).href)]));
    return { ...info, state: 'ready', petName: request.petName, sourcePhotoCount: request.sourcePhotoCount, actions, actionMetadata: metadata() };
  }

  function acknowledge(jobId) {
    const request = current();
    if (!request || request.jobId !== jobId || request.state !== 'ready') throw new Error('This pet is not ready to use.');
    request.state = 'imported';
    save(currentFile, request);
    return { ok: true };
  }

  return { prepare, submit, check, acknowledge, current };
}

module.exports = { createMahPetCreation, prepareDescription, loadPetFrames };
