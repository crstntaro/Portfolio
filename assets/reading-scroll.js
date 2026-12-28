// Smooth wheel motion belongs to the reading edition only. Touch, keyboard,
// dialogs, and nested galleries keep the browser's own scrolling behavior.
const nativeScrollRegions = [
  'dialog', '[role="dialog"]', '.reading-project-track',
  '.project-preview-tabs', '.project-preview-gallery',
  '.dojo-invitation-panel', 'input', 'textarea', 'select',
  '[contenteditable]:not([contenteditable="false"])', '[data-native-scroll]',
].join(',');

export function mountReadingScroll(root, reducedMotion) {
  let requested = false;
  let controller;
  let Lenis;
  let loading;
  let unavailable = false;
  let navigation = 0;

  function canSmooth() {
    return requested && root.isConnected && !root.hidden && !root.inert
      && !root.closest('[hidden], [inert]') && !document.hidden
      && !reducedMotion.matches && !document.querySelector('dialog[open]');
  }

  function cancel() {
    navigation++;
    controller?.reset();
  }

  function release() {
    if (!controller) return;
    cancel();
    controller.destroy();
    controller = undefined;
  }

  function sync() {
    if (!canSmooth()) {
      release();
      return;
    }
    if (controller || unavailable) return;
    if (!Lenis) {
      loading ??= import('./vendor/lenis.mjs').then(module => {
        Lenis = module.default;
        sync();
      }).catch(() => {
        unavailable = true;
        release();
      });
      return;
    }
    try {
      controller = new Lenis({
        autoRaf: true,
        lerp: .09,
        smoothWheel: true,
        syncTouch: false,
        smoothKeyboard: false,
        respectReducedMotion: true,
        anchors: false,
        stopInertiaOnNavigate: false,
        allowNestedScroll: true,
        prevent: node => node.matches(nativeScrollRegions),
        virtualScroll: () => {
          if (canSmooth()) return true;
          // A modal or edition switch can happen before its mutation callback.
          // Let this gesture remain native, then release the stale controller.
          queueMicrotask(sync);
          return false;
        },
      });
    } catch {
      // Local module support is an enhancement; native scrolling is the fallback.
      unavailable = true;
      release();
    }
  }

  // The intro owns inert, so an early open() waits until the page is usable.
  const editionObserver = new MutationObserver(sync);
  editionObserver.observe(root, { attributes: true, attributeFilter: ['hidden', 'inert'] });

  // Modal galleries own document overflow. Destroying rather than stopping Lenis
  // avoids leaving a lenis-stopped overflow rule behind when the dialog closes.
  const dialogObserver = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(dialog => {
    dialogObserver.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  });
  document.addEventListener('toggle', event => {
    if (event.target instanceof HTMLDialogElement) sync();
  }, true);
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', sync);
  window.addEventListener('keydown', event => {
    if (!canSmooth() || event.defaultPrevented
      || !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    // Release wheel momentum before the browser handles its own scroll keys.
    cancel();
  });
  window.addEventListener('pagehide', release);
  window.addEventListener('pageshow', sync);

  return {
    open() {
      requested = true;
      sync();
    },
    close() {
      requested = false;
      release();
    },
    cancel,
    scrollTo(target, { onComplete } = {}) {
      if (!controller || !canSmooth() || !Number.isFinite(target)) return false;
      const current = controller;
      const run = ++navigation;
      try {
        current.scrollTo(target, {
          duration: 1.1,
          easing: progress => 1 - Math.pow(1 - progress, 3),
          lock: false,
          onComplete: () => {
            if (navigation === run && controller === current && canSmooth()) onComplete?.();
          },
        });
        return true;
      } catch {
        release();
        return false;
      }
    },
    resize() { controller?.resize(); },
  };
}
