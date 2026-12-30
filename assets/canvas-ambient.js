// Small compositor animations, without another canvas render loop.
export function mountCanvasAmbient(viewport) {
  const ambient = document.createElement('div');
  ambient.className = 'canvas-ambient'; ambient.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i++) {
    const wash = document.createElement('div'); wash.className = 'canvas-ink-wash'; ambient.append(wash);
  }
  for (let i = 0; i < 18; i++) {
    const petal = document.createElement('span'); petal.className = 'canvas-ambient-petal';
    const duration = 20 + i % 6 * 2.7;
    petal.style.cssText = `--petal-x:${(i * 37 + 9) % 100}%;--petal-size:${7 + i % 4 * 2}px;--petal-drift:${(i % 5 - 2) * 9}vw;--petal-duration:${duration}s;--petal-delay:${-duration * ((i * .618) % 1)}s;--petal-opacity:${.24 + i % 3 * .06}`;
    ambient.append(petal);
  }
  viewport.prepend(ambient);
  const sync = () => document.body.classList.toggle('canvas-motion-paused', document.hidden);
  document.addEventListener('visibilitychange', sync); sync();
}
