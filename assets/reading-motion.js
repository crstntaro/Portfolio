const clamp = value => Math.min(1, Math.max(0, value));
const easeOut = 'cubic-bezier(.3,.08,.24,1)';

function seekable(target, frames, easing = easeOut) {
  const animation = target.animate(frames, { duration: 1000, easing, fill: 'both' });
  animation.pause();
  animation.currentTime = 0;
  animation.finished.catch(() => {});
  return animation;
}

function above(anchor, className, styles) {
  const layer = document.createElement('div');
  layer.className = className;
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, { position: 'absolute', inset: '0', zIndex: '2', pointerEvents: 'none', ...styles });
  const originalPosition = anchor.style.position;
  const staticAnchor = getComputedStyle(anchor).position === 'static';
  if (staticAnchor) anchor.style.position = 'relative';
  anchor.append(layer);
  return {
    layer,
    remove() {
      layer.remove();
      if (staticAnchor) anchor.style.position = originalPosition;
    },
  };
}

function slideShoji(stage) {
  const { layer, remove } = above(stage, 'reading-shoji-doors', { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', overflow: 'hidden' });
  const animations = [-1, 1].map(direction => {
    const leaf = document.createElement('span');
    Object.assign(leaf.style, {
      position: 'relative',
      border: 'clamp(3px, .8vw, 8px) solid #56392d',
      backgroundColor: '#c7a585',
      backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 calc(25% - 2px), #644333 25%), repeating-linear-gradient(0deg, transparent 0 calc(20% - 2px), #644333 20%), linear-gradient(130deg, #eed8ae, #b89070)',
      boxShadow: 'inset 0 0 14px #79523e88',
    });
    const handle = document.createElement('i');
    Object.assign(handle.style, {
      position: 'absolute', top: '55%', [direction < 0 ? 'right' : 'left']: '7%',
      width: '7px', height: 'clamp(12px, 2vw, 24px)', borderRadius: '2px', background: '#392920', border: '1px solid #a4755c',
    });
    leaf.append(handle);
    layer.append(leaf);
    return seekable(leaf, [{ transform: 'translateX(0)' }, { transform: `translateX(${direction * 102}%)` }], 'cubic-bezier(.55,.02,.21,1)');
  });
  return { animations, remove };
}

function turnBio(bio) {
  return { animations: [seekable(bio, [
    { opacity: .62, transform: 'perspective(680px) translateX(38px) rotateY(-12deg)', transformOrigin: 'right center' },
    { opacity: 1, transform: 'perspective(680px) translateX(0) rotateY(0deg)', transformOrigin: 'right center' },
  ])] };
}

function openProject(card, index) {
  const direction = index % 2 ? 1 : -1;
  const corner = direction > 0 ? 'right top' : 'left top';
  const cut = direction > 0 ? 'polygon(75% 0,100% 0,100% 18%,82% 2%)' : 'polygon(0 0,25% 0,18% 2%,0 18%)';
  const halfway = direction > 0 ? 'polygon(17% 0,100% 0,100% 86%,29% 48%)' : 'polygon(0 0,83% 0,71% 48%,0 86%)';
  return { animations: [seekable(card, [
    { opacity: .62, clipPath: cut, transform: `translateX(${direction * 30}px) rotate(${direction * 4}deg)`, transformOrigin: corner },
    { opacity: .96, clipPath: halfway, offset: .52 },
    { opacity: 1, clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', transform: 'translateX(0) rotate(0deg)', transformOrigin: corner },
  ])] };
}

function fanSkill(card, index) {
  const direction = index % 2 ? 1 : -1;
  return { animations: [seekable(card, [
    { opacity: .5, transform: `translate(${direction * 56}px,11px) rotate(${direction * 5}deg) scale(.96)` },
    { opacity: 1, transform: 'translate(0,0) rotate(0deg) scale(1)' },
  ])] };
}

function openLetter(form) {
  const { layer, remove } = above(form, 'reading-letter-crease', {
    inset: '0 0 auto', height: '2px', transform: 'translateY(calc(-100% - 2px))', background: '#eab195', boxShadow: '0 0 9px #dc886caa',
  });
  const fold = seekable(form, [
    { clipPath: 'inset(0 0 89%)', backgroundColor: '#4e372e' },
    { clipPath: 'inset(0 0 52%)', offset: .48 },
    { clipPath: 'inset(0 0 0)', backgroundColor: '#2d2420' },
  ]);
  const crease = seekable(layer, [
    { top: '11%', opacity: .67 },
    { top: '48%', opacity: .38, offset: .48 },
    { top: '100%', opacity: 0 },
  ]);
  return { animations: [fold, crease], remove };
}

function makeRun(effect) {
  if (effect.type === 'shoji') return slideShoji(effect.target);
  if (effect.type === 'page-turn') return turnBio(effect.target);
  if (effect.type === 'corner-unfold') return openProject(effect.target, effect.index);
  if (effect.type === 'fan') return fanSkill(effect.target, effect.index);
  if (effect.type === 'letter') return openLetter(effect.target);
  return { animations: [seekable(effect.target, [
    { opacity: effect.opacity, transform: `translateY(${effect.distance}px)` },
    { opacity: 1, transform: 'translateY(0px)' },
  ])] };
}

export function mountReadingMotion(root, reducedMotion) {
  const effects = [];
  const nav = root.querySelector('.reading-nav');
  const available = typeof Element.prototype.animate === 'function';
  let active = false;
  let frame;
  let lastFrameTime;
  let navigationId;

  function publish(effect) {
    effect.target.dataset.revealState = effect.complete ? 'complete' : effect.progress > .001 ? 'revealing' : 'waiting';
    effect.target.dataset.revealProgress = String(Number(effect.progress.toFixed(3)));
    effect.target.dataset.revealDuration = String(effect.duration);
    effect.target.dataset.revealEffect = effect.type;
  }

  function add(id, selector, { type = 'fade', opacity = .65, distance = 14, duration = 1200 } = {}) {
    const section = root.querySelector('#' + id);
    section?.querySelectorAll(selector).forEach((target, index) => {
      const effect = { target, section, type, index, duration, opacity, distance, progress: 0, entered: false, complete: false, run: undefined };
      effects.push(effect);
      publish(effect);
    });
  }

  // About and Contact headings travel with their copy, avoiding nested fades.
  add('plain-about', '.reading-portrait-stage', { type: 'shoji', duration: 1450 });
  add('plain-about', '.reading-bio', { type: 'page-turn', duration: 1350 });
  add('plain-work', '.reading-section-head');
  add('plain-work', '.reading-featured-projects article', { type: 'corner-unfold', duration: 1450 });
  add('plain-skills', '.reading-section-head');
  add('plain-skills', '.reading-skills article', { type: 'fan', duration: 1350 });
  add('plain-contact', '.reading-contact-copy');
  add('plain-contact', '.reading-contact-form', { type: 'letter', duration: 1450 });

  function viewport() {
    const top = Math.max(0, nav?.getBoundingClientRect().bottom || 0);
    return { top, bottom: innerHeight, height: Math.max(1, innerHeight - top) };
  }

  function rectFor(effect) {
    const target = effect.target;
    const parent = target.offsetParent;
    const width = target.offsetWidth;
    const height = target.offsetHeight;
    if (!parent || !width || !height) return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
    // Read the unanimated layout parent, never the rotated/clipped target bounds.
    const parentRect = parent.getBoundingClientRect();
    let left = parentRect.left + parent.clientLeft + target.offsetLeft - parent.scrollLeft;
    let top = parentRect.top + parent.clientTop + target.offsetTop - parent.scrollTop;
    for (let ancestor = target.parentElement; ancestor && ancestor !== parent; ancestor = ancestor.parentElement) {
      left -= ancestor.scrollLeft;
      top -= ancestor.scrollTop;
    }
    return { left, right: left + width, top, bottom: top + height, width, height };
  }

  function measure() {
    return effects.map(effect => ({ effect, rect: rectFor(effect) }));
  }

  function visible(rect, view) {
    return rect.width > 0 && rect.height > 0 && rect.bottom > view.top && rect.top < view.bottom;
  }

  function ensureAnimation(effect) {
    if (effect.run || effect.complete || !available) return;
    effect.run = makeRun(effect);
    effect.run.animations.forEach(animation => { animation.currentTime = effect.progress * 1000; });
  }

  function removeRun(effect) {
    effect.run?.animations.forEach(animation => animation.cancel());
    effect.run?.remove?.();
    effect.run = undefined;
  }

  function complete(effect) {
    effect.progress = 1;
    effect.entered = true;
    effect.complete = true;
    removeRun(effect);
    publish(effect);
  }

  function apply(effect, progress) {
    if (effect.complete) return;
    const next = clamp(progress);
    if (next >= .999) {
      complete(effect);
      return;
    }
    effect.progress = next;
    ensureAnimation(effect);
    effect.run?.animations.forEach(animation => { animation.currentTime = next * 1000; });
    publish(effect);
  }

  function containsFocus(effect) {
    const focused = document.activeElement;
    // Navigation focuses a heading on arrival; that must not finish its reveal.
    return focused?.matches('a[href],button,input,select,textarea,[contenteditable="true"],[tabindex]:not([tabindex="-1"])')
      && (effect.target === focused || effect.target.contains(focused));
  }

  function readyToOpen(rect, view) {
    const visibleHeight = Math.max(0, Math.min(rect.bottom, view.bottom) - Math.max(rect.top, view.top));
    // Wait for a readable portion, rather than the first few pixels at the fold.
    // Cap the threshold so a tall mobile card can still begin while in view.
    return visible(rect, view)
      && rect.top <= view.top + view.height * .7
      && visibleHeight >= Math.min(rect.height * .28, view.height * .26);
  }

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = lastFrameTime = undefined;
  }

  function tick(now) {
    frame = undefined;
    if (!active || document.hidden || reducedMotion.matches) {
      lastFrameTime = undefined;
      return;
    }
    const view = viewport();
    const records = measure();
    const elapsed = lastFrameTime === undefined ? 0 : Math.min(50, now - lastFrameTime);
    lastFrameTime = now;
    let moving = false;

    for (const record of records) {
      const { effect, rect } = record;
      if (effect.complete) continue;
      if (navigationId && effect.section.id !== navigationId) continue;
      if (containsFocus(effect) || effect.entered && rect.height > 0 && rect.bottom <= view.top) {
        complete(effect);
        continue;
      }
      if (!effect.entered && readyToOpen(rect, view)) effect.entered = true;
      // Pause an unfinished reveal offscreen. No animation time is spent unseen.
      if (!effect.entered || !visible(rect, view)) continue;
      apply(effect, effect.progress + elapsed / effect.duration);
      if (!effect.complete) moving = true;
    }
    if (moving) frame = requestAnimationFrame(tick);
    else lastFrameTime = undefined;
  }

  function schedule() {
    if (!active || document.hidden || reducedMotion.matches) return;
    if (frame === undefined) frame = requestAnimationFrame(tick);
  }

  function prepareNavigation(id) {
    navigationId = String(id || '').replace(/^#/, '');
    stopFrame();
    // Previously read content never closes again when another tab is selected.
    for (const effect of effects) {
      if (effect.section.id !== navigationId && effect.entered) complete(effect);
    }
    schedule();
  }

  function updateNavigation(id) {
    const destination = String(id || '').replace(/^#/, '');
    if (!active || destination !== navigationId || document.hidden) return;
    schedule();
  }

  function completeNavigation(id) {
    const destination = String(id || '').replace(/^#/, '');
    if (navigationId && destination !== navigationId) return;
    updateNavigation(destination);
    navigationId = undefined;
    schedule();
  }

  function openAll() {
    stopFrame();
    effects.forEach(complete);
  }

  const initialView = viewport();
  for (const effect of effects) {
    const rect = rectFor(effect);
    // Mounted before the reading edition opens, so visible arrivals can animate.
    if (!available || reducedMotion.matches || rect.height > 0 && rect.bottom <= initialView.top) complete(effect);
    else ensureAnimation(effect);
  }

  root.addEventListener('focusin', () => {
    for (const effect of effects) {
      if (containsFocus(effect)) complete(effect);
    }
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame();
    else schedule();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) openAll();
    else schedule();
  });

  return {
    prepareNavigation,
    updateNavigation,
    completeNavigation,
    open() {
      if (active) return;
      active = true;
      if (!available || reducedMotion.matches) {
        openAll();
        return;
      }
      for (const effect of effects) {
        if (effect.complete) continue;
        ensureAnimation(effect);
      }
      if (navigationId) updateNavigation(navigationId);
      else schedule();
    },
    close() {
      active = false;
      navigationId = undefined;
      stopFrame();
      for (const effect of effects) {
        if (effect.entered || reducedMotion.matches) complete(effect);
        removeRun(effect);
      }
    },
  };
}
