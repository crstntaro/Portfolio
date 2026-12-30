import { mountDojoContent, projects } from './assets/dojo-content.js?v=story-20261231';
import { mountProjectPreview } from './assets/project-preview.js?v=story-20261231';
import { writeScrollInk } from './assets/scroll-ink.js';
import { mountTextEdition } from './assets/text-edition.js?v=story-20261230';
import { mountDojoTransition } from './assets/dojo-transition.js';

const $ = selector => document.querySelector(selector);
const experience = $('#experience');
const plain = $('#plain-portfolio');
const panel = $('#interior-panel');
const contentHost = $('#interior-content');
const canvas = $('#dojo-canvas');
const sakura = $('#sakura-fall');
const roomLocations = $('#room-locations');
const locationLinks = [...roomLocations.querySelectorAll('a')];
const directory = $('#dojo-directory');
const entrance = $('#enter-dojo');
const cloudWelcome = $('#cloud-welcome');
const cloudActions = $('.cloud-actions');
const cloudStatus = $('#cloud-status');
let content;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const textEdition = mountTextEdition(plain, reduced);
mountProjectPreview(document);
const colorPreference = matchMedia('(prefers-color-scheme: dark)');
const stations = ['about', 'work', 'practice', 'contact', 'ink'];
const projectRoutes = new Set(projects.map(project => `project-${project.key}`));
const inside = target => target === 'hub' || stations.includes(target);
const fallback = () => ({ travelTo: async () => {}, setMotion() {}, resize() {}, dispose() {} });

let theme = document.documentElement.dataset.theme;
let explicitTheme = false;
try { explicitTheme = ['day', 'night'].includes(localStorage.getItem('dojo-theme')); } catch { /* Storage is optional. */ }
let stage = 'sky';
let current = { target: 'sky' };
let pending = current;
let navigation = 0;
let scene;
let sceneReady;
let arrival;
let arrivalReady;
let textMode = false;
let entered = false;
let press;
let galleryPosition = 0;
let scrollAnimations = [];
let labelFrame;
let exploredRoom = false;
let dojoEntry = 0;
let returnReadingId = 'plain-home';
const dojoTransition = mountDojoTransition({
  reducedMotion: reduced,
  sourceCanvas: $('.reading-sakura-hero'),
  onCancel: () => enterTextMode(returnReadingId),
});

function setInkWords(element, message) {
  element.replaceChildren(...message.split(/\s+/).flatMap((word, index) => {
    const mark = document.createElement('span');
    mark.className = 'ink-word';
    mark.style.setProperty('--word-index', index);
    mark.textContent = word;
    return index ? [' ', mark] : [mark];
  }));
}

for (const element of [$('#intro-title'), $('.courtyard-role'), ...document.querySelectorAll('.scene-link > span:not([aria-hidden])')]) {
  element.classList.add('ink-written');
  setInkWords(element, element.textContent.trim());
}

function show(node, visible) {
  node.hidden = !visible;
  node.inert = !visible;
}

function placeSceneLink(link, point) {
  link.style.setProperty('--scene-x', `${Math.round(point.x)}px`);
  link.style.setProperty('--scene-y', `${Math.round(point.y)}px`);
}

function dismissRoomGuide() {
  if (exploredRoom) return;
  exploredRoom = true;
  experience.dataset.explored = '';
  $('#look-guide').classList.add('is-dismissed');
}

function updateRoomLocations() {
  if (stage === 'interior' && current.target === 'hub') {
    const points = scene?.getRoomLabels?.() ?? {};
    for (const link of locationLinks) {
      const point = points[link.dataset.destination];
      const visible = Boolean(point?.visible && point.y > 68 && point.y < canvas.clientHeight - 49);
      if (visible) placeSceneLink(link, point);
      show(link, visible);
    }
  }
  labelFrame = requestAnimationFrame(updateRoomLocations);
}

