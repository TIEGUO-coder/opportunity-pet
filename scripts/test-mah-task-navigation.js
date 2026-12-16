const assert = require('node:assert/strict');
const { openMahTask } = require('../src/mah-task-navigation');
const target = { applicationPath: '/Applications/MAH.app', projectRoot: '/project with spaces',
  taskId: '706425c0-50b4-4abb-9fc8-f2fc4cffa7ca', title: 'Create my Opportunity Pet',
  packaged: true, resourcesPath: '/app/Resources', platform: 'darwin' };
async function main() {
  const run = async (file, args, options) => {
    assert.equal(file, '/app/Resources/MahTaskNavigator');
    assert.deepEqual(args, [target.applicationPath, target.projectRoot, target.taskId, target.title]);
    assert.ok(options.timeout <= 90000);
    return { stdout: JSON.stringify({ taskOpened: true, verifiedTaskId: target.taskId, reason: 'opened' }) };
  };
  assert.equal((await openMahTask(target, run)).taskOpened, true);
  for (const output of [ { taskOpened: true, verifiedTaskId: 'wrong' }, { taskOpened: false, reason: 'accessibility_required' }, {} ]) {
    const result = await openMahTask(target, async () => ({ stdout: JSON.stringify(output) }));
    assert.equal(result.taskOpened, false, 'launch or title matches never count as verified navigation');
  }
  assert.equal((await openMahTask(target, async () => { throw new Error('Timeout'); })).taskOpened, false);
  assert.equal((await openMahTask({ ...target, taskId: 'bad' }, () => assert.fail('must not execute'))).reason, 'invalid_target');
  assert.equal((await openMahTask({ ...target, platform: 'win32' }, () => assert.fail('must not execute'))).reason, 'unsupported_platform');
  console.log('Task navigation: exact UUID acknowledgement, argv, permission/failure and platform guards passed. No photos or generation.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
