import Lenis from './vendor/lenis.mjs';
import { mountReadingSpatial } from './reading-spatial.js?v=flow-20261230';

const ids = ['plain-home', 'plain-about', 'plain-work', 'plain-skills', 'plain-contact', 'plain-footer'];
const labels = ['Arrival', 'The person', 'Selected work', 'The practice', 'Your next chapter', 'After hours'];
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const ease = n => n * n * (3 - 2 * n);
const settle = (a, b, value) => ease(clamp((value - a) / (b - a)));

export function mountReadingRooms(root, reducedMotion, { prepare, reveal, onChange, onMode }) {
  const sections = ids.map(id => root.querySelector('#' + id));
  const markers = sections.map(section => {
    const marker = document.createComment('Reading section position'); section.before(marker); return marker;
  });
  const prepared = new Map(), revealed = new Set();
  let enabled = false, requested = false, current = 0, stage, rooms = [], controls, status, spatial, scroll, shutters;
  let records = [], offset = 0, maximum = 0, frame = 0, layoutFrame = 0, lastY = NaN, visible = -1;
  let cover = 0, coverTween, navigation = 0, navigationActive = false, layoutObserver;
  let inputVersion = 0, mountVersion = 0;
  let startupPending = false, startupIndex = 0;

  function warm(index) {
    if (index < 0 || index >= sections.length) return Promise.resolve();
    if (!prepared.has(index)) prepared.set(index, Promise.resolve(prepare(sections[index])).catch(() => {}));
    return prepared.get(index);
  }
  function syncScroll() {
    const allowed = enabled && !root.inert && !document.hidden && !document.querySelector('dialog[open]');
    if (!allowed) { scroll?.destroy(); scroll = undefined; return; }
    if (!scroll) scroll = new Lenis({
      autoRaf: false, lerp: .085, syncTouch: false, anchors: false, allowNestedScroll: false,
      prevent: node => !!node.closest('dialog[open],textarea,select,[contenteditable],.reading-project-track,.client-review-grid,.reading-room-tabs,.dojo-invitation-panel'),
    });
    wake();
  }
  function updateControls() {
    status.textContent = String(current + 1).padStart(2, '0') + ' / ' + labels[current];
    controls.querySelectorAll('[data-room-dot]').forEach((button, index) => button.setAttribute('aria-current', index === current ? 'step' : 'false'));
  }
  function show(index) {
    if (visible === index) return;
    visible = index;
    rooms.forEach((room, i) => {
      const active = i === index;
      room.style.visibility = active ? 'visible' : 'hidden'; room.style.opacity = active ? '1' : '0';
      room.inert = !active; room.dataset.roomActive = String(active); room.setAttribute('aria-hidden', String(!active));
    });
    if (!revealed.has(index)) { revealed.add(index); reveal(sections[index]); }
    if (current !== index) { current = index; updateControls(); onChange(ids[index]); }
    warm(index); warm(index + 1);
  }
  function paintShutters(amount) {
    const value = clamp(amount);
    shutters.layer.style.visibility = value > .001 ? 'visible' : 'hidden';
    shutters.left.style.transform = `translate3d(${-102 * (1 - value)}%,0,0)`;
    shutters.right.style.transform = `translate3d(${102 * (1 - value)}%,0,0)`;
  }
  function recordAt(y) {
    let index = 0;
    while (index < records.length - 1 && y >= records[index + 1].start) index++;
    return index;
  }
  function render(force = false) {
    if (!enabled || !records.length) return;
    const y = startupPending ? records[startupIndex].start : clamp(window.scrollY - offset, 0, maximum);
    if (!force && y === lastY && !coverTween && !navigationActive) return;
    lastY = y;
    const index = recordAt(y), record = records[index];
    const t = index < 5 ? clamp((y - record.end) / record.transition) : 0;
    const next = t >= .5, shown = index + (next ? 1 : 0);
    const localOffset = next ? 0 : clamp(y - record.start - record.hold * .3, 0, record.overflow);
    const doorCover = settle(0, .43, t) * (1 - settle(.57, 1, t));
    show(shown);
    sections[shown].style.transform = `translate3d(0,${-localOffset}px,0)`;
    // The paper doors are completely closed when the visible section changes.
    paintShutters(Math.max(doorCover, cover));
    spatial.render(index + ease(t), { chapter: shown, contentOffset: localOffset });
  }
  function tick(now) {
    frame = 0;
    if (!enabled || document.hidden) return;
    scroll?.raf(now);
    const animatingCover = !!coverTween;
    if (coverTween) {
      const tween = coverTween, p = clamp((now - tween.start) / tween.duration);
      cover = tween.from + (tween.to - tween.from) * ease(p);
      if (p === 1) { coverTween = undefined; tween.resolve(true); }
    }
    render(animatingCover); spatial.renderFrame(now);
    frame = requestAnimationFrame(tick);
  }
  function wake() { if (enabled && !document.hidden && !frame) frame = requestAnimationFrame(tick); }
  function position(value) {
    const top = offset + clamp(value, 0, maximum);
    if (scroll) scroll.scrollTo(top, { immediate: true });
    else window.scrollTo({ top, behavior: 'instant' });
    render(true);
  }
  function layout({ preserve = true } = {}) {
    layoutFrame = 0;
    if (!enabled) return;
    const oldY = startupPending ? records[startupIndex]?.start || 0 : clamp(window.scrollY - offset, 0, maximum);
    const oldIndex = recordAt(oldY), old = records[oldIndex];
    const oldTransition = old ? clamp((oldY - old.end) / old.transition) : 0;
    const oldLocal = old ? clamp(oldY - old.start, 0, old.end - old.start) : 0;
    stage.style.height = `calc(100svh - ${root.querySelector('.reading-nav').offsetHeight}px)`;
    const height = stage.clientHeight, available = height - 62;
    let cursor = 0;
    records = sections.map(section => {
      const hold = Math.max(190, height * .32), overflow = Math.max(0, Math.ceil(section.scrollHeight) - available);
      const record = { start: cursor, end: cursor + hold + overflow, hold, overflow, transition: Math.max(500, height * .86) };
      cursor = record.end + record.transition; return record;
    });
    maximum = records[5].end;
    offset = root.getBoundingClientRect().top + window.scrollY;
    root.style.height = (maximum + innerHeight) + 'px';
    spatial.resize(); scroll?.resize();
    if (preserve && old) {
      const record = records[oldIndex];
      position(oldTransition > 0 ? record.end + oldTransition * record.transition : record.start + Math.min(oldLocal, record.end - record.start));
    } else render(true);
    wake();
  }
  function scheduleLayout() { if (enabled && !layoutFrame) layoutFrame = requestAnimationFrame(() => layout()); }
  function tweenCover(to, duration) {
    coverTween?.resolve(false);
    return new Promise(resolve => { coverTween = { from: cover, to, start: performance.now(), duration, resolve }; wake(); });
  }
  function cancelNavigation() {
    if (!navigationActive) return;
    navigation++; navigationActive = false; tweenCover(0, 240);
  }
  async function go(id, { smooth = true, focus = false, history = false } = {}) {
    const index = ids.indexOf(id === 'plain-listening' ? 'plain-footer' : id);
    if (index < 0 || !enabled) return false;
    const ticket = ++navigation; navigationActive = true;
    startupPending = false;
    if (!smooth) { coverTween?.resolve(false); coverTween = undefined; cover = 0; }
    const ready = warm(index);
    if (history && location.hash !== '#' + ids[index]) window.history.pushState(null, '', '#' + ids[index]);
    if (smooth) {
      await tweenCover(1, 340);
      if (ticket !== navigation || !enabled) return false;
    }
    position(records[index].start);
    if (smooth) {
      await Promise.race([ready, new Promise(resolve => setTimeout(resolve, 300))]);
      if (ticket !== navigation || !enabled) return false;
      await tweenCover(0, 540);
      if (ticket !== navigation || !enabled) return false;
    } else { cover = 0; render(true); }
    navigationActive = false;
    if (focus) { const heading = sections[index].querySelector('h1,h2') || sections[index]; heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    return true;
  }
  function enable(id) {
    enabled = true; prepared.clear(); revealed.clear(); visible = -1; lastY = NaN; cover = 0;
    const mounted = ++mountVersion, untouched = inputVersion, route = navigation;
    stage = document.createElement('div'); stage.className = 'reading-room-stage';
    stage.setAttribute('aria-label', 'A journey through the portfolio'); root.querySelector('.reading-nav').after(stage);
    rooms = sections.map((section, index) => {
      const room = document.createElement('div'); room.className = 'reading-room'; room.dataset.room = ids[index];
      room.setAttribute('aria-label', labels[index]); room.append(section); stage.append(room); return room;
    });
    controls = document.createElement('nav'); controls.className = 'reading-room-controls'; controls.setAttribute('aria-label', 'Portfolio chapters');
    status = document.createElement('span'); status.className = 'reading-room-status'; controls.append(status);
    const dots = document.createElement('div'); dots.className = 'reading-room-dots'; controls.append(dots);
    labels.forEach((label, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.roomDot = index;
      button.setAttribute('aria-label', 'Go to ' + label); button.addEventListener('click', () => go(ids[index], { focus: true, history: true })); dots.append(button);
    }); stage.append(controls);
    const layer = document.createElement('div'); layer.className = 'reading-room-transition'; layer.setAttribute('aria-hidden', 'true');
    const left = document.createElement('div'), right = document.createElement('div');
    left.className = right.className = 'reading-room-shutter'; layer.append(left, right); stage.append(layer); shutters = { layer, left, right };
    root.dataset.readingRooms = ''; document.documentElement.classList.add('reading-rooms-open'); onMode(true);
    spatial = mountReadingSpatial(stage, root, reducedMotion, { prepare, reveal });
    const initial = Math.max(0, ids.indexOf(id === 'plain-listening' ? 'plain-footer' : id));
    startupIndex = initial; startupPending = initial > 0;
    if (startupPending) cover = 1;
    layout({ preserve: false }); position(records[initial].start); updateControls(); onChange(ids[current]); syncScroll();
    layoutObserver = new ResizeObserver(scheduleLayout); sections.forEach(section => layoutObserver.observe(section)); wake();
    // Browser fragment positioning and font layout can complete after mounting.
    // Settle the requested stop once, unless the visitor has already taken over.
    const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    const ready = Promise.allSettled([document.fonts?.ready, loaded, spatial.ready]);
    Promise.race([ready, new Promise(resolve => setTimeout(resolve, 4000))]).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!enabled || mounted !== mountVersion || untouched !== inputVersion || route !== navigation) return;
        layout({ preserve: false }); position(records[initial].start);
        if (startupPending) { startupPending = false; tweenCover(0, 540); }
      }));
    });
  }
  function disable() {
    if (!enabled) return;
    enabled = false; startupPending = false; mountVersion++; navigation++; navigationActive = false; coverTween?.resolve(false); coverTween = undefined;
    cancelAnimationFrame(frame); frame = 0; cancelAnimationFrame(layoutFrame); layoutFrame = 0;
    layoutObserver?.disconnect(); scroll?.destroy(); scroll = undefined; spatial.dispose(); onMode(false);
    sections.forEach((section, index) => { section.style.removeProperty('transform'); markers[index].after(section); });
    stage.remove(); rooms = []; records = []; delete root.dataset.readingRooms; root.style.removeProperty('height'); document.documentElement.classList.remove('reading-rooms-open');
  }
  window.addEventListener('resize', scheduleLayout, { passive: true });
  const takeControl = () => {
    inputVersion++;
    if (startupPending) { position(records[startupIndex].start); startupPending = false; tweenCover(0, 240); }
    cancelNavigation();
  };
  window.addEventListener('wheel', takeControl, { passive: true });
  window.addEventListener('pointerdown', takeControl, { passive: true });
  window.addEventListener('touchstart', takeControl, { passive: true });
  window.addEventListener('keydown', takeControl, { capture: true });
  window.addEventListener('keydown', event => {
    if (!enabled || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]')) return;
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab', 'Escape'].includes(event.key)) cancelNavigation();
  });
  root.addEventListener('keydown', event => {
    if (!enabled || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
    if (event.target.closest('input,textarea,select,[contenteditable],[role=tablist],.reading-room-selector,.reading-project-track,.client-review-grid,.dojo-invitation')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); go(ids[clamp(current + (event.key === 'ArrowRight' ? 1 : -1), 0, 5)], { focus: true, history: true }); }
  });
  root.addEventListener('focusin', event => {
    if (!enabled || navigationActive || document.querySelector('dialog[open]') || !sections[current].contains(event.target)) return;
    const rect = event.target.getBoundingClientRect(), bounds = rooms[current].getBoundingClientRect(), record = records[current];
    const y = clamp(window.scrollY - offset - record.start - record.hold * .3, 0, record.overflow);
    const adjustment = rect.bottom > bounds.bottom - 16 ? rect.bottom - bounds.bottom + 24 : rect.top < bounds.top + 16 ? rect.top - bounds.top - 24 : 0;
    if (adjustment) position(record.start + record.hold * .3 + clamp(y + adjustment, 0, record.overflow));
  });
  const observer = new MutationObserver(syncScroll);
  observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open', 'inert'] });
  document.addEventListener('visibilitychange', () => { syncScroll(); if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else wake(); });
  reducedMotion.addEventListener('change', () => {
    if (!requested) return;
    const index = current;
    if (reducedMotion.matches) { disable(); sections[index].scrollIntoView({ block: 'start' }); } else if (!enabled) enable(ids[index]);
  });
  return {
    get enabled() { return enabled; }, get currentId() { return ids[current]; },
    open(id) { requested = true; if (!reducedMotion.matches && Element.prototype.animate) { if (!enabled) enable(id); else go(id, { smooth: false }); } },
    navigate: go, close() { requested = false; disable(); }, refresh: scheduleLayout,
    prepareScene() { return spatial?.ready || Promise.resolve(false); },
  };
}
