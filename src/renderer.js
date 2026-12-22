const pet = document.getElementById('pet');
const petContext = pet.getContext('2d', { alpha: true, desynchronized: true });
const animationTiming = window.PET_ANIMATION_TIMING;
const stage = document.getElementById('stage');
const petWrap = document.getElementById('petWrap');
const scoutButterfly = document.getElementById('scoutButterfly');
const fallbackPet = document.getElementById('fallbackPet');
const leadCard = document.getElementById('leadCard');
const resultCard = document.getElementById('resultCard');
const petSetup = document.getElementById('petSetup');
const preferenceSetup = document.getElementById('preferenceSetup');
const roleChoices = document.getElementById('roleChoices');
const interestChoices = document.getElementById('interestChoices');
const savePreferences = document.getElementById('savePreferences');
const skipPreferences = document.getElementById('skipPreferences');
const backPreference = document.getElementById('backPreference');
const petPhotoInput = document.getElementById('petPhotoInput');
const petPhotoPreview = document.getElementById('petPhotoPreview');
const photoPrompt = document.getElementById('photoPrompt');
const petNameInput = document.getElementById('petNameInput');
const assetNote = document.getElementById('assetNote');
const identityPreview = document.getElementById('identityPreview');
const identityPreviewImage = document.getElementById('identityPreviewImage');
const approveIdentity = document.getElementById('approveIdentity');
const retryIdentity = document.getElementById('retryIdentity');
const identityFeedback = document.getElementById('identityFeedback');
const identityFeedbackChoices = document.getElementById('identityFeedbackChoices');
const identityFeedbackNote = document.getElementById('identityFeedbackNote');
const submitIdentityFeedback = document.getElementById('submitIdentityFeedback');
const cancelIdentityFeedback = document.getElementById('cancelIdentityFeedback');
const actionProgress = document.getElementById('actionProgress');
const actionProgressLabel = document.getElementById('actionProgressLabel');
const actionProgressFill = document.getElementById('actionProgressFill');
const actionProgressHint = document.getElementById('actionProgressHint');
const codexHandoff = document.getElementById('codexHandoff');
const codexHandoffText = document.getElementById('codexHandoffText');
const openCodexHandoff = document.getElementById('openCodexHandoff');
const refreshCodexHandoff = document.getElementById('refreshCodexHandoff');
const copyCodexInstruction = document.getElementById('copyCodexInstruction');
const generatePet = document.getElementById('generatePet');
const spriteSheetInput = document.getElementById('spriteSheetInput');
const spritePreview = document.getElementById('spritePreview');
const startScouting = document.getElementById('startScouting');
const createPet = document.getElementById('createPet');
const closeCard = document.getElementById('closeCard');
const scoutNow = document.getElementById('scoutNow');
const pin = document.getElementById('pin');
const resetPet = document.getElementById('resetPet');
const resetPetLead = document.getElementById('resetPetLead');
const petChoice = document.getElementById('petChoice');
const createPetInMah = document.getElementById('createPetInMah');
const keepCurrentPet = document.getElementById('keepCurrentPet');
const petCreationStatus = document.getElementById('petCreationStatus');
let petChoiceReturnView = 'pet';
const minimize = document.getElementById('minimize');
const quit = document.getElementById('quit');
const approveLead = document.getElementById('approveLead');
const skipLead = document.getElementById('skipLead');
const skipFeedback = document.getElementById('skipFeedback');
const feedbackChoices = document.getElementById('feedbackChoices');
const skipWithoutFeedback = document.getElementById('skipWithoutFeedback');
const reviewPlan = document.getElementById('reviewPlan');
const showResult = document.getElementById('showResult');
const closeResult = document.getElementById('closeResult');
const backToLead = document.getElementById('backToLead');
const briefPanel = document.getElementById('briefPanel');
const closeBrief = document.getElementById('closeBrief');

const bridge = window.teiguoWindow || {
  moveBy: () => Promise.resolve(),
  setAlwaysOnTop: (enabled) => Promise.resolve(Boolean(enabled)),
  setMode: () => Promise.resolve(),
  minimize: () => Promise.resolve(),
  getCursorPosition: () => Promise.resolve(null),
  discardPetGeneration: () => Promise.resolve({ ok: false, error: 'Codex integration is unavailable.' }),
  prepareCodexHandoff: () => Promise.resolve({ ok: false, error: 'Codex handoff is unavailable.' }),
  getCodexHandoffStatus: () => Promise.resolve({ ok: false, error: 'Codex handoff is unavailable.' }),
  advanceCodexHandoff: () => Promise.resolve({ ok: false, error: 'Codex handoff is unavailable.' }),
  openCodexHandoffFolder: () => Promise.resolve({ ok: false, error: 'Codex handoff is unavailable.' }),
  copyCodexInstruction: () => Promise.resolve({ ok: false, error: 'Codex handoff is unavailable.' }),
  getOpportunityProgress: () => Promise.resolve({ tracked: false, state: 'not_started' }),
  linkOpportunityProgress: () => Promise.resolve({ ok: false }),
  openMahProgress: () => Promise.resolve({ ok: false }),
  getMahScoutSetup: () => Promise.resolve(null),
  startMahScout: () => Promise.resolve({ ok: false, message: 'Open the desktop app with MAH to start scouting.' }),
  toggleMahScout: () => Promise.resolve({ ok: false }),
  getMahScoutResults: () => Promise.resolve({ state: 'unconfigured', connected: false, opportunities: [] }),
  openScoutSource: () => Promise.resolve({ ok: false }),
  getMahStatus: () => Promise.resolve({ connected: false, mode: 'preview', label: 'MAH preview adapter' }),
  openMahOpportunity: () => Promise.resolve({ opened: false, target: 'unconfigured' }),
  openMahPetCreator: () => Promise.resolve({ opened: false }),
  getMahPetCreationStatus: () => Promise.resolve({ state: 'none' }),
  acknowledgeMahPetCreation: () => Promise.resolve({ ok: false }),
  registerMahProjectEntry: () => Promise.resolve({ id: 'preview-entry:opportunity-pet', isLive: false }),
  createOpportunityRoutemap: () => Promise.reject(new Error('MAH integration is unavailable.')),
  getMahProjectSnapshot: () => Promise.reject(new Error('MAH integration is unavailable.')),
  submitMahCheckpointDecision: () => Promise.reject(new Error('MAH integration is unavailable.')),
  quit: () => window.close()
};

const preferenceApi = window.SCOUT_PREFERENCE_API;
let sourceOpportunities = window.OPPORTUNITIES || [];
let dailyScoutResult = null;
let dailyScoutBusy = null;
let dailyScoutRefreshedAt = 0;
let opportunityProgressResult = null;
const opportunityProgressRequests = new Map();
const requirementHandoffFailures = new Map();
const SCOUT_PREFERENCES_KEY = 'opportunityPet.scoutPreferences';
const SCOUT_FEEDBACK_KEY = 'opportunityPet.scoutFeedback';
const PENDING_MAH_KEY = 'opportunityPet.pendingMahOpportunity';
function pendingMahOpportunity() {
  try { return JSON.parse(localStorage.getItem(PENDING_MAH_KEY)); } catch { return null; }
}
let scoutPreferences = loadScoutPreferences();
let scoutSetupReady = false;
let startingScout = false;
let scoutFeedback = loadScoutFeedback();
let pendingRole = scoutPreferences?.role || '';
let pendingInterests = new Set(scoutPreferences?.interests || []);
let opportunities = preferenceApi.rankOpportunities(sourceOpportunities, scoutPreferences || {}, scoutFeedback);
const defaultActions = {
  // Keep the resting camera angle consistent with the side-view scout walk.
  idle: ['../assets/teiguo/settle/settle_003.png'],
  walk: [
    '../assets/teiguo/walk-v2/walk_001.png',
    '../assets/teiguo/walk-v2/walk_002.png',
    '../assets/teiguo/walk-v2/walk_003.png',
    '../assets/teiguo/walk-v2/walk_004.png',
    '../assets/teiguo/walk-v2/walk_005.png',
    '../assets/teiguo/walk-v2/walk_006.png',
    '../assets/teiguo/walk-v2/walk_007.png',
    '../assets/teiguo/walk-v2/walk_008.png'
  ],
  settle: [
    '../assets/teiguo/walk-v2/walk_008.png',
    '../assets/teiguo/settle/settle_002.png',
    '../assets/teiguo/settle/settle_003.png'
  ],
  // The approved seated gaze set: each frame changes only Iron's attention,
  // so pointer tracking never rotates or crops the pet layer.
  gaze: [
    '../assets/animations/gaze-up-left-v1.png',
    '../assets/animations/gaze-intermediate-v1/frame-00.png',
    '../assets/animations/gaze-up-v1.png',
    '../assets/animations/gaze-intermediate-v1/frame-01.png',
    '../assets/animations/gaze-up-right-v1.png',
    '../assets/animations/gaze-intermediate-v1/frame-02.png',
    '../assets/animations/gaze-right-v1.png',
    '../assets/animations/gaze-intermediate-v1/frame-03.png',
    '../assets/animations/gaze-down-right-v2.png',
    '../assets/animations/gaze-intermediate-v1/frame-04.png',
    '../assets/animations/gaze-down-v2.png',
    '../assets/animations/gaze-intermediate-v1/frame-05.png',
    '../assets/animations/gaze-down-left-v2.png',
    '../assets/animations/gaze-intermediate-v1/frame-06.png',
    '../assets/animations/gaze-left-v2.png',
    '../assets/animations/gaze-intermediate-v1/frame-07.png'
  ],
  sleep: ['../assets/teiguo/sleep/side-curl.png'],
  happy: ['../assets/teiguo/happy/happy_001.png', '../assets/teiguo/happy/happy_002.png', '../assets/teiguo/happy/happy_003.png', '../assets/teiguo/happy/happy_004.png'],
  chase: ['../assets/teiguo/chase/chase_001.png', '../assets/teiguo/chase/chase_002.png', '../assets/teiguo/chase/chase_003.png', '../assets/teiguo/chase/chase_004.png'],
  catch: ['../assets/teiguo/catch/catch_001.png', '../assets/teiguo/catch/catch_002.png', '../assets/teiguo/catch/catch_003.png', '../assets/teiguo/catch/catch_004.png', '../assets/teiguo/catch/catch_005.png'],
  yawn: ['../assets/teiguo/yawn/yawn_001.png', '../assets/teiguo/yawn/yawn_002.png', '../assets/teiguo/yawn/yawn_003.png', '../assets/teiguo/yawn/yawn_004.png']
};
const ACTION_PACK_POLICY_VERSION = 6;
const DEFAULT_IRON_ASSET_VERSION = 2;

function defaultIronProfile(name = 'Iron') {
  return {
    name: name && name !== 'Your pet' ? name : 'Iron',
    photoDataUrl: '',
    assetMode: 'generated',
    sourcePhotoCount: 0,
    generatedFrom: 'default-iron',
    defaultAssetVersion: DEFAULT_IRON_ASSET_VERSION,
    createdAt: new Date().toISOString()
  };
}

function withActionFallbacks(imported) {
  if (!imported) return defaultActions;
  const samePetIdle = imported.idle?.length
    ? imported.idle
    : imported.walk?.length
      ? [imported.walk[0]]
      : imported.sleep?.length
        ? [imported.sleep[0]]
        : null;
  if (!samePetIdle) return defaultActions;
  return {
    idle: samePetIdle,
    walk: imported.walk || samePetIdle,
    settle: imported.settle || samePetIdle,
    gaze: imported.gaze || samePetIdle,
    sleep: imported.sleep || samePetIdle,
    happy: imported.happy || samePetIdle,
    chase: imported.chase || imported.walk || samePetIdle,
    catch: imported.catch || imported.happy || samePetIdle,
    yawn: imported.yawn || samePetIdle
  };
}

let currentAction = 'idle';
let frameIndex = 0;
let animationFrameRequest = null;
let animationState = { running: false, loop: false, frameDuration: 260, startedAt: null, onComplete: null, onCancel: null };
const PET_RENDER_BOTTOM_PADDING = 24;
const IRON_TARGET_VISUAL_MASS = 270;
const IRON_TARGET_SILHOUETTE_DIAGONAL = 535;
const IRON_ACTION_SCALE_CORRECTIONS = Object.freeze({ sleep: 0.78 });
// Keep active motions above the stutter threshold while leaving quiet states gentle.
const actionFrameDurations = Object.freeze({
  walk: 130,
  settle: 260,
  sleep: 300,
  chase: 100,
  yawn: 150
});
let renderedActionFrames = {};
let renderedActionFrameMetrics = {};
let actionPackLoadToken = 0;
let settleTimer = null;
let scoutingTimer = null;
let ambientTimer = null;
let currentLeadIndex = -1;
let currentLead = null;
let pinned = false;
let dragging = null;
let lastCursor = null;
let manualModeUntil = 0;
let petProfile = loadPetProfile();
// Iron is the built-in sample: never let an old imported sheet override its shipped actions.
let actions = petProfile?.generatedFrom === 'default-iron'
  ? defaultActions
  : withActionFallbacks(loadImportedActions());
