import Lenis from './vendor/lenis.mjs';
import { mountReadingAssets } from './reading-assets.js';
import { mountReadingPolish } from './reading-polish.js?v=lucide';
import { mountReadingContact } from './reading-contact.js?v=native-contact-20261227';
import { mountProjectPreview } from './project-preview.js?v=story-20261231';
import { mountSakura } from './footer-sakura.js?v=story-20261231';
import { openCanvasIntro } from './canvas-intro.js?v=bloom-1';
import { mountCanvasAmbient } from './canvas-ambient.js';
import { mountCanvasTheme } from './canvas-theme.js?v=ink-3';
import { mountCanvasAtlas } from './canvas-atlas.js';

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const degrees = Math.PI / 180;
const travel = 780;
const definitions = [
  ['home', '', 600, 400, 0, 1440],
  ['about', 'The person', 2500, 700, 0, 1280],
  ['nippon', 'Client work', 4500, 450, 0, 1440],
  ['whered', 'Personal work', 6550, 900, 0, 1440],
  ['index', 'Project index', 6500, 2850, 0, 2100],
  ['skills', 'The practice', 4150, 2600, 0, 1440],
  ['reviews', 'In their words', 2050, 3000, 0, 1440],
  ['contact', 'Contact', 0, 2600, 0, 1440],
  ['footer', 'Beyond the canvas', 1780, 4200, 0, 1440],
];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1000px) and (min-height: 650px)');
const app = document.querySelector('#canvas-app'), nav = document.querySelector('#canvas-nav');

