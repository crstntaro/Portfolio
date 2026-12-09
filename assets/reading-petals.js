const palette = ['#ce7480', '#e89a9c', '#efadac', '#f5c5b0'];

function petalShape() {
  const shape = new Path2D();
  shape.moveTo(0, 1);
  shape.bezierCurveTo(-.44, .64, -.85, -.12, -.67, -.65);
  shape.bezierCurveTo(-.54, -1.04, -.17, -1.12, .03, -.79);
  shape.bezierCurveTo(.27, -1.12, .62, -.98, .68, -.64);
  shape.bezierCurveTo(.83, -.08, .45, .61, 0, 1);
  shape.closePath();
  return shape;
}

function makePetal(width, height, scattered) {
  const depth = Math.random();
  const phase = Math.random() * Math.PI * 2;
  return {
    x: Math.random() * width,
    y: scattered ? Math.random() * height : -16 - Math.random() * 88,
    speed: 19 + depth * 33,
    size: 2.6 + depth * 4,
    opacity: .24 + depth * .38,
    glide: 8 + Math.random() * 17,
    phase,
    flutter: 1 + Math.random() * 1.5,
    angle: phase,
    color: palette[Math.floor(Math.random() * palette.length)],
  };
}

export function mountReadingPetals(canvas, reducedMotion) {
  const context = canvas?.getContext('2d');
  if (!context || typeof Path2D !== 'function') return { setActive() {} };
  const shape = petalShape();
  let frame = 0;
  let lastDraw;
  let active = false;
  let width = 0;
  let height = 0;
  let petals = [];
  let time = 0;
  let breeze = 0;
  let sectionWind = window.scrollY / 560;

  function resize() {
    if (canvas.hidden) return;
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (!nextWidth || !nextHeight) return;
    const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2500000 / (nextWidth * nextHeight)));
    const pixelWidth = Math.round(nextWidth * density);
    const pixelHeight = Math.round(nextHeight * density);
    if (nextWidth === width && nextHeight === height && canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    for (const petal of petals) {
      petal.x *= nextWidth / width;
      petal.y *= nextHeight / height;
    }
    width = nextWidth;
    height = nextHeight;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    context.setTransform(density, 0, 0, density, 0, 0);
    const amount = Math.max(5, Math.min(15, Math.round(width / 98)));
    petals = Array.from({ length: amount }, (_, index) => petals[index] ?? makePetal(width, height, true));
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (lastDraw !== undefined && now - lastDraw < 30) return;
    const delta = lastDraw === undefined ? 0 : Math.min(.08, (now - lastDraw) / 1000);
    lastDraw = now;
    time += delta;
    breeze += (Math.sin(sectionWind + time * .29) * 17 - breeze) * delta;
    context.clearRect(0, 0, width, height);

    for (let index = 0; index < petals.length; index++) {
      const petal = petals[index];
      const sway = Math.sin(time * petal.flutter + petal.phase);
      const tumble = Math.cos(time * petal.flutter * .78 + petal.phase);
      petal.x += (breeze + petal.glide * sway) * delta;
      petal.y += (petal.speed + 5 * tumble) * delta;
      if (petal.x < -14) petal.x = width + 14;
      if (petal.x > width + 14) petal.x = -14;
      if (petal.y > height + 14) {
        petals[index] = makePetal(width, height, false);
        continue;
      }

      context.save();
      context.translate(petal.x, petal.y);
      context.rotate(petal.angle + sway * .92);
      context.scale(petal.size * (.24 + Math.abs(tumble) * .76), petal.size);
      context.globalAlpha = petal.opacity * (.6 + Math.abs(tumble) * .4);
      context.fillStyle = petal.color;
      context.fill(shape);
      context.restore();
    }
  }

  function sync() {
    const show = active && !reducedMotion.matches && !document.hidden;
    canvas.hidden = !show;
    if (show && !frame) {
      sectionWind = window.scrollY / 560;
      resize();
      frame = requestAnimationFrame(draw);
    } else if (!show && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastDraw = undefined;
      context.clearRect(0, 0, width, height);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => { sectionWind = window.scrollY / 560; }, { passive: true });
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();

  return {
    setActive(value) {
      active = value;
      sync();
    },
  };
}