let actionMetadata = petProfile?.generatedFrom === 'default-iron' ? {} : loadImportedActionMetadata();
let selectedPhotoDataUrls = [];
let photoValidationIssue = '';
let importedSpriteSheet = localStorage.getItem('opportunityPet.spriteSheet') || '';
let petMotionTimer = null;
let isScouting = false;
let scoutingRunToken = 0;
let generationBusy = false;
const PENDING_GENERATION_KEY = 'opportunityPet.pendingGenerationJobId';
let pendingGenerationJobId = localStorage.getItem(PENDING_GENERATION_KEY) || '';
let codexHandoffTimer = null;
let mahPetCreationTimer = null;
let mahPetCreationBusy = false;
const identityFeedbackOptions = ['Face / proportions', 'Coat / markings', 'Body shape', 'Pose / size', 'Illustration style'];
let selectedIdentityFeedback = new Set();
let preferenceCueTimer = null;
let lastButterflyPoint = null;
let preferenceButterflyTarget = null;
let preferenceButterflyFrame = null;
let preferenceGazeFrame = 6;
let mahStatus = null;
let currentMahSnapshot = null;
let workflowPollingTimer = null;
let workflowRestoreToken = 0;
const PROJECT_INDEX_KEY = 'opportunityPet.mahProjectIndex';

pin.style.opacity = '0.48';

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function canBeginScouting() {
  return preferenceApi.canBeginScouting({
    hasPet: Boolean(petProfile),
    hasPreferences: Boolean(scoutPreferences),
    setupVisible: petSetup.classList.contains('visible'),
    preferencesVisible: preferenceSetup.classList.contains('visible')
  });
}

function cancelAutonomousPetActivity() {
  scoutingRunToken += 1;
  isScouting = false;
  manualModeUntil = 0;
  clearTimeout(scoutingTimer);
  clearTimeout(ambientTimer);
  clearTimeout(settleTimer);
  setPetMotion('');
}

function updateGeneratePetButton() {
  if (generationBusy) {
    generatePet.disabled = true;
    generatePet.textContent = 'Generating with Codex...';
    return;
  }
  if (selectedPhotoDataUrls.length < 3) {
    const needed = 3 - selectedPhotoDataUrls.length;
    generatePet.disabled = true;
    generatePet.textContent = selectedPhotoDataUrls.length
      ? `Add ${needed} more photo${needed > 1 ? 's' : ''}`
      : 'Add 3-5 photos first';
    return;
  }
  if (photoValidationIssue) {
    generatePet.disabled = true;
    generatePet.textContent = 'Replace unusable photos';
    return;
  }
  generatePet.disabled = false;
  generatePet.textContent = 'Prepare in Codex';
}

function setPetMotion(motion, duration = 0) {
  clearTimeout(petMotionTimer);
  petWrap.classList.remove('pacing', 'found', 'chasing', 'resting', 'settling', 'pouncing');
  if (motion) petWrap.classList.add(motion);
  if (motion && duration > 0) {
    petMotionTimer = setTimeout(() => {
      petWrap.classList.remove(motion);
      if (motion === 'chasing') petWrap.classList.add('found');
    }, duration);
  }
}

function settleToIdle(onComplete) {
  clearTimeout(settleTimer);
  setPetMotion('');
  playActionOnce('settle', undefined, 'idle', onComplete, false, onComplete);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function renderPreferenceButterfly(timestamp) {
  if (!preferenceButterflyTarget || !scoutButterfly.classList.contains('visible')) {
    preferenceButterflyFrame = null;
    return;
  }
  if (!lastButterflyPoint) lastButterflyPoint = { ...preferenceButterflyTarget };
  lastButterflyPoint.x += (preferenceButterflyTarget.x - lastButterflyPoint.x) * 0.24;
  lastButterflyPoint.y += (preferenceButterflyTarget.y - lastButterflyPoint.y) * 0.24;
  scoutButterfly.style.setProperty('--butterfly-x', `${(lastButterflyPoint.x - 13).toFixed(2)}px`);
  scoutButterfly.style.setProperty('--butterfly-y', `${(lastButterflyPoint.y - 11).toFixed(2)}px`);
  scoutButterfly.style.setProperty('--flutter-x', `${(Math.sin(timestamp / 360) * 4).toFixed(2)}px`);
  scoutButterfly.style.setProperty('--flutter-y', `${(Math.cos(timestamp / 420) * 5).toFixed(2)}px`);
  updatePreferenceGaze(lastButterflyPoint);
  preferenceButterflyFrame = requestAnimationFrame(renderPreferenceButterfly);
}

function setPreferenceButterflyPoint(x, y, immediate = false) {
  const stageRect = stage.getBoundingClientRect();
  const targetX = clamp(x - stageRect.left, 18, Math.max(18, stageRect.width - 32));
  const targetY = clamp(y - stageRect.top, 60, Math.max(60, stageRect.height - 28));
  preferenceButterflyTarget = { x: targetX, y: targetY };
  if (immediate || !lastButterflyPoint) lastButterflyPoint = { ...preferenceButterflyTarget };
  if (preferenceButterflyFrame === null) preferenceButterflyFrame = requestAnimationFrame(renderPreferenceButterfly);
}

function placeDefaultPreferenceButterfly() {
  const stageRect = stage.getBoundingClientRect();
  const petRect = petWrap.getBoundingClientRect();
  setPreferenceButterflyPoint(
    petRect.left + petRect.width * 0.76,
    Math.min(stageRect.bottom - 160, petRect.top + petRect.height * 0.18),
    true
  );
}

function hidePreferenceButterfly() {
  clearTimeout(preferenceCueTimer);
  if (preferenceButterflyFrame !== null) cancelAnimationFrame(preferenceButterflyFrame);
  preferenceCueTimer = null;
  preferenceButterflyFrame = null;
  preferenceButterflyTarget = null;
  lastButterflyPoint = null;
  scoutButterfly.classList.remove('visible');
  drawCurrentFrame();
}

function startPreferenceButterflyCue() {
  hidePreferenceButterfly();
  if (document.body.dataset.view !== 'preferences' || preferenceSetup.dataset.step !== 'role') return;
  setPreferenceGazeFrame(6);
  scoutButterfly.classList.add('visible');
  placeDefaultPreferenceButterfly();
}

function setPreferenceGazeFrame(index) {
  cancelCurrentAnimation();
  currentAction = 'gaze';
  const frameCount = Math.max(1, renderedActionFrames.gaze?.length || actions.gaze.length);
  frameIndex = ((index % frameCount) + frameCount) % frameCount;
  drawCurrentFrame();
  setVisualClass('gaze', false);
}

function updatePreferenceGaze(point) {
  if (!point) return;
  const petRect = petWrap.getBoundingClientRect();
  const x = clamp((point.x - (petRect.left + petRect.width / 2)) / Math.max(1, petRect.width), -1, 1);
  const y = clamp((point.y - (petRect.top + petRect.height / 2)) / Math.max(1, petRect.height), -1, 1);
  const frameCount = Math.max(1, renderedActionFrames.gaze?.length || actions.gaze.length);
  const rightFrame = Math.round(frameCount * 3 / 8);
  const framePosition = ((Math.atan2(y, x) / (Math.PI * 2 / frameCount) + rightFrame) % frameCount + frameCount) % frameCount;
  const nextFrame = Math.round(framePosition) % frameCount;
  if (nextFrame === preferenceGazeFrame) return;
  preferenceGazeFrame = nextFrame;
  setPreferenceGazeFrame(preferenceGazeFrame);
}

function followPreferenceButterfly(event) {
  if (
    document.body.dataset.view !== 'preferences' ||
    preferenceSetup.dataset.step !== 'role' ||
    !scoutButterfly.classList.contains('visible')
  ) {
    return;
  }
  setPreferenceButterflyPoint(event.clientX, event.clientY);
}

function setVisualClass(action, moving = false) {
  pet.className = petProfile && petProfile.photoDataUrl && petProfile.assetMode !== 'generated' ? 'photo-pet' : '';
  fallbackPet.className = fallbackPet.className.replace(/\b(bob|happy|scouting)\b/g, '').trim();
  const target = renderedActionFrames[action]?.length ? pet : fallbackPet;
  if (moving && action === 'walk' && !petWrap.classList.contains('pacing')) target.classList.add('bob');
  if (action === 'happy') target.classList.add('happy');
  if (action === 'walk' && leadCard.classList.contains('visible')) target.classList.add('scouting');
}

function loadCanvasFrame(source) {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.addEventListener('load', () => {
      if (image.decode) image.decode().then(() => resolve(image), () => resolve(null));
      else resolve(image);
    }, { once: true });
    image.addEventListener('error', () => resolve(null), { once: true });
    image.src = source;
  });
}

async function preloadActionFrames(nextActions, profile = petProfile, requireComplete = false) {
  const token = ++actionPackLoadToken;
  const entries = await Promise.all(Object.entries(nextActions).map(async ([action, sources]) => {
    const frames = await Promise.all((sources || []).map(loadCanvasFrame));
    if (requireComplete && (!frames.length || frames.some(frame => !frame))) throw new Error('Some pet frames could not be loaded.');
    return [action, frames.filter(Boolean)];
  }));
  if (token !== actionPackLoadToken) return false;
  renderedActionFrames = Object.fromEntries(entries);
  renderedActionFrameMetrics = profile?.generatedFrom === 'default-iron'
    ? Object.fromEntries(entries.map(([action, frames]) => [action, frames.map((frame) => measureIronFrame(frame, action))]))
    : {};
  drawCurrentFrame();
  return true;
}

function measureIronFrame(image, action) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let area = 0;
  let centerSum = 0;
  let left = canvas.width;
  let top = canvas.height;
  let right = -1;
  let bottom = 0;
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (pixels[(y * canvas.width + x) * 4 + 3] <= 32) continue;
      area += 1;
      centerSum += x;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  const baseScale = Math.min(pet.width / image.naturalWidth, (pet.height - PET_RENDER_BOTTOM_PADDING) / image.naturalHeight);
  const massScale = animationTiming.calibratedFrameScale(Math.sqrt(area) * baseScale, IRON_TARGET_VISUAL_MASS);
  const diagonal = Math.hypot((right - left + 1) * baseScale * massScale, (bottom - top + 1) * baseScale * massScale);
  return {
    scale: baseScale * massScale * animationTiming.calibratedFrameScale(diagonal, IRON_TARGET_SILHOUETTE_DIAGONAL) * (IRON_ACTION_SCALE_CORRECTIONS[action] || 1),
    centerX: area ? centerSum / area : image.naturalWidth / 2,
    bottom
  };
}

