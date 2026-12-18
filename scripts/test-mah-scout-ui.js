const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');
const { normalizeBatch, createMahScout } = require('../src/mah-scout');
const live = process.argv.includes('--live');
const liveProjectRoot = process.env.OPPORTUNITY_PET_MAH_PROJECT_ROOT;
if (live && !liveProjectRoot) throw new Error('Set OPPORTUNITY_PET_MAH_PROJECT_ROOT for a read-only live check.');
app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'pet-scout-ui-')));
let win;
const now = new Date().toISOString();
const taskId = 'e80400cd-9f51-4780-8703-36e5871149eb';
const scheduleId = '42554f5c-bd45-467d-b0b3-39a24acc5e78';
const batch = normalizeBatch({ checked_at: now, search_status: 'partial', sources_checked: [], limitations: ['Fixture only'], opportunities: [{ title: '<img src=x onerror=alert(1)>', source_url: 'https://example.com/request', checked_at: now, status: 'open', budget_evidence: '$100 stated budget', fit_rationale: 'Public request fixture', suggested_deliverable: 'Confirm scope', risks: ['Confirm payment'] }] }, { taskId, scheduleId });
let result = { state: 'ready', connected: true, ...batch };
let opened;
let reads = 0;
let starts = 0;
let submittedPreferences;
async function waitFor(expression) {
  const until = Date.now() + (live ? 60000 : 20000);
  while (Date.now() < until) {
    if (await win.webContents.executeJavaScript(expression)) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error(`Timed out: ${expression}`);
}
(async () => {
  await app.whenReady();
  const reader = createMahScout({ userDataPath: app.getPath('userData') });
  ipcMain.handle('mah:get-scout-setup', () => null);
  ipcMain.handle('mah:start-scout', (_event, preferences) => { submittedPreferences = preferences; starts++; return !live && starts === 1 ? { ok: false, message: 'MAH unavailable. Please retry.' } : { ok: true }; });
  ipcMain.handle('mah:get-scout-results', async () => {
    reads++;
    return live ? reader.refresh({ cli: '/Applications/MAH.app/Contents/Resources/bin/mah', projectRoot: liveProjectRoot }) : result;
  });
  ipcMain.handle('window:set-mode', (_event, mode) => { win.setSize(mode === 'preferences' ? 300 : 280, mode === 'preferences' ? 450 : 500); });
  ipcMain.handle('cursor:get-position', () => null);
  ipcMain.handle('mah:get-status', () => ({ connected: false }));
  ipcMain.handle('mah:register-project-entry', () => ({}));
  ipcMain.handle('mah:get-pet-creation-status', () => ({ state: 'none' }));
  ipcMain.handle('mah:open-scout-source', (_event, url) => { opened = url; return { ok: true }; });
  win = new BrowserWindow({ width: 300, height: 450, show: false, frame: false,
    webPreferences: { preload: path.join(__dirname, '../src/preload.js'), contextIsolation: true } });
  await win.loadFile(path.join(__dirname, '../src/renderer.html'));
  const js = code => win.webContents.executeJavaScript(code);
  await waitFor('dailyScoutResult?.connected === true');
  if (!live) {
    await js("document.getElementById('skipPreferences').click()");
    await waitFor("document.getElementById('preferenceHint').textContent.includes('MAH unavailable')");
    assert.equal(await js('document.body.dataset.view'), 'preferences', 'failed setup stays retryable without showing examples');
    assert.equal(await js('skipPreferences.disabled'), false);
    await js("document.querySelector('[data-role-id=designer]').click(); document.querySelector('[data-interest-id=services]').click()");
    assert.equal(await js("savePreferences.getBoundingClientRect().bottom < innerHeight"), true, 'Start action fits the interest card');
    result = { state: 'running', connected: true, managed: true, opportunities: [] };
  }
  await js(`document.getElementById('${live ? "skipPreferences" : "savePreferences"}').click()`);
  await waitFor("document.body.dataset.view === 'lead'");
  if (live) {
    await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    await new Promise(resolve => setTimeout(resolve, 400));
    const observed = await js('JSON.stringify({ state: dailyScoutResult.state, searchStatus: dailyScoutResult.searchStatus, count: dailyScoutResult.opportunities.length, checkedAt: dailyScoutResult.checkedAt, title: document.getElementById("leadTitle").textContent, status: document.getElementById("dailyScoutStatus").textContent, empty: leadCard.dataset.emptyScout })');
    const output = path.join(__dirname, `../docs/verification/mah-scout-ui-live-${new Date().toISOString().slice(0, 10)}.json`);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify({ verifiedAt: new Date().toISOString(), realMAH: true, scheduleModified: false, newRunTriggered: false, observed: JSON.parse(observed) }, null, 2));
    fs.writeFileSync(output.replace(/\.json$/, '.png'), (await win.capturePage()).toPNG());
    assert.equal(await js('sourceOpportunities === window.OPPORTUNITIES'), false);
    assert.equal(await js('dailyScoutResult.state'), 'ready');
    if (await js('dailyScoutResult.opportunities.length === 0')) assert.equal(await js('document.getElementById("leadNotice").textContent'), 'Daily scout checked in.');
    console.log(`Live MAH artifact rendered: ${observed}`);
  } else {
    assert.equal(await js('currentLead'), null, 'pending first search does not substitute an example');
    assert.match(await js('document.getElementById("leadTitle").textContent'), /Searching/);
    result = { state: 'ready', connected: true, managed: true, ...batch };
    await js('refreshDailyScout()');
    assert.equal(starts, 2, 'retry is an explicit Start action');
    assert.equal(submittedPreferences.role, 'designer');
    assert.deepEqual(submittedPreferences.interests, ['services']);
    assert.equal(await js('currentLead.id'), batch.opportunities[0].id);
    assert.equal(await js('showResult.hidden'), true, 'real requests have no illustrative sales preview');
    assert.equal(await js('document.querySelector("#leadTitle img") === null'), true, 'source text never becomes HTML');
    await js('document.getElementById("leadSource").click()');
    await waitFor('document.getElementById("leadSourceStatus").textContent === ""');
    assert.equal(opened, 'https://example.com/request');
    assert.equal(await js('opportunityRoutemapPayload().opportunity.provenance.sourceUrl'), opened);
    result = { ...result, opportunities: [], searchStatus: 'blocked', limitations: ['Source inaccessible'] };
    await js('refreshDailyScout()');
    assert.equal(await js('currentLead.id'), batch.opportunities[0].id, 'background refresh preserves the open opportunity');
    assert.match(await js('document.getElementById("dailyScoutStatus").textContent'), /blocked/);
    await js('skipCurrentLead()');
    await waitFor('leadCard.dataset.emptyScout === "true"');
    assert.equal(await js('currentLead'), null);
    assert.equal(await js('getComputedStyle(approveLead.parentElement.parentElement).display'), 'none');
    result = { ...result, searchStatus: 'partial', limitations: [] };
    await js('refreshDailyScout()');
    assert.match(await js('document.getElementById("dailyScoutStatus").textContent'), /No qualifying new opportunities.*partially/);
    await js('resetPetProfile()');
    await js('refreshDailyScout()');
    assert.equal(await js('leadCard.dataset.petChoice'), 'true', 'refresh does not close pet creation');
    await js('closePetChoice()');
    result = { ...result, ...batch, state: 'unavailable', cached: true };
    await js('refreshDailyScout()');
    assert.match(await js('document.getElementById("dailyScoutStatus").textContent'), /unavailable.*Saved results/);
    assert.equal(await js('currentLead.id'), batch.opportunities[0].id);
    assert.equal(reads > 4, true);
    console.log('Scout Electron UI: real card fields, safe text/source action, provenance, open-card preservation, empty/blocked/partial/cache states and pet-choice preservation passed.');
  }
  win.destroy();
  app.quit();
})().catch(error => { console.error(error); app.exit(1); });