async function boot() {
  const response = await fetch('reading.html', { cache: 'no-store' });
  if (!response.ok) throw new Error('Portfolio content could not load');
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  const main = doc.querySelector('#plain-portfolio');
  main.id = 'canvas-portfolio'; main.className = 'plain-portfolio canvas-portfolio'; main.hidden = false; main.inert = false; main.removeAttribute('tabindex');
  const nodes = {
    home: main.querySelector('#plain-home'), about: main.querySelector('#plain-about'),
    nippon: main.querySelector('#plain-project-nippon'), whered: main.querySelector('#plain-project-whered'),
    index: main.querySelector('.reading-project-shelf'), skills: main.querySelector('#plain-skills'),
    reviews: main.querySelector('.client-reviews'), contact: main.querySelector('#plain-contact'), footer: main.querySelector('#plain-footer'),
  };
  main.querySelector('.reading-nav').remove();
  const viewport = document.createElement('div'); viewport.className = 'canvas-viewport';
  const world = document.createElement('div'); world.className = 'canvas-world'; viewport.append(world);
  mountCanvasAmbient(viewport);
  const scenes = definitions.map(([key, label, x, y, angle, width], index) => {
    const element = document.createElement('section'); element.className = 'canvas-scene'; element.dataset.canvasScene = key;
    if (['nippon', 'whered'].includes(key)) element.classList.add('plain-projects');
    element.setAttribute('aria-label', label || 'Cristian Gannaban'); element.style.cssText = `--scene-x:${x}px;--scene-y:${y}px;--scene-angle:${angle}deg;--scene-width:${width}px`;
    if (label) { const tag = document.createElement('p'); tag.className = 'canvas-scene-tag'; tag.textContent = label; element.append(tag); }
    element.append(nodes[key]); world.append(element);
    return { key, label, x, y, angle, width, element, height: 900, zoom: 1, stop: index * travel };
  });
  const canvasScenes = scenes.slice(0, -1), footerScene = scenes.at(-1);
  const shelfTitle = nodes.index.querySelector('h3'); shelfTitle.textContent = 'More projects';
  world.querySelectorAll('.reading-section-head h2, .reading-shelf-top h3, .client-reviews-heading h3').forEach(heading => heading.classList.add('canvas-brush-title'));
  main.replaceChildren(viewport); app.replaceChildren(main);
  main.querySelectorAll('img').forEach(image => { image.draggable = false; });
  const gallery = doc.querySelector('#project-preview'); document.body.append(gallery);
  mountReadingPolish(main, reduced); mountProjectPreview(); mountReadingContact(nodes.contact);
  const assets = mountReadingAssets(main, reduced);
  const ready = new Map();
  function prepare(scene) {
    if (!scene || ready.has(scene.key)) return ready.get(scene?.key) || Promise.resolve();
    const pending = assets.prepare(scene.element, { limit: Infinity }).then(() => assets.reveal(scene.element));
    ready.set(scene.key, pending); return pending;
  }
  scenes.forEach(prepare);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-1600 -800 9000 6200'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('canvas-ink-route');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  let route = `M ${scenes[0].x} ${scenes[0].y}`;
  canvasScenes.slice(1).forEach((scene, i) => { const prev = scenes[i], dx = scene.x - prev.x, dy = scene.y - prev.y; route += ` Q ${(prev.x + scene.x) / 2 - dy * .12} ${(prev.y + scene.y) / 2 + dx * .12} ${scene.x} ${scene.y}`; });
  path.setAttribute('d', route); svg.append(path); world.prepend(svg);
  const landscape = document.createElement('div'); landscape.className = 'canvas-landscape'; landscape.setAttribute('aria-hidden', 'true');
  const redMoon = document.createElement('div'); redMoon.className = 'canvas-landscape-moon';
  const tree = document.createElement('canvas'); landscape.append(redMoon, tree); nodes.home.prepend(landscape);
  const sakura = mountSakura(tree, { placement: 'hero', growth: true, sky: false, layoutSize: true, pixelRatio: 1 });
  let treeEntrance = reduced.matches ? 1 : 0, treePaint = 0, treeValue = -1;
  const guide = document.createElement('button'); guide.type = 'button'; guide.className = 'canvas-index-cue'; guide.textContent = 'View map';
  guide.addEventListener('click', () => overview()); nodes.home.append(guide);
  const dojo = document.createElement('a'); dojo.className = 'canvas-dojo'; dojo.href = 'dojo.html#garden'; dojo.textContent = 'Enter the dojo'; nodes.footer.append(dojo);
  const atlas=mountCanvasAtlas(canvasScenes,nodes);

  let mode = 'linear', lenis, frame = 0, layoutFrame = 0, current = -1, lastY = NaN, width = innerWidth, height = innerHeight;
  let overviewAmount = 0, overviewTarget = 0, overviewPose = { x: 2500, y: 2150, angle: 0, zoom: .16 }, overviewHome, lastTime = 0, focusPose;
  let endingPose, endingProgress = 0;
  let camera = { x: 720, y: 450, angle: 0, zoom: 1 }, maximum = scenes.at(-1).stop;
  const label = document.querySelector('.canvas-route-label'), progress = document.querySelector('.canvas-route-progress > span');
  const hint = document.querySelector('.canvas-scroll-hint');
  const overviewButton = document.querySelector('[data-canvas-overview]'), modeButton = document.querySelector('[data-canvas-mode]');
  function poseAt(y) {
    const value = clamp(y / travel, 0, scenes.length - 1), index = Math.min(scenes.length - 2, Math.floor(value));
    const a = scenes[index], b = scenes[index + 1];
    const raw = value >= scenes.length - 1 ? 1 : value - index;
    // Wheel input already has inertia. Keep the camera responsive from the first pixel.
    const t = raw;
    if (b === footerScene && endingPose) {
      return { x: mix(a.x, endingPose.x, t), y: mix(a.y, endingPose.y, t), angle: mix(-a.angle, 0, t),
        zoom: Math.exp(mix(Math.log(a.zoom), Math.log(endingPose.zoom), t)), centerY: mix(height / 2, endingPose.centerY, t), index: raw < .5 ? index : index + 1 };
    }
    const arc = Math.sin(Math.PI * t), dx = b.x - a.x, dy = b.y - a.y;
    return { x: mix(a.x, b.x, t) - dy * arc * .12, y: mix(a.y, b.y, t) + dx * arc * .12,
      angle: mix(-a.angle, -b.angle, t) + arc * (index % 2 ? -.8 : .8), zoom: mix(a.zoom, b.zoom, t) * (1 - arc * .32), index: raw < .5 ? index : index + 1 };
  }
  function setCurrent(index) {
    if (index === current) return;
    current = index; const scene = scenes[index];
    document.body.classList.toggle('canvas-home-view', scene.key === 'home');
    label.textContent = scene.label;
    nav.querySelectorAll('[data-canvas-go]').forEach(link => {
      const target = link.dataset.canvasGo, active = target === scene.key || target === 'nippon' && ['whered', 'index'].includes(scene.key);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
    prepare(scene); prepare(scenes[index + 1]);
  }
  function draw(now, force = false) {
    const y = window.scrollY, dt = lastTime ? Math.min(.05, (now - lastTime) / 1000) : .016; lastTime = now;
    const ending = mode === 'spatial' ? clamp((y - canvasScenes.at(-1).stop) / travel) : 0;
    if (force || ending !== endingProgress) {
      endingProgress = ending;
      const reveal = ease(clamp((ending - .15) / .85));
      footerScene.element.style.setProperty('--ending-shift', `${(1 - reveal) * 100}%`);
      footerScene.element.style.setProperty('--ending-opacity', reveal);
      footerScene.element.classList.toggle('canvas-footer-visible', ending > .85);
      document.body.classList.toggle('canvas-ending', ending > .15);
      document.body.classList.toggle('canvas-final-view', ending > .98);
    }
    const homeTop = mode === 'spatial' ? 0 : scenes[0].element.offsetTop;
    const treeTarget = reduced.matches || overviewTarget ? 1 : ending > 0 ? ease(clamp(ending * 1.5)) : treeEntrance * (1 - clamp((y - homeTop) / (mode === 'spatial' ? travel * .9 : height * .8)));
    if ((now - treePaint > 1000 / 24 || force) && (Math.abs(treeTarget - treeValue) >= .015 || (treeTarget === 0 || treeTarget === 1) && treeTarget !== treeValue)) {
      treeValue = treeTarget; treePaint = now; sakura.setProgress(treeTarget);
    }
    if (mode === 'linear' && !force && y === lastY) return;
    const changing = Math.abs(overviewAmount - overviewTarget) > .0001;
    overviewAmount += (overviewTarget - overviewAmount) * Math.min(1, dt * 7);
    if (Math.abs(overviewAmount - overviewTarget) < .0001) overviewAmount = overviewTarget;
    atlas.update(mode==='spatial'?ease(clamp((Math.max(overviewAmount,endingProgress)-.12)/.72)):0);
    if (mode === 'spatial') {
      if (!force && y === lastY && !changing) return;
      const pose = focusPose || poseAt(y); setCurrent(pose.index ?? current);
      const t = ease(overviewAmount);
      camera = { x: mix(pose.x, overviewPose.x, t), y: mix(pose.y, overviewPose.y, t), angle: mix(pose.angle, 0, t), zoom: mix(pose.zoom, overviewPose.zoom, t), centerY: mix(pose.centerY ?? height / 2, overviewPose.centerY ?? height / 2, t) };
      world.style.transform = `translate3d(${width / 2}px,${camera.centerY}px,0) scale(${camera.zoom}) rotate(${camera.angle}deg) translate3d(${-camera.x}px,${-camera.y}px,0)`;
      progress.style.transform = `scaleX(${clamp(y / maximum)})`;
    } else {
      let index = 0;
      scenes.forEach((scene, i) => { if (scene.element.getBoundingClientRect().top < height * .38) index = i; });
      setCurrent(index); progress.style.transform = `scaleX(${clamp(y / Math.max(1, document.documentElement.scrollHeight - height))})`;
    }
    lastY = y;
  }
  function tick(now) { frame = 0; if (document.hidden) return; lenis?.raf(now); draw(now); frame = requestAnimationFrame(tick); }
  function wake() { if (!frame && !document.hidden) frame = requestAnimationFrame(tick); }
  function syncScroll() {
    const allow = !reduced.matches && !document.hidden && !document.documentElement.classList.contains('canvas-intro-active') && !document.querySelector('dialog[open]');
    if (!allow) { lenis?.destroy(); lenis = undefined; return; }
    if (!lenis) lenis = new Lenis({ autoRaf: false, lerp: .13, syncTouch: false, anchors: false, prevent: node => !!node.closest('dialog[open],textarea,select,[contenteditable]') });
  }
  function layout() {
    layoutFrame = 0; width = innerWidth; height = innerHeight;
    if (mode === 'spatial') {
      main.style.height = (maximum + height) + 'px';
      scenes.forEach(scene => {
        scene.height = scene.element.offsetHeight;
        const pad = scene.key === 'home' ? 90 : 130;
        scene.zoom = Math.min((width - 110) / scene.width, (height - pad) / scene.height, 1.15);
      });
      // Fit the rotated outer corners, and keep the footer in screen space.
      const bounds = canvasScenes.map(scene => {
        const c = Math.abs(Math.cos(scene.angle * degrees)), s = Math.abs(Math.sin(scene.angle * degrees));
        const mapHeight=atlas.getHeight(scene.key);
        return { x: scene.x, y: scene.y, w: scene.width * c + mapHeight * s, h: mapHeight * c + scene.width * s };
      });
      const minX = Math.min(...bounds.map(s => s.x - s.w / 2)), maxX = Math.max(...bounds.map(s => s.x + s.w / 2));
      const minY = Math.min(...bounds.map(s => s.y - s.h / 2)), maxY = Math.max(...bounds.map(s => s.y + s.h / 2));
      const top = nav.offsetHeight + 24, available = Math.max(140, height - footerScene.element.offsetHeight - top - 24);
      endingPose = { x: (minX + maxX) / 2, y: (minY + maxY) / 2, angle: 0, centerY: top + available / 2,
        zoom: Math.min((width - 110) / (maxX - minX), available / (maxY - minY)) };
      overviewPose = { x: endingPose.x, y: endingPose.y, angle: 0, centerY: height / 2, zoom: Math.min((width - 110) / (maxX - minX), (height - 150) / (maxY - minY)) };
      overviewHome = { ...overviewPose };
      if (overviewTarget && endingProgress > 0) overviewPose = { ...endingPose };
    } else { main.style.removeProperty('height'); world.style.removeProperty('transform'); }
    lenis?.resize(); lastY = NaN; draw(performance.now(), true);
  }
  function scheduleLayout() { if (!layoutFrame) layoutFrame = requestAnimationFrame(layout); }
  function go(key, { instant = false, focus = false, history = true } = {}) {
    const index = scenes.findIndex(scene => scene.key === key); if (index < 0) return;
    focusPose = undefined; overviewTarget = 0; overviewButton.setAttribute('aria-pressed', 'false'); document.body.classList.remove('canvas-overview');
    if(instant){overviewAmount=0;atlas.update(0);}
    hint.textContent = 'Scroll to travel';
    const scene = scenes[index];
    const target = mode === 'spatial' ? scene.stop : scene.element.getBoundingClientRect().top + scrollY - nav.offsetHeight - 20;
    if (history) window.history.pushState(null, '', '#' + key);
    const finish = () => { if (focus) { const heading = scene.element.querySelector('h1,h2,h3') || scene.element; heading.tabIndex = -1; heading.focus({ preventScroll: true }); } };
    if (lenis) lenis.scrollTo(Math.max(0, target), { immediate: instant, duration: 1.2, onComplete: finish });
    else { window.scrollTo({ top: Math.max(0, target), behavior: 'instant' }); finish(); }
    if (instant) { overviewAmount = 0; draw(performance.now(), true); }
  }
  function overview() {
    if (mode !== 'spatial') return;
    if(document.documentElement.classList.contains('canvas-intro-active'))window.dispatchEvent(new Event('canvas-intro-skip'));
    focusPose = undefined; overviewTarget = overviewTarget ? 0 : 1;
    if (overviewTarget) overviewPose = { ...(endingProgress > 0 ? endingPose : overviewHome) };
    overviewButton.setAttribute('aria-pressed', String(!!overviewTarget)); document.body.classList.toggle('canvas-overview', !!overviewTarget); lastY = NaN;
    if(!overviewTarget&&document.activeElement?.closest('[data-atlas-go]'))overviewButton.focus({preventScroll:true});
    hint.textContent = overviewTarget ? 'Drag or use ← → · Enter to visit' : 'Scroll to travel';
  }
  function setMode(next, preserve = true) {
    const key = scenes[Math.max(0, current)].key;
    mode = next === 'spatial' && wide.matches && !reduced.matches ? 'spatial' : 'linear';
    main.dataset.canvasMode = mode; document.body.classList.toggle('canvas-spatial', mode === 'spatial');
    (mode === 'spatial' ? viewport : world).append(footerScene.element);
    modeButton.textContent = mode === 'spatial' ? 'Read view' : 'Explore canvas';
    overviewButton.hidden = mode !== 'spatial'; modeButton.hidden = !wide.matches || reduced.matches;
    focusPose = undefined; overviewAmount = overviewTarget = 0; overviewButton.setAttribute('aria-pressed', 'false'); document.body.classList.remove('canvas-overview');
    layout(); syncScroll(); if (preserve) go(key, { instant: true, history: false }); wake();
  }
  nav.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('[data-canvas-go]'); if (!link) return;
    event.preventDefault();
    if(document.documentElement.classList.contains('canvas-intro-active'))window.dispatchEvent(new Event('canvas-intro-skip'));
    go(link.dataset.canvasGo, { focus: true });
  });
  overviewButton.addEventListener('click', overview);
  modeButton.addEventListener('click', () => setMode(mode === 'spatial' ? 'linear' : 'spatial'));
  let drag, suppressClick = false;
  viewport.addEventListener('pointerdown', event => {
    if (!overviewTarget || event.button !== 0) return;
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, originX: overviewPose.x, originY: overviewPose.y, moved: false };
  });
  window.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 6 && !drag.moved) return;
    drag.moved = true; document.body.classList.add('canvas-dragging');
    overviewPose.x = drag.originX - dx / overviewPose.zoom; overviewPose.y = drag.originY - dy / overviewPose.zoom;
    lastY = NaN;
  });
  function finishDrag(event) {
    if (!drag || (event.pointerId != null && event.pointerId !== drag.pointer)) return;
    suppressClick = event.type === 'pointerup' && drag.moved;
    drag = undefined;
    document.body.classList.remove('canvas-dragging');
    if (suppressClick) setTimeout(() => { suppressClick = false; }, 0);
  }
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, finishDrag);

  window.addEventListener('keydown', event => {
    if (!overviewTarget || drag || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (document.querySelector('dialog[open]')) return;
    const markers = [...main.querySelectorAll('[data-atlas-go][tabindex="0"]')];
    if (!markers.length) return;
    event.preventDefault();
    const index = markers.indexOf(document.activeElement);
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const next = index < 0 ? (step > 0 ? 0 : markers.length - 1) : (index + step + markers.length) % markers.length;
    overviewPose = { ...(endingProgress > 0 ? endingPose : overviewHome) };
    lastY = NaN;
    markers[next].focus({ preventScroll: true });
  });
  main.addEventListener('click', event => {
    if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); return; }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const landmark=event.target.closest('[data-atlas-go]');
    if(landmark){event.preventDefault();go(landmark.dataset.atlasGo,{focus:true});return;}
    const scene = event.target.closest('[data-canvas-scene]');
    if ((overviewTarget || endingProgress > .98) && scene && scene !== footerScene.element) { event.preventDefault(); event.stopImmediatePropagation(); go(scene.dataset.canvasScene, { focus: true }); }
    const anchor = event.target.closest('a[href^="#plain-"]');
    if (anchor) { const map = { 'plain-home': 'home', 'plain-about': 'about', 'plain-work': 'nippon', 'plain-skills': 'skills', 'plain-contact': 'contact', 'plain-footer': 'footer' }; const key = map[anchor.hash.slice(1)]; if (key) { event.preventDefault(); go(key, { focus: true }); } }
  }, true);
  main.addEventListener('focusin', event => {
    if (mode !== 'spatial' || document.querySelector('dialog[open]')) return;
    if(event.target.closest('[data-atlas-go]'))return;
    const scene = event.target.closest('[data-canvas-scene]'); if (!scene) return;
    const index = scenes.findIndex(s => s.key === scene.dataset.canvasScene);
    if (index !== current || overviewTarget || endingProgress>0 && scene!==footerScene.element || scene === footerScene.element && endingProgress < 1) go(scenes[index].key, { instant: true, history: false });
    if (scenes[index].key === 'index') {
      const article = event.target.closest('article');
      if (article) {
        const rect = article.getBoundingClientRect(), dx = (rect.left + rect.width / 2 - width / 2) / camera.zoom, dy = (rect.top + rect.height / 2 - height / 2) / camera.zoom, angle = -camera.angle * degrees;
        focusPose = { x: camera.x + dx * Math.cos(angle) - dy * Math.sin(angle), y: camera.y + dx * Math.sin(angle) + dy * Math.cos(angle), angle: 0, zoom: Math.min(1, (height - 150) / article.offsetHeight), index };
        draw(performance.now(), true);
      }
    }
  });
  window.addEventListener('wheel', () => {
    focusPose = undefined;
    if (overviewTarget) overview();
  }, { passive: true });
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (overviewTarget) overview();
    else if (focusPose) { focusPose = undefined; draw(performance.now(), true); }
  });
  window.addEventListener('resize', () => { if (!wide.matches && mode === 'spatial') setMode('linear'); else scheduleLayout(); }, { passive: true });
  reduced.addEventListener('change', () => setMode(reduced.matches ? 'linear' : wide.matches ? 'spatial' : 'linear'));
  const routeKey = () => ({'plain-home':'home','plain-about':'about','plain-work':'nippon','plain-skills':'skills','plain-contact':'contact','plain-footer':'footer','garden':'footer'}[location.hash.slice(1)] || location.hash.slice(1) || 'home');
  window.addEventListener('popstate', () => go(routeKey(), { instant: true, history: false }));
  document.addEventListener('visibilitychange', () => { syncScroll(); if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else wake(); });
  new MutationObserver(syncScroll).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  const observer = new ResizeObserver(scheduleLayout); scenes.forEach(scene => observer.observe(scene.element));
  window.canvasPortfolio = { go, overview, setMode, refresh: scheduleLayout, getState: () => ({ mode, current: scenes[Math.max(0, current)].key, camera, overview: overviewAmount, ending: endingProgress, atlas:atlas.getAmount(), stops: scenes.map(s => ({ key: s.key, stop: s.stop })), maxScroll: maximum }) };
  setMode(wide.matches && !reduced.matches ? 'spatial' : 'linear', false);
  await Promise.allSettled([prepare(scenes[0]), document.fonts.ready]); layout(); go(routeKey(), { instant: true, history: false });
  await openCanvasIntro(main, reduced);
  syncScroll();
  if (!wide.matches && !reduced.matches && 'IntersectionObserver' in window) {
    const arrivals = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        arrivals.unobserve(target);
        if (mode === 'linear' && !reduced.matches) target.classList.add('ink-arrival');
      }
    }, {rootMargin:'0px 0px -6%'});
    main.querySelectorAll('.canvas-scene-tag, .reading-bio, .reading-project-image-link, .reading-contact-copy, .client-reviews-heading, #plain-skills article').forEach(el => arrivals.observe(el));
  }
  const growthStart = performance.now();
  function enterTree(now) { treeEntrance = reduced.matches ? 1 : ease(clamp((now - growthStart) / 1050)); if (treeEntrance < 1) requestAnimationFrame(enterTree); }
  requestAnimationFrame(enterTree);
  document.body.dataset.canvasReady = 'true';
}
boot().catch(error => {
  document.documentElement.classList.remove('canvas-intro-active', 'canvas-name-moving', 'canvas-seal-pending', 'canvas-content-pending'); document.querySelector('#canvas-intro')?.remove();
  console.error(error); app.innerHTML = '<p class="canvas-loading">The canvas could not open. <a href="reading.html#plain-home">Read the portfolio</a></p>';
});

mountCanvasTheme(document.querySelector('button[data-canvas-theme]'), reduced);