function drawCanvasFrame(image, metric) {
  const scale = metric?.scale || Math.min(pet.width / image.naturalWidth, (pet.height - PET_RENDER_BOTTOM_PADDING) / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  petContext.imageSmoothingEnabled = true;
  petContext.imageSmoothingQuality = 'high';
  const x = metric ? pet.width / 2 - metric.centerX * scale : (pet.width - width) / 2;
  const y = metric ? pet.height - PET_RENDER_BOTTOM_PADDING / 2 - metric.bottom * scale : pet.height - height - PET_RENDER_BOTTOM_PADDING / 2;
  petContext.drawImage(image, x, y, width, height);
}

function showCanvasPet() {
  pet.style.display = '';
  fallbackPet.classList.remove('visible');
}

function drawCurrentFrame() {
  const frames = renderedActionFrames[currentAction] || [];
  const image = frames[frameIndex % Math.max(1, frames.length)];
  petContext.clearRect(0, 0, pet.width, pet.height);
  if (!image) {
    pet.style.display = 'none';
    fallbackPet.classList.add('visible');
    return;
  }
  drawCanvasFrame(image, renderedActionFrameMetrics[currentAction]?.[frameIndex % Math.max(1, frames.length)]);
  showCanvasPet();
}

function isAnimationRunning() {
  return animationState.running;
}

function requestNextAnimationFrame() {
  if (animationFrameRequest === null) animationFrameRequest = requestAnimationFrame(runAnimationFrame);
}

function cancelCurrentAnimation() {
  if (animationFrameRequest !== null) cancelAnimationFrame(animationFrameRequest);
  animationFrameRequest = null;
  const onCancel = animationState.onCancel;
  animationState = { running: false, loop: false, frameDuration: 260, startedAt: null, onComplete: null, onCancel: null };
  if (onCancel) onCancel();
}

function runAnimationFrame(timestamp) {
  animationFrameRequest = null;
  if (!animationState.running) return;
  if (animationState.startedAt === null) animationState.startedAt = timestamp;

  const frameCount = Math.max(1, (actions[currentAction] || []).length);
  let elapsed = timestamp - animationState.startedAt;
  const duration = animationTiming.actionDuration(animationState.frameDuration, frameCount);
  // A delayed refresh must hold the current pose, not skip unseen motion beats.
  const nextBeat = (frameIndex + 1) * Math.max(1, animationState.frameDuration);
  if (elapsed > nextBeat) {
    animationState.startedAt += elapsed - nextBeat;
    elapsed = nextBeat;
  }
  if (!animationState.loop && elapsed >= duration) {
    const onComplete = animationState.onComplete;
    const nextAction = animationState.nextAction || 'idle';
    animationState.onCancel = null;
    if (animationState.holdLast) stopAnimationOnFrame(currentAction, frameCount - 1);
    else stopAnimationOnFirstFrame(nextAction);
    if (onComplete) onComplete();
    return;
  }

  let nextFrameIndex = animationTiming.frameIndexAtElapsed(
    elapsed,
    animationState.frameDuration,
    frameCount,
    animationState.loop
  );
  // Fractional frame durations (e.g. 1000/6) must not stick just below a beat.
  if (elapsed >= nextBeat && nextFrameIndex === frameIndex) nextFrameIndex = (frameIndex + 1) % frameCount;
  if (nextFrameIndex !== frameIndex) {
    frameIndex = nextFrameIndex;
    if (animationState.loop && elapsed >= duration) animationState.startedAt += duration;
    drawCurrentFrame();
  }
  requestNextAnimationFrame();
}

function loadImportedActions() {
  try {
    return JSON.parse(localStorage.getItem('opportunityPet.importedActions')) || null;
  } catch {
    return null;
  }
}

function loadImportedActionMetadata() {
  try {
    return JSON.parse(localStorage.getItem('opportunityPet.actionMetadata')) || {};
  } catch {
    return {};
  }
}

function frameDurationFor(action, fallback) {
  const fps = Number(actionMetadata[action]?.fps);
  return fps >= 1 && fps <= 30 ? 1000 / fps : actionFrameDurations[action] || fallback;
}

function startAnimation(action, speed, moving = false) {
  // Legacy/sample stills stay quiet; validated packs declare a real idle loop.
  if (action === 'idle' && actionMetadata.idle?.loop !== true) {
    stopAnimationOnFirstFrame('idle');
    return;
  }
  cancelCurrentAnimation();
  currentAction = action;
  frameIndex = 0;
  animationState = {
    running: true,
    loop: actionMetadata[action]?.loop !== false,
    frameDuration: speed ?? frameDurationFor(action, 220),
    startedAt: null,
    onComplete: null,
    onCancel: null
  };
  drawCurrentFrame();
  setVisualClass(action, moving);
  requestNextAnimationFrame();
}

function playActionOnce(action, speed, nextAction = 'idle', onComplete, holdLast = false, onCancel = null) {
  const frames = actions[action];
  if (!frames || !frames.length) {
    stopAnimationOnFirstFrame(nextAction);
    if (onComplete) onComplete();
    return;
  }

  cancelCurrentAnimation();
  currentAction = action;
  frameIndex = 0;
  animationState = {
    running: true,
    loop: false,
    frameDuration: speed ?? frameDurationFor(action, 180),
    startedAt: null,
    nextAction,
    onComplete,
    onCancel,
    holdLast
  };
  drawCurrentFrame();
  setVisualClass(action, true);
  requestNextAnimationFrame();
}

function stopAnimationOnFirstFrame(action = 'idle') {
  if (action === 'idle' && actionMetadata.idle?.loop === true) {
    startAnimation('idle');
    return;
  }
  stopAnimationOnFrame(action, 0);
}

function stopAnimationOnFrame(action, index) {
  cancelCurrentAnimation();
  currentAction = action;
  const frameCount = Math.max(1, (actions[action] || []).length);
  frameIndex = Math.min(Math.max(0, index), frameCount - 1);
  drawCurrentFrame();
  setVisualClass(action, false);
}

function animateWhileCursorMoves() {
  // Cursor movement must never interrupt a guided scout sequence or the lead card.
  if (document.body.dataset.view !== 'pet' || Date.now() < manualModeUntil || isScouting) return;
  clearTimeout(ambientTimer);
  petWrap.classList.remove('settling');
  if (currentAction !== 'walk' || !isAnimationRunning()) startAnimation('walk', undefined, true);
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    if (Date.now() >= manualModeUntil) {
      settleToIdle(scheduleAmbient);
    }
  }, 850);
}

function setLeadText(lead) {
  const petName = petProfile?.name || 'Your pet';
  leadCard.dataset.emptyScout = 'false';
  document.getElementById('leadNotice').textContent = lead.provenance ? 'I picked an opportunity for you.' : 'An example idea to explore.';
  document.getElementById('leadSource').hidden = !lead.provenance;
  document.getElementById('leadSourceStatus').textContent = '';
  showResult.hidden = Boolean(lead.provenance);
  document.getElementById('cardEyebrow').textContent = lead.provenance ? 'FROM YOUR OPPORTUNITY LIBRARY' : `${petName.toUpperCase()} · EXAMPLE IDEA`;
  document.getElementById('leadTitle').textContent = lead.title;
  document.getElementById('leadMatch').textContent = lead.provenance
    ? `Checked ${new Date(lead.provenance.checkedAt).toLocaleString()} · ${lead.provenance.status}`
    : preferenceApi.explainOpportunityFit(lead, scoutPreferences || { skipped: true });
  document.getElementById('leadSummary').textContent = lead.summary;
  document.getElementById('leadType').textContent = lead.type;
  document.getElementById('leadFirstStep').textContent = lead.v1;
  document.getElementById('leadDetails').open = false;
  document.getElementById('leadEvidence').textContent = lead.evidence;
  document.getElementById('leadRisk').textContent = lead.risk;
  document.getElementById('briefOpportunity').textContent = `${lead.title} (${lead.type}): ${lead.summary}`;
  document.getElementById('briefV1').textContent = 'Waiting for the opportunity to be accepted.';
  document.getElementById('briefQuestions').innerHTML = '';
  if (!lead.provenance) setResultText(lead.result);
}

function setResultText(result = {}) {
  const isIllustrative = result.isIllustrative !== false;
  document.getElementById('resultProvenance').textContent = isIllustrative ? 'ILLUSTRATIVE TARGET' : 'LIVE CONNECTED RESULT';
  document.getElementById('resultProvenance').classList.toggle('live', !isIllustrative);
  document.getElementById('resultTitle').textContent = result.title || 'Pilot result';
  document.getElementById('resultSubtitle').textContent = result.subtitle || '';
  document.getElementById('resultRevenue').textContent = result.revenue || '$0';
  document.getElementById('resultCustomer').textContent = result.customer || 'Sample customer';
  document.getElementById('resultNote').textContent = result.note || '';
  document.getElementById('resultStats').innerHTML = (result.stats || []).map(([label, value]) => `
    <article>
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `).join('');
  document.getElementById('resultLedger').innerHTML = (result.ledger || []).map(([time, label, amount]) => `
    <div>
      <span>${time}</span>
      <strong>${label}</strong>
      <em>${amount}</em>
    </div>
  `).join('');
}

function loadPetProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem('opportunityPet.profile')) || null;
    if (!profile) {
      const sample = defaultIronProfile();
      localStorage.setItem('opportunityPet.profile', JSON.stringify(sample));
      return sample;
    }
    const staleGeneratedPack = profile &&
      ['codex-action-pack', 'mah-action-pack'].includes(profile.generatedFrom) &&
      profile.actionPackPolicyVersion !== ACTION_PACK_POLICY_VERSION;
    const staleIronSample = profile &&
      profile.generatedFrom === 'default-iron' &&
      profile.defaultAssetVersion !== DEFAULT_IRON_ASSET_VERSION;
    const stalePhotoProfile = profile && profile.photoDataUrl;
    if (stalePhotoProfile) {
      const migratedProfile = defaultIronProfile(profile.name);
      localStorage.setItem('opportunityPet.profile', JSON.stringify(migratedProfile));
      localStorage.removeItem('opportunityPet.spriteSheet');
      localStorage.removeItem('opportunityPet.importedActions');
      localStorage.removeItem('opportunityPet.actionMetadata');
      return migratedProfile;
    }
    if (staleGeneratedPack || staleIronSample) {
      localStorage.removeItem('opportunityPet.profile');
      localStorage.removeItem('opportunityPet.importedActions');
      localStorage.removeItem('opportunityPet.actionMetadata');
      const sample = defaultIronProfile();
      localStorage.setItem('opportunityPet.profile', JSON.stringify(sample));
      return sample;
    }
    return profile;
  } catch {
    return defaultIronProfile();
  }
}

function savePetProfile(profile) {
  localStorage.setItem('opportunityPet.profile', JSON.stringify(profile));
  petProfile = profile;
}

function loadScoutPreferences() {
  try {
    const preferences = JSON.parse(localStorage.getItem(SCOUT_PREFERENCES_KEY)) || null;
    return preferences?.version === preferenceApi.SCOUT_PREFERENCES.version ? preferences : null;
  } catch {
    return null;
  }
}

function loadScoutFeedback() {
  try {
    const feedback = JSON.parse(localStorage.getItem(SCOUT_FEEDBACK_KEY));
    return Array.isArray(feedback) ? feedback : [];
  } catch {
    return [];
  }
}

function hideSkipFeedback() {
  skipFeedback.parentElement.classList.remove('feedback-open');
}

function showSkipFeedback() {
  skipFeedback.parentElement.classList.add('feedback-open');
}

function recordLeadFeedback(reason) {
  if (!currentLead) return;
  scoutFeedback.push({
    opportunityId: currentLead.id,
    reason,
    roles: currentLead.roles || [],
    interests: currentLead.interests || [],
    effortLevel: currentLead.effortLevel || 2,
    riskLevel: currentLead.riskLevel || 2,
    createdAt: new Date().toISOString()
  });
  scoutFeedback = scoutFeedback.slice(-50);
  localStorage.setItem(SCOUT_FEEDBACK_KEY, JSON.stringify(scoutFeedback));
  opportunities = preferenceApi.rankOpportunities(sourceOpportunities, scoutPreferences || {}, scoutFeedback);
  currentLeadIndex = opportunities.findIndex((opportunity) => opportunity.id === currentLead.id);
}

function renderFeedbackChoices() {
  feedbackChoices.replaceChildren();
  preferenceApi.SCOUT_PREFERENCES.feedbackReasons.forEach((reason) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'feedback-reason';
    button.dataset.feedbackReason = reason.id;
    button.textContent = reason.label;
    button.addEventListener('click', async () => {
      recordLeadFeedback(reason.id);
      await skipCurrentLead();
    });
    feedbackChoices.appendChild(button);
  });
}

function hidePreferencePanel() {
  hidePreferenceButterfly();
  preferenceSetup.classList.remove('visible');
  preferenceSetup.setAttribute('aria-hidden', 'true');
  preferenceSetup.inert = true;
}

function updatePreferenceActions() {
  const ready = Boolean(pendingRole && pendingInterests.size);
  savePreferences.disabled = !ready;
  if (preferenceSetup.dataset.step === 'role') {
    document.getElementById('preferenceHint').textContent = 'Choose one to continue.';
    return;
  }
  document.getElementById('preferenceHint').textContent = ready
    ? 'That is enough. I can learn the rest from what you choose.'
    : 'Choose at least one. You can change this later.';
}

function setPreferenceStep(step) {
  preferenceSetup.dataset.step = step;
  const isRole = step === 'role';
  const petName = (petProfile?.name || 'YOUR PET').toUpperCase();
  document.getElementById('preferenceEyebrow').textContent = `${petName} · ${isRole ? '1' : '2'} OF 2`;
  document.getElementById('preferenceTitle').textContent = isRole ? 'What are you good at?' : 'What should I look for?';
  document.getElementById('preferenceSummary').textContent = isRole
    ? 'Pick the role that feels closest. I will learn the details later.'
    : 'Choose one or more. I will bring the promising ones back to you.';
  updatePreferenceActions();
}

function renderPreferenceChoices() {
  roleChoices.replaceChildren();
  interestChoices.replaceChildren();

  preferenceApi.SCOUT_PREFERENCES.roles.forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-chip';
    button.dataset.roleId = option.id;
    button.textContent = option.label;
    button.setAttribute('aria-pressed', String(pendingRole === option.id));
    button.addEventListener('click', () => {
      pendingRole = option.id;
      roleChoices.querySelectorAll('.choice-chip').forEach((chip) => {
        chip.setAttribute('aria-pressed', String(chip === button));
      });
      clearTimeout(preferenceCueTimer);
      preferenceCueTimer = null;
      setPreferenceStep('interests');
      hidePreferenceButterfly();
      stopAnimationOnFirstFrame('idle');
    });
    roleChoices.appendChild(button);
  });

  preferenceApi.SCOUT_PREFERENCES.interests.forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-chip';
    button.dataset.interestId = option.id;
    button.textContent = option.label;
    button.setAttribute('aria-pressed', String(pendingInterests.has(option.id)));
    button.addEventListener('click', () => {
      if (option.id === 'open') {
        pendingInterests = pendingInterests.has('open') ? new Set() : new Set(['open']);
      } else {
        pendingInterests.delete('open');
        if (pendingInterests.has(option.id)) pendingInterests.delete(option.id);
        else pendingInterests.add(option.id);
      }
      interestChoices.querySelectorAll('.choice-chip').forEach((chip) => {
        chip.setAttribute('aria-pressed', String(pendingInterests.has(chip.dataset.interestId)));
      });
      updatePreferenceActions();
    });
    interestChoices.appendChild(button);
  });
  setPreferenceStep('role');
}

