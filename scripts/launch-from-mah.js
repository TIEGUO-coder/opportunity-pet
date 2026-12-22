const fs = require('node:fs');
const path = require('node:path');
const { spawn: spawnProcess } = require('node:child_process');
const { findMahProjectRoot } = require('../src/mah-project');
async function launchFromMah({ appRoot = path.resolve(__dirname, '..'), projectRoot = findMahProjectRoot(appRoot),
  launchPath = process.env.PATH || '', nodePath = process.execPath, spawn = spawnProcess } = {}) {
  if (!projectRoot || findMahProjectRoot(appRoot) !== projectRoot) throw new Error('Open Iron must be launched from its initialized Opportunity Pet MAH project.');
  const env = { ...process.env, PATH: [path.dirname(nodePath), launchPath, process.env.PATH || ''].filter(Boolean).join(path.delimiter),
    OPPORTUNITY_PET_MAH_PROJECT_ROOT: projectRoot, OPPORTUNITY_PET_SOURCE_SETUP: '1' };
  delete env.ELECTRON_RUN_AS_NODE;
  const directory = path.join(projectRoot, '.mah/opportunity-pet-source');
  fs.mkdirSync(directory, { recursive: true });
  const log = fs.openSync(path.join(directory, 'launch.log'), 'a', 0o600);
  try {
    const child = spawn(require(path.join(appRoot, 'node_modules/electron')), [appRoot, '--from-mah'], { cwd: appRoot, env, detached: true, stdio: ['ignore', log, log] });
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
    child.unref(); return { pid: child.pid };
  } finally { fs.closeSync(log); }
}
module.exports = { launchFromMah };
if (require.main === module) launchFromMah().catch(error => { console.error(error.message); process.exitCode = 1; });
