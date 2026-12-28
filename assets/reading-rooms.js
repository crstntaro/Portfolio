import Lenis from './vendor/lenis.mjs';

const labels = ['Arrival', 'The person', 'Selected work', 'The practice', 'Your next chapter', 'After hours'];
const ids = ['plain-home', 'plain-about', 'plain-work', 'plain-skills', 'plain-contact', 'plain-footer'];
const easing = 'cubic-bezier(.65,0,.2,1)';

export function mountReadingRooms(root, reducedMotion, { prepare, reveal, onChange, onMode }) {
  const sections = ids.map(id => root.querySelector('#' + id));
  const hint = document.createElement('p');
  hint.className = 'reading-room-gesture-hint';
  hint.textContent = matchMedia('(pointer:coarse)').matches ? 'Swipe sideways, or choose a room below.' : 'Scroll to change rooms. Take your time inside each one.';
  sections[0].append(hint);
  let enabled = false, requested = false, current = 0, ticket = 0, busy = false;
  let stage, controls, status, previous, next, scroll;
  let animations = [];
  let rooms = [];
  let intent = 0, lastWheel = 0, cooldown = 0;
  let swipe;
  const placeholders = sections.map(section => {
    const marker = document.createComment('Reading room: ' + section.id);
    section.before(marker);
    return marker;
  });

  function destroyScroll() { scroll?.destroy(); scroll = undefined; }
  function syncScroll() {
    if (!enabled || root.inert || document.hidden || document.querySelector('dialog[open]')) { destroyScroll(); return; }
    if (scroll?.options.wrapper === rooms[current]) return;
    destroyScroll();
    scroll = new Lenis({ wrapper: rooms[current], content: sections[current], autoRaf: true, lerp: .12, syncTouch: false, smoothKeyboard: false, anchors: false, allowNestedScroll: true,
      prevent: node => node.matches('dialog,input,textarea,select,[contenteditable],.reading-project-track,.client-review-grid,.dojo-invitation-panel') });
  }
  function cancel() {
    for (const animation of animations) { animation.cancel(); animation.finished.catch(() => {}); }
    animations = [];
  }
  function animate(target, frames, options = {}) {
    const animation = target.animate(frames, { duration: 980, easing, fill: 'both', ...options });
    animation.finished.catch(() => {});
    animations.push(animation);
    return animation;
  }
  function updateControls() {
    previous.disabled = current === 0;
    next.disabled = current === ids.length - 1;
    previous.setAttribute('aria-label', 'Previous room: ' + (labels[current - 1] || 'Arrival'));
    next.setAttribute('aria-label', 'Next room: ' + (labels[current + 1] || 'After hours'));
    status.textContent = `${String(current + 1).padStart(2, '0')} / 06 · ${labels[current]}`;
    controls.querySelectorAll('[data-room-dot]').forEach((button, index) => {
      button.setAttribute('aria-current', index === current ? 'step' : 'false');
    });
  }
  function settle(index, focus, enter = true) {
    current = index;
    rooms.forEach((room, position) => {
      const selected = position === current;
      room.inert = !selected;
      room.setAttribute('aria-hidden', String(!selected));
      room.dataset.roomActive = String(selected);
      room.style.visibility = selected ? 'visible' : 'hidden';
      room.style.transform = 'none';
      room.style.opacity = selected ? '1' : '0';
      room.style.zIndex = selected ? '2' : '0';
      room.style.willChange = selected ? 'transform, opacity' : 'auto';
    });
    cancel();
    busy = false;
    stage.removeAttribute('aria-busy');
    cooldown = performance.now() + 180;
    updateControls();
    syncScroll();
    if (enter) reveal(sections[current]);
    onChange(ids[current]);
    if (focus) {
      const heading = sections[current].querySelector('h1,h2') || sections[current];
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    const neighbour = sections[Math.min(current + 1, sections.length - 1)];
    if (neighbour !== sections[current]) prepare(neighbour).catch(() => {});
  }
  async function go(id, { smooth = true, focus = false, history = false } = {}) {
    const index = ids.indexOf(id === 'plain-listening' ? 'plain-footer' : id);
    if (index < 0) return false;
    if (!enabled) return false;
    const run = ++ticket;
    cancel();
    const from = current;
    if (index === from) { settle(index, focus, false); return true; }
    busy = true;
    stage.setAttribute('aria-busy', 'true');
    await prepare(sections[index]);
    if (run !== ticket || !enabled) return false;
    destroyScroll();
    rooms.forEach((room, position) => {
      room.inert = true;
      room.style.visibility = position === from || position === index ? 'visible' : 'hidden';
      room.style.zIndex = position === index ? '3' : position === from ? '2' : '0';
    });
    const direction = index > from ? 1 : -1;
    const incoming = rooms[index], outgoing = rooms[from];
    incoming.style.willChange = 'transform, opacity';
    incoming.style.opacity = '0';
    incoming.style.transform = `translate3d(${direction * 22}%,0,0) scale(1.035)`;
    incoming.scrollTop = 0;
    reveal(sections[index]);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (run !== ticket || !enabled) return false;
    if (history && location.hash !== '#' + ids[index]) window.history.pushState(null, '', '#' + ids[index]);
    if (smooth && !reducedMotion.matches) {
      animate(outgoing, [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: `translate3d(${-direction * 12}%,0,0) scale(.94)`, opacity: .1 }]);
      const entry = animate(incoming, [{ transform: `translate3d(${direction * 22}%,0,0) scale(1.035)`, opacity: 0 }, { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }], { delay: 120 });
      const shutters = stage.querySelectorAll('.reading-room-shutter');
      if (index === 1 || index === 4) {
        shutters.forEach((shutter, side) => animate(shutter, [
          { transform: `translate3d(${side ? 102 : -102}%,0,0)`, opacity: .4 },
          { transform: 'translate3d(0,0,0)', opacity: 1, offset: .32 },
          { transform: `translate3d(${side ? 102 : -102}%,0,0)`, opacity: 1 },
        ]));
      } else {
        const paper = stage.querySelector('.reading-room-paper');
        animate(paper, [{ transform: `translate3d(${direction * 110}%,0,0) skewX(-7deg)`, opacity: 1 }, { transform: `translate3d(${-direction * 110}%,0,0) skewX(-7deg)`, opacity: 1 }], { duration: 1000 });
      }
      await entry.finished.catch(() => {});
    }
    if (run !== ticket || !enabled) return false;
    settle(index, focus, false);
    return true;
  }
  function request(index) {
    if (index < 0 || index >= ids.length || busy || root.inert) return;
    go(ids[index], { history: true, focus: true });
  }
  function enable(id) {
    enabled = true;
    stage = document.createElement('div');
    stage.className = 'reading-room-stage';
    stage.setAttribute('aria-label', 'Portfolio rooms');
    root.querySelector('.reading-nav').after(stage);
    rooms = sections.map((section, index) => {
      const room = document.createElement('div');
      room.className = 'reading-room';
      room.dataset.room = ids[index];
      room.tabIndex = -1;
      room.setAttribute('aria-label', labels[index]);
      room.append(section);
      stage.append(room);
      return room;
    });
    const transition = document.createElement('div');
    transition.className = 'reading-room-transition';
    transition.setAttribute('aria-hidden', 'true');
    transition.innerHTML = '<span class="reading-room-shutter"></span><span class="reading-room-shutter"></span><span class="reading-room-paper"></span>';
    stage.append(transition);
    controls = document.createElement('nav');
    controls.className = 'reading-room-controls';
    controls.setAttribute('aria-label', 'Move through the portfolio');
    controls.innerHTML = '<button type="button" data-room-previous>←</button><div><span class="reading-room-status"></span><div class="reading-room-dots"></div></div><button type="button" data-room-next>→</button>';
    previous = controls.querySelector('[data-room-previous]'); next = controls.querySelector('[data-room-next]'); status = controls.querySelector('.reading-room-status');
    labels.forEach((label, index) => {
      const dot = document.createElement('button'); dot.type = 'button'; dot.dataset.roomDot = index;
      dot.setAttribute('aria-label', 'Go to ' + label); dot.addEventListener('click', () => request(index));
      controls.querySelector('.reading-room-dots').append(dot);
    });
    previous.addEventListener('click', () => request(current - 1));
    next.addEventListener('click', () => request(current + 1));
    stage.append(controls);
    root.dataset.readingRooms = '';
    document.documentElement.classList.add('reading-rooms-open');
    onMode(true);
    const index = ids.indexOf(id === 'plain-listening' ? 'plain-footer' : id);
    current = Math.max(0, index);
    settle(current, false);
    prepare(sections[current]).catch(() => {});
  }
  function disable() {
    if (!enabled) return;
    enabled = false; ticket++; busy = false;
    destroyScroll(); cancel(); onMode(false);
    sections.forEach((section, index) => placeholders[index].after(section));
    stage.remove(); stage = undefined; rooms = [];
    delete root.dataset.readingRooms;
    document.documentElement.classList.remove('reading-rooms-open');
  }
  root.addEventListener('wheel', event => {
    if (!enabled || root.inert || document.querySelector('dialog[open]') || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.target.closest('input,textarea,select,[contenteditable],.reading-project-track,.client-review-grid,.dojo-invitation-panel')) return;
    if (busy || performance.now() < cooldown) { event.preventDefault(); event.stopPropagation(); return; }
    const room = rooms[current], down = event.deltaY > 0;
    const boundary = down ? room.scrollTop + room.clientHeight >= room.scrollHeight - 3 : room.scrollTop <= 1;
    if (!boundary) { intent = 0; return; }
    const target = current + (down ? 1 : -1);
    if (target < 0 || target >= ids.length) return;
    event.preventDefault(); event.stopPropagation();
    const now = performance.now();
    if (now - lastWheel > 220 || Math.sign(intent) !== Math.sign(event.deltaY)) intent = 0;
    lastWheel = now; intent += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    if (Math.abs(intent) >= 80) { intent = 0; request(target); }
  }, { capture: true, passive: false });
  root.addEventListener('keydown', event => {
    if (!enabled || busy || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
    if (event.target.closest('input,textarea,select,[contenteditable],[role="tablist"],.reading-room-selector,summary,.reading-project-track,.client-review-grid,.dojo-invitation')) return;
    const room = rooms[current];
    let direction = ['ArrowRight'].includes(event.key) ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (['PageDown','ArrowDown',' '].includes(event.key) && room.scrollTop + room.clientHeight >= room.scrollHeight - 3) direction = event.shiftKey ? -1 : 1;
    if (['PageUp','ArrowUp'].includes(event.key) && room.scrollTop <= 1) direction = -1;
    if (direction && current + direction >= 0 && current + direction < ids.length) { event.preventDefault(); request(current + direction); }
  });
  root.addEventListener('pointerdown', event => {
    if (enabled && event.pointerType === 'touch' && !event.target.closest('a,button,input,textarea,select,[role="tablist"],.reading-project-track,.client-review-grid')) swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }, { passive: true });
  root.addEventListener('pointerup', event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) request(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  root.addEventListener('pointercancel', () => { swipe = undefined; });
  let touchSwipe;
  root.addEventListener('touchstart', event => {
    touchSwipe = undefined;
    if (!enabled || busy || event.touches.length !== 1 || event.target.closest('a,button,input,textarea,select,[role="tablist"],.reading-project-track,.client-review-grid')) return;
    const touch = event.touches[0];
    if (touch.clientX < 24 || touch.clientX > innerWidth - 24) return;
    touchSwipe = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  root.addEventListener('touchmove', event => {
    if (!touchSwipe || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - touchSwipe.x, dy = touch.clientY - touchSwipe.y;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5 && event.cancelable) event.preventDefault();
  }, { passive: false });
  root.addEventListener('touchend', event => {
    if (!touchSwipe || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchSwipe.x, dy = touch.clientY - touchSwipe.y;
    touchSwipe = undefined;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) request(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  root.addEventListener('touchcancel', () => { touchSwipe = undefined; }, { passive: true });
  const observer = new MutationObserver(syncScroll);
  observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open', 'inert'] });
  document.addEventListener('visibilitychange', syncScroll);
  reducedMotion.addEventListener('change', () => {
    if (!requested) return;
    const id = ids[current];
    if (reducedMotion.matches) { disable(); sections[current].scrollIntoView({ block: 'start' }); }
    else if (!enabled) enable(id);
  });
  return {
    get enabled() { return enabled; },
    get currentId() { return ids[current]; },
    open(id) {
      requested = true;
      if (!reducedMotion.matches && Element.prototype.animate) {
        if (!enabled) enable(id); else go(id, { smooth: false });
        queueMicrotask(() => { if (enabled && document.activeElement === root) rooms[current].focus({ preventScroll: true }); });
      }
    },
    navigate: go,
    close() { requested = false; disable(); },
    refresh() { scroll?.resize(); },
  };
}