async function showPreferenceSetup() {
  cancelAutonomousPetActivity();
  hideSetupPanel();
  leadCard.classList.remove('visible');
  resultCard.classList.remove('visible');
  preferenceSetup.classList.add('visible');
  preferenceSetup.removeAttribute('aria-hidden');
  preferenceSetup.inert = false;
  setPreferenceStep('role');
  document.body.dataset.view = 'preferences';
  stopAnimationOnFirstFrame('idle');
  await bridge.setMode('preferences');
  if (document.body.dataset.view !== 'preferences' || preferenceSetup.dataset.step !== 'role') return;
  startPreferenceButterflyCue();
}

async function finishPreferenceSetup(preferences) {
  if (startingScout) return;
  startingScout = true;
  savePreferences.disabled = true;
  skipPreferences.disabled = true;
  savePreferences.textContent = 'Starting…';
  hidePreferenceButterfly();
  setPetMotion('pacing');
  startAnimation('walk', undefined, true);
  document.getElementById('preferenceHint').textContent = 'Setting up your first search and daily scouting in MAH…';
  try {
    const library = await bridge.getMahScoutResults({ libraryOnly: true });
    if (library?.fromLibrary && library.opportunities?.length) {
      scoutSetupReady = true;
      scoutPreferences = preferences;
      localStorage.setItem(SCOUT_PREFERENCES_KEY, JSON.stringify(preferences));
      dailyScoutResult = library;
      sourceOpportunities = library.opportunities;
      opportunities = preferenceApi.rankOpportunities(sourceOpportunities, preferences, scoutFeedback);
      currentLead = null;
      currentLeadIndex = -1;
      dailyScoutRefreshedAt = Date.now();
      document.getElementById('dailyScoutStatus').textContent = dailyScoutMessage(library);
      hidePreferencePanel();
      void bridge.startMahScout(preferences).then(result => {
        if (!result?.ok) throw new Error(result?.message || 'Please retry daily scouting in MAH.');
        return refreshDailyScout();
      }).catch(error => {
        document.getElementById('dailyScoutStatus').textContent = `Your opportunity library is ready. Background scouting needs attention: ${error.message}`;
      });
      await scoutForLead();
      return;
    }
    const result = await bridge.startMahScout(preferences);
    if (!result?.ok) throw new Error(result?.message || 'MAH could not start scouting. Please retry.');
    scoutSetupReady = true;
    scoutPreferences = preferences;
    localStorage.setItem(SCOUT_PREFERENCES_KEY, JSON.stringify(preferences));
    sourceOpportunities = [];
    opportunities = [];
    currentLead = null;
    currentLeadIndex = -1;
    dailyScoutResult = { state: 'running', connected: true, managed: true, opportunities: [] };
    dailyScoutRefreshedAt = 0;
    hidePreferencePanel();
    await scoutForLead();
  } catch (error) {
    setPetMotion('');
    stopAnimationOnFirstFrame('idle');
    document.getElementById('preferenceHint').textContent = `${error.message || 'Could not reach MAH.'} Your choices are kept; retry Start scouting.`;
  } finally {
    startingScout = false;
    savePreferences.textContent = 'Start scouting';
    skipPreferences.disabled = false;
    savePreferences.disabled = !(pendingRole && pendingInterests.size);
  }
}

function hideSetupPanel() {
  petSetup.classList.remove('visible');
  petSetup.setAttribute('aria-hidden', 'true');
  petSetup.inert = true;
}

function setBriefOpen(open) {
  document.body.classList.toggle('brief-open', Boolean(open));
  if (!open && reviewPlan) reviewPlan.textContent = 'View managed workflow';
}

function applyPetProfile(resumeGeneration = false) {
  if (!petProfile || resumeGeneration) {
    cancelAutonomousPetActivity();
    hidePreferencePanel();
    petSetup.classList.add('visible');
    petSetup.removeAttribute('aria-hidden');
    petSetup.inert = false;
    petSetup.scrollTop = 0;
    document.body.dataset.view = 'setup';
    bridge.setMode('setup');
    requestAnimationFrame(() => {
      petSetup.scrollTop = 0;
    });
    return;
  }

  hideSetupPanel();
  pet.setAttribute('aria-label', petProfile.name || 'Opportunity Pet');
  document.body.dataset.hasPet = 'true';
  if (petProfile.photoDataUrl) {
    pet.classList.toggle('photo-pet', petProfile.assetMode !== 'generated');
    if (petProfile.assetMode !== 'generated') {
      const staticActions = Object.fromEntries(Object.keys(defaultActions).map((action) => [action, [petProfile.photoDataUrl]]));
      preloadActionFrames(staticActions);
    }
  } else {
    pet.classList.remove('photo-pet');
  }
  if (!scoutPreferences || !scoutSetupReady) {
    showPreferenceSetup();
    return;
  }
  hidePreferencePanel();
  document.body.dataset.view = 'pet';
  bridge.setMode('pet');
}

function dailyScoutMessage(result) {
  if (!result) return 'Checking daily scout…';
  const labels = {
    library: 'Picked from the opportunity library. Daily scouting keeps it updated.',
    unconfigured: 'Connect your MAH project to read daily scout results.',
    'no-schedule': 'No daily scout schedule found in this project.',
    ambiguous: 'More than one daily scout schedule found. Connect daily scout to choose one.',
    'missing-schedule': 'The connected daily scout schedule is unavailable.',
    unavailable: 'Daily scout unavailable. Refresh to try again.',
    'invalid-result': 'The latest scout result could not be read. Refresh to try again.',
    waiting: 'Your first search is being prepared in MAH.',
    running: 'Daily scouting is updating the library in the background.',
    failed: 'The latest daily scout run did not complete.'
  };
  const checked = result.checkedAt ? new Date(result.checkedAt).toLocaleString() : '';
  const batch = result.searchStatus === 'blocked' ? 'Search blocked.'
    : result.opportunities?.length ? `${result.opportunities.length} sourced opportunities.` : 'No qualifying new opportunities.';
  const partial = result.searchStatus === 'partial' ? ' Search partially completed.' : '';
  const timing = result.cached || result.stale ? 'Saved results' : 'Checked';
  const paused = ['paused', 'aborted'].includes(result.scheduleStatus) ? ' Daily scout is paused in MAH.' : '';
  const next = result.nextFireAt ? ` Next scout: ${new Date(result.nextFireAt).toLocaleString()}.` : '';
  return `${labels[result.state] || ''}${checked ? ` ${timing} ${checked}: ${batch}${partial}` : ''}${paused}${next}`.trim();
}

function renderEmptyScout() {
  resetOpportunityProgress();
  currentLead = null;
  currentLeadIndex = -1;
  leadCard.dataset.emptyScout = 'true';
  document.getElementById('leadNotice').textContent = 'Daily scout checked in.';
  document.getElementById('cardEyebrow').textContent = 'DAILY SCOUT';
  document.getElementById('leadTitle').textContent = ['running', 'waiting'].includes(dailyScoutResult?.state) ? 'Searching for your first opportunities…' : dailyScoutResult?.searchStatus === 'blocked' ? 'Search needs attention' : 'No new leads to review';
  document.getElementById('leadSummary').textContent = dailyScoutResult?.searchStatus === 'blocked'
    ? 'The scout could not finish its search. Check the search notes for details.'
    : 'The next completed scout will appear here automatically. Check the search notes for this run’s coverage and limits.';
  document.getElementById('leadSource').hidden = true;
  document.getElementById('leadSourceStatus').textContent = '';
  showResult.hidden = true;
  hideSkipFeedback();
}

async function refreshDailyScout(connect = false, force = true, libraryOnly = false) {
  if (dailyScoutBusy) return dailyScoutBusy;
  if (!force && Date.now() - dailyScoutRefreshedAt < 5 * 60 * 1000) return;
  const button = document.getElementById('refreshDailyScout');
  button.disabled = true;
  dailyScoutBusy = (async () => {
    try {
      dailyScoutResult = await bridge.getMahScoutResults({ connect, libraryOnly });
    } catch {
      dailyScoutResult = { ...(dailyScoutResult || {}), state: 'unavailable', cached: true };
    }
    dailyScoutRefreshedAt = Date.now();
    document.getElementById('dailyScoutStatus').textContent = dailyScoutMessage(dailyScoutResult);
    document.getElementById('dailyScoutLimitations').textContent = (dailyScoutResult.limitations || []).join('\n');
    document.getElementById('dailyScoutNotes').hidden = !dailyScoutResult.limitations?.length;
    document.getElementById('toggleDailyScout').hidden = !dailyScoutResult.managed;
    document.getElementById('toggleDailyScout').textContent = dailyScoutResult.scheduleStatus === 'paused' ? 'Resume daily searches' : 'Pause daily searches';
    document.getElementById('connectDailyScout').hidden = dailyScoutResult.connected && dailyScoutResult.state !== 'missing-schedule';
    if (dailyScoutResult.connected) {
      sourceOpportunities = dailyScoutResult.opportunities || [];
      opportunities = preferenceApi.rankOpportunities(sourceOpportunities, scoutPreferences || {}, scoutFeedback);
      // Pending owner decisions remain reviewable even if today's batch is empty.
      const saved = pendingMahOpportunity()?.opportunity;
      if (saved?.id && saved.provenance?.sourceUrl && !opportunities.some(lead => lead.id === saved.id)) {
        opportunities.unshift({ ...saved, v1: saved.smallestExperiment, routemapChecks: saved.checks });
      }
      currentLeadIndex = currentLead ? opportunities.findIndex(lead => lead.id === currentLead.id) : -1;
      if ((leadCard.dataset.emptyScout === 'true' || (currentLead && !currentLead.provenance)) && leadCard.dataset.petChoice !== 'true') {
        if (opportunities.length) nextLead();
        else renderEmptyScout();
      }
    } else {
      document.getElementById('dailyScoutStatus').textContent += sourceOpportunities.length ? ' Showing example ideas.' : ' Use Edit interests to start scouting.';
    }
  })();
  try { await dailyScoutBusy; } finally { dailyScoutBusy = null; button.disabled = false; }
}

document.getElementById('toggleDailyScout').addEventListener('click', async () => {
  const button = document.getElementById('toggleDailyScout');
  button.disabled = true;
  try {
    const result = await bridge.toggleMahScout(dailyScoutResult?.scheduleStatus !== 'paused');
    if (!result?.ok) throw new Error(result?.message || 'Please retry.');
    await refreshDailyScout();
  } catch (error) { document.getElementById('dailyScoutStatus').textContent = error.message; }
  finally { button.disabled = false; }
});
document.getElementById('refreshDailyScout').addEventListener('click', () => refreshDailyScout());
document.getElementById('connectDailyScout').addEventListener('click', () => refreshDailyScout(true));
document.getElementById('leadSource').addEventListener('click', async () => {
  const url = currentLead?.provenance?.sourceUrl;
  if (!url) return;
  const result = await bridge.openScoutSource(url).catch(() => ({ ok: false }));
  document.getElementById('leadSourceStatus').textContent = result.ok ? '' : 'Could not open the original request. Please try again.';
});

function nextLead() {
  stopWorkflowPolling();
  hideSkipFeedback();
  currentMahSnapshot = null;
  workflowRestoreToken += 1;
  const pendingIndex = currentLeadIndex === -1
    ? opportunities.findIndex((lead) => lead.id === pendingMahOpportunity()?.opportunity?.id) : -1;
  currentLeadIndex = pendingIndex >= 0 ? pendingIndex : (currentLeadIndex + 1) % opportunities.length;
  currentLead = opportunities[currentLeadIndex];
  resetOpportunityProgress();
  setLeadText(currentLead);
  refreshOpportunityProgress();
  reviewPlan.disabled = true;
  skipLead.disabled = false;
  approveLead.disabled = false;
  approveLead.textContent = 'Make this happen →';
  showResult.textContent = 'Preview target outcome';
  document.getElementById('leadStatus').textContent = 'Ready to review';
}

function loadProjectIndex() {
  try {
    return JSON.parse(localStorage.getItem(PROJECT_INDEX_KEY)) || {};
  } catch {
    return {};
  }
}

function saveProjectForLead(lead, snapshot) {
  if (!lead?.id || !snapshot?.project?.id) return;
  const index = loadProjectIndex();
  index[lead.id] = snapshot.project.id;
  localStorage.setItem(PROJECT_INDEX_KEY, JSON.stringify(index));
}