function positionWorldControls() {
  const webgl = experience.dataset.renderer === 'webgl';
  const garden = stage === 'exterior' && current.target === 'garden';
  const water = stage === 'exterior' && current.target === 'pond';
  const pond = garden || water ? scene?.getPondPoint?.() : null;
  const pondLink = $('#pond-link');
  const ripple = $('#pond-ripple');
  show(pondLink, garden && Boolean(pond?.visible));
  if (pond?.visible) placeSceneLink(water ? ripple : pondLink, pond);

  const lamp = $('#theme-toggle');
  const lampFits = point => {
    if (point.x < 22 || point.x > canvas.clientWidth - 22 || point.y < 82 || point.y > canvas.clientHeight - 90) return false;
    const labels = garden ? [entrance, pondLink] : current.target === 'hub' ? locationLinks : [];
    return !labels.some(link => {
      if (link.hidden) return false;
      const rect = link.getBoundingClientRect();
      return point.x + 22 > rect.left && point.x - 22 < rect.right && point.y + 22 > rect.top && point.y - 22 < rect.bottom;
    });
  };
  const point = panel.hidden && (stage === 'exterior' || stage === 'interior') ? scene?.getLightControl?.(lampFits) : null;
  const visible = point?.visible;
  show(lamp, Boolean(visible) || (!webgl && panel.hidden && (garden || stage === 'interior')));
  if (visible) {
    placeSceneLink(lamp, point);
  } else {
    lamp.style.removeProperty('--scene-x');
    lamp.style.removeProperty('--scene-y');
  }
}

let controlFrame;
function trackWorldControls() {
  positionWorldControls();
  if (stage === 'interior') controlFrame = requestAnimationFrame(trackWorldControls);
}

function positionEntrance() {
  if (entrance.hidden) return;
  const point = scene?.getEntrancePoint?.();
  if (point?.visible) placeSceneLink(entrance, point);
}

function setStage(value) {
  stage = value;
  press = null;
  delete canvas.dataset.dragging;
  canvas.style.cursor = '';
  experience.dataset.stage = value;
  document.documentElement.dataset.stage = value;
  const exterior = value === 'exterior';
  const interior = value === 'interior';
  const canLook = interior && experience.dataset.renderer === 'webgl';
  const inRoom = interior && current.target === 'hub';
  experience.dataset.look = canLook ? 'available' : 'off';
  canvas.tabIndex = canLook ? 0 : -1;
  if (canLook) canvas.setAttribute('aria-describedby', 'room-keyboard');
  else canvas.removeAttribute('aria-describedby');
  const guide = $('#look-guide');
  const guideFading = value === 'travelling' && current.target === 'hub' && !guide.hidden && exploredRoom;
  show(guide, canLook && inRoom && !exploredRoom || guideFading);
  show($('#reset-view'), canLook && inRoom);
  show(cloudWelcome, value === 'sky' || value === 'arrival');
  cloudActions.inert = value !== 'sky';
  if (value !== 'sky') cloudStatus.textContent = '';
  show($('#introduction'), exterior && current.target === 'garden');
  show(entrance, exterior && current.target === 'garden');
  positionEntrance();
  show(directory, interior);
  directory.open = inRoom && !canLook;
  show(roomLocations, inRoom && canLook);
  roomLocations.toggleAttribute('data-written', inRoom && canLook);
  cancelAnimationFrame(labelFrame);
  if (inRoom && canLook) updateRoomLocations();
  show($('#pond-caption'), exterior && current.target === 'pond');
  show($('#room-overview'), interior && !inRoom);
  show($('#read-shortcut'), exterior || inRoom);
  cancelAnimationFrame(controlFrame);
  trackWorldControls();
  show($('#skip-flight'), ['arrival', 'entering', 'travelling'].includes(value));
}

function announce(message) { $('#scene-announcement').textContent = message; }

function updatePageTheme() {
  document.documentElement.style.colorScheme = textMode || theme === 'night' ? 'dark' : 'light';
  $('meta[name="theme-color"]').content = textMode ? '#211c19' : theme === 'night' ? '#14202a' : '#e9e4da';
}

function setTheme(value, { persist = true, instant = false } = {}) {
  theme = value === 'night' ? 'night' : 'day';
  const night = theme === 'night';
  document.documentElement.dataset.theme = theme;
  updatePageTheme();
  document.querySelectorAll('[data-theme-toggle]').forEach(button => {
    const action = `Switch to ${night ? 'day' : 'night'} mode`;
    button.setAttribute('aria-pressed', String(night));
    button.setAttribute('aria-label', action);
    button.title = action;
  });
  if (persist) {
    explicitTheme = true;
    try { localStorage.setItem('dojo-theme', theme); } catch { /* Keep the preference for this visit. */ }
  }
  scene?.setTheme?.(theme, { instant: instant || reduced.matches || textMode || document.hidden });
}

