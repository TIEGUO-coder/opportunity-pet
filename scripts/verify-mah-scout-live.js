// Read-only live verification of the real application, isolated from the owner's pet storage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'pet-scout-main-live-')));
const projectRoot = process.argv[2];
if (!projectRoot || !fs.existsSync(path.join(projectRoot, '.mah-project/project.json'))) throw new Error('Pass a managed MAH project root');
process.env.OPPORTUNITY_PET_MAH_PROJECT_ROOT = projectRoot;
require('../src/main');
(async () => {
  await app.whenReady();
  const deadline = Date.now() + 90000;
  let win;
  while (Date.now() < deadline) {
    win = BrowserWindow.getAllWindows()[0];
    if (win && !win.webContents.isLoading()) {
      try {
        if (await win.webContents.executeJavaScript('dailyScoutResult?.connected && !dailyScoutBusy')) break;
      } catch { /* Wait for the renderer to initialize. */ }
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert(win, 'real app window created');
  const js = code => win.webContents.executeJavaScript(code);
  assert.equal(await js('dailyScoutResult?.state'), 'ready', 'real main process and public CLI return a completed batch');
  assert.equal(await js('dailyScoutResult.connected'), true);
  await js('document.getElementById("skipPreferences").click()');
  const cardDeadline = Date.now() + 30000;
  while (await js('document.body.dataset.view !== "lead"')) {
    if (Date.now() > cardDeadline) throw new Error('Card did not open');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  await new Promise(resolve => setTimeout(resolve, 400));
  const observed = await js('JSON.stringify({ state: dailyScoutResult.state, searchStatus: dailyScoutResult.searchStatus, count: dailyScoutResult.opportunities.length, checkedAt: dailyScoutResult.checkedAt, title: document.getElementById("leadTitle").textContent, status: document.getElementById("dailyScoutStatus").textContent, notice: document.getElementById("leadNotice").textContent })');
  const output = path.join(__dirname, `../docs/verification/mah-scout-live-${new Date().toISOString().slice(0, 10)}`);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(`${output}.json`, JSON.stringify({ verifiedAt: new Date().toISOString(), realMAH: true, realMainProcess: true, isolatedUserData: true, scheduleModified: false, newRunTriggered: false, observed: JSON.parse(observed) }, null, 2));
  fs.writeFileSync(`${output}.png`, (await win.capturePage()).toPNG());
  console.log(`Real app → IPC → MAH CLI → artifact → card passed: ${observed}`);
  app.quit();
})().catch(error => { console.error(error); app.exit(1); });
