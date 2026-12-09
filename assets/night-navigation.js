const aliases = new Map([
  ['plain-home', 'home'], ['top', 'home'], ['plain-work', 'work'],
  ['plain-about', 'about'], ['plain-skills', 'services'], ['practice', 'services'],
  ['plain-contact', 'contact'], ['archive', 'work'],
]);

export function mountNavigation(motion) {
  const views = [...document.querySelectorAll('[data-view]')];
  const navigation = document.querySelector('.site-header nav');
  const doors = document.querySelector('.sliding-doors');
  const leaves = [...doors.children];
  const contact = document.querySelector('#contact');
  let current;
  let pending;
  let transition;
  let generation = 0;

  function resolve(hash) {
    const key = hash.slice(1) || 'home';
    const id = aliases.get(key) || key;
    const target = document.getElementById(id);
    if (target === contact || target?.closest('.site-footer')) return { view: current || views[0], destination: target };
    const view = target?.closest('[data-view]');
    return view ? { view, destination: target } : null;
  }

  function activate({ view, destination }, focus) {
    current = view;
    views.forEach(panel => { panel.hidden = panel !== current; });
    document.body.dataset.room = view.id;

    const contactIsCurrent = destination === contact;
    for (const link of navigation.querySelectorAll('a')) {
      if (link.hash === (contactIsCurrent ? '#contact' : '#' + view.id)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    const details = destination.closest('details');
    if (details) details.open = true;
    if (view.id === 'home' && destination === view) window.scrollTo({ top: 0, behavior: 'instant' });
    else destination.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (focus) {
      const heading = destination.querySelector('h1, h2, h3');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }

  function animateDoors(close) {
    const duration = close ? 225 : 360;
    const animations = leaves.map((leaf, index) => {
      const rest = { transform: `translateX(${index === 0 ? -101 : 101}%)` };
      const shut = { transform: 'translateX(0)' };
      return leaf.animate(close ? [rest, shut] : [shut, rest], {
        duration, easing: close ? 'cubic-bezier(.45,.05,.72,1)' : 'cubic-bezier(.19,1,.33,1)', fill: 'both',
      });
    });
    transition = animations;
    return Promise.allSettled(animations.map(animation => animation.finished));
  }

  function cancelDoors() {
    transition?.forEach(animation => animation.cancel());
    transition = undefined;
    doors.hidden = true;
  }

  async function open(route, { animate = true, focus = false } = {}) {
    const token = ++generation;
    cancelDoors();
    pending = route;
    if (!current || route.view === current || !animate || motion.matches || !leaves[0].animate) {
      activate(route, focus);
      pending = undefined;
      return;
    }
    doors.hidden = false;
    await animateDoors(true);
    if (token !== generation) return;
    transition.forEach(animation => animation.cancel());
    activate(route, focus);
    await animateDoors(false);
    if (token !== generation) return;
    cancelDoors();
    pending = undefined;
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    const route = link && resolve(link.hash);
    if (!route) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    open(route, { focus: event.detail === 0 });
  });

  window.addEventListener('hashchange', () => {
    const route = resolve(location.hash) || resolve('#home');
    open(route);
  });
  motion.addEventListener('change', () => {
    if (motion.matches && pending) open(pending, { animate: false });
  });

  open(resolve(location.hash) || resolve('#home'), { animate: false });
}
