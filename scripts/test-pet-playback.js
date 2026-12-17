const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, ipcMain } = require('electron');
const { ACTION_SPECS, ACTION_PACK_VERSION } = require('../src/pet-generation');
const { writePoseGuides } = require('../src/pose-guides');
const { loadPetFrames } = require('../src/mah-pet-creation');
const { writeFixturePack } = require('./pet-test-fixture');

const root = fs.mkdtempSync(path.join(app.getPath('temp'), 'pet-playback-'));
app.setPath('userData', path.join(root, 'electron'));

async function main() {
  const output = path.join(root, 'output');
  const guideHash = writePoseGuides(path.join(root, 'pose-guides'), ACTION_SPECS, ACTION_PACK_VERSION);
  fs.writeFileSync(path.join(root, 'job.json'), JSON.stringify({ poseGuideManifestSha256: guideHash }));
  writeFixturePack(output, guideHash);
  const nextActions = Object.fromEntries(Object.entries(ACTION_SPECS).map(([action, spec]) => [action,
    Array.from({ length: spec.files.length * 8 }, (_, i) => pathToFileURL(path.join(output, 'frames', action, `${action}_${String(i + 1).padStart(3, '0')}.png`)).href)]));
  const nextMetadata = Object.fromEntries(Object.entries(ACTION_SPECS).map(([action, spec]) => [action, { fps: spec.fps, loop: spec.loop }]));
  const preload = path.join(root, 'test-preload.js');
  fs.writeFileSync(preload, fs.readFileSync(path.join(__dirname, '../src/preload.js'), 'utf8') +
    "\ncontextBridge.exposeInMainWorld('petVerification', { split: () => ipcRenderer.invoke('test:split-frames') });\n");
  await app.whenReady();
  ipcMain.handle('window:set-mode', () => true);
  ipcMain.handle('cursor:get-position', () => null);
  ipcMain.handle('mah:get-status', () => ({}));
  ipcMain.handle('mah:register-project-entry', () => ({}));
  ipcMain.handle('mah:get-pet-creation-status', () => ({ state: 'none' }));
  ipcMain.handle('test:split-frames', async () => {
    await loadPetFrames(output);
    return { actions: nextActions, metadata: nextMetadata };
  });
  const win = new BrowserWindow({ show: false, frame: false, width: 280, height: 500,
    webPreferences: { preload, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  await win.loadFile(path.join(__dirname, '../src/renderer.html'));
  await win.webContents.executeJavaScript(`
    cancelAutonomousPetActivity(); cancelCurrentAnimation();
    hideSetupPanel(); hidePreferencePanel();
    leadCard.classList.remove('visible'); resultCard.classList.remove('visible');
    document.body.dataset.view = 'pet';
    window.fixtureReport = { gaps: [], actions: {} };
    window.recordingFrames = true;
    window.measureFrame = timestamp => {
      if (window.lastMeasuredFrame !== undefined) fixtureReport.gaps.push(timestamp - window.lastMeasuredFrame);
      window.lastMeasuredFrame = timestamp;
      if (window.recordingFrames) requestAnimationFrame(window.measureFrame);
    };
    requestAnimationFrame(window.measureFrame);
  `);
  const splitStarted = performance.now();
  await win.webContents.executeJavaScript(`(async () => {
    const delivered = await window.petVerification.split();
    await preloadActionFrames(delivered.actions, { generatedFrom: 'fixture' }, true);
    actions = delivered.actions; actionMetadata = delivered.metadata;
    savePetProfile({ name: 'TEST fixture', generatedFrom: 'fixture', assetMode: 'generated' });
    const originalDraw = drawCurrentFrame;
    window.measuringAction = null;
    drawCurrentFrame = function () {
      if (window.measuringAction === currentAction) {
        const seen = fixtureReport.actions[currentAction];
        if (!seen.includes(frameIndex)) seen.push(frameIndex);
      }
      originalDraw();
    };
    fixtureReport.preparationGaps = fixtureReport.gaps;
    fixtureReport.gaps = [];
    window.lastMeasuredFrame = undefined;
  })()`);
  const preparationMs = Math.round(performance.now() - splitStarted);
  for (const action of Object.keys(ACTION_SPECS)) {
    await win.webContents.executeJavaScript(`(async () => {
      fixtureReport.actions[${JSON.stringify(action)}] = [];
      window.measuringAction = ${JSON.stringify(action)};
      let deadline;
      try {
        await Promise.race([
          new Promise(resolve => playActionOnce(${JSON.stringify(action)}, undefined, 'idle', resolve)),
          new Promise((_, reject) => { deadline = setTimeout(() => reject(new Error('Playback stalled: ${action}')), 10000); })
        ]);
      } finally { clearTimeout(deadline); }
      window.measuringAction = null;
    })()`);
  }
  const result = await win.webContents.executeJavaScript(`(() => {
    window.recordingFrames = false;
    const gaps = fixtureReport.gaps.sort((a, b) => a - b);
    const preparationGaps = fixtureReport.preparationGaps.sort((a, b) => a - b);
    return { fixtureOnly: true, realImageGeneration: false, canvas: [pet.width, pet.height],
      sampledRefreshFrames: gaps.length, refreshP95Ms: gaps[Math.floor(gaps.length * .95)], maxRefreshGapMs: Math.max(...gaps),
      preparationRefreshP95Ms: preparationGaps[Math.floor(preparationGaps.length * .95)], preparationMaxGapMs: Math.max(...preparationGaps),
      predecodedFrames: Object.values(renderedActionFrames).reduce((sum, frames) => sum + frames.length, 0),
      actionFramesDrawn: fixtureReport.actions };
  })()`);
  result.backgroundValidationAndDecodeMs = preparationMs;
  const report = path.resolve(__dirname, '../docs/verification/pet-playback-2026-12-10.json');
  fs.mkdirSync(path.dirname(report), { recursive: true });
  fs.writeFileSync(report, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
  assert.equal(result.predecodedFrames, 80);
  for (const [action, spec] of Object.entries(ACTION_SPECS)) {
    assert.deepEqual(result.actionFramesDrawn[action], Array.from({ length: spec.files.length * 8 }, (_, i) => i), `${action} must visibly render every chronological frame`);
  }
  assert.ok(result.sampledRefreshFrames > 100);
  assert.ok(result.refreshP95Ms < 50, '95% of refresh callbacks should arrive within 50ms on this test machine');
  console.log(`Verified all nine complete fixture actions on the actual Canvas renderer. Report: ${report}`);
}
main().then(() => { fs.rmSync(root, { recursive: true, force: true }); app.exit(0); }).catch(error => { console.error(error); app.exit(1); });
