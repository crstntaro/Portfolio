import { mountReadingContact } from './reading-contact.js';
import { mountDojoInvitation } from './dojo-invitation.js';
import { mountReadingIntro } from './reading-intro.js';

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
  const navStrip = nav.querySelector('nav');
  const navMarker = document.createElement('span');
  navMarker.className = 'reading-nav-marker';
  navMarker.setAttribute('aria-hidden', 'true');
  navStrip.append(navMarker);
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
  let spotify;
  let heroReady;
  let heroArtwork;
  let footerRequested = false;
  let navigationRun;
  let navigationFrame;
  let selectedSection;
  let treeFrame;
  let treeProgress;
  let treeTarget = 1;
  let treeLastTime;
  let treeScrollRequested = false;
  let treeHandoff;

  const hero = anchors.get('plain-home');
  const heroCanvas = hero.querySelector('.reading-sakura');
  const growOnEntry = document.documentElement.dataset.readingIntro === 'loading' && !reducedMotion.matches;
  const intro = mountReadingIntro(root, reducedMotion, {
    onReveal({ animate }) {
      prepareHero().then(() => {
        if (animate && active && !reducedMotion.matches) {
          const growth = heroArtwork?.grow();
          if (treeScrollRequested) scheduleTree();
          growth?.then(() => {
            if (treeScrollRequested) scheduleTree();
          });
        } else {
          heroArtwork?.finish();
          if (treeScrollRequested) scheduleTree();
        }
      });
    },
  });
  function prepareHero() {
    return heroReady ??= import('./footer-sakura.js?v=sakura-dojo-20261214').then(({ mountSakura }) => {
      heroArtwork = mountSakura(heroCanvas, { placement: 'hero', growth: growOnEntry });
      if (treeScrollRequested) scheduleTree();
    }).catch(() => {});
  }
  observeNear(hero, '160px 0px', nearby => {
    if (nearby) prepareHero();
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
    const navBottom = nav.getBoundingClientRect().bottom;
    const line = navBottom + Math.max(1, innerHeight - navBottom) * .38;
    let id = navigationRun?.id;
    if (id === 'plain-footer' || id === 'plain-listening') id = 'plain-contact';
    if (!id) {
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top > line) break;
        current = section;
      }
      const previous = sections.find(section => section.id === selectedSection);
      if (previous && previous !== current) {
        const boundary = sections.indexOf(current) > sections.indexOf(previous) ? current : previous;
        if (Math.abs(boundary.getBoundingClientRect().top - line) < 16) current = previous;
      }
      id = current.id;
    }
    selectedSection = id;
    for (const link of navigation) {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    const selectedLink = [...navStrip.querySelectorAll('a')].find(link => link.hash === '#' + id);
    navMarker.style.opacity = selectedLink ? '1' : '0';
    if (selectedLink) {
      const rect = selectedLink.getBoundingClientRect();
      navMarker.style.width = rect.width + 'px';
      navMarker.style.transform = `translateX(${rect.left - navStrip.getBoundingClientRect().left}px)`;
    }
  }

  function scheduleNavigation() {
    if (active && frame === undefined) frame = requestAnimationFrame(syncNavigation);
  }

  function stopTree() {
    cancelAnimationFrame(treeFrame);
    treeFrame = treeLastTime = undefined;
  }

  function tickTree(now) {
    treeFrame = undefined;
    if (!active || reducedMotion.matches || document.hidden) {
      stopTree();
      return;
    }
    const elapsed = treeLastTime === undefined ? 16 : Math.min(50, now - treeLastTime);
    treeLastTime = now;
    treeProgress += (treeTarget - treeProgress) * (1 - Math.exp(-elapsed / 45));
    if (Math.abs(treeTarget - treeProgress) < .002) {
      treeProgress = treeTarget;
      heroArtwork?.setProgress(treeTarget);
      stopTree();
      return;
    }
    heroArtwork?.setProgress(treeProgress);
    treeFrame = requestAnimationFrame(tickTree);
  }

  function scheduleTree() {
    if (!active || !heroArtwork || !treeScrollRequested || reducedMotion.matches || document.hidden) return;
    if (['loading', 'opening'].includes(document.documentElement.dataset.readingIntro)) return;
    if (heroCanvas.dataset.growthState === 'waiting') return;
    const rect = hero.getBoundingClientRect();
    const top = Math.max(0, nav.getBoundingClientRect().bottom);
    const travel = Math.max(0, top - rect.top);
    // Draw the canopy back while it is still visible, within the first screenful.
    const range = Math.min(320, Math.max(200, Math.min(rect.height, innerHeight - top) * .42));
    if (heroCanvas.dataset.growthState === 'growing') {
      if (travel <= 0) return;
      treeProgress = Number(heroCanvas.dataset.growthProgress) || 0;
      treeHandoff = { travel, progress: treeProgress };
      heroArtwork.setProgress(treeProgress);
    }
    if (travel <= 0 || travel >= range || treeHandoff?.travel >= range) treeHandoff = undefined;
    const remaining = Math.max(0, 1 - travel / range);
    treeTarget = Math.pow(remaining, 1.25);
    if (treeHandoff) {
      treeTarget = travel >= treeHandoff.travel
        ? treeHandoff.progress * Math.pow(Math.max(0, 1 - (travel - treeHandoff.travel) / (range - treeHandoff.travel)), 1.25)
        : 1 - (1 - treeHandoff.progress) * Math.pow(travel / treeHandoff.travel, 1.25);
    }
    if (treeProgress === undefined) treeProgress = Number(heroCanvas.dataset.growthProgress) || 0;
    if (travel >= range) {
      stopTree();
      treeProgress = 0;
      heroArtwork.setProgress(0);
    } else if (Math.abs(treeTarget - treeProgress) >= .002) {
      if (treeFrame === undefined) treeFrame = requestAnimationFrame(tickTree);
    } else {
      heroArtwork.setProgress(treeTarget);
    }
  }

  function onPageScroll() {
    scheduleNavigation();
    if (!active || ['loading', 'opening'].includes(document.documentElement.dataset.readingIntro)) return;
    treeScrollRequested = true;
    scheduleTree();
  }

  function finishNavigation({ focus = false } = {}) {
    const run = navigationRun;
    navigationRun = undefined;
    cancelAnimationFrame(navigationFrame);
    navigationFrame = undefined;
    delete root.dataset.readingNavigation;
    delete root.dataset.readingNavigationProgress;
    if (run) {
      motion?.completeNavigation(run.id);
      if (focus) {
        const destination = anchors.get(run.id);
        const heading = destination?.querySelector('h1, h2') || destination;
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
    }
    cancelAnimationFrame(frame);
    syncNavigation();
  }

  function navigate(id, { scroll = true, smooth = false, focus = false } = {}) {
    finishNavigation();
    const destination = anchors.get(id);
    if (scroll && destination) {
      motion?.prepareNavigation(id);
      const rect = destination.getBoundingClientRect();
      const navHeight = nav.getBoundingClientRect().height;
      const available = Math.max(1, innerHeight - navHeight);
      const padding = parseFloat(getComputedStyle(destination).paddingTop) || 0;
      const offset = id === 'plain-home' ? navHeight : rect.height <= available * .9
        ? navHeight + (available - rect.height) / 2
        : navHeight + Math.min(40, available * .045) - padding;
      const maximum = Math.max(0, document.scrollingElement.scrollHeight - innerHeight);
      const target = Math.max(0, Math.min(maximum, window.scrollY + rect.top - offset));
      const from = window.scrollY;
      if (smooth && !reducedMotion.matches && Math.abs(target - from) > 2) {
        const run = { id, from, target, began: undefined, duration: Math.min(1100, Math.max(700, 560 + Math.sqrt(Math.abs(target - from)) * 8)) };
        navigationRun = run;
        root.dataset.readingNavigation = id;
        root.dataset.readingNavigationProgress = '0';
        function advance(now) {
          if (navigationRun !== run) return;
          run.began ??= now;
          const progress = Math.min(1, (now - run.began) / run.duration);
          const eased = progress < .5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
          window.scrollTo({ top: run.from + (run.target - run.from) * eased, behavior: 'instant' });
          root.dataset.readingNavigationProgress = String(Number(progress.toFixed(3)));
          motion?.updateNavigation(id);
          scheduleNavigation();
          if (progress < 1) navigationFrame = requestAnimationFrame(advance);
          else finishNavigation({ focus });
        }
        navigationFrame = requestAnimationFrame(advance);
      } else {
        window.scrollTo({ top: target, behavior: 'instant' });
        motion?.updateNavigation(id);
        motion?.completeNavigation(id);
        if (focus) {
          const heading = destination.querySelector('h1, h2') || destination;
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
    } else {
      motion?.completeNavigation(id);
    }
    cancelAnimationFrame(frame);
    syncNavigation();
  }

  function syncMotion() {
    if (!active || reducedMotion.matches) {
      motion?.close();
      return;
    }
    if (motion) motion.open();
    else if (!motionRequested) {
      motionRequested = true;
      import('./reading-motion.js?v=sakura-dojo-20261214').then(({ mountReadingMotion }) => {
        motion = mountReadingMotion(root, reducedMotion);
        syncMotion();
        if (navigationRun) {
          motion.prepareNavigation(navigationRun.id);
          motion.updateNavigation(navigationRun.id);
        }
      }).catch(() => {});
    }
  }

  mountReadingContact(root.querySelector('.reading-contact'));
  mountDojoInvitation(root.querySelector('#dojo-invitation'));
  mountProjectShelf(root, reducedMotion);
  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest('a[href^="#plain-"]');
    if (!link || !anchors.has(link.hash.slice(1))) return;
    event.preventDefault();
    if (location.hash !== link.hash) window.history.pushState(null, '', link.hash);
    navigate(link.hash.slice(1), { smooth: true, focus: true });
  });

  observeNear(footer, '300px 0px', nearby => {
    if (!nearby || footerRequested) return;
    footerRequested = true;
    import('./footer-sakura.js?v=sakura-dojo-20261214').then(({ mountSakura }) => {
      mountSakura(footer.querySelector('.reading-sakura'));
    }).catch(() => {});
    import('./spotify-player.js').then(({ mountSpotifyPlayer }) => {
      spotify = mountSpotifyPlayer();
    }).catch(() => {});
  });

  window.addEventListener('scroll', onPageScroll, { passive: true });
  document.fonts?.ready.then(scheduleNavigation);
  window.addEventListener('resize', () => {
    finishNavigation();
    scheduleNavigation();
    scheduleTree();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      finishNavigation();
      stopTree();
    }
    else scheduleTree();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      finishNavigation();
      stopTree();
      treeProgress = 1;
      treeHandoff = undefined;
      heroArtwork?.finish();
    } else scheduleTree();
    syncPetals();
    syncMotion();
  });
  window.addEventListener('wheel', () => finishNavigation(), { passive: true });
  window.addEventListener('touchstart', () => finishNavigation(), { passive: true });
  window.addEventListener('pointerdown', () => finishNavigation(), { passive: true });
  window.addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab', 'Escape'].includes(event.key)) return;
    const target = event.target;
    if (!['Tab', 'Escape'].includes(event.key) && target instanceof Element && (target.closest('input, textarea, select') || target.isContentEditable)) return;
    finishNavigation();
  });

  return {
    has: id => anchors.has(id),
    open(id) {
      active = true;
      root.dataset.reading = '';
      navigate(id);
      if (id === 'plain-home') intro.start(prepareHero());
      syncMotion();
      syncPetals();
    },
    navigate,
    close() {
      active = false;
      finishNavigation();
      stopTree();
      treeProgress = undefined;
      treeScrollRequested = false;
      treeHandoff = undefined;
      heroArtwork?.finish();
      delete root.dataset.reading;
      motion?.close();
      spotify?.pause();
      syncPetals();
    },
  };
}
