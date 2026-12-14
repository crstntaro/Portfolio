const clamp = value => Math.min(1, Math.max(0, value));

export function mountDojoTransition({ reducedMotion, sourceCanvas, onCancel } = {}) {
  const motion = reducedMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const overlay = document.createElement('section');
  overlay.className = 'dojo-transition';
  overlay.id = 'dojo-transition';
  overlay.setAttribute('aria-label', 'Entering the dojo');
  overlay.innerHTML = `
    <canvas class="dojo-transition-snapshot" aria-hidden="true"></canvas>
    <canvas class="dojo-transition-art" aria-hidden="true"></canvas>
    <div class="dojo-transition-shade" aria-hidden="true"></div>
    <canvas class="dojo-transition-petals" aria-hidden="true" hidden></canvas>
    <div class="dojo-transition-content">
      <img class="dojo-transition-seal" src="${new URL('./favicon.svg', import.meta.url).href}" width="82" height="82" alt="" aria-hidden="true">
      <h2>Entering the dojo<span aria-hidden="true">.</span></h2>
      <p class="dojo-transition-status" role="status">Preparing your visit…</p>
      <button class="dojo-transition-back" type="button">Back to portfolio <span aria-hidden="true">↗</span></button>
    </div>`;

  const snapshot = overlay.querySelector('.dojo-transition-snapshot');
  const art = overlay.querySelector('.dojo-transition-art');
  const petalsCanvas = overlay.querySelector('.dojo-transition-petals');
  const status = overlay.querySelector('.dojo-transition-status');
  const back = overlay.querySelector('.dojo-transition-back');
  back.hidden = typeof onCancel !== 'function';
  let artwork;
  let petals;
  let helpersReady;
  let current;

  function loadHelpers() {
    return helpersReady ??= Promise.allSettled([
      import('./footer-sakura.js?v=sakura-dojo-20261214'),
      import('./reading-petals.js'),
    ]).then(([sakura, fallingPetals]) => ({
      sakura: sakura.status === 'fulfilled' ? sakura.value : undefined,
      petals: fallingPetals.status === 'fulfilled' ? fallingPetals.value : undefined,
    }));
  }

  function captureSource() {
    const density = Math.min(devicePixelRatio || 1, 2);
    snapshot.width = Math.round(innerWidth * density);
    snapshot.height = Math.round(innerHeight * density);
    try {
      if (!sourceCanvas?.width || !sourceCanvas?.height) return false;
      const pen = snapshot.getContext('2d');
      if (!pen) return false;
      const scale = Math.max(snapshot.width / sourceCanvas.width, snapshot.height / sourceCanvas.height);
      const width = sourceCanvas.width * scale;
      const height = sourceCanvas.height * scale;
      pen.drawImage(sourceCanvas, (snapshot.width - width) / 2, (snapshot.height - height) / 2, width, height);
      return true;
    } catch {
      // A missing or unavailable snapshot leaves the opaque ink backdrop visible.
      return false;
    }
  }

  function animate(session, element, frames, options) {
    if (typeof element.animate !== 'function' || motion.matches) {
      Object.assign(element.style, frames[frames.length - 1]);
      return;
    }
    const animation = element.animate(frames, { fill: 'both', ...options });
    session.animations.push(animation);
    return animation;
  }

  function stopGrowth(session) {
    cancelAnimationFrame(session.growthFrame);
    session.growthFrame = undefined;
  }

  function finishArt(session) {
    stopGrowth(session);
    artwork?.finish();
  }

  function growArt(session, initialProgress) {
    if (!artwork) return;
    if (initialProgress >= 1 || motion.matches || document.hidden) {
      finishArt(session);
      return;
    }
    const duration = 2000 * (1 - initialProgress);
    const began = performance.now();
    let lastPaint = -Infinity;
    function tick(now) {
      session.growthFrame = undefined;
      if (current !== session) return;
      if (motion.matches || document.hidden) {
        finishArt(session);
        return;
      }
      if (now - lastPaint >= 1000 / 30) {
        const progress = initialProgress + (1 - initialProgress) * clamp((now - began) / duration);
        artwork.setProgress(progress);
        lastPaint = now;
        if (progress >= 1) return;
      }
      session.growthFrame = requestAnimationFrame(tick);
    }
    session.growthFrame = requestAnimationFrame(tick);
  }

  function onMotionChange() {
    if (!current) return;
    petals?.setActive(!motion.matches);
    if (motion.matches) {
      finishArt(current);
      current.animations.forEach(animation => animation.cancel());
      art.style.opacity = artwork ? '1' : '0';
      snapshot.style.opacity = artwork ? '0' : '1';
    }
  }

  function onVisibilityChange() {
    if (current && document.hidden) finishArt(current);
  }

  function cleanup(session) {
    if (current !== session) return;
    current = undefined;
    cancelAnimationFrame(session.startFrame);
    finishArt(session);
    petals?.setActive(false);
    session.animations.forEach(animation => animation.cancel());
    (overlay.getAnimations?.({ subtree: true }) || []).forEach(animation => animation.cancel());
    overlay.remove();
    motion.removeEventListener('change', onMotionChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }

  function begin() {
    if (current?.state === 'loading') return;
    if (current) cleanup(current);
    const session = { state: 'loading', animations: [], startFrame: undefined, growthFrame: undefined, revealPromise: undefined };
    current = session;
    overlay.dataset.dojoTransition = 'loading';
    overlay.setAttribute('aria-busy', 'true');
    overlay.style.opacity = '1';
    snapshot.style.opacity = '1';
    art.style.opacity = '0';
    status.textContent = 'Preparing your visit…';
    const captured = captureSource();
    const sourceProgress = Number(sourceCanvas?.dataset.growthProgress);
    const initialProgress = Number.isFinite(sourceProgress) ? clamp(sourceProgress) : captured && sourceCanvas?.dataset.growthState ? 1 : 0;

    // This opaque layer is inserted synchronously, before the caller hides reading.
    document.body.append(overlay);
    if (!back.hidden) back.focus({ preventScroll: true });
    motion.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    session.startFrame = requestAnimationFrame(() => {
      session.startFrame = undefined;
      if (current !== session) return;
      loadHelpers().then(helpers => {
        if (current !== session) return;
        artwork ??= helpers.sakura?.mountSakura(art, { placement: 'hero', growth: true });
        petals ??= helpers.petals?.mountReadingPetals(petalsCanvas, motion);
        if (motion.matches) artwork?.finish();
        else artwork?.setProgress(initialProgress);
        petals?.setActive(!motion.matches);
        if (artwork) {
          animate(session, art, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
          animate(session, snapshot, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
          growArt(session, initialProgress);
        }
      }).catch(() => {
        // The live status and ink backdrop still bridge unavailable artwork.
      });
    });
  }

  function reveal() {
    const session = current;
    if (!session) return Promise.resolve();
    if (session.revealPromise) return session.revealPromise;
    session.state = 'revealing';
    overlay.dataset.dojoTransition = 'revealing';
    overlay.setAttribute('aria-busy', 'false');
    status.textContent = 'The dojo is ready.';
    const fade = animate(session, overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.22,.6,.2,1)' });
    session.revealPromise = (fade?.finished || Promise.resolve()).catch(() => {}).then(() => cleanup(session));
    return session.revealPromise;
  }

  function cancel() {
    if (current) cleanup(current);
  }

  back.addEventListener('click', () => {
    if (!current) return;
    cancel();
    onCancel?.();
  });
  overlay.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || typeof onCancel !== 'function') return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
    onCancel();
  });

  return { begin, reveal, cancel, get active() { return Boolean(current); } };
}
