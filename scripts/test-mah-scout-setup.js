const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createMahScoutSetup, researchBrief, normalizePreferences } = require('../src/mah-scout-setup');
const { createMahScout } = require('../src/mah-scout');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-auto-scout-'));
const preferences = { role: 'designer', interests: ['services'], skipped: false };
const schedules = [];
const tasks = new Map();
let lost = false;
let offline = false;
const calls = [];
const run = async (_cli, args) => {
  calls.push(args);
  if (offline) throw new Error('Offline');
  const value = flag => args[args.indexOf(flag) + 1];
  const id = value('--task-id');
  if (args[1] === 'submit') {
    if (args.includes('--schedule-json')) {
      assert.equal(schedules.some(item => item.scheduled_task_id === id), false, 'no duplicate schedule');
      schedules.push({ scheduled_task_id: id, title: value('--title'), status: 'waiting' });
    } else {
      assert.equal(tasks.has(id), false, 'no duplicate first search');
      tasks.set(id, { task_id: id, status: 'running' });
      if (lost) { lost = false; throw new Error('Lost receipt'); }
    }
    assert.ok(args.includes('--no-write'));
    return { task_id: id };
  }
  if (args[1] === 'show') return tasks.has(args[2]) ? { ok: true, task: tasks.get(args[2]) } : { error: { code: 'task_not_found' } };
  if (args[1] === 'context') return { content_role: 'user_document', content: JSON.stringify({ checked_at: new Date().toISOString(), search_status: 'success', sources_checked: [], limitations: [], opportunities: [] }) };
  if (args[2] === 'list') return { ok: true, schedules };
  if (args[2] === 'runs') return { ok: true, runs: [] };
  if (['pause', 'resume'].includes(args[2])) { schedules[0].status = args[2] === 'pause' ? 'paused' : 'waiting'; return { ok: true }; }
  if (args[2] === 'update') {
    const patch = JSON.parse(value('--patch-json'));
    assert.match(patch.description, /Designer/);
    return { ok: true };
  }
  throw new Error(`Unexpected ${args}`);
};
(async () => {
  const options = { cli: 'fixture', projectRoot: '/fixture/auto-project', preferences };
  let manager = createMahScoutSetup({ userDataPath: root, run, timezone: () => 'Asia/Shanghai' });
  assert.equal(manager.current(options.projectRoot), null, 'opening does not create or run anything');
  assert.equal(calls.length, 0);
  lost = true;
  await assert.rejects(manager.start(options), /Lost receipt/);
  manager = createMahScoutSetup({ userDataPath: root, run });
  const [setup, retry] = await Promise.all([manager.start(options), manager.start(options)]);
  assert.equal(setup.initialTaskId, retry.initialTaskId);
  assert.equal(tasks.size, 1);
  assert.equal(schedules.length, 1);
  assert.equal(setup.timezone, 'Asia/Shanghai');
  const submit = calls.find(args => args.includes('--schedule-json'));
  assert.deepEqual(JSON.parse(submit[submit.indexOf('--schedule-json') + 1]), { kind: 'cron', expression: '0 9 * * *', timezone: 'Asia/Shanghai' });
  const reader = createMahScout({ userDataPath: root, run });
  assert.equal((await reader.refresh({ ...options, ...setup })).state, 'running');
  tasks.get(setup.initialTaskId).status = 'completed';
  const complete = await reader.refresh({ ...options, ...setup });
  assert.equal(complete.state, 'ready');
  assert.equal(complete.taskId, setup.initialTaskId);
  assert.equal(complete.opportunities.length, 0, 'empty first search is a real result');
  await manager.toggle({ ...options, paused: true });
  assert.equal((await reader.refresh({ ...options, ...setup })).scheduleStatus, 'paused');
  const before = calls.filter(args => args[1] === 'submit').length;
  await reader.refresh({ ...options, ...setup });
  assert.equal(calls.filter(args => args[1] === 'submit').length, before, 'Refresh only reads');
  assert.equal(schedules[0].status, 'paused', 'read does not resume paused searches');
  await manager.start({ ...options, preferences: { role: 'designer', interests: ['content-ip'] } });
  assert.equal(schedules.length, 1, 'changing interests updates existing schedule');
  assert.equal(tasks.size, 2, 'changed interests get one immediate search');
  await manager.start(options);
  assert.equal(tasks.size, 3, 'switching back is an intentional new search, not a stale batch');
  offline = true;
  await assert.rejects(manager.start(options));
  assert.equal(tasks.size, 3);
  assert.throws(() => normalizePreferences({ role: 'injected', interests: ['services'] }));
  assert.match(researchBrief(normalizePreferences({ skipped: true })), /Open exploration/);
  assert.match(researchBrief(preferences), /artifacts\/opportunities.json/);
  offline = false;
  let registered = false, automation = false, registrations = 0, registrationRoot;
  const recoveryRun = async (cli, args) => {
    if (args[0] === 'evolve') return { automation_enabled: automation };
    if (args[0] === 'project') { registrations++; registered = true; return { ok: true, project_root: registrationRoot }; }
    if (args[1] === 'submit' && !args.includes('--schedule-json') && !registered) return { error: { code: 'task_submit_failed', message: 'project_not_registered: open it first' } };
    return run(cli, args);
  };
  const recovery = createMahScoutSetup({ userDataPath: root, run: recoveryRun });
  const recovered = await recovery.start({ ...options, projectRoot: '/fixture/unregistered' });
  assert.equal(recovered.started, true);
  assert.equal(registrations, 1, 'missing registration is recovered once');
  registered = false; automation = true;
  await assert.rejects(recovery.start({ ...options, projectRoot: '/fixture/automation-on' }), /automation settings/);
  assert.equal(registrations, 1, 'never register/resume an automation-enabled project silently');
  registered = false; automation = false; registrationRoot = '/fixture/old-copy';
  await assert.rejects(recovery.start({ ...options, projectRoot: '/fixture/new-copy' }), /Another copy/);
  console.log('Auto scout: daily schedule, interest prompt, first search, lost-receipt/restart recovery, concurrency, pause, read-only Refresh and empty results passed.');
})().finally(() => fs.rmSync(root, { recursive: true, force: true })).catch(error => { console.error(error); process.exitCode = 1; });
