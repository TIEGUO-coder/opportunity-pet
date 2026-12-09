const content = {
  evidence: '<p>Public listings show paid sales of comparable stream assets. A buyer review on another listing mentions panels that did not fit.</p><p>These are starting points for research. Demand for this particular offer still needs validation.</p><a href="https://littlecozyclub.gumroad.com/l/cottoncandy2" target="_blank" rel="noopener">Comparable product</a> · <a href="https://digituscreative.gumroad.com/l/CozyNatureRoomStreamOverlay" target="_blank" rel="noopener">Buyer feedback</a>',
  offer: '<p>For first-time streamers, try three matching looping screens with a screenshot-based import guide.</p><p>Verify dimensions, formats, and setup steps with real users before considering a full digital pack on Gumroad.</p>',
  test: '<p>Make one sample and ask three new streamers to install it. Record where they get stuck and discuss whether they would pay for the full pack.</p><p>This is an opportunity concept. Real feedback will inform the next step.</p>'
};
const tabs = document.querySelectorAll('[role="tab"]');
const detail = document.getElementById('detail');
function selectTab(tab) {
  tabs.forEach(item => { item.setAttribute('aria-selected', String(item === tab)); item.tabIndex = item === tab ? 0 : -1; });
  detail.innerHTML = content[tab.id.replace('tab-', '')];
  detail.setAttribute('aria-labelledby', tab.id);
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const keys = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (event.key in keys) { event.preventDefault(); tabs[keys[event.key]].focus(); selectTab(tabs[keys[event.key]]); }
  });
});
selectTab(tabs[0]);
const handoff = document.getElementById('handoff');
handoff.setAttribute('aria-expanded', 'false');
handoff.setAttribute('aria-controls', 'handoff-content');
handoff.addEventListener('click', () => {
  const panel = document.getElementById('handoff-content');
  panel.hidden = !panel.hidden;
  handoff.setAttribute('aria-expanded', String(!panel.hidden));
});
const motion = document.getElementById('motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
let stage = 0;
let elapsed = 0;
let previousTime = null;
let frameIndex = -1;
const pet = document.getElementById('pet-frame');
const stages = document.querySelectorAll('[data-stage]');
const views = document.querySelectorAll('[data-view]');
const status = document.getElementById('pet-status');
const frames = Array.from({ length: 8 }, (_, index) => 'assets/walk_00' + (index + 1) + '.png');
frames.forEach(src => { const image = new Image(); image.src = src; });
function showStage(nextStage) {
  stage = nextStage;
  elapsed = 0;
  frameIndex = -1;
  stages.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.stage) === stage)));
  views.forEach(view => { view.hidden = Number(view.dataset.view) !== stage; });
  status.textContent = ['On opportunity patrol.', 'Boss, what do you think?', 'Brief handed to MAH.'][stage];
  pet.src = 'assets/iron.png';
  pet.classList.toggle('walking', stage === 0 && !paused);
}
function updateMotion() {
  document.body.classList.toggle('paused', paused);
  motion.textContent = paused ? 'Play motion' : 'Pause motion';
  motion.setAttribute('aria-pressed', String(paused));
  pet.classList.toggle('walking', stage === 0 && !paused);
  if (paused) pet.src = 'assets/iron.png';
}
motion.addEventListener('click', () => { paused = !paused; previousTime = null; updateMotion(); });
reducedMotion.addEventListener('change', event => { paused = event.matches; updateMotion(); });
stages.forEach(button => button.addEventListener('click', () => { paused = true; showStage(Number(button.dataset.stage)); updateMotion(); }));
document.getElementById('approve-demo').addEventListener('click', () => { showStage(2); });
document.getElementById('skip-demo').addEventListener('click', () => { showStage(0); });
document.getElementById('replay').addEventListener('click', () => { paused = reducedMotion.matches; showStage(0); updateMotion(); });
function tick(time) {
  const delta = previousTime === null ? 0 : Math.min(time - previousTime, 100);
  previousTime = time;
  if (!paused && !document.hidden) {
    elapsed += delta;
    if (elapsed >= 6500) showStage((stage + 1) % 3);
    if (stage === 0) {
      const nextFrame = Math.floor(elapsed / 130) % frames.length;
      if (frameIndex !== nextFrame) { pet.src = frames[nextFrame]; frameIndex = nextFrame; }
    }
  }
  requestAnimationFrame(tick);
}
showStage(0);
updateMotion();
requestAnimationFrame(tick);
