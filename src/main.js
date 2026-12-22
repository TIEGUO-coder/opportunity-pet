const { app, BrowserWindow, clipboard, dialog, ipcMain, screen, shell, systemPreferences } = require('electron');
const fs = require('node:fs');
const path = require('path');
const { discardPetGeneration, preparePetCodexHandoff, getPetCodexHandoffStatus, advancePetCodexHandoff } = require('./pet-generation');
const { createMahIntegration } = require('./mah-integration');
const { nextWindowOrigin } = require('./window-layout');
const { launchMahOpportunity, openMahApplication } = require('./mah-launch');
const { findMahProjectRoot, saveMahOpportunity } = require('./mah-project');
const { createMahPetCreation } = require('./mah-pet-creation');
const { openMahTask } = require('./mah-task-navigation');
const { saveRequirementDraft, copyRequirementDraft, openMahRequirement } = require('./mah-requirement');
const { createOpportunityProgress } = require('./mah-opportunity-progress');
const { createMahScoutSetup } = require('./mah-scout-setup');
const { createMahScout, publicUrl } = require('./mah-scout');

let mahProjectRoot = findMahProjectRoot(process.env.OPPORTUNITY_PET_MAH_PROJECT_ROOT || path.join(__dirname, '..'));

let petWindow;
let managedWorkflowAdapter;
let currentWindowMode = 'pet';

const windowSizes = {
  pet: { width: 132, height: 150 },
  scout: { width: 200, height: 140 },
  setup: { width: 280, height: 450 },
  preferences: { width: 300, height: 500 },
  lead: { width: 280, height: 500 },
  result: { width: 320, height: 520 }
};