async function restoreProjectForLead(lead) {
  const projectId = lead?.id ? loadProjectIndex()[lead.id] : '';
  if (!projectId) return;
  const token = ++workflowRestoreToken;
  document.getElementById('leadStatus').textContent = 'Restoring MAH project...';
  approveLead.disabled = true;
  approveLead.textContent = 'Make this happen →';
  try {
    const snapshot = await bridge.getMahProjectSnapshot(projectId);
    if (token !== workflowRestoreToken || currentLead?.id !== lead.id) return;
    renderMahSnapshot(snapshot);
    if (snapshot.routemap?.status !== 'route_running') startWorkflowPolling();
  } catch (error) {
    if (token !== workflowRestoreToken || currentLead?.id !== lead.id) return;
    document.getElementById('leadStatus').textContent = `Saved MAH project unavailable: ${error.message || error}`;
    approveLead.textContent = 'Make this happen →';
    approveLead.disabled = true;
  }
}

async function showLeadCard() {
  if (leadCard.classList.contains('visible')) return;
  if (opportunities.length) nextLead();
  else renderEmptyScout();
  hideSetupPanel();
  hidePreferencePanel();
  resultCard.classList.remove('visible');
  leadCard.classList.add('visible');
  leadCard.scrollTop = 0;
  document.body.dataset.view = 'lead';
  setBriefOpen(false);
  briefPanel.classList.remove('visible');
  const pending = currentLead && pendingMahOpportunity()?.opportunity?.id === currentLead.id;
  approveLead.textContent = 'Make this happen →';
  document.getElementById('leadStatus').textContent = pending
    ? 'Your opportunity is saved. Ready when you are.' : 'Ready to review';
  // Finish curling down before the one-minute resting hold begins.
  playActionOnce('sleep', undefined, 'sleep', () => {
    if (document.body.dataset.view !== 'lead') return;
    clearTimeout(ambientTimer);
    ambientTimer = setTimeout(() => {
      if (document.body.dataset.view !== 'lead') return;
      setPetMotion('found');
      stopAnimationOnFirstFrame('idle');
    }, 60000);
  }, true);
  setPetMotion('resting');
  await bridge.setMode('lead');
}

async function scoutForLead() {
  if (!canBeginScouting() || isScouting || leadCard.classList.contains('visible') || resultCard.classList.contains('visible')) return false;
  const runToken = ++scoutingRunToken;
  isScouting = true;
  clearTimeout(scoutingTimer);
  clearTimeout(ambientTimer);
  clearTimeout(settleTimer);
  try {
    hideSetupPanel();
    hidePreferencePanel();
    document.body.dataset.view = 'scout';
    setPetMotion('pacing');
    startAnimation('walk', undefined, true);
    await bridge.setMode('scout');
    if (!sourceOpportunities.length) await refreshDailyScout(false, true, true);
    else void refreshDailyScout(false, false);
    // Walking is a loop, so this is an intentional scouting dwell—not a guessed action duration.
    await wait(2500);
    if (runToken !== scoutingRunToken || !canBeginScouting()) return false;
    await new Promise((resolve) => settleToIdle(resolve));
    if (runToken !== scoutingRunToken || !canBeginScouting()) return false;
    await showLeadCard();
    return true;
  } finally {
    if (runToken === scoutingRunToken) isScouting = false;
  }
}

async function closeLeadCardView() {
  hideSetupPanel();
  hidePreferencePanel();
  leadCard.classList.remove('visible');
  resultCard.classList.remove('visible');
  briefPanel.classList.remove('visible');
  setBriefOpen(false);
  hideSkipFeedback();
  document.body.dataset.view = 'pet';
  setPetMotion('');
  await bridge.setMode('pet');
  stopAnimationOnFirstFrame('idle');
  scheduleAmbient();
  scheduleScouting();
}

function scheduleScouting() {
  clearTimeout(scoutingTimer);
  if (!canBeginScouting() || document.body.dataset.view !== 'pet') return;
  scoutingTimer = setTimeout(scoutForLead, 18000);
}

function scheduleAmbient() {
  clearTimeout(ambientTimer);
  const view = document.body.dataset.view;
  if (!canBeginScouting() || isScouting || resultCard.classList.contains('visible') || (view !== 'pet' && view !== 'lead')) return;
  // A lead stays quiet long enough to read; it may only rest, never resume scouting.
  const delay = view === 'lead' ? 6000 : 8500 + Math.round(Math.random() * 5000);
  ambientTimer = setTimeout(runAmbientAction, delay);
}

function runAmbientAction() {
  const view = document.body.dataset.view;
  if (!canBeginScouting() || isScouting || resultCard.classList.contains('visible') || (view !== 'pet' && view !== 'lead') || Date.now() < manualModeUntil) {
    scheduleAmbient();
    return;
  }

  if (view === 'lead') return;

  manualModeUntil = Number.POSITIVE_INFINITY;
  if (Math.random() < 0.52) {
    setPetMotion('resting');
    playActionOnce('yawn', undefined, 'idle', () => {
      manualModeUntil = 0;
      setPetMotion('');
      scheduleAmbient();
    });
    return;
  }

  setPetMotion('resting');
  playActionOnce('sleep', undefined, 'sleep', () => {
    ambientTimer = setTimeout(() => {
      manualModeUntil = 0;
      setPetMotion('');
      stopAnimationOnFirstFrame('idle');
      scheduleAmbient();
    }, 4600);
  }, true);
}

function opportunityRoutemapPayload() {
  if (!currentLead) return null;
  return {
    idempotencyKey: `opportunity:${currentLead.id || currentLead.title}`,
    opportunity: {
      id: currentLead.id,
      title: currentLead.title,
      type: currentLead.type,
      summary: currentLead.summary,
      evidence: currentLead.evidence,
      risk: currentLead.risk,
      smallestExperiment: currentLead.v1,
      recommendedDirection: currentLead.recommendedDirection,
      checks: currentLead.routemapChecks,
      provenance: currentLead.provenance,
      salesChannel: currentLead.provenance ? '' : 'Gumroad'
    },
    scoutingPreferences: scoutPreferences
  };
}

function routemapStatusText(snapshot) {
  const prefix = snapshot.isLive ? 'MAH' : 'Preview';
  const status = snapshot.routemap?.status;
  const labels = {
    accepted: `${prefix}: opportunity accepted`,
    route_created: `${prefix}: routemap created`,
    product_build: `${prefix}: product tasks delegated`,
    listing_preparation: `${prefix}: store listing prepared`,
    store_monitoring: `${prefix}: store monitor scheduled`,
    route_running: `${prefix}: routemap running`
  };
  return labels[status] || `${prefix}: ${snapshot.routemap?.statusLabel || status}`;
}

function renderMahSnapshot(snapshot) {
  currentMahSnapshot = snapshot;
  const routemap = snapshot.routemap || {};
  document.getElementById('leadStatus').textContent = routemapStatusText(snapshot);
  document.getElementById('briefV1').textContent = routemap.statusLabel || routemap.status;
  const phaseList = document.getElementById('briefQuestions');
  phaseList.replaceChildren();
  (routemap.phases || []).forEach((phase) => {
    const row = document.createElement('span');
    row.className = `workflow-phase ${phase.state || 'pending'}`;
    const marker = phase.state === 'complete' ? '✓' : phase.state === 'active' ? '●' : '○';
    row.textContent = `${marker} ${phase.label || phase.key || 'Workflow step'}`;
    phaseList.appendChild(row);
  });
  document.getElementById('mahConnection').textContent = snapshot.isLive
    ? `MAH project ${snapshot.project?.id} · Routemap ${routemap.id}`
    : `Local preview ${snapshot.project?.id}. No live MAH routemap, task, schedule, listing, order, or revenue has been created.`;
  reviewPlan.disabled = false;
  approveLead.disabled = true;
  approveLead.textContent = 'Make this happen →';
  skipLead.disabled = true;
  if (!briefPanel.classList.contains('visible')) reviewPlan.textContent = 'View managed workflow';
  if (snapshot.result && currentLead?.result) {
    const livePresentation = snapshot.isLive && snapshot.result.isIllustrative === false
      ? (snapshot.result.presentation || snapshot.result)
      : null;
    setResultText(livePresentation || {
      ...currentLead.result,
      isIllustrative: true,
      note: snapshot.result.note || currentLead.result.note
    });
    showResult.textContent = livePresentation ? 'View live result' : 'Preview target outcome';
  }
  if (routemap.status === 'route_running') {
    setPetMotion('found');
    if (currentAction !== 'chase' && currentAction !== 'idle') startAnimation('idle');
  }
}

function stopWorkflowPolling() {
  clearInterval(workflowPollingTimer);
  workflowPollingTimer = null;
}

function startWorkflowPolling() {
  stopWorkflowPolling();
  if (!currentMahSnapshot?.project?.id) return;
  workflowPollingTimer = setInterval(async () => {
    try {
      const snapshot = await bridge.getMahProjectSnapshot(currentMahSnapshot.project.id);
      renderMahSnapshot(snapshot);
      if (snapshot.routemap?.status === 'route_running') stopWorkflowPolling();
    } catch (error) {
      document.getElementById('leadStatus').textContent = `MAH status unavailable: ${error.message || error}`;
    }
  }, 2000);
}

function resetOpportunityProgress() {
  opportunityProgressResult = null;
  document.getElementById('opportunityProgress').hidden = true;
  document.getElementById('progressLinkStatus').textContent = '';
  document.getElementById('progressLinkDetails').open = false;
  delete leadCard.dataset.guided;
  delete leadCard.dataset.showScoutSettings;
  document.getElementById('progressScoutSettings').textContent = 'Daily search settings';
  approveLead.hidden = false;
}

function renderOpportunityProgress(result) {
  const failure = requirementHandoffFailures.get(currentLead?.id);
  if (failure && (!result?.tracked || ['preparation_unconfirmed', 'submission_unconfirmed'].includes(result.state))) result = failure;
  opportunityProgressResult = result;
  document.getElementById('openProgressMah').textContent = result?.reason === 'accessibility_required' ? 'Open Accessibility Settings' : 'Open MAH';
  const panel = document.getElementById('opportunityProgress');
  panel.hidden = !result?.tracked;
  if (!result?.tracked) { delete leadCard.dataset.guided; approveLead.hidden = false; return; }
  leadCard.dataset.guided = 'true';
  approveLead.hidden = !['preparation_unconfirmed', 'manual_paste'].includes(result.state);
  document.getElementById('progressTitle').textContent = result.title || 'Checking MAH progress…';
  document.getElementById('progressInstruction').textContent = result.instruction || '';
  document.getElementById('progressWhere').textContent = result.where ? `Go to: ${result.where}` : '';
  document.getElementById('progressContext').textContent = [result.projectName && `Project: ${result.projectName}`,
    result.requirementTitle && `Requirement: ${result.requirementTitle}`, result.taskTitle && !result.requirementTitle && `Task: ${result.taskTitle}`,
    result.helpTitle, result.partialRead && 'Some details are unavailable. Check MAH for additional requests.',
    result.lastConfirmed && `Last confirmed${result.lastConfirmed.checkedAt ? ` ${new Date(result.lastConfirmed.checkedAt).toLocaleString()}` : ''}: ${result.lastConfirmed.title}`].filter(Boolean).join('\n');
  document.getElementById('progressChecked').textContent = result.checkedAt ? `${result.state === 'unavailable' ? 'Attempted' : 'Checked'} ${new Date(result.checkedAt).toLocaleString()}` : '';
  document.getElementById('leadStatus').textContent = result.reason === 'accessibility_required' ? 'Requirement prefill needs permission' : result.state === 'unavailable' ? 'Latest MAH state not confirmed' : 'Next step in MAH';
  const select = document.getElementById('progressTarget');
  const previous = select.value;
  select.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = ''; placeholder.textContent = result.candidates?.length ? 'Choose the record you submitted' : 'No records available; refresh to check again';
  select.appendChild(placeholder);
  for (const candidate of result.candidates || []) {
    const option = document.createElement('option');
    option.value = `${candidate.kind}:${candidate.id}`;
    const label = candidate.kind === 'task' ? 'Task' : candidate.handle || 'Requirement';
    option.textContent = `${label}: ${candidate.title}${candidate.createdAt ? ` · ${new Date(candidate.createdAt).toLocaleString()}` : ''}`;
    select.appendChild(option);
  }
  if ([...select.options].some(option => option.value === previous)) select.value = previous;
  document.getElementById('linkOpportunityProgress').disabled = !select.value;
}

async function refreshOpportunityProgress(force = false) {
  const opportunityId = currentLead?.id;
  if (!opportunityId || leadCard.dataset.petChoice === 'true') return;
  if (opportunityProgressRequests.has(opportunityId)) return opportunityProgressRequests.get(opportunityId);
  const token = workflowRestoreToken;
  const button = document.getElementById('refreshOpportunityProgress');
  button.disabled = true;
  const request = (async () => {
    let result;
    try { result = await bridge.getOpportunityProgress({ opportunityId, force }); }
    catch { result = { tracked: Boolean(opportunityProgressResult?.tracked), state: 'unavailable', title: 'MAH progress is unavailable', instruction: 'Open MAH to inspect the latest state, or refresh later.', where: 'MAH' }; }
    if (currentLead?.id === opportunityId && workflowRestoreToken === token && leadCard.dataset.petChoice !== 'true') renderOpportunityProgress(result);
  })();
  opportunityProgressRequests.set(opportunityId, request);
  try { await request; }
  finally { opportunityProgressRequests.delete(opportunityId); if (currentLead?.id === opportunityId) button.disabled = false; }
}

