const easeOut = 'cubic-bezier(.22,.68,.24,1)';

function above(anchor, className, styles) {
  const layer = document.createElement('div');
  layer.className = className;
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '2',
    pointerEvents: 'none',
    ...styles,
  });

  const position = anchor.style.position;
  const staticAnchor = getComputedStyle(anchor).position === 'static';
  if (staticAnchor) anchor.style.position = 'relative';
  anchor.append(layer);
  return {
    layer,
    remove() {
      layer.remove();
      if (staticAnchor) anchor.style.position = position;
    },
  };
}

function slideShoji(stage) {
  const { layer, remove } = above(stage, 'reading-shoji-doors', {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    overflow: 'hidden',
  });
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
      position: 'absolute',
      top: '55%',
      [direction < 0 ? 'right' : 'left']: '7%',
      width: '7px',
      height: 'clamp(12px, 2vw, 24px)',
      borderRadius: '2px',
      background: '#392920',
      border: '1px solid #a4755c',
    });
    leaf.append(handle);
    layer.append(leaf);
    return leaf.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(${direction * 102}%)` }],
      { duration: 740, easing: 'cubic-bezier(.55,.02,.21,1)', fill: 'both' },
    );
  });
  return { animations, remove };
}

function turnBio(bio) {
  const animation = bio.animate([
    { opacity: .42, transform: 'perspective(680px) translateX(38px) rotateY(-12deg)', transformOrigin: 'right center' },
    { opacity: 1, transform: 'perspective(680px) translateX(0) rotateY(0deg)', transformOrigin: 'right center' },
  ], { duration: 680, delay: 90, easing: easeOut, fill: 'backwards' });
  return { animations: [animation] };
}

function openProject(card, index) {
  const direction = index ? 1 : -1;
  const corner = index ? 'right top' : 'left top';
  const cut = index ? 'polygon(75% 0,100% 0,100% 18%,82% 2%)' : 'polygon(0 0,25% 0,18% 2%,0 18%)';
  const halfway = index ? 'polygon(17% 0,100% 0,100% 86%,29% 48%)' : 'polygon(0 0,83% 0,71% 48%,0 86%)';
  const animation = card.animate([
    { opacity: .62, clipPath: cut, transform: `translateX(${direction * 30}px) rotate(${direction * 4}deg)`, transformOrigin: corner },
    { opacity: .96, clipPath: halfway, offset: .52 },
    { opacity: 1, clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', transform: 'translateX(0) rotate(0deg)', transformOrigin: corner },
  ], { duration: 680, delay: index * 100, easing: easeOut, fill: 'backwards' });
  return { animations: [animation] };
}

function fanSkill(card, index) {
  const direction = index % 2 ? 1 : -1;
  const animation = card.animate([
    { opacity: .34, transform: `translate(${direction * 56}px,11px) rotate(${direction * 5}deg) scale(.96)` },
    { opacity: 1, transform: 'translate(0,0) rotate(0deg) scale(1)' },
  ], { duration: 630, delay: index % 2 * 95, easing: easeOut, fill: 'backwards' });
  return { animations: [animation] };
}

function openLetter(form) {
  const { layer, remove } = above(form, 'reading-letter-crease', {
    inset: '0 0 auto',
    height: '2px',
    background: '#eab195',
    boxShadow: '0 0 9px #dc886caa',
  });
  const depth = form.offsetHeight;
  const fold = form.animate([
    { clipPath: 'inset(0 0 89%)', backgroundColor: '#4e372e' },
    { clipPath: 'inset(0 0 52%)', offset: .48 },
    { clipPath: 'inset(0 0 0)', backgroundColor: '#2d2420' },
  ], { duration: 710, easing: easeOut });
  const crease = layer.animate([
    { transform: `translateY(${depth * .11}px)`, opacity: .67 },
    { transform: `translateY(${depth * .48}px)`, opacity: .38, offset: .48 },
    { transform: `translateY(${depth}px)`, opacity: 0 },
  ], { duration: 710, easing: easeOut, fill: 'both' });
  return { animations: [fold, crease], remove };
}

export function mountReadingMotion(root, reducedMotion) {
  const available = typeof IntersectionObserver === 'function' && typeof Element.prototype.animate === 'function';
  if (!available) return { open() {}, close() {} };

  const effects = new Map();
  function add(id, selector, play) {
    const section = root.querySelector('#' + id);
    section?.querySelectorAll(selector).forEach((anchor, index) => {
      effects.set(anchor, { section, play: () => play(anchor, index) });
    });
  }
  add('plain-about', '.reading-portrait-stage', slideShoji);
  add('plain-about', '.reading-bio', turnBio);
  add('plain-work', '.reading-featured-projects article', openProject);
  add('plain-skills', '.reading-skills article', fanSkill);
  add('plain-contact', '.reading-contact-form', openLetter);

  const seen = new Set();
  const running = new Map();
  let active = false;

  function finish(target, run) {
    if (running.get(target) !== run) return;
    running.delete(target);
    run.animations.forEach(animation => animation.cancel());
    run.remove?.();
  }

  const observer = new IntersectionObserver(entries => {
    if (!active || reducedMotion.matches) return;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || seen.has(target)) continue;
      seen.add(target);
      observer.unobserve(target);
      const { section, play } = effects.get(target);
      if (section.contains(document.activeElement)) continue;
      const run = play();
      running.set(target, run);
      Promise.allSettled(run.animations.map(animation => animation.finished)).then(() => finish(target, run));
    }
  }, { rootMargin: '0px 0px 16px 0px' });

  root.addEventListener('focusin', event => {
    for (const [target, run] of running) {
      if (effects.get(target).section.contains(event.target)) finish(target, run);
    }
  });

  return {
    open() {
      if (active) return;
      active = true;
      for (const [target, { section }] of effects) {
        if ('#' + section.id === location.hash) seen.add(target);
        if (!seen.has(target)) observer.observe(target);
      }
    },
    close() {
      active = false;
      observer.disconnect();
      for (const [target, run] of running) finish(target, run);
    },
  };
}