function readRoute() {
  const hash = location.hash.slice(1);
  if (stations.includes(hash) || hash === 'pond') return { target: hash };
  if (hash === 'dojo') return { target: 'hub' };
  if (projectRoutes.has(hash)) return { target: 'work', project: hash };
  if (hash === 'archive') return { target: 'work' };
  if (hash === 'garden') return { target: 'garden' };
  if (hash === 'explore') return { target: 'hub', fromSky: true };
  return { target: 'sky' };
}

function markNavigation(target) {
  experience.dataset.section = target;
  for (const link of $('#dojo-navigation').querySelectorAll('a')) {
    if (link.dataset.destination === target) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (target === 'hub') $('#room-overview').setAttribute('aria-current', 'page');
  else $('#room-overview').removeAttribute('aria-current');
}

function finishScrollEffects() {
  scrollAnimations.forEach(animation => animation.cancel());
  scrollAnimations = [];
  sakura.replaceChildren();
}

function playScrollEffects(active, opening) {
  finishScrollEffects();
  if (reduced.matches) return;
  const unrollDuration = 980;
  if (opening) {
    const timing = { duration: unrollDuration, easing: 'cubic-bezier(.43,.12,.25,1)' };
    const rollerTravel = Math.max(0, panel.offsetHeight - 24);
    scrollAnimations.push(panel.animate([
      { clipPath: `inset(-15px -18px ${rollerTravel - 13}px -18px)` },
      { clipPath: 'inset(-15px -18px -13px -18px)' },
    ], timing));
    scrollAnimations.push($('.scroll-roller-bottom').animate([
      { transform: `translateY(${-rollerTravel}px)` }, { transform: 'translateY(0)' },
    ], timing));

    const petals = document.createDocumentFragment();
    const count = matchMedia('(max-width: 690px)').matches ? 18 : 29;
    for (let index = 0; index < count; index++) {
      const petal = document.createElement('span');
      petal.className = 'sakura-petal';
      petal.style.setProperty('--petal-left', `${(index + Math.random()) / count * 101}%`);
      petal.style.setProperty('--petal-size', `${8 + Math.random() * 14}px`);
      petal.style.setProperty('--petal-duration', `${2 + Math.random() * 1.45}s`);
      petal.style.setProperty('--petal-delay', `${Math.random() * .68}s`);
      petal.style.setProperty('--petal-drift', `${Math.random() * 19 - 9.5}vw`);
      petal.style.setProperty('--petal-start', `${Math.floor(Math.random() * 360)}deg`);
      petal.style.setProperty('--petal-pink', index % 3 ? '#e8a4b6' : '#f3c3c7');
      petal.style.setProperty('--petal-edge', index % 3 ? '#cb6c864d' : '#a8648244');
      petal.addEventListener('animationend', () => petal.remove(), { once: true });
      petals.append(petal);
    }
    sakura.append(petals);
  }
  const writingStart = opening ? unrollDuration + 70 : 60;
  scrollAnimations.push(...writeScrollInk(active, contentHost, writingStart));
  const top = contentHost.getBoundingClientRect().top;
  for (const image of active.querySelectorAll('img')) {
    if (image.closest('[data-demo]')) continue;
    const distance = Math.max(0, image.getBoundingClientRect().top - top);
    const reveal = image.animate([
      { opacity: 0, filter: 'blur(5px) saturate(.64)', transform: 'translateY(5px)' },
      { opacity: 1, filter: 'none', transform: 'none' },
    ], { delay: writingStart + 110 + Math.min(680, distance * 1.05), duration: 820, easing: 'ease-out', fill: 'backwards' });
    scrollAnimations.push(reveal);
    if (image.complete && image.naturalWidth) continue;
    reveal.pause();
    image.decode().catch(() => {}).then(() => { if (reveal.playState === 'paused') reveal.play(); });
  }
}

function renderPage(route, focus) {
  const hasPanel = stations.includes(route.target);
  const opening = panel.hidden || current.target !== route.target;
  current = route;
  markNavigation(route.target);
  panel.toggleAttribute('data-scroll', hasPanel);
  show(panel, hasPanel);
  setStage(route.target === 'sky' ? 'sky' : inside(route.target) ? 'interior' : 'exterior');
  if (route.target === 'sky') {
    cloudStatus.textContent = '';
    if (scene) scene.travelTo('sky', { instant: true });
    else arrivalReady ??= loadArrival();
    syncMotion();
    if (focus) $('#cloud-title').focus({ preventScroll: true });
    return;
  }

  if (hasPanel) {
    content ??= mountDojoContent(contentHost);
    const { active, heading } = content.showSection(route.target, route.project);
    contentHost.scrollTo({ top: route.target === 'work' && !route.project ? galleryPosition : 0, behavior: 'instant' });
    playScrollEffects(active, opening);
    if (focus) heading.focus({ preventScroll: true });
    return;
  }

  finishScrollEffects();
  if (!focus) return;
  if (route.target === 'garden') $('#intro-title').focus({ preventScroll: true });
  if (route.target === 'pond') $('#pond-ripple').focus({ preventScroll: true });
  if (route.target === 'hub') {
    const focusTarget = experience.dataset.renderer === 'webgl' ? canvas : directory.querySelector('summary');
    focusTarget.focus({ preventScroll: true });
    announce('Room view. Choose an object or its label to open its scroll. Drag or use the arrow keys to look around.');
  }
}

async function navigate(route, { instant = false, history = true, focus = true } = {}) {
  const { target, project, fromSky } = route;
  if (!inside(target) && !['sky', 'garden', 'pond'].includes(target)) return;
  if (current.target === 'hub' && stations.includes(target)) dismissRoomGuide();
  const token = ++navigation;
  pending = route;
  if (current.target === 'work' && !current.project && !panel.hidden) galleryPosition = contentHost.scrollTop;
  if (history) {
    const hash = '#' + (project || (target === 'hub' ? 'dojo' : target === 'sky' ? 'home' : target));
    if (location.hash !== hash) window.history.pushState(null, '', hash);
  }
  if (target === 'sky') {
    delete experience.dataset.gardenLoading;
    entered = false;
    renderPage(route, focus);
    return;
  }

  const showGardenWhileLoading = target === 'garden' && instant && !scene && !experience.hasAttribute('data-dojo-bridge');
  if (showGardenWhileLoading) {
    experience.dataset.gardenLoading = '';
    renderPage(route, focus);
  }
  if (!scene) {
    if (fromSky) cloudStatus.textContent = 'Preparing the dojo…';
    await (sceneReady ??= loadScene());
  }
  if (token !== navigation || textMode) return;
  instant ||= reduced.matches || experience.dataset.renderer === 'fallback';
  scene.setMotion(reduced.matches || document.hidden);

  const travel = async (pose, duration) => {
    experience.dataset.pose = pose;
    await scene.travelTo(pose, { duration, instant });
    if (token === navigation && !textMode) delete experience.dataset.gardenLoading;
  };

  if (fromSky && !instant) {
    await arrival.preparePainting();
    if (token !== navigation || textMode) return;
    await travel('sky', 0);
    if (token !== navigation || textMode) return;
    setStage('arrival');
    $('#skip-flight').focus({ preventScroll: true });
    await travel('gate', 3050);
    if (token !== navigation || textMode) return;
  }

  if (inside(target) && entered) {
    const needsCamera = target !== current.target || stage !== 'interior' || instant;
    if (needsCamera) {
      finishScrollEffects();
      show(panel, false);
      setStage('travelling');
      await travel(target, target === 'hub' ? 800 : 980);
      if (token !== navigation || textMode) return;
    }
    renderPage(route, focus);
    return;
  }

  if (target === 'pond' && experience.dataset.renderer !== 'webgl') route = { target: 'garden' };
  finishScrollEffects();
  show(panel, false);
  if (!showGardenWhileLoading) setStage(inside(target) ? 'entering' : 'travelling');
  if (inside(target)) {
    // The first approach crosses the actual center of the doorway before any station view.
    await travel('hub', 2250);
    if (token !== navigation || textMode) return;
    entered = true;
    if (target !== 'hub') {
      await travel(target, 980);
      if (token !== navigation || textMode) return;
    }
    renderPage(route, focus);
  } else {
    await travel(route.target === 'pond' ? 'pond' : 'gate', entered ? 1750 : 1150);
    if (token !== navigation || textMode) return;
    entered = false;
    renderPage(route, focus && !showGardenWhileLoading);
  }
}

function readTextRoute() {
  const id = location.hash.slice(1);
  return !id || id === 'plain-portfolio' ? 'plain-home' : textEdition.has(id) ? id : null;
}

function enterTextMode(id = 'plain-home', { history = true } = {}) {
  if (location.pathname.endsWith('/dojo.html')) {
    const route = { 'plain-home': 'home', 'plain-about': 'about', 'plain-work': 'nippon', 'plain-skills': 'skills', 'plain-contact': 'contact', 'plain-footer': 'footer' }[id] || 'home';
    location.href = './#' + route;
    return;
  }
  dojoEntry++;
  dojoTransition.cancel();
  delete experience.dataset.dojoBridge;
  delete experience.dataset.gardenLoading;
  if (textMode) {
    textEdition.navigate(id);
    return;
  }
  if (history) {
    const dojoHash = stage === 'sky' && pending.fromSky ? '#home' : location.hash;
    if (dojoHash !== location.hash) window.history.replaceState(null, '', dojoHash);
    window.history.pushState(null, '', '#' + id);
  }
  navigation++;
  textMode = true;
  updatePageTheme();
  finishScrollEffects();
  cancelAnimationFrame(labelFrame);
  cancelAnimationFrame(controlFrame);
  syncMotion();
  show(experience, false);
  show(plain, true);
  document.documentElement.classList.remove('dojo-app');
  $('#return-experience').hidden = false;
  textEdition.open(id);
  plain.focus({ preventScroll: true });
}

async function waitForDojoFrame(isCurrent) {
  const preparedScene = scene;
  if (experience.dataset.renderer !== 'webgl' || !preparedScene?.getState) return;
  const previousFrames = preparedScene.getState().renderer.frames;
  preparedScene.setMotion(reduced.matches || document.hidden);
  await new Promise(resolve => {
    function check() {
      if (!isCurrent() || scene !== preparedScene || experience.dataset.renderer !== 'webgl') {
        resolve();
        return;
      }
      const state = preparedScene.getState();
      const pose = pending.target === 'garden' ? 'gate' : pending.target;
      if (state.ready && state.webgl && !state.moving && state.destination === pose && state.renderer.frames > previousFrames) resolve();
      else requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  });
}

async function returnToExperience(route, { readingId = 'plain-home' } = {}) {
  const entry = ++dojoEntry;
  const bridge = textMode;
  if (bridge) {
    returnReadingId = readingId;
    dojoTransition.begin();
    experience.dataset.dojoBridge = 'loading';
    delete experience.dataset.gardenLoading;
  }
  textEdition.close();
  textMode = false;
  updatePageTheme();
  show(plain, false);
  show(experience, true);
  if (bridge) experience.inert = true;
  document.documentElement.classList.add('dojo-app');
  scene?.setMotion(reduced.matches || document.hidden);
  scene?.resize();
  const isCurrent = () => entry === dojoEntry && !textMode;
  await navigate(route, { instant: true, history: false, focus: !bridge });
  if (!isCurrent() || !bridge) return;
  await scene?.assetsReady;
  if (!isCurrent()) return;
  await waitForDojoFrame(isCurrent);
  if (!isCurrent()) return;
  if (experience.dataset.renderer === 'fallback') delete experience.dataset.dojoBridge;
  await dojoTransition.reveal();
  if (!isCurrent()) return;
  delete experience.dataset.dojoBridge;
  experience.inert = false;
  renderPage(current, true);
}

function skipTravel() { navigate(pending, { instant: true, history: false }); }

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
  const link = event.target.closest('[data-destination]');
  if (!link) return;
  event.preventDefault();
  navigate({ target: link.dataset.destination, project: link.dataset.project });
});

