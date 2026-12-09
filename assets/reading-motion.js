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

function paintTitle(head) {
  const title = head.querySelector('h2') || head;
  const { layer, remove } = above(title, 'reading-ink-brush', {
    background: 'linear-gradient(90deg, #80504640, #a76253a8 77%, #c08b7680)',
    height: '76%',
    top: '12%',
    clipPath: 'polygon(0 16%, 75% 2%, 90% 9%, 100% 4%, 96% 24%, 100% 38%, 96% 54%, 100% 75%, 95% 89%, 99% 99%, 64% 90%, 0 100%)',
    transformOrigin: 'left center',
  });
  const titleReveal = title.animate([
    { clipPath: 'polygon(-4% -15%, 19% -15%, 8% 23%, 16% 44%, 13% 70%, 9% 114%, -4% 114%)', opacity: .7 },
    { clipPath: 'polygon(-4% -15%, 114% -15%, 110% 23%, 115% 44%, 108% 70%, 113% 114%, -4% 114%)', opacity: 1 },
  ], { duration: 510, easing: easeOut });
  const stroke = layer.animate([
    { transform: 'scaleX(.02)', opacity: .8 },
    { transform: 'scaleX(1)', opacity: .47, offset: .58 },
    { transform: 'scaleX(1)', opacity: 0 },
  ], { duration: 560, easing: easeOut, fill: 'both' });
  return { animations: [titleReveal, stroke], remove };
}

function liftSkills(section) {
  const animations = [...section.querySelectorAll('.reading-skills article')].map((card, index) => card.animate(
    [{ transform: 'translateY(18px)', opacity: .64 }, { transform: 'translateY(0)', opacity: 1 }],
    { duration: 460, delay: index * 85, easing: easeOut, fill: 'backwards' },
  ));
  return { animations };
}

function bloomInk(head) {
  const { layer, remove } = above(head, 'reading-contact-ink', {
    inset: '-14% auto -17% -3%',
    width: 'min(100%, 26rem)',
    background: 'radial-gradient(ellipse, #985446a0, #89493d28 55%, transparent 73%)',
    transformOrigin: '22% 60%',
  });
  const bloom = layer.animate([
    { transform: 'scale(.24)', opacity: 0 },
    { transform: 'scale(.77)', opacity: .62, offset: .43 },
    { transform: 'scale(1.17)', opacity: 0 },
  ], { duration: 660, easing: easeOut, fill: 'both' });
  return { animations: [bloom], remove };
}

function driftPetals(footerContent) {
  const { layer, remove } = above(footerContent, 'reading-petal-drift', { overflow: 'hidden' });
  const petals = [
    [72, 13, 0, 7], [82, 20, 270, 5], [91, 6, 520, 8],
    [66, 21, 780, 5], [78, 8, 1060, 7], [95, 11, 1370, 6],
  ];
  const animations = petals.map(([left, top, delay, size], index) => {
    const petal = document.createElement('span');
    Object.assign(petal.style, {
      position: 'absolute',
      left: left + '%',
      top: top + '%',
      width: size + 'px',
      height: size * 1.55 + 'px',
      borderRadius: '90% 0 85% 30%',
      background: index % 2 ? '#f4b69d' : '#c77574',
    });
    layer.append(petal);
    return petal.animate([
      { opacity: 0, transform: 'translate(0, 0) rotate(12deg)' },
      { opacity: .83, transform: 'translate(-22px, 42px) rotate(94deg)', offset: .19 },
      { opacity: .69, transform: 'translate(-52px, 106px) rotate(208deg)', offset: .59 },
      { opacity: 0, transform: 'translate(-92px, 176px) rotate(295deg)' },
    ], { duration: 2800 + index * 110, delay, fill: 'both' });
  });
  return { animations, remove };
}

export function mountReadingMotion(root, reducedMotion) {
  const available = typeof IntersectionObserver === 'function' && typeof Element.prototype.animate === 'function';
  if (!available) return { open() {}, close() {} };

  const effects = new Map();
  function add(id, selector, play) {
    const section = root.querySelector('#' + id);
    const anchor = section?.querySelector(selector);
    if (anchor) effects.set(anchor, { section, play: () => play(anchor, section) });
  }
  add('plain-about', '.reading-portrait-stage', slideShoji);
  add('plain-work', '.reading-section-head', paintTitle);
  add('plain-skills', '.reading-section-head', (_head, section) => liftSkills(section));
  add('plain-contact', '.reading-section-head', bloomInk);
  add('plain-footer', '.reading-footer-content', driftPetals);

  const seen = new Set();
  const running = new Map();
  let active = false;

  function finish(section, run) {
    if (running.get(section) !== run) return;
    running.delete(section);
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
      running.set(section, run);
      Promise.allSettled(run.animations.map(animation => animation.finished)).then(() => finish(section, run));
    }
  }, { threshold: .23, rootMargin: '0px 0px -10% 0px' });

  function observe() {
    if (active && !reducedMotion.matches) {
      for (const target of effects.keys()) if (!seen.has(target)) observer.observe(target);
    }
  }

  function stop() {
    observer.disconnect();
    for (const [section, run] of running) finish(section, run);
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) stop();
    else observe();
  });
  root.addEventListener('focusin', event => {
    for (const [section, run] of running) {
      if (section.contains(event.target)) finish(section, run);
    }
  });

  return {
    open() {
      if (active) return;
      active = true;
      for (const [target, { section }] of effects) {
        if ('#' + section.id === location.hash) seen.add(target);
      }
      observe();
    },
    close() {
      active = false;
      stop();
    },
  };
}
