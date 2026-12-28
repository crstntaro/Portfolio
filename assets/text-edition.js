import { mountReadingContact } from './reading-contact.js?v=native-contact-20261227';
import { mountDojoInvitation } from './dojo-invitation.js';
import { mountReadingIntro } from './reading-intro.js';
import { mountReadingMotion } from './reading-motion.js?v=chapter-flow-20261228';
import { mountReadingJourney } from './reading-journey.js?v=chapter-flow-20261228';
import { mountReadingPolish } from './reading-polish.js?v=chapter-flow-20261228';
import { mountReadingScroll } from './reading-scroll.js?v=chapter-flow-20261228';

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
  const journey = mountReadingJourney(root, reducedMotion);
  const smoothScroll = mountReadingScroll(root, reducedMotion);
  let petals;
  let petalsRequested = false;
  let spotify;
  let heroReady;
  let heroArtwork;
  let footerRequested = false;
  let navigationRun;
  let navigationTimer;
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
    let id;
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
      navMarker.style.transform = `translateX(${rect.left - navStrip.getBoundingClientRect().left}px) scaleX(${rect.width})`;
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
    // Begin with the first scroll, then retract over most of the visible hero.
    // The gentle start keeps the blossoms around before branches draw back.
    const range = Math.max(1, Math.min(rect.height, innerHeight - top) * .72);
    if (heroCanvas.dataset.growthState === 'growing') {
      if (travel <= 0) return;
      treeProgress = Number(heroCanvas.dataset.growthProgress) || 0;
      treeHandoff = { travel, progress: treeProgress };
      heroArtwork.setProgress(treeProgress);
    }
    if (travel <= 0 || travel >= range || treeHandoff?.travel >= range) treeHandoff = undefined;
    const fraction = Math.min(1, travel / range);
    treeTarget = 1 - Math.pow(fraction, 1.15);
    if (treeHandoff) {
      treeTarget = travel >= treeHandoff.travel
        ? treeHandoff.progress * (1 - Math.pow(Math.max(0, (travel - treeHandoff.travel) / (range - treeHandoff.travel)), 1.15))
        : 1 - (1 - treeHandoff.progress) * Math.pow(travel / treeHandoff.travel, 1.15);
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
    if (navigationRun) {
      clearTimeout(navigationTimer);
      const run = navigationRun;
      navigationTimer = setTimeout(() => {
        if (navigationRun === run) finishNavigation({ focus: run.focus && Math.abs(window.scrollY - run.target) < 3, interrupt: false });
      }, 180);
    }
    if (!active || ['loading', 'opening'].includes(document.documentElement.dataset.readingIntro)) return;
    treeScrollRequested = true;
    scheduleTree();
  }

  function finishNavigation({ focus = false, interrupt = true } = {}) {
    const run = navigationRun;
    navigationRun = undefined;
    clearTimeout(navigationTimer);
    if (run && interrupt) {
      smoothScroll.cancel();
      window.scrollTo({ top: window.scrollY, behavior: 'instant' });
    }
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
        const run = { id, target, focus };
        navigationRun = run;
        root.dataset.readingNavigation = id;
        if (!smoothScroll.scrollTo(target, { onComplete() {
          if (navigationRun === run) finishNavigation({ focus: run.focus, interrupt: false });
        } })) window.scrollTo({ top: target, behavior: 'smooth' });
        // scrollend handles modern browsers; the quiet-scroll timer also covers
        // older browsers and a scroll interrupted by the user's own gesture.
        navigationTimer = setTimeout(() => {
          if (navigationRun === run) finishNavigation({ focus: focus && Math.abs(window.scrollY - target) < 3, interrupt: true });
        }, 1800);
      } else {
        smoothScroll.cancel();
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
    motion.open();
  }

  mountReadingContact(root.querySelector('.reading-contact'));
  mountDojoInvitation(root.querySelector('#dojo-invitation'));
  mountProjectShelf(root, reducedMotion);
  const polish = mountReadingPolish(root, reducedMotion);
  motion = mountReadingMotion(root, reducedMotion);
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
  document.addEventListener('scrollend', () => {
    if (navigationRun && Math.abs(window.scrollY - navigationRun.target) < 3) finishNavigation({ focus: navigationRun.focus, interrupt: false });
  });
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
      polish.open();
      journey.open();
      smoothScroll.open();
      navigate(id);
      if (id === 'plain-home') intro.start(prepareHero());
      syncMotion();
      syncPetals();
    },
    navigate,
    close() {
      active = false;
      finishNavigation();
      smoothScroll.close();
      journey.close();
      polish.close();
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