$('#explore-dojo').addEventListener('click', event => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  if (stage === 'sky' && pending.fromSky !== true) navigate({ target: 'hub', fromSky: true });
});
$('#cloud-read').addEventListener('click', event => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  enterTextMode();
});
$('#skip-content').addEventListener('click', event => {
  event.preventDefault();
  enterTextMode();
  $('#plain-home h1').setAttribute('tabindex', '-1');
  $('#plain-home h1').focus({ preventScroll: true });
});
$('#open-text-edition').addEventListener('click', () => enterTextMode());
$('#return-experience').addEventListener('click', () => {
  const readingId = readTextRoute() || 'plain-home';
  window.history.pushState(null, '', '#garden');
  returnToExperience({ target: 'garden' }, { readingId });
});
$('#skip-flight').addEventListener('click', skipTravel);
$('#pond-ripple').addEventListener('click', () => scene?.ripplePond?.());
$('#reset-view').addEventListener('click', () => scene?.centerView?.());

document.querySelectorAll('[data-theme-toggle]').forEach(button => {
  button.addEventListener('click', () => setTheme(theme === 'night' ? 'day' : 'night'));
});
colorPreference.addEventListener('change', () => { if (!explicitTheme) setTheme(colorPreference.matches ? 'night' : 'day', { persist: false }); });
reduced.addEventListener('change', () => {
  if (reduced.matches) finishScrollEffects();
  syncMotion();
  if (reduced.matches && ['arrival', 'entering', 'travelling'].includes(stage) && !textMode) skipTravel();
});
let queuedRestore;
function restoreRoute() {
  clearTimeout(queuedRestore);
  queuedRestore = setTimeout(() => {
    const edition = readTextRoute();
    if (edition) {
      if (textMode) textEdition.navigate(edition, { scroll: false });
      else enterTextMode(edition, { history: false });
    } else if (textMode) {
      returnToExperience(readRoute());
    } else {
      navigate(readRoute(), { instant: true, history: false });
    }
  }, 0);
}
window.addEventListener('popstate', restoreRoute);
window.addEventListener('hashchange', restoreRoute);
window.addEventListener('resize', () => {
  scene?.resize();
  if (!scene) arrival?.refreshPreview();
  positionEntrance();
  positionWorldControls();
}, { passive: true });
document.addEventListener('visibilitychange', syncMotion);
document.addEventListener('keydown', event => {
  if (textMode || event.key !== 'Escape') return;
  if (['arrival', 'entering', 'travelling'].includes(stage)) skipTravel();
  else if (stage === 'interior' && current.target !== 'hub') navigate({ target: 'hub' });
  else if (current.target === 'pond') navigate({ target: 'garden' });
});

