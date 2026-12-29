import { mountReadingContact } from './reading-contact.js?v=native-contact-20261227';
import { mountDojoInvitation } from './dojo-invitation.js';
import { mountReadingIntro } from './reading-intro.js';
import { mountReadingPolish } from './reading-polish.js?v=chapter-flow-20261228';
import { mountReadingAssets } from './reading-assets.js?v=rooms-20261229';
import { mountReadingRoomContent } from './reading-room-content.js?v=rooms-20261229';
import { mountReadingRooms } from './reading-rooms.js?v=flow-20261230';

function mountShelf(root, reducedMotion) {
  const track = root.querySelector('.reading-project-track');
  const controls = root.querySelector('.reading-shelf-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const sync = () => {
    previous.setAttribute('aria-disabled', String(track.scrollLeft <= 2));
    next.setAttribute('aria-disabled', String(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2));
  };
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-shelf-direction]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const [a, b] = track.children;
    track.scrollBy({ left: (b.offsetLeft - a.offsetLeft) * Number(button.dataset.shelfDirection), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
  track.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(track);
  controls.hidden = false;
  return sync;
}

export function mountTextEdition(root, reducedMotion) {
  const hero = root.querySelector('#plain-home');
  const footer = root.querySelector('#plain-footer');
  const sections = [...root.querySelectorAll('[data-reading-page]'), footer];
  const anchors = new Map(sections.map(section => [section.id, section]));
  anchors.set('plain-listening', footer.querySelector('#plain-listening'));
  const nav = root.querySelector('.reading-nav');
  const strip = nav.querySelector('nav');
  const marker = document.createElement('span');
  marker.className = 'reading-nav-marker'; marker.setAttribute('aria-hidden', 'true'); strip.append(marker);
  let active = false, selected = 'plain-home', navigationFrame;
  let heroReady, heroArtwork, footerReady, spotify, petals;
  let entrance = [];

  mountReadingContact(root.querySelector('.reading-contact'));
  mountDojoInvitation(root.querySelector('#dojo-invitation'));
  const syncShelf = mountShelf(root, reducedMotion);
  const polish = mountReadingPolish(root, reducedMotion);
  const assets = mountReadingAssets(root, reducedMotion);
  const content = mountReadingRoomContent(root, reducedMotion, { prepare: element => assets.prepare(element, { limit: Infinity }), reveal: element => assets.reveal(element), onLayout: () => rooms.refresh() });

  function prepareHero() {
    return heroReady ??= import('./footer-sakura.js?v=sakura-dojo-20261214').then(({ mountSakura }) => {
      heroArtwork = mountSakura(hero.querySelector('canvas'), { placement: 'hero', growth: document.documentElement.dataset.readingIntro === 'loading' && !reducedMotion.matches });
    }).catch(() => {});
  }
  function prepareFooter() {
    return footerReady ??= import('./footer-sakura.js?v=sakura-dojo-20261214').then(({ mountSakura }) => {
      mountSakura(footer.querySelector('.reading-sakura'));
      return import('./spotify-player.js').then(({ mountSpotifyPlayer }) => { spotify = mountSpotifyPlayer(); });
    }).catch(() => {});
  }
  function updateNavigation(id) {
    selected = id;
    const highlighted = ['plain-footer','plain-listening'].includes(id) ? 'plain-contact' : id;
    nav.querySelectorAll('a[href^="#plain-"]').forEach(link => {
      if (link.hash === '#' + highlighted) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const link = [...strip.querySelectorAll('a')].find(link => link.hash === '#' + highlighted);
    marker.style.opacity = link ? '1' : '0';
    if (link) {
      const rect = link.getBoundingClientRect(), parent = strip.getBoundingClientRect();
      marker.style.transform = `translateX(${rect.left - parent.left}px) scaleX(${rect.width})`;
    }
  }
  function reveal(section) {
    assets.reveal(section);
    entrance.forEach(animation => animation.cancel()); entrance = [];
    if (reducedMotion.matches || !rooms.enabled || root.hasAttribute('data-reading-depth')) return;
    const targets = [...section.querySelectorAll('.reading-section-head,.reading-bio-lead,.reading-room-content-controls,.reading-contact-form')].slice(0, 4);
    targets.forEach((element, index) => {
      const animation = element.animate([{ opacity: 0, transform: 'translate3d(0,22px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 850, delay: 180 + index * 80, easing: 'cubic-bezier(.22,1,.36,1)' });
      animation.finished.catch(() => {}); entrance.push(animation);
    });
  }
  const rooms = mountReadingRooms(root, reducedMotion, {
    async prepare(section) {
      await Promise.allSettled([assets.prepare(section), content.prepare?.(section.id), section === hero ? prepareHero() : section === footer ? prepareFooter() : Promise.resolve()]);
    },
    reveal,
    onChange(id) { updateNavigation(id); if (id === 'plain-footer') prepareFooter(); },
    onMode(enabled) {
      if (enabled) content.enable();
      else { entrance.forEach(animation => animation.cancel()); content.disable(); assets.reset(); }
    },
  });
  const intro = mountReadingIntro(root, reducedMotion, { onReveal({ animate }) {
    prepareHero().then(() => animate && active && !reducedMotion.matches ? heroArtwork?.grow() : heroArtwork?.finish());
  } });
  function syncPetals() {
    const show = active && !reducedMotion.matches && !rooms.enabled;
    petals?.setActive(show);
    if (show && !petals) import('./reading-petals.js').then(({ mountReadingPetals }) => {
      if (!petals) petals = mountReadingPetals(root.querySelector('.reading-petals'), reducedMotion);
      petals.setActive(active && !reducedMotion.matches && !rooms.enabled);
    }).catch(() => {});
  }
  function navigate(id, { smooth = false, focus = false } = {}) {
    if (!anchors.has(id)) return;
    if (rooms.enabled) { rooms.navigate(id, { smooth, focus }); return; }
    const target = anchors.get(id);
    target.scrollIntoView({ behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant', block: 'start' });
    assets.prepare(target).then(() => assets.reveal(target));
    updateNavigation(id);
    if (focus) { const heading = target.querySelector('h1,h2') || target; heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }
  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest('a[href^="#plain-"]');
    if (!link || !anchors.has(link.hash.slice(1))) return;
    event.preventDefault();
    link.closest('dialog[open]')?.close();
    if (location.hash !== link.hash) window.history.pushState(null, '', link.hash);
    navigate(link.hash.slice(1), { smooth: true, focus: true });
  });
  window.addEventListener('scroll', () => {
    if (!active || rooms.enabled || navigationFrame) return;
    navigationFrame = requestAnimationFrame(() => {
      navigationFrame = undefined;
      const line = nav.getBoundingClientRect().bottom + innerHeight * .3;
      let current = sections[0];
      for (const section of sections) { if (section.getBoundingClientRect().top > line) break; current = section; }
      updateNavigation(current.id);
    });
  }, { passive: true });
  new IntersectionObserver(entries => {
    if (active && !rooms.enabled && entries.some(entry => entry.isIntersecting)) prepareFooter();
  }, { rootMargin: '200px' }).observe(footer);
  reducedMotion.addEventListener('change', syncPetals);
  window.addEventListener('resize', () => { if (active) updateNavigation(rooms.enabled ? rooms.currentId : selected); }, { passive: true });

  return {
    has: id => anchors.has(id),
    navigate,
    open(id) {
      active = true; root.dataset.reading = '';
      polish.open(); syncShelf(); rooms.open(id);
      if (!rooms.enabled) navigate(id);
      if (id === 'plain-home') intro.start(Promise.allSettled([prepareHero(), rooms.prepareScene()]));
      syncPetals();
    },
    close() {
      active = false; rooms.close(); polish.close(); heroArtwork?.finish(); spotify?.pause();
      delete root.dataset.reading; syncPetals();
    },
  };
}