document.getElementById('progressScoutSettings').addEventListener('click', () => {
  const open = leadCard.dataset.showScoutSettings !== 'true';
  leadCard.dataset.showScoutSettings = String(open);
  document.getElementById('progressScoutSettings').textContent = open ? 'Hide daily search settings' : 'Daily search settings';
  if (open) document.getElementById('dailyScout').scrollIntoView({ block: 'nearest' });
});
document.getElementById('refreshOpportunityProgress').addEventListener('click', () => refreshOpportunityProgress(true));
document.getElementById('progressTarget').addEventListener('change', event => { document.getElementById('linkOpportunityProgress').disabled = !event.target.value; });
document.getElementById('openProgressMah').addEventListener('click', async () => {
  if (opportunityProgressResult?.reason === 'accessibility_required') {
    await bridge.openAccessibilitySettings().catch(() => null);
    return;
  }
  const result = await bridge.openMahProgress().catch(() => ({ ok: false }));
  if (!result.ok) document.getElementById('progressLinkStatus').textContent = result.reason === 'needs_install' ? 'Install MAH, then return here.' : 'Could not open MAH. Please retry.';
});
document.getElementById('linkOpportunityProgress').addEventListener('click', async () => {
  const opportunityId = currentLead?.id;
  const token = workflowRestoreToken;
  const [kind, id] = document.getElementById('progressTarget').value.split(':');
  if (!opportunityId || !id) return;
  const button = document.getElementById('linkOpportunityProgress'); button.disabled = true;
  try {
    const result = await bridge.linkOpportunityProgress({ opportunityId, kind, id });
    if (currentLead?.id !== opportunityId || workflowRestoreToken !== token || leadCard.dataset.petChoice === 'true') return;
    if (!result.ok) throw new Error(result.message || 'Could not link this record. Please refresh and retry.');
    renderOpportunityProgress(result.progress);
    document.getElementById('progressLinkStatus').textContent = 'Linked. This only reads status; approval and execution stay in MAH.';
  } catch (error) { if (currentLead?.id === opportunityId && workflowRestoreToken === token) document.getElementById('progressLinkStatus').textContent = error.message; }
  finally { button.disabled = false; }
});
setInterval(() => {
  if (currentLead && leadCard.classList.contains('visible') && leadCard.dataset.petChoice !== 'true' &&
      (opportunityProgressResult?.tracked || pendingMahOpportunity()?.opportunity?.id === currentLead.id)) refreshOpportunityProgress();
}, 30000);

async function approveCurrentLead() {
  if (!currentLead || approveLead.disabled) return;
  requirementHandoffFailures.delete(currentLead.id);
  const lead = currentLead;
  const leadToken = workflowRestoreToken;
  const isCurrentLead = () => currentLead === lead && workflowRestoreToken === leadToken;
  document.getElementById('leadDetails').open = false;
  approveLead.disabled = true;
  approveLead.textContent = 'Make this happen →';
  document.getElementById('leadStatus').textContent = 'Opening your requirement draft in MAH…';
  // Keep the current pose, frame, size, and anchor while the external handoff runs.
  clearTimeout(ambientTimer);
  clearTimeout(settleTimer);
  clearTimeout(petMotionTimer);
  cancelCurrentAnimation();
  let handoffTimer;
  try {
    const saved = pendingMahOpportunity();
    const payload = saved?.opportunity?.id === currentLead.id ? saved : opportunityRoutemapPayload();
    localStorage.setItem(PENDING_MAH_KEY, JSON.stringify(payload));
    const launch = await Promise.race([
      bridge.openMahOpportunity(payload),
      new Promise((_, reject) => {
        // Allow project selection, application launch and verified draft navigation to finish.
        handoffTimer = setTimeout(() => reject(new Error('Handoff timed out.')), 120000);
      })
    ]);
    if (!isCurrentLead()) return;
    if (!launch?.opened) {
      leadCard.dataset.approved = 'false';
      document.getElementById('leadStatus').textContent = 'Could not continue. Please try again.';
      approveLead.disabled = false;
      approveLead.textContent = 'Make this happen →';
      return;
    }
    leadCard.dataset.approved = 'false';
    if (launch.requirementPrepared) {
      document.getElementById('leadStatus').textContent = 'Your requirement is filled in MAH. Edit it or click Submit Proposal when ready. Nothing has been submitted.';
      if (typeof renderOpportunityProgress === 'function') {
        renderOpportunityProgress({ tracked: true, state: 'submission_unconfirmed', title: 'Your draft is ready in MAH', instruction: 'Review or edit it, then choose Submit Proposal in MAH. If you already submitted, use Refresh progress or link the actual record.', where: 'Requirements → Propose a New Requirement' });
        refreshOpportunityProgress(true);
      }
    } else if (launch.draftCopied) {
      renderOpportunityProgress({ tracked: true, state: 'manual_paste', title: 'Your English draft is ready to paste',
        instruction: 'In MAH open Home → Propose a New Requirement. Paste into Describe your need, edit it, then choose Submit Proposal yourself. Nothing has been submitted. Use Make this happen again if you need to copy the draft again.',
        where: 'Home → Propose a New Requirement' });
      refreshOpportunityProgress(true);
    } else if (launch.target === 'download') {
      document.getElementById('leadStatus').textContent = 'Install MAH, open this project there, then click Make this happen again. Your opportunity is saved.';
    } else {
      const reasons = {
        accessibility_required: 'Allow Opportunity Pet in macOS System Settings → Privacy & Security → Accessibility, then retry. No task has been submitted.',
        project_not_open: 'Open this OpportunityPet project in MAH, then retry. Your opportunity is saved.',
        draft_has_text: 'MAH already has a draft with text. It was kept. Finish or clear that draft, then retry.',
        draft_not_ready: 'The draft needs attention in MAH. Review it there before submitting.',
        unsupported_platform: 'Automatic requirement prefill currently supports macOS.'
      };
      document.getElementById('leadStatus').textContent = reasons[launch.reason] || 'MAH opened, but the requirement draft could not be verified. Your opportunity is saved; please retry.';
      if (launch.reason === 'accessibility_required') {
        const failure = { tracked: true, state: 'preparation_unconfirmed', reason: launch.reason,
          title: 'Allow requirement prefill',
          instruction: 'In macOS Accessibility settings, enable Opportunity Pet (or MahTaskNavigator if listed). Return here and retry Make this happen. Your MAH requirement is still empty; nothing has been submitted.',
          where: 'System Settings → Privacy & Security → Accessibility' };
        requirementHandoffFailures.set(lead.id, failure);
        renderOpportunityProgress(failure);
      }
    }
  } catch (error) {
    if (!isCurrentLead()) return;
    leadCard.dataset.approved = 'false';
    document.getElementById('leadStatus').textContent = 'Could not continue. Your opportunity is saved; please try again.';
    approveLead.disabled = false;
    approveLead.textContent = 'Make this happen →';
  } finally {
    clearTimeout(handoffTimer);
    if (isCurrentLead()) {
      approveLead.disabled = false;
      approveLead.textContent = 'Make this happen →';
    }
  }
}

async function skipCurrentLead() {
  if (pendingMahOpportunity()?.opportunity?.id === currentLead?.id) localStorage.removeItem(PENDING_MAH_KEY);
  hideSetupPanel();
  hideSkipFeedback();
  leadCard.dataset.approved = 'false';
  leadCard.classList.remove('visible');
  briefPanel.classList.remove('visible');
  setBriefOpen(false);
  setPetMotion('');
  await scoutForLead();
}

function closePlanPanel() {
  briefPanel.classList.remove('visible');
  setBriefOpen(false);
  if (currentMahSnapshot) renderMahSnapshot(currentMahSnapshot);
  reviewPlan.textContent = 'View managed workflow';
  setPetMotion('found');
  stopAnimationOnFirstFrame('idle');
  leadCard.scrollTop = 0;
}

async function reviewCurrentPlan() {
  if (!currentMahSnapshot) return;
  if (briefPanel.classList.contains('visible')) {
    closePlanPanel();
    return;
  }
  leadCard.dataset.approved = 'true';
  setBriefOpen(true);
  briefPanel.classList.add('visible');
  reviewPlan.textContent = 'Back to lead';
  requestAnimationFrame(() => {
    briefPanel.scrollIntoView({ block: 'nearest' });
  });
  renderMahSnapshot(currentMahSnapshot);
  reviewPlan.textContent = 'Back to lead';
}

async function showResultPage() {
  if (!currentLead || currentLead.provenance) return;
  hideSetupPanel();
  hidePreferencePanel();
  leadCard.classList.remove('visible');
  briefPanel.classList.remove('visible');
  setBriefOpen(false);
  resultCard.classList.add('visible');
  document.body.dataset.view = 'result';
  setPetMotion('found');
  stopAnimationOnFirstFrame('idle');
  await bridge.setMode('result');
}

async function closeResultPage() {
  hideSetupPanel();
  resultCard.classList.remove('visible');
  leadCard.classList.add('visible');
  document.body.dataset.view = 'lead';
  await bridge.setMode('lead');
}

async function resetPetProfile() {
  if (leadCard.dataset.petChoice === 'true') return;
  petChoiceReturnView = document.body.dataset.view || 'pet';
  cancelAutonomousPetActivity();
  cancelCurrentAnimation();
  hideSetupPanel();
  hidePreferencePanel();
  resultCard.classList.remove('visible');
  hideSkipFeedback();
  document.getElementById('leadDetails').open = false;
  setBriefOpen(false);
  leadCard.dataset.petChoice = 'true';
  petChoice.hidden = false;
  leadCard.classList.add('visible');
  document.body.dataset.view = 'lead';
  document.body.classList.add('pet-choice-open');
  keepCurrentPet.textContent = `Keep exploring with ${petProfile?.name || 'Iron'}`;
  document.getElementById('petChoiceIntro').textContent = `${petProfile?.name || 'Iron'} is ready to scout. Want your own pet? Create it in MAH.`;
  closeCard.title = 'Back';
  closeCard.setAttribute('aria-label', 'Back');
  await bridge.setMode('lead');
  createPetInMah.focus();
}

async function closePetChoice() {
  petChoice.hidden = true;
  leadCard.dataset.petChoice = 'false';
  refreshOpportunityProgress();
  document.body.classList.remove('pet-choice-open');
  closeCard.title = 'Hide opportunity';
  closeCard.setAttribute('aria-label', 'Hide opportunity');
  if (petChoiceReturnView === 'lead' && currentLead) {
    document.body.dataset.view = 'lead';
    await bridge.setMode('lead');
    resetPetLead.focus();
    return;
  }
  leadCard.classList.remove('visible');
  applyPetProfile();
  scheduleAmbient();
  scheduleScouting();
}

keepCurrentPet.addEventListener('click', closePetChoice);
let petNavigationNotice = '';
createPetInMah.addEventListener('click', async () => {
  createPetInMah.disabled = true;
  petNavigationNotice = '';
  petCreationStatus.textContent = 'Preparing your pet task in MAH…';
  try {
    const result = await bridge.openMahPetCreator();
    if (result?.projectRequired) {
      petCreationStatus.textContent = 'Choose a MAH project to continue. Your current pet is unchanged.';
      return;
    }
    if (!result?.opened) throw new Error('Could not open MAH.');
    if (result.task && !result.taskOpened) {
      petNavigationNotice = result.reason === 'accessibility_required'
        ? 'To open your task automatically, enable Opportunity Pet (Electron during development) in System Settings → Privacy & Security → Accessibility, then try again.'
        : result.reason === 'project_not_open'
          ? 'Open your pet project in MAH once, then click here again. Your saved task will be reused.'
          : 'Your pet task is saved, but automatic navigation did not finish. Click here to retry; no new task will be created.';
    }
    petCreationStatus.textContent = petNavigationNotice || (result.target === 'download'
      ? 'Install MAH, then click here again to continue.'
      : result.taskOpened
        ? 'Your pet task is open in MAH. Add photos whenever you are ready.'
        : 'MAH is open, but pet tasks are unavailable in this installation. Please update MAH and try again.');
    watchMahPetCreation();
  } catch {
    petCreationStatus.textContent = 'Could not open MAH. Please try again.';
  } finally {
    createPetInMah.disabled = false;
  }
});

function watchMahPetCreation() {
  if (mahPetCreationTimer === null) mahPetCreationTimer = setInterval(checkMahPetCreation, 10000);
}

