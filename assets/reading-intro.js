const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function prepareFonts() {
  if (!document.fonts) return Promise.resolve();
  return Promise.allSettled([
    document.fonts.load('500 104px "Zen Old Mincho"'),
    document.fonts.load('500 19px "Zen Kaku Gothic New"'),
    document.fonts.load('700 15px "Zen Kaku Gothic New"'),
  ]);
}

function prepareBackdrop() {
  const image = new Image();
  image.src = new URL('./reading-dojo-ink.webp', import.meta.url).href;
  return image.decode();
}

export function mountReadingIntro(portfolio, reducedMotion, { onReveal = () => {} } = {}) {
  const root = document.documentElement;
  const overlay = document.querySelector('#reading-intro');
  if (root.dataset.readingIntro !== 'loading' || !overlay) {
    overlay?.remove();
    return { start() {} };
  }

  let started = false;
  let finished = false;
  let revealed = false;
  let playedToEnd = false;
  let revealTimer;
  const animations = [];
  const skipLink = document.querySelector('#skip-content');
  const mountedAt = performance.now();
  portfolio.inert = true;
  portfolio.setAttribute('aria-busy', 'true');

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(revealTimer);
    if (!revealed || !playedToEnd) onReveal({ animate: false });
    const hadFocus = overlay.contains(document.activeElement);
    root.dataset.readingIntro = 'complete';
    animations.forEach(animation => animation.cancel());
    overlay.remove();
    portfolio.inert = false;
    portfolio.removeAttribute('aria-busy');
    if (hadFocus) {
      const heading = portfolio.querySelector('.reading-hero h1');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    skipLink?.removeEventListener('click', finish, true);
    window.removeEventListener('hashchange', finish);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('reading-intro-failsafe', finish);
    document.removeEventListener('keydown', onKeydown);
    reducedMotion.removeEventListener('change', onMotionChange);
  }

  function onKeydown(event) {
    if (event.key === 'Escape') finish();
  }
  function onResize() {
    if (root.dataset.readingIntro === 'opening') finish();
  }
  function onMotionChange() {
    if (reducedMotion.matches && root.dataset.readingIntro === 'opening') finish();
  }
  overlay.querySelector('.reading-intro-skip').addEventListener('click', finish);
  skipLink?.addEventListener('click', finish, { capture: true });
  window.addEventListener('hashchange', finish);
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('reading-intro-failsafe', finish);
  document.addEventListener('keydown', onKeydown);
  reducedMotion.addEventListener('change', onMotionChange);

  function play(element, frames, options) {
    if (!element) return;
    const animation = element.animate(frames, { fill: 'both', ...options });
    animations.push(animation);
  }

  async function start(heroReady) {
    if (started || finished) return;
    started = true;
    portfolio.inert = true;
    try {
      // Only the first screen is awaited; the rest of the portfolio stays lazy.
      const ready = Promise.allSettled([heroReady, prepareFonts(), prepareBackdrop()]);
      await Promise.race([ready, pause(5500)]);
      if (finished) return;
      if (reducedMotion.matches || document.hidden || !Element.prototype.animate) {
        finish();
        return;
      }
      await pause(Math.max(0, 450 - (performance.now() - mountedAt)));
      if (finished) return;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (finished) return;

      const source = [...overlay.querySelectorAll('.reading-intro-name-line')];
      const target = [...portfolio.querySelectorAll('.reading-name-line')];
      const positions = source.map((line, index) => ({ from: line.getBoundingClientRect(), to: target[index].getBoundingClientRect() }));
      root.dataset.readingIntro = 'opening';
      const easing = 'cubic-bezier(.65,0,.2,1)';
      const nameDelay = 180;
      const nameDuration = 1100;
      const revealAt = nameDelay + nameDuration;
      // Settle the name against the ink backdrop before revealing any artwork.
      play(overlay.querySelector('.reading-intro-backdrop'), [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: revealAt, easing: 'ease-out' });
      play(portfolio, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: revealAt, easing: 'ease-out' });
      revealTimer = setTimeout(() => {
        if (finished) return;
        revealed = true;
        onReveal({ animate: !reducedMotion.matches && !document.hidden });
      }, revealAt);
      play(overlay.querySelector('.reading-intro-skip'), [{ opacity: 1 }, { opacity: 0 }], { duration: 280 });
      source.forEach((line, index) => {
        const { from, to } = positions[index];
        play(line, [
          { transform: 'translate(0,0) scale(1)' },
          { transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width})` },
        ], { duration: nameDuration, delay: nameDelay, easing });
      });
      play(portfolio.querySelector('.reading-signature-seal'), [
        { opacity: .17, transform: 'rotate(-13deg) scale(1.32) translateY(-8px)' },
        { opacity: 1, transform: 'rotate(-6deg) scale(.96)', offset: .65 },
        { opacity: 1, transform: 'rotate(-7deg) scale(1)' },
      ], { duration: 520, delay: revealAt + 120, easing: 'cubic-bezier(.17,.73,.55,1)' });
      await Promise.allSettled(animations.map(animation => animation.finished));
      playedToEnd = true;
    } catch {
      // The intro is optional; the portfolio remains available if motion fails.
    } finally {
      finish();
    }
  }

  return { start };
}
