const clamp = value => Math.min(1, Math.max(0, value));

export function mountReadingJourney(root, reducedMotion) {
  const chapters = [
    ['plain-about', '01', '紹介', 'The person'],
    ['plain-work', '02', '制作', 'Selected work'],
    ['plain-skills', '03', '技術', 'The practice'],
    ['plain-contact', '04', '対話', 'Your next chapter'],
  ].map(([id, number, japanese, label]) => {
    const section = root.querySelector('#' + id);
    section.classList.add('reading-scene');
    const mark = document.createElement('div');
    mark.className = 'reading-chapter-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = `<span>${number}</span><span lang="ja">${japanese}</span><small>${label}</small>`;
    const gate = document.createElement('div');
    gate.className = 'reading-scene-gate';
    gate.setAttribute('aria-hidden', 'true');
    gate.innerHTML = '<span></span><span></span>';
    section.prepend(mark, gate);
    return { section, id };
  });
  const nav = root.querySelector('.reading-nav');
  const line = document.createElement('span');
  line.className = 'reading-page-progress';
  line.setAttribute('aria-hidden', 'true');
  nav.append(line);
  const hero = root.querySelector('.reading-hero');
  const story = root.querySelector('.reading-featured-projects');
  const featured = [...story.children];
  const wide = matchMedia('(min-width: 1000px) and (min-height: 720px)');
  let active = false;
  let frame;

  function render() {
    frame = undefined;
    if (!active || root.hidden || document.hidden) return;
    const navBottom = nav.getBoundingClientRect().bottom;
    const height = Math.max(1, innerHeight - navBottom);
    const records = chapters.map(chapter => ({ ...chapter, rect: chapter.section.getBoundingClientRect() }));
    const heroRect = hero.getBoundingClientRect();
    const cards = featured.map(card => card.getBoundingClientRect());
    const total = Math.max(1, root.scrollHeight - innerHeight);
    const moving = !reducedMotion.matches;
    let current = 'plain-home';
    for (const { section, id, rect } of records) {
      if (rect.top < navBottom + height * .45) current = id;
      const open = moving ? clamp((innerHeight * .9 - rect.top) / (height * .5)) : 1;
      const travel = moving ? Math.max(-1, Math.min(1, (rect.top + rect.height * .35 - innerHeight * .55) / innerHeight)) : 0;
      section.style.setProperty('--chapter-open', open.toFixed(4));
      section.style.setProperty('--chapter-drift', `${(travel * 16).toFixed(2)}px`);
      if (id === 'plain-about') section.style.setProperty('--portrait-angle', `${(travel * 1.8).toFixed(3)}deg`);
    }
    const exit = moving ? clamp((navBottom - heroRect.top) / Math.max(1, heroRect.height * .85)) : 0;
    hero.style.setProperty('--hero-exit', exit.toFixed(4));
    root.style.setProperty('--reading-progress', clamp(scrollY / total).toFixed(5));
    root.dataset.readingChapter = current;
    root.toggleAttribute('data-reading-stack', moving && wide.matches);
    if (featured[0]) {
      const cover = moving && wide.matches ? clamp((innerHeight - cards[1].top) / Math.max(1, height * .9)) : 0;
      featured[0].style.setProperty('--card-cover', cover.toFixed(4));
    }
  }

  function schedule() {
    if (active && frame === undefined && !document.hidden) frame = requestAnimationFrame(render);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  wide.addEventListener('change', schedule);
  reducedMotion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  document.fonts?.ready.then(schedule);
  root.addEventListener('focusin', schedule);
  root.addEventListener('focusout', schedule);

  return {
    open() { active = true; root.dataset.readingJourney = ''; render(); },
    close() {
      active = false;
      cancelAnimationFrame(frame);
      frame = undefined;
      delete root.dataset.readingJourney;
      root.removeAttribute('data-reading-stack');
    },
    refresh: schedule,
  };
}
