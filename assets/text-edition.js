function observeNear(element, margin, update) {
  if (!('IntersectionObserver' in window)) {
    update(true);
    return;
  }
  new IntersectionObserver(([entry]) => update(entry.isIntersecting), { rootMargin: margin }).observe(element);
}

function mountProjectShelf(root, reducedMotion) {
  const track = root.querySelector('.reading-project-track');
  const controls = root.querySelector('.reading-shelf-controls');
  const [previous, next] = controls.querySelectorAll('button');
  function sync() {
    previous.setAttribute('aria-disabled', String(track.scrollLeft <= 2));
    next.setAttribute('aria-disabled', String(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2));
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const [first, second] = track.children;
    const distance = second.offsetLeft - first.offsetLeft;
    track.scrollBy({
      left: distance * Number(button.dataset.shelfDirection),
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  });
  track.addEventListener('scroll', sync, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(sync).observe(track);
  else window.addEventListener('resize', sync, { passive: true });
  controls.hidden = false;
  sync();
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
  let active = false;
  let frame;
  let motion;
  let motionRequested = false;
  let petals;
  let petalsRequested = false;
  let vinyl;
  let heroRequested = false;
  let footerRequested = false;

  const hero = anchors.get('plain-home');
  observeNear(hero, '160px 0px', nearby => {
    if (!nearby || heroRequested) return;
    heroRequested = true;
    import('./footer-sakura.js?v=sakura-garden').then(({ mountSakura }) => {
      mountSakura(hero.querySelector('.reading-sakura'), { placement: 'hero' });
    }).catch(() => {});
  });

  function syncPetals() {
    const animate = active && !reducedMotion.matches;
    petals?.setActive(animate);
    if (!animate || petalsRequested) return;
    petalsRequested = true;
    import('./reading-petals.js').then(({ mountReadingPetals }) => {
      petals = mountReadingPetals(root.querySelector('.reading-petals'), reducedMotion);
      syncPetals();
    }).catch(() => {});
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
      import('./reading-motion.js?v=sakura-garden').then(({ mountReadingMotion }) => {
        motion = mountReadingMotion(root, reducedMotion);
        syncMotion();
      }).catch(() => {});
    }
  }

  import('./reading-contact.js').then(({ mountReadingContact }) => {
    mountReadingContact(root.querySelector('.reading-contact'));
  }).catch(() => {});
  mountProjectShelf(root, reducedMotion);

  observeNear(footer, '300px 0px', nearby => {
    if (!nearby || footerRequested) return;
    footerRequested = true;
    import('./footer-sakura.js?v=sakura-garden').then(({ mountSakura }) => {
      mountSakura(footer.querySelector('.reading-sakura'));
    }).catch(() => {});
    import('./vinyl-player.js').then(({ mountVinylPlayer }) => {
      vinyl = mountVinylPlayer();
    }).catch(() => {});
  });

  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation, { passive: true });
  reducedMotion.addEventListener('change', () => {
    syncPetals();
    syncMotion();
  });

  return {
    has: id => anchors.has(id),
    open(id) {
      active = true;
      root.dataset.reading = '';
      navigate(id);
      syncMotion();
      syncPetals();
    },
    navigate,
    close() {
      active = false;
      delete root.dataset.reading;
      motion?.close();
      vinyl?.pause();
      syncPetals();
    },
  };
}
