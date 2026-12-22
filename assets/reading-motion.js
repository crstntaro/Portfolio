// One quiet entrance language. The browser plays each reveal; scrolling never
// scrubs, reverses, folds, or clips the content someone is trying to read.
const easing = 'cubic-bezier(.22,1,.36,1)';

export function mountReadingMotion(root, reducedMotion) {
  const effects = [];
  const byTarget = new Map();
  const available = typeof Element.prototype.animate === 'function'
    && typeof IntersectionObserver === 'function';
  let active = false;
  let navigationId;

  function publish(effect, state) {
    effect.state = state;
    Object.assign(effect.target.dataset, {
      revealState: state,
      revealProgress: state === 'complete' ? '1' : state === 'revealing' ? '.001' : '0',
      revealDuration: String(effect.duration),
      revealEffect: 'rise',
    });
  }

  function add(id, selector, { duration = 480, distance = 12, stagger = 60 } = {}) {
    const section = root.querySelector('#' + id);
    section?.querySelectorAll(selector).forEach((target, index) => {
      const effect = { target, section, duration, distance, delay: Math.min(index * stagger, 120), animation: undefined };
      effects.push(effect);
      byTarget.set(target, effect);
      publish(effect, 'waiting');
    });
  }

  // Headings travel with their copy rather than receiving a second nested fade.
  add('plain-about', '.reading-portrait-stage, .reading-bio', { duration: 540, distance: 16 });
  add('plain-work', '.reading-section-head');
  add('plain-work', '.reading-featured-projects article', { duration: 540, distance: 16 });
  add('plain-work', '.reading-project-shelf');
  add('plain-skills', '.reading-section-head');
  add('plain-skills', '.reading-skills article');
  add('plain-contact', '.reading-contact-copy, .reading-contact-form', { duration: 540, distance: 14 });

  function cancel(effect) {
    if (!effect.animation) return;
    effect.animation.onfinish = null;
    effect.animation.cancel();
    effect.animation = undefined;
  }

  function complete(effect) {
    cancel(effect);
    observer?.unobserve(effect.target);
    publish(effect, 'complete');
  }

  function containsFocus(effect) {
    const focused = document.activeElement;
    return focused && effect.target.contains(focused)
      && focused.matches('a[href],button,input,select,textarea,[contenteditable="true"],[tabindex]:not([tabindex="-1"])');
  }

  function prepare(effect) {
    if (effect.animation || effect.state === 'complete') return;
    try {
      const distance = Math.min(effect.distance, innerWidth < 760 ? 10 : effect.distance);
      const animation = effect.target.animate([
        { opacity: .5, transform: `translateY(${distance}px)` },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: effect.duration, delay: effect.delay, easing, fill: 'both' });
      animation.pause();
      animation.currentTime = 0;
      animation.finished.catch(() => {});
      animation.onfinish = () => complete(effect);
      effect.animation = animation;
    } catch {
      // Optional motion must never prevent a section from being readable.
      complete(effect);
    }
  }

  function reveal(effect) {
    if (!active || effect.state !== 'waiting') return;
    if (reducedMotion.matches || containsFocus(effect)
      || navigationId && effect.section.id !== navigationId) {
      complete(effect);
      return;
    }
    prepare(effect);
    if (!effect.animation) return;
    publish(effect, 'revealing');
    effect.animation.play();
  }

  const observer = available ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(byTarget.get(entry.target));
    }
  }, { rootMargin: '0px 0px -24px 0px', threshold: 0 }) : undefined;

  function revealVisible() {
    if (!active) return;
    const top = Math.max(0, root.querySelector('.reading-nav')?.getBoundingClientRect().bottom || 0);
    // Batch layout reads; animation runs without per-frame JavaScript work.
    const records = effects.filter(effect => effect.state !== 'complete')
      .map(effect => ({ effect, rect: effect.target.getBoundingClientRect() }));
    for (const { effect, rect } of records) {
      if (containsFocus(effect) || rect.height > 0 && rect.bottom <= top) complete(effect);
      else if (rect.height > 0 && rect.top < innerHeight - 24 && rect.bottom > top) reveal(effect);
    }
  }

  function openAll() {
    observer?.disconnect();
    effects.forEach(complete);
  }

  root.addEventListener('focusin', () => {
    effects.filter(containsFocus).forEach(complete);
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) openAll();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) effects.filter(effect => effect.state === 'revealing').forEach(complete);
  });

  return {
    prepareNavigation(id) { navigationId = String(id || '').replace(/^#/, ''); },
    updateNavigation() {}, // IntersectionObserver follows native scrolling.
    completeNavigation() { navigationId = undefined; revealVisible(); },
    open() {
      if (active) return;
      active = true;
      if (!available || reducedMotion.matches) { openAll(); return; }
      for (const effect of effects) {
        if (effect.state === 'complete') continue;
        prepare(effect);
        if (effect.state !== 'complete') observer.observe(effect.target);
      }
      revealVisible();
    },
    close() {
      active = false;
      navigationId = undefined;
      observer?.disconnect();
      for (const effect of effects) {
        if (effect.state === 'revealing' || reducedMotion.matches) complete(effect);
        else cancel(effect);
      }
    },
  };
}