// Measure in document coordinates so the camera never feeds its own transforms
// back into the next frame. Native scrolling still owns touch and momentum.
export function mobileCamera(main, nodes) {
  const stops = [
    nodes.home, ...nodes.about.children, nodes.nippon, nodes.whered,
    nodes.index.querySelector('.reading-shelf-top'),
    ...nodes.index.querySelectorAll('article'),
    nodes.skills.querySelector('.reading-section-head'),
    ...nodes.skills.querySelectorAll('article'),
    nodes.reviews, nodes.contact, nodes.footer,
  ].filter(Boolean).map((element, i) => ({
    element, direction: i % 2 ? 1 : -1, moving: false,
  }));
  let active = false;
  function reset(stop) {
    if (!stop.moving) return;
    stop.element.classList.remove('camera-pan');
    stop.element.style.removeProperty('--camera-pan');
    stop.element.style.removeProperty("transform-origin");
    stop.moving = false;
  }
  function measure(enabled) {
    active = enabled;
    stops.forEach(stop => {
      reset(stop);
      if (!active) return;
      let top = 0;
      for (let el = stop.element; el; el = el.offsetParent) top += el.offsetTop;
      stop.top = top;
      stop.bottom = top + stop.element.offsetHeight;
    });
  }
  function draw(y, width, height, header) {
    if (!active) return;
    const room = height - header;
    for (const stop of stops) {
      const {element, top, bottom, direction} = stop;
      const entry = (top - y - header) / room;
      const exit = (bottom - y - header) / room;
      if (entry >= 1 || exit <= 0 || element.contains(document.activeElement)) {
        reset(stop);
        continue;
      }
      // Hold the center of the frame still while a chapter is being read.
      const incoming = Math.max(0, (entry - .38) / .62);
      const outgoing = element === nodes.home
        ? Math.min(1, Math.max(0, y / (bottom - header)))
        : Math.max(0, (.36 - exit) / .36);
      const t = Math.max(incoming, outgoing);
      if (!t) { reset(stop); continue; }
      const amount = t * t * (3 - 2 * t);
      const side = element === nodes.home ? -1 : direction * (incoming ? 1 : -1);
      const x = side * amount * Math.min(width * .68, 350);
      const scale = 1 - amount * .28;
      const tilt = side * amount * 5;
      element.style.setProperty('--camera-pan', `translate3d(${x}px,0,0) rotate(${tilt}deg) scale(${scale})`);
      element.style.transformOrigin = incoming ? 'center top' : 'center bottom';
      element.classList.add('camera-pan');
      stop.moving = true;
    }
  }
  return {measure, draw};
}
