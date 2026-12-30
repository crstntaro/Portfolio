export function mountCanvasTheme(button, reduced) {
  const root = document.documentElement;
  let busy = false;
  function apply(dark, persist = false) {
    root.dataset.canvasTheme = dark ? 'dark' : 'light'; root.style.colorScheme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1d211e' : '#eeeadd';
    button.setAttribute('aria-pressed', String(dark)); button.setAttribute('aria-label', dark ? 'Turn on light mode' : 'Turn on dark mode');
    button.firstElementChild.textContent = dark ? '☀' : '☾';
    if (persist) try { localStorage.setItem('canvas-theme', dark ? 'dark' : 'light'); } catch {}
  }
  apply(root.dataset.canvasTheme === 'dark');
  button.addEventListener('click', async () => {
    if (busy) return;
    const dark = root.dataset.canvasTheme !== 'dark';
    if (reduced.matches || document.hidden) { apply(dark, true); return; }
    const restoreFocus = document.activeElement === button;
    busy = true; button.disabled = true; button.setAttribute('aria-busy', 'true');
    let transition;
    try {
      if (!document.startViewTransition) {
        root.classList.add('canvas-theme-fading'); root.dataset.themeTransition = 'fade';
        // Establish the transition styles before changing the palette.
        await new Promise(requestAnimationFrame); getComputedStyle(root).backgroundColor; apply(dark, true);
        await new Promise(resolve => setTimeout(resolve, 650));
      } else {
        const rect = button.getBoundingClientRect(), x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4;
        root.dataset.themeTransition = 'circular';
        transition = document.startViewTransition(() => apply(dark, true));
        await transition.ready;
        const reveal = root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
          duration:1100, easing:'cubic-bezier(.64,0,.24,1)', pseudoElement:'::view-transition-new(root)', fill:'forwards',
        });
        await reveal.finished;
        reveal.cancel();
        await transition.finished;
      }
    } catch {
      transition?.skipTransition(); apply(dark, true);
    } finally {
      root.classList.remove('canvas-theme-fading'); delete root.dataset.themeTransition;
      button.disabled = false; button.removeAttribute('aria-busy'); busy = false;
      if (restoreFocus) button.focus({ preventScroll:true });
    }
  });
}
