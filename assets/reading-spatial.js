const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const mix = (a, b, t) => a + (b - a) * t;

export function mountReadingSpatial(stage, root, reducedMotion, { prepare, reveal }) {
  let scene, disposed = false, progress = 0, width = 1, height = 1, pointer = [0,0], pointerDirty = false;
  let composition = { chapter: 0, contentOffset: 0 }, shownWord = -1;
  const canvas = document.createElement('canvas');
  canvas.className = 'reading-spatial-canvas'; canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  const type = document.createElement('div');
  type.className = 'reading-depth-type'; type.setAttribute('aria-hidden', 'true');
  stage.append(type);
  const words = [['CREATE','創造'],['HUMAN','人'],['WORK','作品'],['PRACTICE','技'],['LET’S TALK','対話'],['AFTER HOURS','余白']];
  const typeLayers = words.map(([word,japanese]) => {
    const layer = document.createElement('span');layer.className='reading-depth-word';
    const latin=document.createElement('span');latin.textContent=word;
    const kanji=document.createElement('em');kanji.lang='ja';kanji.textContent=japanese;
    layer.append(latin,kanji);type.append(layer);return layer;
  });
  const portrait = root.querySelector('.reading-about-visual');
  const marker = document.createComment('Shared portrait position');
  portrait.before(marker);
  portrait.classList.add('reading-depth-portrait');
  portrait.setAttribute('aria-hidden', 'true');
  stage.append(portrait);
  root.dataset.readingDepth = '';
  prepare(portrait).then(() => { if (!disposed) reveal(portrait); }).catch(() => {});
  const ready = import('./reading-spatial-scene.js?v=flow-20261230').then(({ createReadingSpatialScene }) => createReadingSpatialScene(canvas, { reducedMotion, externalClock: true })).then(controller => {
    if (disposed) { controller.dispose(); return false; }
    scene = controller;
    if (scene.available) { root.dataset.readingSpatialReady = ''; canvas.dataset.sceneReady = 'true'; }
    scene.setProgress(progress, { immediate: true }); scene.setPointer(...pointer); syncActive();
    return scene.available;
  }).catch(() => false);

  function syncActive() { scene?.setActive(!disposed && !document.hidden && !document.querySelector('dialog[open]')); }
  function render(value, state = composition) {
    if (disposed) return;
    composition = state;
    progress = clamp(value, 0, 5);
    scene?.setProgress(progress, { immediate: true });
    const chapter = composition.chapter;
    if (stage.dataset.spatialChapter !== String(chapter)) {
      stage.dataset.spatialChapter = String(chapter);
    }
    if (shownWord !== chapter) {
      shownWord = chapter;
      typeLayers.forEach((layer,index) => {
        layer.style.opacity = index === chapter ? '1' : '0';
        layer.style.visibility = index === chapter ? 'visible' : 'hidden';
      });
    }
    typeLayers[chapter].style.transform = `translate3d(${(chapter-progress)*width*.08}px,${-height*.04}px,-140px) rotateZ(-4deg)`;
    const p = clamp(progress);
    const compact = width < 800;
    const baseWidth = compact ? Math.min(145,width*.34) : Math.min(480,width*.34);
    const homeX = width * (compact ? .78 : .72), aboutX = width * (compact ? .80 : .25);
    const homeY = height * (compact ? .2 : .5), aboutY = height * (compact ? .14 : .47);
    const scale = mix(1,compact ? .82 : .84,p);
    portrait.style.transform = `translate3d(${mix(homeX,aboutX,p)-baseWidth*.5+pointer[0]*-5}px,${mix(homeY,aboutY,p)-baseWidth*.5+pointer[1]*-3-composition.contentOffset}px,${mix(80,0,p)}px) rotateY(${mix(-9,3,p)}deg) rotateZ(${mix(-4,2,p)}deg) scale(${scale})`;
    portrait.style.opacity = chapter < 2 ? '1' : '0';
    portrait.style.visibility = chapter < 2 ? 'visible' : 'hidden';
  }
  function resize() {
    width = stage.clientWidth; height = stage.clientHeight;
    portrait.style.width = (width < 800 ? Math.min(145,width*.34) : Math.min(480,width*.34)) + 'px';
    scene?.resize(); render(progress);
  }
  const observer = new ResizeObserver(resize); observer.observe(stage);
  stage.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointer = [clamp(event.clientX / width * 2 - 1,-1,1),clamp(event.clientY / height * 2 - 1,-1,1)];
    pointerDirty = true;
  });
  stage.addEventListener('pointerleave', () => { pointer = [0,0]; pointerDirty = true; });
  const modalObserver = new MutationObserver(syncActive); modalObserver.observe(document.body, { subtree:true, attributes:true, attributeFilter:['open'] });
  document.addEventListener('visibilitychange', syncActive);
  resize();
  return {
    ready, render, resize,
    renderFrame(now) {
      if (pointerDirty) { pointerDirty = false; scene?.setPointer(...pointer); render(progress); }
      scene?.renderFrame(now);
    },
    dispose() {
      disposed = true; observer.disconnect(); modalObserver.disconnect();
      document.removeEventListener('visibilitychange', syncActive); scene?.dispose();
      marker.replaceWith(portrait); portrait.classList.remove('reading-depth-portrait'); portrait.removeAttribute('aria-hidden'); portrait.removeAttribute('style');
      canvas.remove(); type.remove(); delete root.dataset.readingDepth; delete root.dataset.readingSpatialReady;
    },
  };
}
