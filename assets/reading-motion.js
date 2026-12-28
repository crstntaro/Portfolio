const easing = 'cubic-bezier(.22,1,.36,1)';

export function mountReadingMotion(root, reducedMotion) {
  const effects = [];
  const targets = new Map();
  const available = typeof Element.prototype.animate === 'function' && 'IntersectionObserver' in window;
  let active = false;
  let observer;
  let navigationId;
  let resizeFrame;

  function publish(effect, state) {
    effect.state = state;
    Object.assign(effect.target.dataset, {
      revealState: state,
      revealProgress: state === 'complete' ? '1' : state === 'revealing' ? '.001' : '0',
      revealDuration: String(effect.duration),
      revealEffect: effect.kind,
    });
  }

  function add(id, selector, kind = 'rise', duration = 800) {
    const section = root.querySelector('#' + id);
    section?.querySelectorAll(selector).forEach((target, index) => {
      if (targets.has(target)) return;
      const effect = { target, section, kind, duration, delay: Math.min(index % 2 * 70, 100), animations: [] };
      effects.push(effect);
      targets.set(target, effect);
      publish(effect, 'waiting');
      if (kind === 'shoji') {
        const frame = document.createElement('span');
        frame.className = 'reading-shoji-reveal';
        frame.setAttribute('aria-hidden', 'true');
        frame.innerHTML = '<span></span><span></span>';
        target.append(frame);
        effect.doors = frame;
      }
    });
  }

  add('plain-about', '.reading-portrait-stage', 'shoji', 1100);
  add('plain-about', '.reading-bio > .reading-section-head', 'ink', 950);
  add('plain-about', '.reading-bio > p, .reading-craft-note, .reading-about-links', 'rise', 850);
  add('plain-work', ':scope > .reading-section-head', 'ink', 950);
  add('plain-work', '.reading-featured-projects article > a:first-child, .reading-featured-projects article > img', 'image', 1000);
  add('plain-work', '.reading-featured-projects article h3', 'ink', 900);
  add('plain-work', '.reading-shelf-top, .client-reviews-heading', 'ink', 850);
  add('plain-work', '.client-review-card', 'seal', 850);
  add('plain-skills', '.reading-section-head', 'ink', 950);
  add('plain-skills', '.reading-skills article', 'fold', 950);
  add('plain-contact', '.reading-contact-copy > .reading-section-head', 'ink', 950);
  add('plain-contact', '.reading-contact-copy > p, .reading-contact-copy > a', 'rise', 850);
  add('plain-contact', '.reading-contact-form', 'fold', 1000);
  add('plain-footer', '.reading-footer-main, .reading-footer-end', 'rise', 850);

  function containsFocus(effect) {
    const focused = document.activeElement;
    return focused && effect.target.contains(focused)
      && focused.matches('a[href],button,input,select,textarea,[contenteditable="true"],[tabindex]:not([tabindex="-1"])');
  }

  function cancel(effect) {
    for (const animation of effect.animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    effect.animations = [];
  }

  function complete(effect) {
    cancel(effect);
    observer?.unobserve(effect.target);
    publish(effect, 'complete');
  }

  function reveal(effect) {
    if (!active || effect.state !== 'waiting') return;
    if (navigationId && effect.section.id !== navigationId) return;
    if (reducedMotion.matches || containsFocus(effect)) { complete(effect); return; }
    const mobile = innerWidth < 760;
    const frames = {
      rise: [{ opacity: .25, transform: `translateY(${mobile ? 18 : 30}px)` }, { opacity: 1, transform: 'translateY(0)' }],
      ink: [{ opacity: .2, transform: 'translateY(22px)', clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, transform: 'translateY(0)', clipPath: 'inset(0 0 -8% 0)' }],
      image: [{ opacity: .5, transform: 'translateY(24px) scale(.96)', clipPath: 'inset(0 0 18% 0)' }, { opacity: 1, transform: 'translateY(0) scale(1)', clipPath: 'inset(0)' }],
      seal: [{ opacity: .3, transform: 'translateY(26px) rotate(-1.5deg)' }, { opacity: 1, transform: 'translateY(0) rotate(0)' }],
      fold: [{ opacity: .3, transform: `perspective(1200px) translateY(24px) rotateY(${mobile ? -3 : -7}deg)` }, { opacity: 1, transform: 'perspective(1200px) translateY(0) rotateY(0)' }],
      shoji: [{ opacity: 1, transform: 'scale(.985)' }, { opacity: 1, transform: 'scale(1)' }],
    };
    try {
      publish(effect, 'revealing');
      const animation = effect.target.animate(frames[effect.kind], { duration: effect.duration, delay: effect.delay, easing, fill: 'both' });
      effect.animations.push(animation);
      if (effect.doors) [...effect.doors.children].forEach((door, index) => {
        const opening = door.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${index ? 102 : -102}%)` }], { duration: effect.duration, easing, fill: 'both' });
        opening.finished.catch(() => {});
        effect.animations.push(opening);
      });
      animation.finished.catch(() => {});
      animation.onfinish = () => complete(effect);
    } catch { complete(effect); }
  }

  function visibleEnough(rect) {
    const top = Math.max(0, root.querySelector('.reading-nav')?.getBoundingClientRect().bottom || 0);
    const bottom = innerHeight - Math.min(110, innerHeight * .13);
    const visible = Math.min(bottom, rect.bottom) - Math.max(top, rect.top);
    return rect.height > 0 && visible >= Math.min(rect.height * .28, Math.max(36, (bottom - top) * .18));
  }

  function revealVisible() {
    if (!active) return;
    const records = effects.filter(effect => effect.state === 'waiting').map(effect => ({ effect, rect: effect.target.getBoundingClientRect() }));
    for (const { effect, rect } of records) {
      if (containsFocus(effect)) complete(effect);
      else if (visibleEnough(rect)) reveal(effect);
    }
  }

  function observe() {
    observer?.disconnect();
    if (!active || !available || reducedMotion.matches) return;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting && visibleEnough(entry.boundingClientRect)) reveal(targets.get(entry.target));
    }, { rootMargin: `0px 0px -${Math.min(110, innerHeight * .13)}px 0px`, threshold: [0, .15, .3, .5, .75, 1] });
    effects.filter(effect => effect.state === 'waiting').forEach(effect => observer.observe(effect.target));
    revealVisible();
  }

  root.addEventListener('focusin', event => {
    const control = event.target;
    if (!(control instanceof Element)
      || !control.matches('a[href],button,input,select,textarea,[contenteditable="true"],[tabindex]:not([tabindex="-1"])')) return;
    effects.filter(effect => effect.target.contains(control)).forEach(complete);
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) { observer?.disconnect(); effects.forEach(complete); }
    else observe();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) effects.filter(effect => effect.state === 'revealing').forEach(complete);
    else revealVisible();
  });
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(observe);
  }, { passive: true });

  return {
    prepareNavigation(id) { navigationId = String(id || '').replace(/^#/, ''); },
    updateNavigation() {},
    completeNavigation() { navigationId = undefined; revealVisible(); },
    open() {
      active = true;
      if (!available || reducedMotion.matches) effects.forEach(complete);
      else observe();
    },
    close() {
      active = false;
      navigationId = undefined;
      observer?.disconnect();
      effects.filter(effect => effect.state === 'revealing' || reducedMotion.matches).forEach(complete);
    },
  };
}
