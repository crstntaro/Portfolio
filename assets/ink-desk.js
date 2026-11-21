export function mountInkDesk(desk) {
  const canvas = desk.querySelector('canvas');
  const pen = canvas.getContext('2d');
  if (!pen) return;

  const colors = [...desk.querySelectorAll('[data-ink-color]')];
  const undo = desk.querySelector('[data-undo-ink]');
  const clear = desk.querySelector('[data-clear-ink]');
  const status = desk.querySelector('[data-ink-status]');
  colors.forEach(button => button.style.setProperty('--ink-swatch', button.dataset.inkColor));
  let color = colors[0].dataset.inkColor;
  let stroke = null;
  let pointer = null;
  let keyboard = { x: canvas.width / 2, y: canvas.height / 2 };
  let keyboardDrawing = false;
  let showCursor = false;
  const strokes = [];
  const finishedPaper = document.createElement('canvas');
  finishedPaper.width = canvas.width;
  finishedPaper.height = canvas.height;
  const base = finishedPaper.getContext('2d');

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height,
      pressure: event.pointerType === 'pen' ? event.pressure : .55,
    };
  }

  function paintSegment(context, from, to, ink) {
    const dx = to.x - from.x, dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(distance / 2.5));
    context.fillStyle = ink;
    for (let step = 1; step <= steps; step++) {
      const progress = step / steps;
      const x = from.x + dx * progress, y = from.y + dy * progress;
      const pressure = to.pressure ?? .55;
      const heading = Math.atan2(dy, dx) - .28;
      const width = 3.4 + 7 * Math.max(.18, pressure) + 2.1 * Math.sin((x + y) * .028);
      context.globalAlpha = .16;
      context.beginPath();
      context.ellipse(x, y, width, width * .52, heading, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = .075;
      context.beginPath();
      context.ellipse(x + Math.sin(x * .24) * 2.8, y + Math.cos(y * .31) * 2.8, width * 1.24, width * .38, heading, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawFinished(context, action) {
    for (let index = 0; index < action.points.length; index++) {
      paintSegment(context, action.points[Math.max(0, index - 1)], action.points[index], action.color);
    }
  }

  function drawPaper() {
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(finishedPaper, 0, 0);
    if (stroke) drawFinished(pen, stroke);
    if (showCursor) {
      pen.strokeStyle = color;
      pen.lineWidth = 1.6;
      pen.beginPath();
      pen.arc(keyboard.x, keyboard.y, 9, 0, Math.PI * 2);
      pen.stroke();
    }
  }

  function finish() {
    if (stroke) {
      strokes.push(stroke);
      drawFinished(base, stroke);
      stroke = null;
    }
    pointer = null;
    keyboardDrawing = false;
    undo.disabled = clear.disabled = strokes.length === 0;
    drawPaper();
  }

  colors.forEach(button => button.addEventListener('click', () => {
    color = button.dataset.inkColor;
    colors.forEach(swatch => swatch.setAttribute('aria-pressed', String(swatch === button)));
    drawPaper();
  }));

  function erase(all) {
    if (all) strokes.length = 0; else strokes.pop();
    base.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(action => drawFinished(base, action));
    finish();
    status.textContent = all ? 'Paper cleared.' : 'Last stroke removed.';
  }
  undo.addEventListener('click', () => { erase(false); (undo.disabled ? canvas : undo).focus({ preventScroll: true }); });
  clear.addEventListener('click', () => { erase(true); canvas.focus({ preventScroll: true }); });

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    showCursor = false;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    stroke = { color, points: [pointFromEvent(event)] };
    drawPaper();
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId || !stroke) return;
    const last = stroke.points.at(-1);
    const next = pointFromEvent(event);
    stroke.points.push(next);
    paintSegment(pen, last, next, stroke.color);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, event => { if (pointer === event.pointerId) finish(); });
  }

  const shifts = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
  canvas.addEventListener('keydown', event => {
    const shift = shifts[event.key];
    if (event.key !== ' ' && !shift) return;
    event.preventDefault();
    if (pointer !== null) return;
    showCursor = true;
    if (event.key === ' ' && !keyboardDrawing) {
      keyboardDrawing = true;
      stroke = { color, points: [keyboard] };
    }
    if (shift) {
      keyboard = {
        x: Math.min(canvas.width - 8, Math.max(8, keyboard.x + shift[0])),
        y: Math.min(canvas.height - 8, Math.max(8, keyboard.y + shift[1])),
      };
      if (keyboardDrawing) stroke.points.push(keyboard);
    }
    drawPaper();
  });
  canvas.addEventListener('keyup', event => { if (event.key === ' ' && keyboardDrawing) finish(); });
  canvas.addEventListener('blur', () => {
    showCursor = false;
    if (keyboardDrawing) finish();
    else drawPaper();
  });
}