async function checkMahPetCreation() {
  if (mahPetCreationBusy) return;
  mahPetCreationBusy = true;
  try {
    const result = await bridge.getMahPetCreationStatus();
    if (result.state === 'none' || result.state === 'imported') {
      clearInterval(mahPetCreationTimer);
      mahPetCreationTimer = null;
      return;
    }
    watchMahPetCreation();
    if (result.state === 'ready') {
      if (petProfile?.generationJobId !== result.jobId) {
        await activateGeneratedPet(result.actions, 'mah-action-pack', {
          generationJobId: result.jobId, name: result.petName, sourcePhotoCount: result.sourcePhotoCount
        }, result.actionMetadata, true);
      }
      await bridge.acknowledgeMahPetCreation(result.jobId);
      clearInterval(mahPetCreationTimer);
      mahPetCreationTimer = null;
      petCreationStatus.textContent = `${result.petName} is ready and is now your desktop companion.`;
      keepCurrentPet.textContent = `Keep exploring with ${result.petName}`;
      document.getElementById('petChoiceIntro').textContent = `${result.petName} is ready to scout with you.`;
      if (currentLead) document.getElementById('cardEyebrow').textContent = `${result.petName.toUpperCase()} FOUND A LEAD`;
      return;
    }
    const messages = {
      'needs-install': 'Install MAH, then click here again to continue.',
      resuming: 'Preparing your photo step in MAH. You can keep exploring.',
      waiting_photos: 'Waiting for photos in MAH. Add them whenever you are ready; nothing is running while you wait.',
      waiting_approval: 'Your pet preview is ready in MAH. Approve it or ask for changes; movements have not started.',
      blocked: 'This pet stage needs a capability that is unavailable in MAH. Your current pet stays available.',
      'needs-workflow-update': 'Continue in MAH to prepare the next pet step.',
      'checkpoint-missing': 'The pet step finished without its progress record. Continue the same MAH task to repair it.',
      'invalid-checkpoint': 'The pet progress record could not be verified. Continue the same MAH task to repair it.',
      'invalid-approval': 'The movements do not match the approved preview. Continue the MAH task to correct them.',
      active: 'Your pet task is in progress in MAH. Keep exploring while it works.',
      running: 'Your pet task is in progress in MAH. Keep exploring while it works.',
      queued: 'Your pet task is queued in MAH. Your current pet is ready to use.',
      waiting: 'Your pet task is waiting in MAH. Continue it there when you are ready.',
      follow_up: 'Continue your pet task in MAH. Your current pet stays available.',
      yielded: 'Continue your pet task in MAH. Your current pet stays available.',
      'waiting_for_user': 'Your pet task needs your help. Continue it in MAH.',
      'generation-failed': 'MAH could not generate your pet. Continue the same task in MAH to retry.',
      failed: 'Your pet task stopped. Continue the same task in MAH to retry.',
      'delivery-missing': 'MAH finished without a complete pet bundle. Continue the same task to finish it.',
      'invalid-result': 'The pet bundle did not pass validation. Ask the MAH task to correct it.',
      unavailable: 'Could not check your pet task. Your current pet is unchanged; we will retry.'
    };
    if (messages[result.state] && !createPetInMah.disabled) petCreationStatus.textContent = petNavigationNotice || messages[result.state];
  } catch {
    petCreationStatus.textContent = 'Could not import your pet yet. Your current pet is unchanged; we will retry.';
    watchMahPetCreation();
  } finally {
    mahPetCreationBusy = false;
  }
}

petPhotoInput.addEventListener('change', () => {
  const files = Array.from(petPhotoInput.files || []).slice(0, 5);
  if (!files.length) return;
  selectedPhotoDataUrls = [];
  photoValidationIssue = '';
  petPhotoPreview.innerHTML = '';

  Promise.all(files.map((file) => new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.readAsDataURL(file);
  }))).then(async (images) => {
    selectedPhotoDataUrls = images;
    petPhotoPreview.classList.add('visible');
    images.forEach((src, index) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = `Pet source ${index + 1}`;
      petPhotoPreview.appendChild(img);
    });
    const loadedImages = await Promise.all(images.map(loadImage));
    const duplicateCount = images.length - new Set(images).size;
    const smallPhoto = loadedImages.findIndex((image) => Math.min(image.naturalWidth, image.naturalHeight) < 480);
    if (duplicateCount) {
      photoValidationIssue = `Replace ${duplicateCount} duplicate photo${duplicateCount > 1 ? 's' : ''}. Three copies of one view still count as one useful view.`;
    } else if (smallPhoto >= 0) {
      const image = loadedImages[smallPhoto];
      photoValidationIssue = `Photo ${smallPhoto + 1} is only ${image.naturalWidth}×${image.naturalHeight}. Use at least 480 px on the shortest side.`;
    }
    photoPrompt.textContent = `${images.length} photo${images.length > 1 ? 's' : ''} selected${photoValidationIssue ? ' · needs attention' : ''}`;
    const enough = images.length >= 3;
    assetNote.textContent = photoValidationIssue || (enough
      ? 'Basic checks passed. Use different front, side full-body, standing, and resting views so the identity step can verify the whole pet.'
      : 'Add at least 3 photos so the generator can infer the whole pet instead of guessing from one angle.');
    updateGeneratePetButton();
  }).catch(() => {
    photoValidationIssue = 'One selected file could not be read as an image. Replace it with a PNG, JPEG, or WebP file.';
    assetNote.textContent = photoValidationIssue;
    updateGeneratePetButton();
  });
});

function petName() {
  return petNameInput.value.trim() || petProfile?.name || 'My pet';
}

function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.readAsDataURL(file);
  });
}

function updatePipeline(step) {
  document.querySelectorAll('.pipeline-steps span').forEach((el) => {
    el.classList.remove('active', 'done');
  });
  document.getElementById('stepPhotos').classList.toggle('done', step !== 'photos');
  document.getElementById('stepIdentity').classList.toggle('done', step === 'sprite' || step === 'ready');
  document.getElementById('stepSprite').classList.toggle('done', step === 'ready');
  document.getElementById(step === 'photos' ? 'stepPhotos' : step === 'identity' ? 'stepIdentity' : 'stepSprite').classList.add('active');
}

function showIdentityPreview(dataUrl) {
  if (!String(dataUrl || '').startsWith('data:image/png;base64,')) return;
  identityPreviewImage.src = dataUrl;
  identityPreview.hidden = false;
  identityFeedback.hidden = true;
  retryIdentity.hidden = false;
  selectedIdentityFeedback.clear();
  identityFeedbackChoices.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', 'false'));
  identityFeedbackNote.value = '';
  updatePipeline('identity');
  assetNote.textContent = 'Your illustrated pet is ready to review. Approve it before the app spends time creating the full movement pack.';
}

function showActionProgress(completed = 0, total = 10, final = false) {
  const safeTotal = Math.max(1, Number(total) || 10);
  const safeCompleted = Math.max(0, Math.min(safeTotal, Number(completed) || 0));
  actionProgress.hidden = false;
  actionProgressLabel.textContent = `${safeCompleted} / ${safeTotal}`;
  actionProgressFill.style.width = `${Math.round(safeCompleted / safeTotal * 100)}%`;
  actionProgressHint.textContent = final || safeCompleted === safeTotal
    ? 'All action sheets are ready. Verifying and aligning frames…'
    : safeCompleted
      ? `Generated ${safeCompleted} of ${safeTotal} action sheets. The rest are still being checked.`
      : 'Waiting for the first action sheet…';
}

function showCodexHandoff(stage) {
  codexHandoff.hidden = false;
  codexHandoffText.textContent = stage === 'actions'
    ? 'Portrait approved. This app is waiting for you to paste and send the movement message in the same Codex chat. It will pick up the finished movements automatically.'
    : 'Your Codex task folder is ready. Open that exact folder in Codex, then paste and send the copied message. Codex will make the portrait first and this app will show it automatically.';
}

function setPendingGenerationJob(jobId) {
  pendingGenerationJobId = jobId;
  if (jobId) localStorage.setItem(PENDING_GENERATION_KEY, jobId);
  else {
    localStorage.removeItem(PENDING_GENERATION_KEY);
    clearInterval(codexHandoffTimer);
    codexHandoffTimer = null;
  }
}

async function checkCodexHandoff() {
  const jobId = pendingGenerationJobId;
  if (!jobId || generationBusy) return;
  let result;
  try {
    result = await bridge.getCodexHandoffStatus({ jobId });
  } catch {
    if (jobId === pendingGenerationJobId) assetNote.textContent = 'Could not check the Codex task. Use Check for my pet to retry.';
    return;
  }
  if (jobId !== pendingGenerationJobId || generationBusy) return;
  if (!result.ok) {
    assetNote.textContent = result.error;
    return;
  }
  if (result.state === 'error') {
    setPendingGenerationJob('');
    codexHandoff.hidden = true;
    identityPreview.hidden = true;
    actionProgress.hidden = true;
    updatePipeline('photos');
    assetNote.textContent = result.error;
    return;
  }
  if (result.state === 'identity-ready') {
    clearInterval(codexHandoffTimer);
    codexHandoffTimer = null;
    codexHandoff.hidden = true;
    showIdentityPreview(result.previewDataUrl);
    return;
  }
  if (result.state === 'waiting') {
    if (codexHandoff.hidden) showCodexHandoff(result.stage);
    if (result.stage === 'actions') {
      showActionProgress(result.completed, result.total);
      assetNote.textContent = `Codex is creating your movements: ${result.completed || 0} of ${result.total || 10} sheets are ready.`;
    }
    return;
  }
  if (result.state === 'actions-ready') {
    setGenerationBusy(true);
    try {
      await activateGeneratedPet(result.actions, 'codex-action-pack', {
        generationJobId: jobId, name: result.petName || petName(), sourcePhotoCount: result.sourcePhotoCount
      }, result.actionMetadata);
      setPendingGenerationJob('');
      codexHandoff.hidden = true;
      actionProgress.hidden = true;
      assetNote.textContent = 'Your Codex-generated pet is ready to scout.';
    } catch {
      clearInterval(codexHandoffTimer);
      codexHandoffTimer = null;
      showCodexHandoff('actions');
      assetNote.textContent = 'Could not finish importing the pet. Use Check for my pet to retry.';
    } finally {
      setGenerationBusy(false);
    }
  }
}

function watchCodexHandoff() {
  clearInterval(codexHandoffTimer);
  codexHandoffTimer = setInterval(checkCodexHandoff, 2500);
}

