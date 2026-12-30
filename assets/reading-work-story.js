const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const smooth = value => value * value * (3 - 2 * value);

// Two real projects share one horizontal reading interval on larger screens.
// Touch layouts and reduced motion keep the same articles in native flow.
export function mountWorkStory(root, reducedMotion, {
  prepare = async () => {}, reveal = () => {}, onLayout = () => {},
  scrollTo = (top, { instant = false } = {}) => window.scrollTo({ top, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' }),
} = {}) {
  const featured = root.querySelector('.reading-featured-projects');
  if (!featured) return { ready: Promise.resolve(), resize() {}, render() {}, dispose() {} };
  const panels = [...featured.querySelectorAll(':scope > article')];
  const wideQuery = matchMedia('(min-width: 901px) and (min-height: 700px)');
  const marker = document.createComment('Featured work position');
  featured.before(marker);
  const runway = document.createElement('div');
  runway.className = 'story-work-runway';
  const stage = document.createElement('div');
  stage.className = 'story-work-stage';
  stage.setAttribute('aria-label', 'Featured project stories');
  runway.append(stage);
  marker.after(runway);
  stage.append(featured);
  featured.classList.add('story-work-track');

  let disposed = false, wide = false, initialLayout = true;
  let start = 0, distance = 1, width = 1, height = 1, lastProgress = NaN, current = -1;
  const moved = [];
  const items = panels.map((panel, index) => {
    panel.classList.add('story-work-panel');
    panel.dataset.storyProject = String(index);
    const visual = panel.querySelector(':scope > .reading-project-image-link, :scope > .reading-asset-frame, :scope > img');
    visual?.classList.add('story-work-visual');
    const copy = document.createElement('div');
    copy.className = 'story-work-copy';
    const number = document.createElement('span');
    number.className = 'story-work-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(panels.length).padStart(2, '0');
    copy.append(number);
    [...panel.children].filter(child => child !== visual).forEach(child => {
      const placeholder = document.createComment('Project copy position');
      child.before(placeholder); moved.push({ child, placeholder }); copy.append(child);
    });
    panel.append(copy);
    return { panel, visual, image: visual?.querySelector('img') || (visual?.matches('img') ? visual : null), copy, title: copy.querySelector('h3'), number, top: 0, height: 1 };
  });

  const nav = document.createElement('nav');
  nav.className = 'story-work-nav';
  nav.setAttribute('aria-label', 'Featured projects');
  const buttons = panels.map((panel, index) => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = String(index + 1).padStart(2, '0');
    button.setAttribute('aria-label', 'View ' + (panel.querySelector('h3')?.textContent || 'project ' + (index + 1)));
    button.setAttribute('aria-controls', panel.id);
    button.addEventListener('click', () => go(index));
    nav.append(button); return button;
  });
  const rule = document.createElement('span');
  rule.className = 'story-work-rule'; rule.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('span'); rule.append(fill);
  nav.insertBefore(rule, buttons[1] || null);
  stage.append(nav);

  function go(index, instant = false) {
    if (disposed) return;
    if (wide) scrollTo(start + distance * (index === 0 ? .28 : .96), { instant });
    else scrollTo(items[index].top - (root.querySelector('.reading-nav')?.offsetHeight || 0) - 18, { instant });
    if (instant) render(window.scrollY);
  }
  function onFocus(event) {
    if (!wide) return;
    const index = panels.findIndex(panel => panel.contains(event.target));
    // A keyboard or pointer focus always lands on a complete, readable view.
    if (index >= 0 && (index !== current || index === 0 && lastProgress < .26 || index === 1 && lastProgress < .9)) go(index, true);
  }
  featured.addEventListener('focusin', onFocus);
  nav.addEventListener('keydown', event => {
    const index = buttons.indexOf(event.target);
    if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : clamp(index + (event.key === 'ArrowRight' ? 1 : -1), 0, buttons.length - 1);
    buttons[target].focus({ preventScroll: true }); go(target);
  });

  function setCurrent(index) {
    if (current === index) return;
    current = index;
    stage.dataset.storyProject = String(index);
    buttons.forEach((button, position) => button.setAttribute('aria-current', position === index ? 'true' : 'false'));
    items.forEach((item, position) => {
      item.panel.inert = false;
      item.panel.dataset.storyActive = String(position === index);
    });
  }
  function clearMotion(item) {
    item.visual?.style.removeProperty('transform');
    item.visual?.style.removeProperty('clip-path');
    item.image?.style.removeProperty('transform');
    item.title?.style.removeProperty('transform');
  }
  function resize() {
    if (disposed) return;
    const previousWide = wide;
    const nextWide = wideQuery.matches && !reducedMotion.matches;
    wide = nextWide; runway.dataset.horizontal = String(wide);
    const navHeight = root.querySelector('.reading-nav')?.offsetHeight || 0;
    width = runway.clientWidth;
    height = Math.max(1, innerHeight - navHeight);
    distance = Math.max(1400, Math.min(2200, width * 1.25));
    runway.style.height = wide ? (height + distance) + 'px' : 'auto';
    stage.style.height = wide ? height + 'px' : 'auto';
    items.forEach(clearMotion);
    if (wide && items.some(item => {
      const style = getComputedStyle(item.panel);
      const required = Math.max(item.copy.offsetHeight, item.visual?.offsetHeight || 0) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      return required > height + 1;
    })) {
      wide = false; runway.dataset.horizontal = 'false';
      runway.style.height = stage.style.height = 'auto';
    }
    start = runway.getBoundingClientRect().top + window.scrollY - navHeight;
    items.forEach(item => {
      item.top = item.panel.getBoundingClientRect().top + window.scrollY;
      item.height = item.panel.offsetHeight;
      item.panel.inert = false;
      clearMotion(item);
    });
    if (!wide) featured.style.removeProperty('transform');
    current = -1; lastProgress = NaN; render(window.scrollY);
    if (previousWide !== wide && !initialLayout) onLayout();
    initialLayout = false;
  }
  function render(scrollY = window.scrollY) {
    if (disposed) return;
    if (wide) {
      const progress = clamp((scrollY - start) / distance);
      if (progress === lastProgress) return;
      lastProgress = progress;
      const travel = smooth(clamp((progress - .32) / .52));
      featured.style.transform = `translate3d(${-width * travel}px,0,0)`;
      const first = smooth(clamp(progress / .26));
      const second = smooth(clamp((progress - .46) / .44));
      if (items[0]?.visual) {
        const exit = smooth(clamp((progress - .32) / .52));
        items[0].visual.style.clipPath = first > .999 ? 'none' : `ellipse(${31.25 + first * 40.75}% ${50 + first * 65.2}% at 50% 50%)`;
        items[0].visual.style.transform = `translate3d(${(1 - first) * width * .035 - exit * width * .12}px,${-exit * height * .055}px,0) rotateY(${-exit * 12}deg) rotateZ(${-5 * (1 - first) - exit * 3}deg) scale(${1.2 - first * .2 - exit * .12})`;
        if (items[0].title) items[0].title.style.transform = `translate3d(${-60 * (1 - first) + exit * width * .1}px,${18 * (1 - first)}px,0)`;
      }
      if (items[1]?.visual) {
        items[1].visual.style.transform = `translate3d(${(1 - second) * width * .12}px,${(1 - second) * height * .12}px,0) rotateY(${(1 - second) * 11}deg) rotateZ(${(1 - second) * 4}deg) scale(${.82 + .18 * second})`;
        if (items[1].title) items[1].title.style.transform = `translate3d(${-(1 - second) * width * .065}px,${-(1 - second) * 22}px,0)`;
      }
      fill.style.transform = `scaleX(${progress})`;
      setCurrent(travel < .5 ? 0 : 1);
    } else {
      items.forEach(item => {
        item.title?.style.removeProperty('transform');
        const progress = reducedMotion.matches ? 1 : smooth(clamp((scrollY + innerHeight * .9 - item.top) / (innerHeight * .9)));
        const revealProgress = reducedMotion.matches ? 1 : smooth(clamp((scrollY + innerHeight * .95 - item.top) / (innerHeight * .48)));
        if (item.visual) item.visual.style.clipPath = revealProgress > .999 ? 'none' : `ellipse(${31.25 + revealProgress * 40.75}% ${50 + revealProgress * 65.2}% at 50% 50%)`;
        if (item.image) item.image.style.transform = `scale(${1.035 - progress * .035})`;
      });
      setCurrent(0);
    }
  }
  const ready = Promise.allSettled(items.map(async item => {
    await prepare(item.panel);
    if (!disposed) reveal(item.panel);
  })).then(() => { if (!disposed) onLayout(); });
  resize();
  return {
    ready, resize, render,
    dispose() {
      if (disposed) return;
      disposed = true;
      featured.removeEventListener('focusin', onFocus);
      items.forEach(item => {
        item.panel.inert = false;
        delete item.panel.dataset.storyProject; delete item.panel.dataset.storyActive;
        item.panel.classList.remove('story-work-panel'); item.visual?.classList.remove('story-work-visual');
        clearMotion(item);
      });
      moved.forEach(({ child, placeholder }) => placeholder.replaceWith(child));
      items.forEach(item => item.copy.remove());
      featured.classList.remove('story-work-track'); featured.style.removeProperty('transform');
      marker.replaceWith(featured); runway.remove();
    },
  };
}
