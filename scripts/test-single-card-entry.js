const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');

app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'pet-entry-check-')));
let win;
let launchResult = { opened: true, target: 'download' };
let launches = 0;
let creationStatus = { state: 'none' };
let acknowledged;
const sizes = { pet: [132, 150], preferences: [300, 450], scout: [200, 140], lead: [280, 500] };

async function waitFor(expression) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (await win.webContents.executeJavaScript(expression)) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error(`Timed out: ${expression}`);
}

async function main() {
  await app.whenReady();
  ipcMain.handle('mah:get-opportunity-progress', () => ({ tracked: false, state: 'not_started' }));
  ipcMain.handle('mah:get-scout-setup', () => null);
  ipcMain.handle('mah:start-scout', () => ({ ok: true }));
  ipcMain.handle('mah:get-scout-results', () => ({ state: 'ready', connected: true, opportunities: require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../src/opportunities.js'), 'utf8'), { window: {} }) }));
  ipcMain.handle('window:set-mode', (_event, mode) => { win.setSize(...(sizes[mode] || sizes.pet)); return true; });
  ipcMain.handle('cursor:get-position', () => null);
  ipcMain.handle('mah:get-status', () => ({ connected: false }));
  ipcMain.handle('mah:register-project-entry', () => ({}));
  ipcMain.handle('mah:get-pet-creation-status', () => creationStatus);
  ipcMain.handle('mah:acknowledge-pet-creation', (_event, { jobId }) => { acknowledged = jobId; return { ok: true }; });
  ipcMain.handle('mah:open-pet-creator', () => { launches++; if (!launchResult) throw new Error('Unavailable'); return launchResult; });
  win = new BrowserWindow({ width: 300, height: 450, frame: false, show: false,
    backgroundColor: '#24272d', webPreferences: { preload: path.join(__dirname, '../src/preload.js'), contextIsolation: true } });
  await win.loadFile(path.join(__dirname, '../src/renderer.html'));
  const js = source => win.webContents.executeJavaScript(source);
  assert.equal(await js("JSON.parse(localStorage.getItem('opportunityPet.profile')).generatedFrom"), 'default-iron');
  assert.equal(await js("document.body.dataset.view"), 'preferences');
  await js("document.getElementById('skipPreferences').click()");
  await waitFor("document.body.dataset.view === 'lead'");
  const before = await js(`JSON.stringify({ lead: currentLead.id, preferences: scoutPreferences, profile: petProfile })`);
  await js("document.getElementById('resetPetLead').click()");
  await waitFor("leadCard.dataset.petChoice === 'true'");
  assert.equal(await js(`['petSetup','preferenceSetup','leadCard','resultCard'].filter(id => getComputedStyle(document.getElementById(id)).display !== 'none').length`), 1);
  assert.equal(await js("getComputedStyle(document.getElementById('leadTitle')).display"), 'none');
  assert.equal(await js("getComputedStyle(document.getElementById('petChoice')).display"), 'block');
  assert.equal(await js("getComputedStyle(document.getElementById('leadNotice')).display"), 'none');
  assert.equal(await js("getComputedStyle(document.getElementById('petWrap')).display !== 'none'"), true);
  assert.equal(await js("document.getElementById('keepCurrentPet').getBoundingClientRect().bottom < innerHeight - 110"), true, 'actions must fit above the pet');
  await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  await new Promise(resolve => setTimeout(resolve, 100));
  const output = path.join(__dirname, '../docs/screenshots/pet-choice.png');
  fs.writeFileSync(output, (await win.capturePage()).toPNG());
  await js("document.getElementById('createPetInMah').click()");
  await waitFor("petCreationStatus.textContent.includes('Install MAH')");
  launchResult = { opened: true, target: 'desktop' };
  await js("document.getElementById('createPetInMah').click()");
  await waitFor("petCreationStatus.textContent.includes('MAH is open')");
  launchResult = null;
  await js("document.getElementById('createPetInMah').click()");
  await waitFor("petCreationStatus.textContent.includes('Please try again') && !createPetInMah.disabled");
  assert.equal(launches, 3);
  launchResult = { opened: true, target: 'desktop', task: { title: 'Create my Opportunity Pet' }, taskOpened: false, reason: 'accessibility_required' };
  await js("document.getElementById('createPetInMah').click()");
  await waitFor("petCreationStatus.textContent.includes('Accessibility')");
  creationStatus = { state: 'waiting_photos' };
  await js('checkMahPetCreation()');
  assert.match(await js('petCreationStatus.textContent'), /Accessibility/, 'polling must preserve the navigation blocker');
  launchResult = { ...launchResult, taskOpened: true, reason: 'opened' };
  await js("document.getElementById('createPetInMah').click()");
  await waitFor("petCreationStatus.textContent.includes('task is open in MAH')");
  assert.equal(await js(`['petSetup','preferenceSetup','leadCard','resultCard'].filter(id => getComputedStyle(document.getElementById(id)).display !== 'none').length`), 1);
  await js("document.getElementById('keepCurrentPet').click()");
  await waitFor("leadCard.dataset.petChoice === 'false'");
  assert.equal(await js(`JSON.stringify({ lead: currentLead.id, preferences: scoutPreferences, profile: petProfile })`), before);
  assert.equal(await js("getComputedStyle(document.getElementById('leadTitle')).display !== 'none'"), true);
  await js("document.getElementById('resetPetLead').click()");
  await js("document.getElementById('closeCard').click()");
  assert.equal(await js("leadCard.dataset.petChoice"), 'false');
  const originalPreferences = await js('JSON.stringify(scoutPreferences)');
  const originalLead = await js('currentLead.id');
  creationStatus = { state: 'waiting_photos' };
  await js('checkMahPetCreation()');
  assert.match(await js('petCreationStatus.textContent'), /Waiting for photos/);
  assert.equal(launches, 5, 'waiting must not start another task');
  creationStatus = { state: 'waiting_approval' };
  await js('checkMahPetCreation()');
  assert.match(await js('petCreationStatus.textContent'), /movements have not started/);
  assert.equal(acknowledged, undefined, 'a preview is not a ready pet');
  creationStatus = { state: 'ready', jobId: 'mah-ui-fixture', petName: 'Milo', sourcePhotoCount: 3,
    actions: await js('JSON.parse(JSON.stringify(defaultActions))'), actionMetadata: {} };
  const validIdle = creationStatus.actions.idle;
  creationStatus.actions.idle = ['file:///missing-pet-ui-fixture.png'];
  await js('checkMahPetCreation()');
  assert.equal(await js('petProfile.name'), 'Iron', 'missing frames must preserve the current pet');
  assert.equal(acknowledged, undefined);
  creationStatus.actions.idle = validIdle;
  await js('checkMahPetCreation()');
  assert.equal(await js('petProfile.name'), 'Milo');
  assert.equal(await js('petProfile.generatedFrom'), 'mah-action-pack');
  assert.equal(acknowledged, creationStatus.jobId);
  assert.equal(await js('currentLead.id'), originalLead);
  assert.equal(await js('JSON.stringify(scoutPreferences)'), originalPreferences);
  assert.equal(await js('document.body.dataset.view'), 'lead');
  assert.equal(await js("getComputedStyle(leadCard).display !== 'none'"), true);
  console.log('Verified default Iron, single-card MAH entry, launch/download/retry, Back, failed-image protection and automatic activation preserving the opportunity/preferences.');
  console.log(`Screenshot: ${output}`);
}

main().then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
