const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const mix = (a, b, t) => a + (b - a) * t;

export function mountReadingSpatial(stage, root, reducedMotion, { prepare, reveal }) {
  let scene, disposed = false, progress = 0, width = 1, height = 1, pointer = [0,0], pointerFrame;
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
  const seal = document.createElement('div');
  seal.className = 'reading-depth-seal'; seal.setAttribute('aria-hidden', 'true');
  for (const side of ['front','back','left','right','top','bottom']) {
    const face = document.createElement('span'); face.className = 'reading-depth-seal-face ' + side;
    if (side === 'front') { const image = document.createElement('img'); image.src = 'assets/favicon.svg?v=seal'; image.alt = ''; face.append(image); }
    seal.append(face);
  }
  stage.append(seal);
  root.dataset.readingDepth = '';
  prepare(portrait).then(() => { if (!disposed) reveal(portrait); }).catch(() => {});
  const ready = import('./reading-spatial-scene.js?v=depth-20261229').then(({ createReadingSpatialScene }) => createReadingSpatialScene(canvas, { reducedMotion })).then(controller => {
    if (disposed) { controller.dispose(); return false; }
    scene = controller;
    if (scene.available) { root.dataset.readingSpatialReady = ''; canvas.dataset.sceneReady = 'true'; }
    scene.setProgress(progress, { immediate: true }); scene.setPointer(...pointer); syncActive();
    return scene.available;
  }).catch(() => false);

  function syncActive() { scene?.setActive(!disposed && !document.hidden && !document.querySelector('dialog[open]')); }
  function render(value) {
    if (disposed) return;
    progress = clamp(value, 0, 5);
    scene?.setProgress(progress, { immediate: true });
    const chapter = Math.min(5, Math.round(progress));
    if (stage.dataset.spatialChapter !== String(chapter)) {
      stage.dataset.spatialChapter = String(chapter);
    }
    typeLayers.forEach((layer,index)=>{
      const distance=index-progress,opacity=clamp(1-Math.abs(distance)*1.15);
      layer.style.opacity=String(opacity);layer.style.visibility=opacity>0?'visible':'hidden';
      layer.style.transform=`translate3d(${distance*width*.22}px,${-height*.04}px,-140px) rotateZ(-4deg)`;
    });
    const p = clamp(progress);
    const compact = width < 800;
    const baseWidth = compact ? Math.min(145,width*.34) : Math.min(480,width*.34);
    const homeX = width * (compact ? .78 : .72), aboutX = width * (compact ? .80 : .25);
    const homeY = height * (compact ? .2 : .5), aboutY = height * (compact ? .14 : .47);
    const scale = mix(1,compact ? .82 : .84,p);
    portrait.style.transform = `translate3d(${mix(homeX,aboutX,p)-baseWidth*.5+pointer[0]*-7}px,${mix(homeY,aboutY,p)-baseWidth*.5+pointer[1]*-5}px,${mix(80,0,p)}px) rotateY(${mix(-13,6,p)}deg) rotateZ(${mix(-5,3,p)}deg) scale(${scale})`;
    portrait.style.opacity = String(1-clamp((progress-1.1)/.55));
    portrait.style.visibility = progress > 1.75 ? 'hidden' : 'visible';
    const arc = Math.sin(p*Math.PI);
    const opacity = progress < 1.5 ? 1-clamp((progress-1.2)/.3) : 0;
    seal.style.opacity = String(opacity);
    seal.style.transform = `translate3d(${mix(width*.86,width*.13,p)}px,${mix(height*.72,height*.7,p)-arc*height*.46}px,${arc*350+80}px) rotateX(${25+pointer[1]*5}deg) rotateY(${35+p*300+pointer[0]*8}deg) rotateZ(${-12+p*32}deg) scale(${mix(compact?.55:.9,compact?.35:.45,p)})`;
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
    if (!pointerFrame) pointerFrame = requestAnimationFrame(() => { pointerFrame = undefined; scene?.setPointer(...pointer); render(progress); });
  });
  stage.addEventListener('pointerleave', () => { pointer = [0,0]; scene?.setPointer(0,0); render(progress); });
  const modalObserver = new MutationObserver(syncActive); modalObserver.observe(document.body, { subtree:true, attributes:true, attributeFilter:['open'] });
  document.addEventListener('visibilitychange', syncActive);
  resize();
  return {
    ready, render, resize,
    dispose() {
      disposed = true; cancelAnimationFrame(pointerFrame); observer.disconnect(); modalObserver.disconnect();
      document.removeEventListener('visibilitychange', syncActive); scene?.dispose();
      marker.replaceWith(portrait); portrait.classList.remove('reading-depth-portrait'); portrait.removeAttribute('aria-hidden'); portrait.removeAttribute('style');
      canvas.remove(); type.remove(); seal.remove(); delete root.dataset.readingDepth; delete root.dataset.readingSpatialReady;
    },
  };
}