function stopPress() {
  press = null;
  delete canvas.dataset.dragging;
}

function dismissOpenScroll() {
  if (stage !== 'interior' || panel.hidden) return false;
  if (!panel.getAnimations().some(animation => animation.playState === 'running')) navigate({ target: 'hub' });
  return true;
}

$('.scene-backdrop').addEventListener('click', dismissOpenScroll);

canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  press = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, dragged: false };
  if (experience.dataset.look === 'available') canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointercancel', stopPress);
canvas.addEventListener('lostpointercapture', stopPress);
canvas.addEventListener('pointermove', event => {
  if (experience.dataset.look !== 'available') {
    if (stage === 'exterior' && current.target === 'garden' && event.pointerType !== 'touch') {
      canvas.style.cursor = scene?.getLocationAt?.(event.clientX, event.clientY) ? 'pointer' : '';
    }
    return;
  }
  if (press?.id === event.pointerId) {
    if (!press.dragged && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6) return;
    const sensitivity = Math.max(.004, Math.min(.011, Math.PI * 1.8 / canvas.clientWidth));
    const moved = scene?.lookAround?.((press.lastX - event.clientX) * sensitivity, (event.clientY - press.lastY) * sensitivity * .78);
    press.lastX = event.clientX;
    press.lastY = event.clientY;
    if (moved) {
      if (current.target === 'hub') dismissRoomGuide();
      press.dragged = true;
      canvas.style.cursor = '';
      canvas.dataset.dragging = '';
    }
    return;
  }
  if (event.pointerType !== 'touch') {
    const shiba = scene?.isShibaAt?.(event.clientX, event.clientY);
    const location = current.target === 'hub' && scene?.getLocationAt?.(event.clientX, event.clientY);
    canvas.style.cursor = shiba || location ? 'pointer' : '';
  }
});
canvas.addEventListener('pointerup', event => {
  const start = press;
  if (start?.id !== event.pointerId) return;
  stopPress();
  if (start.dragged || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) return;
  if (stage !== 'exterior' && stage !== 'interior') return;
  if (dismissOpenScroll()) return;
  if (stage === 'interior' && scene?.isShibaAt?.(event.clientX, event.clientY) && greetShiba()) return;
  if (current.target === 'hub' || current.target === 'garden') {
    const target = scene?.getLocationAt?.(event.clientX, event.clientY);
    if (target) { navigate({ target }); return; }
  }
  if (stage === 'exterior' && scene?.ripplePond?.(event.clientX, event.clientY)) return;
  if (scene?.isLanternAt?.(event.clientX, event.clientY)) {
    setTheme(theme === 'night' ? 'day' : 'night');
  }
});