function processPixel(data, index) {
  const r = data[index];
  const g = data[index + 1];
  const b = data[index + 2];
  const a = data[index + 3];
  const green = g > 115 && g > r * 1.18 && g > b * 1.18;
  if (green || a < 12) {
    data[index] = 0;
    data[index + 1] = 0;
    data[index + 2] = 0;
    data[index + 3] = 0;
    return;
  }
  const greenDominance = g - Math.max(r, b);
  if (g > 100 && greenDominance > 12) {
    data[index + 1] = Math.min(g, Math.max(r, b) + 10);
    data[index + 3] = Math.max(0, Math.min(a, 255 - greenDominance * 10));
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function extractSpriteSheet(src) {
  const img = await loadImage(src);
  const rows = ['idle', 'walk', 'sleep', 'happy'];
  const cellWidth = Math.floor(img.naturalWidth / 4);
  const cellHeight = Math.floor(img.naturalHeight / 4);
  const extracted = {};

  rows.forEach((action, row) => {
    extracted[action] = [];
    for (let col = 0; col < 4; col += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = cellWidth;
      canvas.height = cellHeight;
      const context = canvas.getContext('2d');
      context.drawImage(img, col * cellWidth, row * cellHeight, cellWidth, cellHeight, 0, 0, cellWidth, cellHeight);
      const imageData = context.getImageData(0, 0, cellWidth, cellHeight);
      for (let i = 0; i < imageData.data.length; i += 4) processPixel(imageData.data, i);
      context.putImageData(imageData, 0, 0);
      extracted[action].push(canvas.toDataURL('image/png'));
    }
  });

  return extracted;
}

function setGenerationBusy(busy) {
  generationBusy = busy;
  updateGeneratePetButton();
  petPhotoInput.disabled = busy;
  if (busy) {
    createPet.textContent = 'Use Iron while Codex works';
  } else {
    createPet.textContent = 'Use Iron sample';
  }
}

async function activateGeneratedPet(nextActions, generatedFrom, extraProfile = {}, nextActionMetadata = {}, preserveView = false) {
  const next = withActionFallbacks(nextActions);
  await preloadActionFrames(next, { generatedFrom }, true);
  actions = next;
  actionMetadata = nextActionMetadata;
  localStorage.setItem('opportunityPet.importedActions', JSON.stringify(actions));
  localStorage.setItem('opportunityPet.actionMetadata', JSON.stringify(actionMetadata));
  updatePipeline('ready');
  const name = petName();
  savePetProfile({
    name,
    photoDataUrl: '',
    assetMode: 'generated',
    sourcePhotoCount: selectedPhotoDataUrls.length,
    generatedFrom,
    actionPackPolicyVersion: ACTION_PACK_POLICY_VERSION,
    createdAt: new Date().toISOString(),
    ...extraProfile
  });
  if (!preserveView) {
    applyPetProfile();
    if (scoutPreferences) await scoutForLead();
  } else if (currentAction !== 'walk') {
    stopAnimationOnFirstFrame('idle');
  }
}

async function startIdentityGeneration() {
  if (generationBusy) return;
  if (pendingGenerationJobId) {
    assetNote.textContent = 'Finish the current Codex task or retry its portrait before starting another.';
    return;
  }
  if (selectedPhotoDataUrls.length < 3 || photoValidationIssue) {
    assetNote.textContent = photoValidationIssue || 'Choose 3-5 pet photos first. This helps the pet feel like your actual pet, not a one-photo sticker.';
    return;
  }
  const feedback = Array.from(selectedIdentityFeedback);
  const feedbackNote = identityFeedbackNote.value.trim();
  setGenerationBusy(true);
  updatePipeline('identity');
  identityPreview.hidden = true;
  actionProgress.hidden = true;
  codexHandoff.hidden = true;
  identityPreviewImage.removeAttribute('src');
  assetNote.textContent = 'Preparing your photos and pet rules for Codex.';
  try {
    const result = await bridge.prepareCodexHandoff({
      petName: petName(),
      photos: selectedPhotoDataUrls,
      feedback,
      feedbackNote
    });
    if (!result.ok) {
      const detail = result.logPath ? ` Log: ${result.logPath}` : '';
      assetNote.textContent = `${result.error || 'Codex could not prepare a pet task.'}${detail}`;
      updatePipeline('photos');
      return;
    }
    setPendingGenerationJob(result.jobId);
    showCodexHandoff('identity');
    assetNote.textContent = 'Ready: first create the pet portrait in Codex, then return here to approve it.';
    watchCodexHandoff();
  } catch (error) {
    assetNote.textContent = `Codex identity generation failed, so no partial or recolored substitute was imported: ${error.message || error}`;
    updatePipeline('photos');
  } finally {
    setGenerationBusy(false);
  }
}

generatePet.addEventListener('click', startIdentityGeneration);

approveIdentity.addEventListener('click', async () => {
  if (!pendingGenerationJobId || generationBusy) return;
  setGenerationBusy(true);
  updatePipeline('sprite');
  actionProgress.hidden = true;
  assetNote.textContent = 'Identity approved. Preparing the Codex movement task.';
  try {
    const result = await bridge.advanceCodexHandoff({ jobId: pendingGenerationJobId });
    if (!result.ok) {
      const detail = result.logPath ? ` Log: ${result.logPath}` : '';
      assetNote.textContent = `${result.error || 'Codex could not generate the full movement pack.'}${detail} Nothing partial was imported. Try the identity again with clearer photos.`;
      updatePipeline('identity');
      return;
    }
    identityPreview.hidden = true;
    actionProgress.hidden = true;
    showCodexHandoff('actions');
    watchCodexHandoff();
  } catch (error) {
    assetNote.textContent = `Codex movement generation failed, so no partial substitute was imported: ${error.message || error}`;
    updatePipeline('identity');
  } finally {
    setGenerationBusy(false);
  }
});

retryIdentity.addEventListener('click', async () => {
  if (!pendingGenerationJobId || generationBusy) return;
  identityFeedback.hidden = false;
  retryIdentity.hidden = true;
});

cancelIdentityFeedback.addEventListener('click', () => {
  identityFeedback.hidden = true;
  retryIdentity.hidden = false;
});

submitIdentityFeedback.addEventListener('click', async () => {
  if (!pendingGenerationJobId || generationBusy) return;
  if (selectedPhotoDataUrls.length < 3 || photoValidationIssue) {
    assetNote.textContent = 'Select the original 3–5 photos again before retrying the portrait.';
    return;
  }
  const jobId = pendingGenerationJobId;
  setPendingGenerationJob('');
  identityPreview.hidden = true;
  identityFeedback.hidden = true;
  await bridge.discardPetGeneration({ jobId });
  assetNote.textContent = 'Using your feedback to build a fresh illustrated pet preview.';
  startIdentityGeneration();
});

openCodexHandoff.addEventListener('click', async () => {
  const result = await bridge.openCodexHandoffFolder({ jobId: pendingGenerationJobId });
  if (!result.ok) assetNote.textContent = result.error || 'Could not show the Codex task folder.';
  else assetNote.textContent = 'The Codex task folder is open. In Codex, choose Open folder, select this exact folder, then paste and send the copied message.';
});

refreshCodexHandoff.addEventListener('click', checkCodexHandoff);

copyCodexInstruction.addEventListener('click', async () => {
  const result = await bridge.copyCodexInstruction({ jobId: pendingGenerationJobId });
  if (!result.ok) {
    assetNote.textContent = result.error || 'Could not copy the Codex message.';
    return;
  }
  copyCodexInstruction.textContent = 'Message copied';
  assetNote.textContent = 'Message copied. Return to the same Codex chat, paste it, and send it. Progress appears here only after Codex begins writing movement sheets.';
  setTimeout(() => { copyCodexInstruction.textContent = 'Copy movement message'; }, 1800);
});

identityFeedbackOptions.forEach((label) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    if (selectedIdentityFeedback.has(label)) selectedIdentityFeedback.delete(label);
    else selectedIdentityFeedback.add(label);
    button.setAttribute('aria-pressed', String(selectedIdentityFeedback.has(label)));
  });
  identityFeedbackChoices.append(button);
});

spriteSheetInput.addEventListener('change', async () => {
  const file = spriteSheetInput.files && spriteSheetInput.files[0];
  if (!file) return;
  importedSpriteSheet = await readFileAsDataUrl(file);
  localStorage.setItem('opportunityPet.spriteSheet', importedSpriteSheet);
  spritePreview.src = importedSpriteSheet;
  spritePreview.classList.add('visible');
  actions = withActionFallbacks(await extractSpriteSheet(importedSpriteSheet));
  actionMetadata = {};
  localStorage.setItem('opportunityPet.importedActions', JSON.stringify(actions));
  localStorage.removeItem('opportunityPet.actionMetadata');
  await preloadActionFrames(actions);
  updatePipeline('ready');
  stopAnimationOnFirstFrame('idle');
  assetNote.textContent = 'Legacy sheet imported. Missing chase and yawn states will use compatible fallback actions.';
});

startScouting.addEventListener('click', async () => {
  if (!loadImportedActions()) {
    assetNote.textContent = 'Import a generated sprite sheet first. The pet should scout only after action frames exist.';
    return;
  }
  const name = petName();
  savePetProfile({
    name,
    photoDataUrl: '',
    assetMode: 'generated',
    sourcePhotoCount: selectedPhotoDataUrls.length,
    generatedFrom: 'imported-sprite-sheet',
    createdAt: new Date().toISOString()
  });
  applyPetProfile();
  if (scoutPreferences) await scoutForLead();
});

createPet.addEventListener('click', async () => {
  actions = defaultActions;
  actionMetadata = {};
  localStorage.removeItem('opportunityPet.actionMetadata');
  await preloadActionFrames(actions);
  const name = petNameInput.value.trim() || 'Iron';
  savePetProfile({ ...defaultIronProfile(name), sourcePhotoCount: selectedPhotoDataUrls.length });
  applyPetProfile();
  if (scoutPreferences) await scoutForLead();
});
savePreferences.addEventListener('click', async () => {
  if (!pendingRole || !pendingInterests.size) return;
  await finishPreferenceSetup({
    version: preferenceApi.SCOUT_PREFERENCES.version,
    role: pendingRole,
    interests: Array.from(pendingInterests),
    skipped: false,
    updatedAt: new Date().toISOString()
  });
});
skipPreferences.addEventListener('click', async () => {
  await finishPreferenceSetup({
    version: preferenceApi.SCOUT_PREFERENCES.version,
    role: '',
    interests: [],
    skipped: true,
    updatedAt: new Date().toISOString()
  });
});
backPreference.addEventListener('click', () => setPreferenceStep('role'));
closeCard.addEventListener('click', () => leadCard.dataset.petChoice === 'true' ? closePetChoice() : closeLeadCardView());
approveLead.addEventListener('click', approveCurrentLead);
skipLead.addEventListener('click', showSkipFeedback);
skipWithoutFeedback.addEventListener('click', skipCurrentLead);
reviewPlan.addEventListener('click', reviewCurrentPlan);
closeBrief.addEventListener('click', closePlanPanel);
showResult.addEventListener('click', showResultPage);
closeResult.addEventListener('click', closeResultPage);
backToLead.addEventListener('click', closeResultPage);
scoutNow.addEventListener('click', scoutForLead);

petWrap.addEventListener('pointerdown', (event) => {
  dragging = { x: event.screenX, y: event.screenY, moved: false };
  petWrap.classList.add('dragging');
  petWrap.setPointerCapture(event.pointerId);
});

petWrap.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.screenX - dragging.x;
  const dy = event.screenY - dragging.y;
  if (Math.abs(dx) + Math.abs(dy) > 2) dragging.moved = true;
  dragging.x = event.screenX;
  dragging.y = event.screenY;
  bridge.moveBy(dx, dy);
  animateWhileCursorMoves();
});

petWrap.addEventListener('pointerup', (event) => {
  petWrap.releasePointerCapture(event.pointerId);
  petWrap.classList.remove('dragging');
  if (dragging && !dragging.moved) scoutForLead();
  dragging = null;
});

window.addEventListener('pointermove', (event) => {
  followPreferenceButterfly(event);
  animateWhileCursorMoves();
});

pin.addEventListener('click', async (event) => {
  event.stopPropagation();
  pinned = await bridge.setAlwaysOnTop(!pinned);
  pin.style.opacity = pinned ? '1' : '0.48';
});

resetPet.addEventListener('click', (event) => {
  event.stopPropagation();
  resetPetProfile();
});

resetPetLead.addEventListener('click', (event) => {
  event.stopPropagation();
  resetPetProfile();
});

minimize.addEventListener('click', (event) => {
  event.stopPropagation();
  bridge.minimize();
});

quit.addEventListener('click', (event) => {
  event.stopPropagation();
  if (!window.confirm('Quit Opportunity Pet?')) return;
  bridge.quit();
});

async function watchGlobalCursor() {
  const point = await bridge.getCursorPosition();
  if (
    point &&
    Number.isFinite(point.clientX) &&
    Number.isFinite(point.clientY) &&
    document.body.dataset.view === 'preferences' &&
    preferenceSetup.dataset.step === 'role' &&
    scoutButterfly.classList.contains('visible')
  ) {
    setPreferenceButterflyPoint(point.clientX, point.clientY);
  }
  if (point && lastCursor && (Math.abs(point.x - lastCursor.x) > 1 || Math.abs(point.y - lastCursor.y) > 1)) {
    animateWhileCursorMoves();
  }
  if (point) lastCursor = point;
}

renderPreferenceChoices();
renderFeedbackChoices();
if (pendingGenerationJobId && petProfile?.generationJobId === pendingGenerationJobId) {
  setPendingGenerationJob('');
}
bridge.getMahScoutSetup().catch(() => null).then(setup => {
  scoutSetupReady = Boolean(setup?.started);
  applyPetProfile();
});
checkMahPetCreation();
refreshDailyScout(false, true, true).then(() => refreshDailyScout());
setInterval(() => {
  if (['running', 'waiting'].includes(dailyScoutResult?.state)) refreshDailyScout();
  else refreshDailyScout(false, false);
}, 15000);
// The MAH task owns new pet creation. Keep old job files without letting a late
// legacy job silently replace a pet activated by the current MAH session.
updateGeneratePetButton();
bridge.getMahStatus().then((status) => {
  mahStatus = status;
  approveLead.textContent = 'Make this happen →';
  document.getElementById('mahConnection').textContent = status.message || status.label || 'MAH status available.';
}).catch((error) => {
  mahStatus = { connected: false, mode: 'unavailable' };
  approveLead.textContent = 'Make this happen →';
  approveLead.disabled = false;
  document.getElementById('mahConnection').textContent = `MAH connection unavailable: ${error.message || error}`;
});
bridge.registerMahProjectEntry({
  key: 'opportunity-pet',
  title: 'Opportunity Pet',
  launchUrl: 'opportunity-pet://open',
  launchSurfaces: ['mah-project', 'desktop']
}).catch(() => {
  // Status messaging already explains whether the production MAH connection is available.
});
if (importedSpriteSheet) {
  spritePreview.src = importedSpriteSheet;
  spritePreview.classList.add('visible');
  updatePipeline('ready');
}
preloadActionFrames(actions).then((loaded) => {
  if (!loaded) return;
  const watchingButterfly = document.body.dataset.view === 'preferences' && scoutButterfly.classList.contains('visible');
  if (watchingButterfly) setPreferenceGazeFrame(preferenceGazeFrame);
  else stopAnimationOnFirstFrame('idle');
  scheduleAmbient();
  scheduleScouting();
});
setInterval(watchGlobalCursor, 33);
