const selector = '.reading-portrait img, .plain-projects img';

// Decode media before the room asks to reveal it. Loading and presentation are
// separate states so a late network response never appears after its entrance.
export function mountReadingAssets(root, reducedMotion) {
  const records = new WeakMap();
  const registered = new Set();

  function imagesIn(element) {
    if (!(element instanceof Element)) return [];
    return [...(element.matches(selector) ? [element] : []), ...element.querySelectorAll(selector)];
  }

  function register(image) {
    let record = records.get(image);
    if (record) return record;
    record = { image, state: 'idle', requested: false, promise: undefined, frame: undefined, firstFrame: 0, secondFrame: 0 };
    records.set(image, record);
    registered.add(record);
    image.classList.add('reading-asset-image');
    image.dataset.assetState = 'idle';
    return record;
  }

  function setState(record, state) {
    record.state = state;
    record.image.dataset.assetState = state;
    if (record.frame) record.frame.dataset.assetState = state;
    if (record.placeholder) record.placeholder.querySelector('small').textContent = state === 'error' ? 'Preview unavailable' : 'Preparing image…';
  }

  function ensureFrame(record) {
    const { image } = record;
    let frame = image.parentElement;
    if (!frame.matches('a, figure, .reading-asset-frame')) {
      frame = document.createElement('span');
      image.before(frame);
      frame.append(image);
    }
    if (record.frame === frame) return;
    record.placeholder?.remove();
    if (record.frame && !record.frame.contains(image)) {
      record.frame.classList.remove('reading-asset-frame');
      delete record.frame.dataset.assetState;
    }
    frame.classList.add('reading-asset-frame');
    frame.dataset.assetState = record.state;
    const placeholder = document.createElement('span');
    placeholder.className = 'reading-asset-placeholder';
    placeholder.setAttribute('aria-hidden', 'true');
    const label = document.createElement('small');
    label.textContent = record.state === 'error' ? 'Preview unavailable' : 'Preparing image…';
    placeholder.append(label);
    frame.append(placeholder);
    record.frame = frame;
    record.placeholder = placeholder;
  }

  function cancelReveal(record) {
    cancelAnimationFrame(record.firstFrame);
    cancelAnimationFrame(record.secondFrame);
    record.firstFrame = record.secondFrame = 0;
  }

  function show(record) {
    if (!record.requested || record.state !== 'ready') return;
    cancelReveal(record);
    if (reducedMotion.matches) { setState(record, 'shown'); return; }
    record.firstFrame = requestAnimationFrame(() => {
      record.firstFrame = 0;
      record.secondFrame = requestAnimationFrame(() => {
        record.secondFrame = 0;
        if (record.requested && record.state === 'ready') setState(record, 'shown');
      });
    });
  }

  function load(record) {
    ensureFrame(record);
    if (record.promise) return record.promise;
    const { image } = record;
    setState(record, 'loading');
    record.promise = new Promise(resolve => {
      let finished = false;
      const finish = success => {
        if (finished) return;
        finished = true;
        image.removeEventListener('load', loaded);
        image.removeEventListener('error', failed);
        setState(record, success ? 'ready' : 'error');
        if (success) show(record);
        resolve(success);
      };
      const failed = () => finish(false);
      const loaded = async () => {
        try { if (typeof image.decode === 'function') await image.decode(); }
        catch { /* A loaded image remains usable if a browser cannot decode explicitly. */ }
        finish(image.complete && image.naturalWidth > 0);
      };
      image.addEventListener('load', loaded, { once: true });
      image.addEventListener('error', failed, { once: true });
      image.decoding = 'async';
      image.loading = 'eager';
      if (image.complete) {
        if (image.naturalWidth > 0) loaded();
        else if (image.currentSrc || image.getAttribute('src')) failed();
      }
    });
    return record.promise;
  }

  imagesIn(root).forEach(register);

  async function prepare(element, { limit = 2, timeout = 1500 } = {}) {
    const images = imagesIn(element).slice(0, Math.max(0, limit));
    const work = images.map(image => load(register(image)));
    let timer;
    const settled = await Promise.race([
      Promise.all(work).then(() => true),
      new Promise(resolve => { timer = setTimeout(() => resolve(false), Math.min(1500, Math.max(0, timeout))); }),
    ]);
    clearTimeout(timer);
    return { settled, ready: images.filter(image => ['ready', 'shown'].includes(records.get(image).state)).length, total: images.length };
  }

  function reveal(element) {
    let count = 0;
    for (const image of imagesIn(element)) {
      if (image.closest('[hidden], dialog:not([open])')) continue;
      const record = register(image);
      record.requested = true;
      load(record);
      show(record);
      count++;
    }
    return count;
  }

  function reset(element = root) {
    for (const image of imagesIn(element)) {
      const record = register(image);
      record.requested = false;
      cancelReveal(record);
      if (record.state === 'shown') setState(record, 'ready');
    }
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) for (const record of registered) {
      cancelReveal(record);
      if (record.requested && record.state === 'ready') setState(record, 'shown');
    }
  });

  return { prepare, reveal, reset };
}
