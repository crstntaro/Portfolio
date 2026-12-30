// One identity, moving from a single line into its place on the canvas.
export async function openCanvasIntro(main, reduced) {
  const root = document.documentElement, intro = document.querySelector('#canvas-intro');
  if (!intro) return;
  if (!root.classList.contains('canvas-intro-active') || reduced.matches) { intro.remove(); root.classList.remove('canvas-intro-active'); return; }
  main.inert = true;
  const source = [...intro.querySelectorAll('.canvas-intro-name > span')];
  const target = [...main.querySelectorAll('.reading-name-line')];
  let animations = [], ended = false, resolveSkip;
  const skipped = new Promise(resolve => { resolveSkip = resolve; });
  const skip = event => { if (event?.type === 'keydown' && event.key !== 'Escape') return; resolveSkip(); };
  intro.querySelector('button').addEventListener('click', skip);
  window.addEventListener('keydown', skip);
  const finish = () => {
    if (ended) return; ended = true;
    animations.forEach(animation => animation.cancel()); intro.remove(); main.inert = false;
    root.classList.remove('canvas-intro-active', 'canvas-name-moving');
    window.removeEventListener('keydown', skip);
  };
  try {
    await new Promise(requestAnimationFrame);
    const bounds = source.map(span => span.getBoundingClientRect());
    root.classList.add('canvas-name-moving');
    source.forEach((span, i) => {
      const a = bounds[i], b = target[i].getBoundingClientRect();
      span.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;transform-origin:0 0;margin:0`;
      animations.push(span.animate([
        { transform:'translate3d(0,0,0) scale(1)' },
        { transform:`translate3d(${b.left-a.left}px,${b.top-a.top}px,0) scale(${b.width/a.width},${b.height/a.height})` },
      ], { duration:650, easing:'cubic-bezier(.22,.8,.22,1)', fill:'forwards' }));
    });
    animations.push(intro.animate([{ backgroundColor:'var(--paper)' }, { backgroundColor:'transparent' }], { duration:420, delay:180, fill:'forwards' }));
    intro.querySelector('p').animate([{opacity:1},{opacity:0}],{duration:150,fill:'forwards'});
    await Promise.race([Promise.all(animations.map(animation => animation.finished)), skipped]);
  } finally { finish(); }
  if (!reduced.matches) main.querySelector('.reading-signature-seal')?.animate([
    { transform:'rotate(-8deg) scale(.55)', opacity:0 }, { transform:'rotate(-8deg) scale(1.15)', opacity:1, offset:.65 }, { transform:'rotate(-8deg) scale(1)', opacity:1 },
  ], {duration:400,easing:'ease-out'});
}
