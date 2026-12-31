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
    root.dataset.canvasIntroPhase = 'name';
    root.classList.add('canvas-name-moving');
    // Carry each drawn initial to the first glyph of its final line.
    const paths = ink.querySelectorAll('path');
    const travel = { duration:1250, easing:'cubic-bezier(.45,0,.18,1)', fill:'both' };
    source.forEach((span, i) => {
      const line = target[i], end = line.getBoundingClientRect();
      const range = document.createRange();
      range.setStart(line.firstChild, 0);
      range.setEnd(line.firstChild, 1);
      const first = range.getBoundingClientRect();
      const start = paths[i].getBoundingClientRect();
      const dx = first.x + first.width / 2 - start.x - start.width / 2;
      const dy = end.y + end.height / 2 - start.y - start.height / 2;
      const units = 172 / ink.getBoundingClientRect().width;
      const scale = start.height / (end.height * .72);
      animations.push(paths[i].animate([
        { transform:'translate(0,0) scale(1)', opacity:1 },
        { opacity:1, offset:.3 },
        { opacity:0, offset:.65 },
        { transform:`translate(${dx*units}px,${dy*units}px) scale(${1/scale})`, opacity:0 },
      ], travel));
      const fontSize = parseFloat(getComputedStyle(line).fontSize) * end.height / line.offsetHeight;
      span.style.cssText = `position:fixed;left:${end.x}px;top:${end.y}px;font-size:${fontSize}px;
        line-height:${end.height}px;letter-spacing:-.01em;transform-origin:${first.width/2}px 50%`;
      const crop = `inset(-15% ${100 - first.width / end.width * 100}% -15% -5%)`;
      animations.push(span.animate([
        { transform:`translate(${-dx}px,${-dy}px) scale(${scale})`, opacity:0, clipPath:crop },
        { opacity:0, offset:.3 },
        { opacity:1, clipPath:crop, offset:.55 },
        { transform:'translate(0,0) scale(1)', opacity:1, clipPath:'inset(-15% -1% -15% -5%)' },
      ], travel));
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
  // A single vermilion glint follows the lettering as each line settles.
  target.forEach((line, i) => {
    line.classList.add('ink-signature');
    const sweep = line.animate([{backgroundPosition:'100% 0'}, {backgroundPosition:'0% 0'}],
      {duration:1300, delay:i*200, easing:'ease-in-out'});
    sweep.finished.finally(() => line.classList.remove('ink-signature')).catch(() => {});
    reveals.push(sweep);
  });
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
