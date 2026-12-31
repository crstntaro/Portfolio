// One identity, moving from a single line into its place on the canvas.
export async function openCanvasIntro(main, reduced) {
  const root = document.documentElement, intro = document.querySelector('#canvas-intro');
  if (!intro) return;
  if (!root.classList.contains('canvas-intro-active') || reduced.matches || root.dataset.skipCanvasIntro === 'true') {
    intro.remove(); root.classList.remove('canvas-intro-active', 'canvas-seal-pending', 'canvas-content-pending'); root.dataset.canvasIntroPhase = 'complete'; return;
  }
  root.classList.add('canvas-seal-pending', 'canvas-content-pending');
  root.dataset.canvasIntroPhase = 'initials';
  main.inert = true;
  const source = [...intro.querySelectorAll('.canvas-intro-name > span')];
  const target = [...main.querySelectorAll('.reading-name-line')];
  let animations = [], ended = false, resolveSkip, skippedIntro = false;
  const skipped = new Promise(resolve => { resolveSkip = resolve; });
  const skip = event => { if (event?.type === 'keydown' && event.key !== 'Escape') return; skippedIntro = true; resolveSkip(); };
  reduced.addEventListener('change', skip);
  window.addEventListener('keydown', skip);
  window.addEventListener('canvas-intro-skip', skip);
  const finish = () => {
    if (ended) return; ended = true;
    animations.forEach(animation => animation.cancel()); intro.remove(); main.inert = false;
    root.classList.remove('canvas-intro-active', 'canvas-name-moving');
    reduced.removeEventListener('change', skip);
    window.removeEventListener('keydown', skip);
    window.removeEventListener('canvas-intro-skip', skip);
  };
  try {
    const ink = intro.querySelector('.intro-ink');
    const drawing = ink.getAnimations({ subtree:true });
    await Promise.race([Promise.allSettled(drawing.map(a => a.finished)), skipped]);
    if (!skippedIntro) {
      root.dataset.canvasIntroPhase = 'name';
      const fade = ink.animate([{opacity:1}, {opacity:0}], {duration:320, fill:'forwards'});
      const name = intro.querySelector('.canvas-intro-name');
      const reveal = name.animate([{opacity:0}, {opacity:1}], {delay:180, duration:380, fill:'forwards'});
      await Promise.race([Promise.all([fade.finished, reveal.finished]), skipped]);
    }
    const bounds = source.map(span => span.getBoundingClientRect());
    root.classList.add('canvas-name-moving');
    source.forEach((span, i) => {
      const a = bounds[i], b = target[i].getBoundingClientRect();
      span.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;transform-origin:0 0;margin:0`;
      animations.push(span.animate([
        { transform:'translate3d(0,0,0) scale(1)' },
        { transform:`translate3d(${b.left-a.left}px,${b.top-a.top}px,0) scale(${b.width/a.width},${b.height/a.height})` },
      ], { duration:1100, delay:140, easing:'cubic-bezier(.22,.8,.22,1)', fill:'both' }));
    });
    animations.push(intro.animate([{ backgroundColor:'var(--paper)' }, { backgroundColor:'transparent' }], { duration:760, delay:360, fill:'forwards' }));
    await Promise.race([Promise.all(animations.map(animation => animation.finished)), skipped]);
  } finally { finish(); }
  if (skippedIntro || reduced.matches || document.hidden) {
    root.classList.remove('canvas-seal-pending', 'canvas-content-pending'); root.dataset.canvasIntroPhase = 'complete'; return;
  }
  root.dataset.canvasIntroPhase = 'revealing';
  const reveals = [...main.querySelectorAll('.reading-hero-eyebrow, .reading-hero-role, .reading-hero-japanese, .canvas-index-cue')].map((element, index) => element.animate([
    { opacity:0, transform:'translate3d(0,12px,0)' }, { opacity:1, transform:'translate3d(0,0,0)' },
  ], { duration:700, delay:index * 90, easing:'cubic-bezier(.22,.8,.22,1)', fill:'both' }));
  const seal = main.querySelector('.reading-signature-seal');
  if (seal) reveals.push(seal.animate([
    { transform:'rotate(-14deg) scale(.5)', opacity:0 }, { transform:'rotate(-6deg) scale(1.1)', opacity:1, offset:.7 }, { transform:'rotate(-8deg) scale(1)', opacity:1 },
  ], { duration:720, delay:220, easing:'cubic-bezier(.22,.8,.22,1)', fill:'both' }));
  // Backwards fill is in place before removing the hidden states: no early seal.
  root.classList.remove('canvas-seal-pending', 'canvas-content-pending');
  const settle = () => { if (reduced.matches) reveals.forEach(animation => animation.cancel()); };
  reduced.addEventListener('change', settle);
  Promise.allSettled(reveals.map(animation => animation.finished)).then(() => {
    reveals.forEach(animation => animation.cancel()); reduced.removeEventListener('change', settle); root.dataset.canvasIntroPhase = 'complete';
  });
}