function clampWindowPosition(x, y, width, height) {
  const display = screen.getDisplayNearestPoint({ x, y });
  const bounds = display.workArea;
  return {
    x: Math.max(bounds.x, Math.min(x, bounds.x + bounds.width - width)),
    y: Math.max(bounds.y, Math.min(y, bounds.y + bounds.height - height))
  };
}

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const { width, height } = windowSizes.pet;

  petWindow = new BrowserWindow({
    width,
    height,
    x: workArea.x + workArea.width - width - 80,
    y: workArea.y + workArea.height - height - 48,
    frame: false,
    transparent: true,
    resizable: false,
    hasShadow: false,
    alwaysOnTop: false,
    skipTaskbar: false,
    backgroundColor: '#00000000',
    title: 'Opportunity Pet',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  petWindow.loadFile(path.join(__dirname, 'renderer.html'), {
    query: process.argv.includes('--from-mah') ? { fromMah: '1' } : {}
  }).then(() => {
    petWindow.show();
    petWindow.focus();
  });
}

function petActionPackSkillPath() {
  const root = app.isPackaged ? process.resourcesPath : app.getAppPath();
  return path.join(root, 'skills', 'pet-action-pack', 'SKILL.md');
}

function petTaskStoragePath() {
  return app.getPath('documents');
}

function mahAdapter() {
  if (!managedWorkflowAdapter) {
    managedWorkflowAdapter = createMahIntegration({ userDataPath: app.getPath('userData') });
  }
  return managedWorkflowAdapter;
}

// MAH can use this entry without coupling the pet to MAH login or task APIs.
function showPet() {
  if (!petWindow || petWindow.isDestroyed()) {
    if (app.isReady()) createWindow();
    return;
  }
  if (petWindow.isMinimized()) petWindow.restore();
  petWindow.show();
  petWindow.focus();
}

if (!app.requestSingleInstanceLock({ projectRoot: mahProjectRoot })) app.exit(0);
app.on('second-instance', (_event, argv, _workingDirectory, data) => {
  if (argv.includes('--from-mah')) {
    if (data?.projectRoot) mahProjectRoot = findMahProjectRoot(data.projectRoot);
  }
  showPet();
});
if (app.isPackaged) {
  app.on('open-url', (event, url) => {
    if (url !== 'opportunity-pet://open' && url !== 'opportunity-pet://open/') return;
    event.preventDefault();
    showPet();
  });
}

app.whenReady().then(() => {
  if (app.isPackaged) app.setAsDefaultProtocolClient('opportunity-pet');
  createWindow();

  app.on('activate', showPet);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('window:move-by', (_event, dx, dy) => {
  if (!petWindow) return;
  const [x, y] = petWindow.getPosition();
  const [width, height] = petWindow.getSize();
  const next = clampWindowPosition(x + Math.round(dx), y + Math.round(dy), width, height);
  petWindow.setPosition(next.x, next.y);
});

ipcMain.handle('window:set-always-on-top', (_event, enabled) => {
  if (!petWindow) return false;
  petWindow.setAlwaysOnTop(Boolean(enabled));
  return petWindow.isAlwaysOnTop();
});

ipcMain.handle('window:set-mode', (_event, mode) => {
  if (!petWindow) return false;
  const size = windowSizes[mode] || windowSizes.pet;
  const [x, y] = petWindow.getPosition();
  const [oldWidth, oldHeight] = petWindow.getSize();
  const origin = nextWindowOrigin({
    x,
    y,
    oldWidth,
    oldHeight,
    newWidth: size.width,
    newHeight: size.height,
    fromMode: currentWindowMode,
    toMode: mode
  });
  const next = clampWindowPosition(origin.x, origin.y, size.width, size.height);
  petWindow.setBounds({ x: next.x, y: next.y, width: size.width, height: size.height }, false);
  currentWindowMode = mode;
  return true;
});

ipcMain.handle('window:minimize', () => {
  if (!petWindow) return false;
  petWindow.minimize();
  return true;
});

ipcMain.handle('cursor:get-position', () => {
  if (!petWindow || petWindow.isDestroyed()) return null;
  const point = screen.getCursorScreenPoint();
  const [windowX, windowY] = petWindow.getPosition();
  return {
    x: point.x,
    y: point.y,
    clientX: point.x - windowX,
    clientY: point.y - windowY
  };
});

ipcMain.handle('pet:discard-generation', async (_event, payload) => {
  return discardPetGeneration(payload || {}, { userDataPath: petTaskStoragePath() });
});

ipcMain.handle('pet:prepare-codex-handoff', async (_event, payload) => {
  return preparePetCodexHandoff(payload || {}, { userDataPath: petTaskStoragePath(), skillPath: petActionPackSkillPath() });
});

ipcMain.handle('pet:get-codex-handoff-status', async (_event, payload) => {
  return getPetCodexHandoffStatus(payload || {}, { userDataPath: petTaskStoragePath() });
});

ipcMain.handle('pet:advance-codex-handoff', async (_event, payload) => {
  return advancePetCodexHandoff(payload || {}, { userDataPath: petTaskStoragePath() });
});

ipcMain.handle('pet:open-codex-handoff-folder', async (_event, payload) => {
  const status = getPetCodexHandoffStatus(payload || {}, { userDataPath: petTaskStoragePath() });
  if (!status.ok) return status;
  const jobId = String(payload?.jobId || '');
  const jobDir = path.join(petTaskStoragePath(), 'Opportunity Pet Tasks', jobId);
  const error = await shell.openPath(jobDir);
  return error ? { ok: false, error } : { ok: true, jobDir };
});

ipcMain.handle('pet:copy-codex-instruction', (_event, payload) => {
  const status = getPetCodexHandoffStatus(payload || {}, { userDataPath: petTaskStoragePath() });
  if (!status.ok) return status;
  const message = status.stage === 'actions'
    ? 'Continue this Opportunity Pet task. Read RUN_IN_CODEX.md, then build the complete movement pack. Keep the approved portrait unchanged and write the finished pet into output/.'
    : 'Start this Opportunity Pet task. Read RUN_IN_CODEX.md, then use the photos already in inputs/ to make only the illustrated pet portrait. Write it to output/character-sheet.png so the app can show it for approval.';
  clipboard.writeText(message);
  return { ok: true };
});

ipcMain.handle('mah:get-status', async () => mahAdapter().getStatus());

async function chooseMahProject(userDataPath) {
  if (mahProjectRoot) return mahProjectRoot;
  const binding = path.join(userDataPath, 'mah-project-root.txt');
  const previous = fs.readFileSync(binding, { encoding: 'utf8', flag: 'r' });
  return findMahProjectRoot(previous.trim());
}

async function prepareMahProject(userDataPath, title = 'Choose the MAH project for this opportunity') {
  try {
    const existing = await chooseMahProject(userDataPath);
    if (existing) return existing;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const { canceled, filePaths } = await dialog.showOpenDialog(petWindow, {
    title,
    properties: ['openDirectory']
  });
  if (canceled || !filePaths.length) return '';
  const selected = findMahProjectRoot(filePaths[0]);
  if (!selected) return '';
  fs.mkdirSync(userDataPath, { recursive: true });
  fs.writeFileSync(path.join(userDataPath, 'mah-project-root.txt'), selected, { mode: 0o600 });
  mahProjectRoot = selected;
  return selected;
}

let opportunityHandoff;
function installedMahPath() {
  return process.platform === 'darwin'
    ? ['/Applications/MAH.app', path.join(app.getPath('home'), 'Applications', 'MAH.app')]
      .find(candidate => fs.existsSync(candidate))
    : undefined;
}

let petCreationManager;
function petCreation() {
  if (!petCreationManager) petCreationManager = createMahPetCreation({ userDataPath: app.getPath('userData'), skillPath: petActionPackSkillPath() });
  return petCreationManager;
}

function petCreationCli() {
  const installed = installedMahPath();
  const cli = installed && path.join(installed, 'Contents', 'Resources', 'bin', 'mah');
  return cli && fs.existsSync(cli) ? cli : null;
}

let scoutSetupManager;
function scoutSetup() {
  if (!scoutSetupManager) scoutSetupManager = createMahScoutSetup({ userDataPath: app.getPath('userData') });
  return scoutSetupManager;
}
async function scoutProject() {
  try { return await chooseMahProject(app.getPath('userData')); } catch { return ''; }
}
ipcMain.handle('mah:get-scout-setup', async () => scoutSetup().current(await scoutProject()));
ipcMain.handle('mah:start-scout', async (_event, preferences) => {
  try {
    const projectRoot = await scoutProject() || await prepareMahProject(app.getPath('userData'), 'Open your OpportunityPet MAH project');
    const setup = await scoutSetup().start({ cli: petCreationCli(), projectRoot, preferences });
    return { ok: true, setup };
  } catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle('mah:toggle-scout', async (_event, paused) => {
  try {
    await scoutSetup().toggle({ cli: petCreationCli(), projectRoot: await scoutProject(), paused: Boolean(paused) });
    return { ok: true };
  } catch (error) { return { ok: false, message: error.message }; }
});
let dailyScout;
ipcMain.handle('mah:open-accessibility-settings', async () => {
  if (process.platform !== 'darwin') return { ok: false };
  await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility');
  return { ok: true };
});
ipcMain.handle('mah:get-scout-results', async (_event, { connect = false, libraryOnly = false } = {}) => {
  if (!dailyScout) dailyScout = createMahScout({ userDataPath: app.getPath('userData'), libraryPath: path.join(__dirname, '../assets/opportunity-library.json') });
  let projectRoot = '';
  try {
    projectRoot = await chooseMahProject(app.getPath('userData'));
  } catch { /* An absent project binding is an explicit disconnected state. */ }
  if (!projectRoot) {
    const saved = petCreation().current();
    if (saved?.projectRoot) projectRoot = findMahProjectRoot(saved.projectRoot);
  }
  if (!projectRoot && connect) projectRoot = await prepareMahProject(app.getPath('userData'), 'Choose the MAH project with your daily scout');
  const selectSchedule = connect ? async schedules => {
    if (!schedules.length) return '';
    const { response } = await dialog.showMessageBox(petWindow, {
      type: 'question', message: 'Choose the schedule that produces your daily opportunities',
      buttons: [...schedules.map(item => item.title), 'Cancel'], cancelId: schedules.length
    });
    return schedules[response]?.scheduled_task_id || '';
  } : undefined;
  const library = dailyScout.library(projectRoot);
  if (libraryOnly) return library;
  const setup = scoutSetup().current(projectRoot);
  const result = await dailyScout.refresh({ cli: petCreationCli(), projectRoot, selectSchedule,
    ...(!connect && setup ? { scheduleId: setup.scheduleId, initialTaskId: setup.initialTaskId, initialTaskSince: setup.initialTaskSince } : {}) });
  const collected = dailyScout.library(projectRoot);
  const leads = new Map();
  for (const lead of [...(result.opportunities || []), ...collected.opportunities]) {
    if (!leads.has(lead.id)) leads.set(lead.id, lead);
  }
  return { ...result, connected: result.connected || leads.size > 0, opportunities: [...leads.values()],
    fromLibrary: collected.opportunities.length > 0, managed: Boolean(setup?.configured) };
});
ipcMain.handle('mah:open-scout-source', async (_event, url) => {
  try { await shell.openExternal(publicUrl(url)); return { ok: true }; }
  catch { return { ok: false }; }
});

async function resolvePetCreationProject() {
  const saved = petCreation().current();
  if (saved?.projectRoot) return findMahProjectRoot(saved.projectRoot);
  try {
    const bound = await chooseMahProject(app.getPath('userData'));
    if (bound) return bound;
  } catch { /* First standalone launch has no binding yet. */ }
  try {
    const selected = JSON.parse(fs.readFileSync(path.join(app.getPath('appData'), 'MAH', 'current-project.json'), 'utf8'));
    const project = selected.rootDir && findMahProjectRoot(selected.rootDir);
    if (project) return project;
  } catch { /* Let the owner choose when MAH has no current project. */ }
  return prepareMahProject(app.getPath('userData'), 'Choose a MAH project for your pet');
}

let petCreationLaunch;
async function openPetCreation() {
  const installedPath = installedMahPath();
  const cli = petCreationCli();
  petCreation().prepare('');
  let task;
  if (cli) {
    const projectRoot = await resolvePetCreationProject();
    if (!projectRoot) return { opened: false, projectRequired: true };
    const saved = petCreation().current();
    // A saved submission is already a receipt. Navigation verifies the native task ID;
    // reopening it must not wait on another CLI read or submit any agent work.
    task = saved?.state === 'submitted' && saved.workflowVersion === 2
      ? { taskId: saved.taskId, jobId: saved.jobId, title: saved.title, state: saved.state }
      : await petCreation().submit(projectRoot, cli);
  }
  const launch = await launchMahOpportunity({}, {
    getApplicationInfoForProtocol: (url) => installedPath
      ? Promise.resolve({ path: installedPath }) : app.getApplicationInfoForProtocol(url),
    openApplication: (applicationPath) => openMahApplication(applicationPath, shell.openPath),
    openExternal: (url) => shell.openExternal(url, { activate: true })
  }, { desktopUrl: 'mah://account' });
  const navigation = launch.target === 'desktop' && task && installedPath
    ? await openMahTask({ applicationPath: installedPath, projectRoot: petCreation().current().projectRoot,
      taskId: task.taskId, title: task.title, packaged: app.isPackaged, resourcesPath: process.resourcesPath })
    : { taskOpened: false };
  console.info('MAH pet task navigation:', JSON.stringify(navigation));
  return { ...launch, task, ...navigation, cliUnavailable: Boolean(installedPath && !cli) };
}

ipcMain.handle('mah:open-pet-creator', async () => {
  if (petCreationLaunch) return petCreationLaunch;
  petCreationLaunch = openPetCreation();
  try { return await petCreationLaunch; } finally { petCreationLaunch = null; }
});

ipcMain.handle('mah:get-pet-creation-status', async () => {
  if (!petCreation().current()) return { state: 'none' };
  const cli = petCreationCli();
  if (!cli) return { state: 'needs-install' };
  try { return await petCreation().check(cli); }
  catch { return { state: 'unavailable' }; }
});

ipcMain.handle('mah:acknowledge-pet-creation', (_event, { jobId } = {}) => {
  return petCreation().acknowledge(jobId);
});

let opportunityProgressManager;
function opportunityProgress() {
  if (!opportunityProgressManager) opportunityProgressManager = createOpportunityProgress({ userDataPath: app.getPath('userData') });
  return opportunityProgressManager;
}
ipcMain.handle('mah:get-opportunity-progress', async (_event, { opportunityId, force = false } = {}) => {
  try { return await opportunityProgress().refresh({ cli: petCreationCli(), projectRoot: await scoutProject(), opportunityId, force }); }
  catch { return { tracked: true, state: 'unavailable', title: 'MAH progress is unavailable', instruction: 'Open MAH to inspect the latest state, or refresh later.', where: 'MAH' }; }
});
ipcMain.handle('mah:link-opportunity-progress', async (_event, { opportunityId, kind, id } = {}) => {
  try { return { ok: true, progress: await opportunityProgress().bind({ cli: petCreationCli(), projectRoot: await scoutProject(), opportunityId, kind, id }) }; }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle('mah:open-progress', async () => {
  const installed = installedMahPath();
  if (!installed) { await shell.openExternal('https://mah.bot/download'); return { ok: false, reason: 'needs_install' }; }
  try { await openMahApplication(installed, shell.openPath); return { ok: true }; }
  catch { return { ok: false }; }
});

async function handOffOpportunity(payload = {}) {
  const startedAt = Date.now();
  const userDataPath = app.getPath('userData');
  const installedPath = installedMahPath();
  const cli = installedPath && path.join(installedPath, 'Contents', 'Resources', 'bin', 'mah');
  let projectRoot = mahProjectRoot;

  if (cli && fs.existsSync(cli)) {
    try {
      projectRoot = await prepareMahProject(userDataPath);
    } catch {
      projectRoot = '';
    }
    if (!projectRoot) {
      saveMahOpportunity(payload, { userDataPath });
      return { opened: false, projectRequired: true };
    }
  }
  const saved = saveMahOpportunity(payload, { projectRoot, userDataPath });
  const launch = await launchMahOpportunity(payload, {
    getApplicationInfoForProtocol: async (url) => {
      if (installedPath) return { path: installedPath };
      return app.getApplicationInfoForProtocol(url);
    },
    openApplication: (applicationPath) => openMahApplication(applicationPath, shell.openPath),
    openExternal: (url) => shell.openExternal(url, { activate: true })
  }).catch(() => ({ opened: false }));
  if (launch.target !== 'desktop' || !installedPath || !projectRoot) return { ...launch, requirementPrepared: false, projectSaved: saved.projectSaved };
  const draft = saveRequirementDraft(payload, { userDataPath, projectRoot });
  const navigation = !app.isPackaged && process.platform === 'darwin' && !systemPreferences.isTrustedAccessibilityClient(false)
    ? { requirementPrepared: false, reason: 'accessibility_required' }
    : await openMahRequirement({ applicationPath: installedPath, projectRoot, ...draft,
      packaged: app.isPackaged, resourcesPath: process.resourcesPath });
  if (navigation.requirementPrepared) opportunityProgress().begin({ projectRoot, payload, startedAt });
  else if (!app.isPackaged) {
    const copied = copyRequirementDraft(draft, content => clipboard.writeText(content));
    opportunityProgress().begin({ projectRoot, payload, startedAt, manualPaste: true });
    return { ...launch, ...navigation, ...copied, projectSaved: saved.projectSaved };
  }
  return { ...launch, ...navigation, projectSaved: saved.projectSaved };
}

ipcMain.handle('mah:open-opportunity', async (_event, payload) => {
  if (opportunityHandoff) return { opened: false, handoffInProgress: true };
  opportunityHandoff = handOffOpportunity(payload);
  try {
    return await opportunityHandoff;
  } finally {
    opportunityHandoff = null;
  }
});

ipcMain.handle('mah:register-project-entry', async (_event, payload) => {
  return mahAdapter().registerProjectEntry(payload || {});
});

ipcMain.handle('mah:create-opportunity-routemap', async (_event, payload) => {
  return mahAdapter().createOpportunityRoutemap(payload || {});
});

ipcMain.handle('mah:get-project-snapshot', async (_event, projectId) => {
  return mahAdapter().getProjectSnapshot(projectId);
});

ipcMain.handle('mah:submit-checkpoint-decision', async (_event, payload) => {
  return mahAdapter().submitCheckpointDecision(payload || {});
});

ipcMain.handle('window:quit', () => {
  app.quit();
});