function greetShiba() {
  if (!scene?.greetShiba?.()) return false;
  announce('The Shiba perks up in surprise.');
  return true;
}

canvas.addEventListener('keydown', event => {
  if (experience.dataset.look !== 'available') return;
  if (event.key === 'Enter' && greetShiba()) {
    event.preventDefault();
    return;
  }
  if (event.key === 'Home') {
    event.preventDefault();
    scene?.centerView?.();
    return;
  }
  const turn = { ArrowLeft: [-.17, 0], ArrowRight: [.17, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[event.key];
  if (!turn) return;
  event.preventDefault();
  if (scene?.lookAround?.(...turn) && current.target === 'hub') dismissRoomGuide();
});

function syncMotion() {
  const hidden = textMode || document.hidden;
  if (scene) scene.setMotion(hidden || reduced.matches);
  else if (stage === 'sky' && !hidden) arrival?.startPreview(reduced.matches);
  else arrival?.stopPreview();
}

async function loadArrival() {
  try {
    const { createDojoArrival } = await import('./assets/dojo-arrival.js?v=roof-dragon');
    arrival = createDojoArrival(canvas, () => {
      experience.dataset.preview = 'fallback';
    });
    experience.dataset.preview = 'ready';
    if (pending.target === 'sky' || pending.fromSky) syncMotion();
  } catch {
    experience.dataset.preview = 'fallback';
  }
  return arrival;
}

async function loadScene() {
  function useFallback() {
    if (scene) scene.dispose();
    else arrival?.dispose();
    scene = fallback();
    experience.classList.add('scene-unavailable');
    experience.dataset.preview = 'fallback';
    experience.dataset.renderer = 'fallback';
  }
  try {
    const [{ createDojoScene }, arrivalScene] = await Promise.all([
      import('./assets/dojo-scene.js?v=sakura-dojo-20261214'), arrivalReady ??= loadArrival(),
    ]);
    const result = await createDojoScene({ canvas, arrivalScene, theme, onFailure: () => {
      if (!scene || experience.dataset.renderer === 'fallback') return;
      useFallback();
      if (!textMode) navigate(pending, { instant: true, history: false });
    } });
    if (!result) throw new Error('Scene unavailable');
    scene = result;
    experience.dataset.renderer = 'webgl';
  } catch {
    useFallback();
  }
  syncMotion();
  scene.setTheme?.(theme, { instant: true });
}

const initialEdition = readTextRoute();
if (initialEdition) {
  enterTextMode(initialEdition, { history: false });
} else {
  show(plain, false);
  show(experience, true);
  document.documentElement.classList.add('dojo-app');
  const route = readRoute();
  setStage('sky');
  if (route.fromSky) window.history.replaceState(null, '', '#dojo');
  navigate(route, { instant: !route.fromSky, history: false, focus: false });
}
document.documentElement.classList.remove('dojo-boot');
setTheme(theme, { persist: false, instant: true });
