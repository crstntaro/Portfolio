function observeNear(element, margin, update) {
  if (!('IntersectionObserver' in window)) {
    update(true);
    return;
  }
  new IntersectionObserver(([entry]) => update(entry.isIntersecting), { rootMargin: margin }).observe(element);
}

function prepareDecoration(element, allowed, mount) {
  let near = false;
  let requested = false;
  let decoration;

  function sync() {
    const show = near && allowed() && !document.hidden;
    decoration?.setActive(show);
    if (!show || requested) return;
    requested = true;
    mount().then(result => {
      decoration = result;
      sync();
    }).catch(() => {
      // The artwork remains visible without a WebGL layer.
    });
  }

  observeNear(element, '0px', visible => {
    near = visible;
    sync();
  });
  return sync;
}

export function mountTextEdition(root, reducedMotion) {
  const sections = [...root.querySelectorAll('[data-reading-page]')];
  const anchors = new Map(sections.map(section => [section.id, section]));
  const navigation = root.querySelectorAll('.reading-nav a[href^="#"]');
  const nav = root.querySelector('.reading-nav');
  const footer = root.querySelector('.reading-footer');
  anchors.set(footer.id, footer);
  const listening = footer.querySelector('.reading-listening');
  anchors.set(listening.id, listening);
  const desktop = matchMedia('(min-width: 900px)');
  const canAnimate = () => active && !reducedMotion.matches;
  let active = false;
  let frame;
  let motion;
  let motionRequested = false;
  let vinyl;
  let footerRequested = false;

  const hero = anchors.get('plain-home');
  const syncLantern = prepareDecoration(hero, () => canAnimate() && desktop.matches, async () => {
    const { mountReadingLantern } = await import('./reading-lantern.js');
    return mountReadingLantern(hero.querySelector('.reading-lantern'));
  });
  const gate = root.querySelector('.reading-gate-scene');
  const syncGate = prepareDecoration(gate, canAnimate, async () => {
    const { mountReadingGate } = await import('./reading-gate.js');
    return mountReadingGate(gate.querySelector('canvas'));
  });

  function syncDecorations() {
    syncLantern();
    syncGate();
  }

  function syncNavigation() {
    frame = undefined;
    if (!active) return;
    const line = nav.getBoundingClientRect().bottom + Math.min(116, innerHeight * .18);
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top > line) break;
      current = section;
    }
    for (const link of navigation) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function scheduleNavigation() {
    if (active && frame === undefined) frame = requestAnimationFrame(syncNavigation);
  }

  function navigate(id, { scroll = true } = {}) {
    if (scroll) anchors.get(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    scheduleNavigation();
  }

  function syncMotion() {
    if (!active || reducedMotion.matches) {
      motion?.close();
      return;
    }
    if (motion) motion.open();
    else if (!motionRequested) {
      motionRequested = true;
      import('./reading-motion.js').then(({ mountReadingMotion }) => {
        motion = mountReadingMotion(root, reducedMotion);
        syncMotion();
      }).catch(() => {});
    }
  }

  import('./reading-contact.js').then(({ mountReadingContact }) => {
    mountReadingContact(root.querySelector('.reading-contact'));
  }).catch(() => {});

  observeNear(footer, '300px 0px', nearby => {
    if (!nearby || footerRequested) return;
    footerRequested = true;
    import('./footer-sakura.js').then(({ mountFooterSakura }) => {
      mountFooterSakura(footer.querySelector('.reading-sakura'));
    }).catch(() => {});
    import('./vinyl-player.js').then(({ mountVinylPlayer }) => {
      vinyl = mountVinylPlayer();
    }).catch(() => {});
  });

  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation, { passive: true });
  desktop.addEventListener('change', syncLantern);
  reducedMotion.addEventListener('change', () => {
    syncDecorations();
    syncMotion();
  });
  document.addEventListener('visibilitychange', syncDecorations);

  return {
    has: id => anchors.has(id),
    open(id) {
      active = true;
      root.dataset.reading = '';
      navigate(id);
      syncMotion();
      syncDecorations();
    },
    navigate,
    close() {
      active = false;
      delete root.dataset.reading;
      motion?.close();
      vinyl?.pause();
      syncDecorations();
    },
  };
}
