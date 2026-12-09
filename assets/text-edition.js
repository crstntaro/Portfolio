const brushStart = 'polygon(-40% 0, -26% 0, -31% 12%, -18% 28%, -25% 47%, -11% 64%, -18% 82%, -8% 100%, -40% 100%)';
const brushAcross = 'polygon(0 0, 108% 0, 106% 12%, 116% 28%, 109% 47%, 119% 64%, 110% 82%, 115% 100%, 0 100%)';
const brushOff = 'polygon(113% 0, 149% 0, 146% 12%, 150% 28%, 143% 47%, 154% 64%, 147% 82%, 151% 100%, 106% 100%)';

function inkBloom(radius) {
  const edge = [.86, .94, 1.05, .96, .89, 1.02, 1.09, .91, .97, .88, 1.07, .96, .89, 1.08, .97, .92, 1.03, .93];
  const points = edge.map((pressure, index) => {
    const angle = index * 2 * Math.PI / edge.length;
    const distance = pressure * radius;
    return `${(70 + Math.cos(angle) * distance).toFixed(2)}% ${(58 + Math.sin(angle) * distance).toFixed(2)}%`;
  });
  return `polygon(${points.join(', ')})`;
}

const effects = {
  'plain-home': { name: 'landscape', frames: [[brushStart, brushAcross, brushOff]], property: 'clipPath', cover: 225, release: 470 },
  'plain-about': {
    name: 'shoji', property: 'transform', cover: 220, release: 450,
    frames: [
      ['translateX(-103%)', 'translateX(0)', 'translateX(-103%)'],
      ['translateX(103%)', 'translateX(0)', 'translateX(103%)'],
    ],
  },
  'plain-work': { name: 'brush', frames: [[brushStart, brushAcross, brushOff]], property: 'clipPath', cover: 210, release: 425 },
  'plain-skills': {
    name: 'strokes', property: 'clipPath', cover: 190, release: 370, stagger: 44,
    frames: [[brushStart, brushAcross, brushOff], [brushStart, brushAcross, brushOff], [brushStart, brushAcross, brushOff]],
  },
  'plain-contact': {
    name: 'ink', property: 'clipPath', cover: 255, release: 420,
    frames: [[inkBloom(0), inkBloom(118), inkBloom(0)]],
  },
};

export function mountTextEdition(root, reducedMotion) {
  const pages = new Map([...root.querySelectorAll('[data-reading-page]')].map(page => [page.id, page]));
  const navigation = root.querySelectorAll('.reading-nav a[href^="#"]');
  const overlay = root.querySelector('.reading-transition');
  let active;
  let transition;
  const hero = pages.get('plain-home');
  const lanternCanvas = hero.querySelector('.reading-lantern');
  const desktop = matchMedia('(min-width: 900px)');
  let heroVisible = !('IntersectionObserver' in window);
  let lantern;
  let loadingLantern;

  function syncLantern() {
    const visible = active === hero && heroVisible && desktop.matches && !reducedMotion.matches && !document.hidden;
    lantern?.setActive(visible);
    if (visible && !loadingLantern) {
      loadingLantern = import('./reading-lantern.js').then(({ mountReadingLantern }) => {
        lantern = mountReadingLantern(lanternCanvas);
        syncLantern();
      }).catch(() => {
        // The painted illustration remains visible without WebGL.
      });
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      syncLantern();
    }, { threshold: .15 }).observe(hero);
  }
  desktop.addEventListener('change', syncLantern);
  document.addEventListener('visibilitychange', syncLantern);

  function displayPage(page, focus) {
    active = page;
    for (const item of pages.values()) item.hidden = item !== page;
    for (const link of navigation) {
      if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    root.dataset.readingView = page.id;
    syncLantern();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (focus) {
      const heading = page.querySelector('h1, h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function cancelTransition() {
    transition?.animations.forEach(animation => animation.cancel());
    transition = undefined;
    overlay.hidden = true;
  }

  async function navigate(id, focus = true) {
    const page = pages.get(id);
    if (!page) return;
    const samePage = page === active;
    cancelTransition();
    if (samePage || reducedMotion.matches || !active || !overlay.animate) {
      displayPage(page, focus);
      return;
    }

    const effect = effects[id];
    const job = { page, focus, animations: [] };
    transition = job;
    overlay.dataset.effect = effect.name;
    overlay.hidden = false;

    async function play(from, to, duration, easing) {
      const previous = job.animations;
      job.animations = effect.frames.map((frames, index) => overlay.children[index].animate(
        [{ [effect.property]: frames[from] }, { [effect.property]: frames[to] }],
        { duration, delay: index * (effect.stagger ?? 0), easing, fill: 'both' },
      ));
      previous.forEach(animation => animation.cancel());
      await Promise.allSettled(job.animations.map(animation => animation.finished));
      return job === transition;
    }

    if (!await play(0, 1, effect.cover, 'cubic-bezier(.42,.03,.54,1)')) return;
    displayPage(page, focus);
    if (await play(1, 2, effect.release, 'cubic-bezier(.23,.74,.26,1)')) cancelTransition();
  }

  root.addEventListener('click', event => {
    if (!active || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest('a[href^="#"]');
    const id = link?.hash.slice(1);
    if (!pages.has(id)) return;
    event.preventDefault();
    if (location.hash !== link.hash) window.history.pushState(window.history.state, '', link.hash);
    navigate(id);
  });

  reducedMotion.addEventListener('change', event => {
    syncLantern();
    if (!event.matches || !transition) return;
    const { page, focus } = transition;
    cancelTransition();
    displayPage(page, focus);
  });

  return {
    has: id => pages.has(id),
    open(id) {
      root.dataset.reading = '';
      displayPage(pages.get(id) ?? pages.get('plain-home'), false);
    },
    navigate,
    close() {
      cancelTransition();
      active = undefined;
      syncLantern();
    },
  };
}
