const path = require('node:path');
const { promisify } = require('node:util');
const execFile = promisify(require('node:child_process').execFile);

async function openMahTask({ applicationPath, projectRoot, taskId, title, packaged = false, resourcesPath, platform = process.platform }, run = execFile) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(taskId || '') || !path.isAbsolute(projectRoot || '') || !title || !path.isAbsolute(applicationPath || '')) {
    return { taskOpened: false, reason: 'invalid_target' };
  }
  if (platform !== 'darwin') return { taskOpened: false, reason: 'unsupported_platform' };
  try {
    const helper = packaged ? path.join(resourcesPath, 'MahTaskNavigator') : await require('../scripts/build-mah-task-navigator').build();
    const { stdout } = await run(helper, [applicationPath, projectRoot, taskId, title], { timeout: 90000, maxBuffer: 4096 });
    const result = JSON.parse(stdout);
    if (result.taskOpened === true && result.verifiedTaskId?.toLowerCase() === taskId.toLowerCase()) return result;
    return { taskOpened: false, reason: result.taskOpened ? 'identity_mismatch' : result.reason || 'navigation_unavailable' };
  } catch {
    return { taskOpened: false, reason: 'navigation_unavailable' };
  }
}
module.exports = { openMahTask };
