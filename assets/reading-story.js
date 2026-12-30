import Lenis from './vendor/lenis.mjs';
import { mountWorkStory } from './reading-work-story.js?v=story-20261230';

const ids = ['plain-home', 'plain-about', 'plain-work', 'plain-skills', 'plain-contact', 'plain-footer'];
const clamp = (value, a = 0, b = 1) => Math.max(a, Math.min(b, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = value => value * value * (3 - 2 * value);

// The document owns scrolling. Only the opening image and the two selected
// products have a continuous scroll composition; the rest stays in normal flow.
export function mountReadingStory(root, reducedMotion, { prepare, reveal, onChange, getHeroArtwork }) {
  const sections = ids.map(id => root.querySelector('#' + id));
  const hero = sections[0], about = sections[1], skills = sections[3], contact = sections[4];
  const portrait = root.querySelector('.reading-about-visual');
  const tree = hero.querySelector('canvas');
  const reviews = root.querySelector('.client-reviews');
  const bioLead = root.querySelector('.reading-bio-lead');
  const leadText = bioLead.textContent;
  const signature = hero.querySelector('.reading-signature');
  const nameLines = [...signature.querySelectorAll('.reading-name-line')];
  const role = signature.querySelector('.reading-hero-role');
  const seal = signature.querySelector('.reading-signature-seal');
  const skillRows = [...skills.querySelectorAll('.reading-skills > article')];
  const markers = new Map();
  let active = false, opening, art, moon, contactDisc, work, scroll, frame = 0, layoutFrame = 0, observer, resizeObserver;
  let current = 'plain-home', width = 1, height = 1, navHeight = 68, metrics = [], start = 0, heroHeight = 1;
  let mobileCy = 1;
  let lastY = NaN, navigation = 0, words = [], treeSettled = false;
  const warmed = new Map();

  function mark(node) {
    const marker = document.createComment('Story original position'); node.before(marker); markers.set(node, marker);
  }
  function warm(node) {
    if (!node) return Promise.resolve();
    if (!warmed.has(node)) warmed.set(node, Promise.resolve(prepare(node)).then(() => active && reveal(node)).catch(() => {}));
    return warmed.get(node);
  }
  function splitStatement() {
    const text = leadText;
    words = text.trim().split(/\s+/).map(word => {
      const span = document.createElement('span'); span.textContent = word + ' '; return span;
    });
    bioLead.replaceChildren(...words);
  }
  function updateNavigation(y) {
    const line = y + navHeight + height * .32;
    let id = ids[0];
    for (const metric of metrics.filter(item => ids.includes(item.id))) { if (metric.top > line) break; id = metric.id; }
    if (id !== current) { current = id; onChange(id); }
  }
  function render(now, force = false) {
    const y = window.scrollY;
    if (!force && y === lastY) return;
    lastY = y;
    const mobile = width < 800;
    const raw = clamp((y - start) / (heroHeight * .95));
    const p = reducedMotion.matches ? 1 : smooth(clamp((raw - .13) / .72));
    const base = Math.min(mobile ? width * .76 : 620, width * (mobile ? .76 : .44));
    const target = mobile ? Math.min(270, width * .72) : Math.min(430, width * .32);
    const arc = Math.sin(Math.PI * p);
    const scale = mix(1, target / base, p) + (mobile || reducedMotion.matches ? 0 : arc * .27);
    const x = mobile || reducedMotion.matches ? width * .5 : mix(width * .75, width * .245, p);
    const mobileExit = clamp((y - start - heroHeight * .2) / (heroHeight * .75));
    const cy = reducedMotion.matches ? height * .5 : mobile ? mix(mobileCy, -base * .7, smooth(mobileExit)) : height * .49 - arc * height * .22;
    portrait.style.transform = `translate3d(${x - base * .5}px,${cy - base * .47}px,${mobile || reducedMotion.matches ? 0 : arc * 90}px) rotateY(${mobile || reducedMotion.matches ? 0 : -arc * 9}deg) rotateZ(${mobile || reducedMotion.matches ? 0 : -arc * 4}deg) scale(${scale})`;
    moon.style.transform = `translate3d(${mobile || reducedMotion.matches ? width * .5 : mix(width * .75, width * .245, p)}px,${cy}px,0) translate(-50%,-50%) scale(${mix(1, .62, p)})`;
    tree.style.transform = `translate3d(${-p * width * .46}px,${p * 28}px,0) scale(${1 - p * .16})`;
    tree.style.opacity = String(mobile ? mix(.3, 0, clamp(p * 1.15)) : mix(.3, .12, p));
    const peel = reducedMotion.matches ? 0 : smooth(clamp((raw - .12) / .66));
    nameLines.forEach((line, index) => {
      line.style.transform = `translate3d(${(index ? 1 : -1) * peel * width * (mobile ? .12 : .28)}px,${-peel * height * .035}px,0) rotateZ(${(index ? 1 : -1) * peel * (mobile ? 1 : 3)}deg)`;
      line.style.opacity = String(1 - peel * .7);
    });
    const identityFade = reducedMotion.matches ? 1 : 1 - smooth(clamp((raw - .16) / .45));
    role.style.opacity = seal.style.opacity = String(identityFade);
    seal.style.transform = `translate3d(${peel * width * .15}px,${-Math.sin(peel * Math.PI) * height * .12}px,0) rotate(${-7 + peel * 40}deg)`;
    if (!treeSettled && y > start + 8 && document.documentElement.dataset.readingIntro === 'complete') {
      const artwork = getHeroArtwork();
      if (artwork) { artwork.finish(); treeSettled = true; }
    }
    const statement = metrics.find(metric => metric.id === 'plain-about');
    const statementRead = reducedMotion.matches ? 1 : clamp((y + height * .75 - statement.top) / Math.max(height * .65, 1));
    words.forEach((word, i) => word.classList.toggle('is-read', statementRead >= i / words.length));
    skillRows.forEach((row, index) => {
      const metric = metrics.find(item => item.node === row);
      const read = metric && y + height * .55 >= metric.top;
      row.classList.toggle('is-current', !!read && (!skillRows[index + 1] || y + height * .55 < metrics.find(item => item.node === skillRows[index + 1]).top));
    });
    const contactMetric = metrics.find(metric => metric.id === 'plain-contact');
    const contactProgress = reducedMotion.matches ? 1 : smooth(clamp((y + height + navHeight - contactMetric.top) / (height * .22)));
    contactDisc.style.transform = `translate3d(-50%,-50%,0) scale(${.025 + contactProgress * .975})`;
    work.render(y);
    updateNavigation(y);
  }
  function tick(now) {
    frame = 0;
    if (!active || document.hidden) return;
    scroll?.raf(now); render(now);
    frame = requestAnimationFrame(tick);
  }
  function wake() { if (active && !document.hidden && !frame) frame = requestAnimationFrame(tick); }
  function syncScroll() {
    const allowed = active && !reducedMotion.matches && !root.inert && !document.hidden && !document.querySelector('dialog[open]');
    if (!allowed) { scroll?.destroy(); scroll = undefined; return; }
    if (!scroll) scroll = new Lenis({ autoRaf: false, lerp: .095, syncTouch: false, anchors: false,
      prevent: node => !!node.closest('dialog[open],textarea,select,[contenteditable],.dojo-invitation-panel') });
    wake();
  }
  function resize() {
    layoutFrame = 0;
    if (!active) return;
    width = root.clientWidth;
    navHeight = root.querySelector('.reading-nav').offsetHeight;
    root.style.setProperty('--reading-nav-height', navHeight + 'px');
    height = art.clientHeight;
    mobileCy = Math.max(height * .7, signature.offsetTop + signature.offsetHeight + width * .38 + 24);
    const y = window.scrollY;
    start = opening.getBoundingClientRect().top + y;
    heroHeight = hero.offsetHeight;
    portrait.style.width = (width < 800 ? width * .76 : Math.min(620, width * .44)) + 'px';
    work.resize();
    metrics = [...sections, ...skillRows].map(node => ({ id: node.id, node, top: node.getBoundingClientRect().top + y, height: node.offsetHeight }));
    const contactHeight = metrics.find(metric => metric.id === 'plain-contact').height;
    contactDisc.style.width = (Math.hypot(width * .5, contactHeight * .7) * 2 + 80) + 'px';
    scroll?.resize(); render(performance.now(), true);
  }
  function scheduleLayout() { if (active && !layoutFrame) layoutFrame = requestAnimationFrame(resize); }
  function targetFor(id) {
    const node = id === 'plain-listening' ? root.querySelector('#plain-listening') : sections[ids.indexOf(id)];
    return node ? node.getBoundingClientRect().top + window.scrollY - navHeight : null;
  }
  function navigate(id, { smooth: animate = true, focus = false } = {}) {
    const target = targetFor(id);
    if (target === null || !active) return false;
    const ticket = ++navigation;
    const complete = () => {
      if (!active || ticket !== navigation) return;
      if (focus) { const node = sections[ids.indexOf(id)] || sections[5]; const heading = node.querySelector('h1,h2') || node; heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    };
    if (animate && scroll) scroll.scrollTo(Math.max(0, target), { duration: 1.1, onComplete: complete });
    else { if (scroll) scroll.scrollTo(Math.max(0, target), { immediate: true }); else window.scrollTo({ top: Math.max(0, target), behavior: 'instant' }); complete(); }
    return true;
  }
  function open(id) {
    if (active) { navigate(id, { smooth: false }); return; }
    active = true; treeSettled = false; warmed.clear(); root.dataset.readingStory = '';
    document.documentElement.classList.add('reading-story-open');
    mark(hero); mark(about); mark(tree); mark(portrait); mark(reviews);
    opening = document.createElement('div'); opening.className = 'story-opening'; markers.get(hero).after(opening);
    art = document.createElement('div'); art.className = 'story-opening-art';
    moon = document.createElement('div'); moon.className = 'story-moon'; moon.setAttribute('aria-hidden', 'true');
    portrait.classList.add('story-shared-portrait');
    art.append(moon, tree, portrait); opening.append(art, hero, about);
    contactDisc = document.createElement('div'); contactDisc.className = 'story-contact-disc'; contactDisc.setAttribute('aria-hidden', 'true'); contact.prepend(contactDisc);
    contact.before(reviews); reviews.classList.add('story-reviews');
    skillRows.forEach((row, i) => row.dataset.storyNumber = String(i + 1).padStart(2, '0'));
    splitStatement();
    work = mountWorkStory(root, reducedMotion, { prepare, reveal, onLayout: scheduleLayout,
      scrollTo: (top, { instant = false } = {}) => scroll ? scroll.scrollTo(top, { duration: 1, immediate: instant }) : window.scrollTo({ top, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' }),
    });
    resize();
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) warm(entry.target);
    }, { rootMargin: '70% 0px' });
    [...sections.filter(section => section.id !== 'plain-work'), reviews, ...root.querySelectorAll('.reading-project-track > article')].forEach(section => observer.observe(section));
    resizeObserver = new ResizeObserver(scheduleLayout);
    [...sections, root.querySelector('.reading-nav')].forEach(section => resizeObserver.observe(section));
    current = id === 'plain-listening' ? 'plain-footer' : id || 'plain-home'; onChange(current);
    syncScroll(); navigate(current, { smooth: false }); warm(hero); warm(portrait); wake();
    document.fonts?.ready.then(scheduleLayout);
  }
  function close() {
    if (!active) return;
    active = false; navigation++; cancelAnimationFrame(frame); frame = 0; cancelAnimationFrame(layoutFrame); layoutFrame = 0;
    scroll?.destroy(); scroll = undefined; observer?.disconnect(); resizeObserver?.disconnect(); work.dispose();
    for (const [node, marker] of markers) marker.replaceWith(node); markers.clear(); opening.remove(); contactDisc.remove();
    portrait.classList.remove('story-shared-portrait'); reviews.classList.remove('story-reviews');
    [portrait, tree, signature].forEach(node => node.removeAttribute('style'));
    [...nameLines, role, seal].forEach(node => node.removeAttribute('style'));
    bioLead.textContent = leadText;
    skillRows.forEach(row => { delete row.dataset.storyNumber; row.classList.remove('is-current'); });
    delete root.dataset.readingStory; root.style.removeProperty('--reading-nav-height'); document.documentElement.classList.remove('reading-story-open');
  }
  window.addEventListener('resize', scheduleLayout, { passive: true });
  const activityObserver = new MutationObserver(syncScroll);
  activityObserver.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open', 'inert'] });
  document.addEventListener('visibilitychange', () => { syncScroll(); if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else wake(); });
  reducedMotion.addEventListener('change', () => { syncScroll(); scheduleLayout(); });
  window.addEventListener('wheel', () => { navigation++; }, { passive: true });
  window.addEventListener('touchstart', () => { navigation++; }, { passive: true });
  return { get enabled() { return active; }, get currentId() { return current; }, open, close, navigate, refresh: scheduleLayout,
    prepareScene() { return Promise.allSettled([warm(portrait), work?.ready]); } };
}
