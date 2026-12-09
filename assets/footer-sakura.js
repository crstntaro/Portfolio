const branchInk = '#6e4844';
const petalPalette = ['#e7a39a', '#eab2a5', '#efbeb3', '#f5cfc1', '#f5dbcc'];

// The trunk starts at the lower right so the canopy can grow into the composition.
const trunkBase = { x: 765, y: 530 };
const branches = [
  { from: [trunkBase.x, trunkBase.y], bend: [706, 418, 746, 297], to: [665, 232], start: 62, end: 27 },
  { from: [680, 245], bend: [645, 212, 630, 152], to: [563, 119], start: 29, end: 12 },
  { from: [570, 126], bend: [527, 111, 492, 56], to: [421, 52], start: 14, end: 2 },
  { from: [505, 85], bend: [464, 31, 451, 29], to: [406, 20], start: 7, end: 1.2 },
  { from: [557, 118], bend: [515, 122, 473, 109], to: [436, 104], start: 8, end: 1 },
  { from: [659, 216], bend: [621, 140, 662, 81], to: [613, 38], start: 17, end: 3 },
  { from: [648, 112], bend: [668, 85, 686, 73], to: [701, 44], start: 8, end: 1.1 },
  { from: [641, 77], bend: [612, 70, 592, 54], to: [564, 35], start: 7, end: 1 },
  { from: [710, 328], bend: [643, 301, 614, 280], to: [548, 263], start: 23, end: 10 },
  { from: [560, 267], bend: [512, 249, 485, 198], to: [423, 190], start: 12, end: 3 },
  { from: [479, 210], bend: [448, 178, 411, 154], to: [375, 149], start: 6, end: 1 },
  { from: [443, 193], bend: [405, 191, 377, 213], to: [331, 203], start: 5, end: 1 },
  { from: [509, 234], bend: [468, 241, 432, 263], to: [387, 261], start: 6, end: 1 },
  { from: [575, 271], bend: [527, 275, 512, 299], to: [457, 298], start: 6.5, end: 1 },
  { from: [692, 267], bend: [694, 204, 737, 177], to: [743, 113], start: 14, end: 2 },
  { from: [712, 204], bend: [736, 190, 753, 192], to: [773, 167], start: 6, end: 1 },
  { from: [738, 143], bend: [729, 124, 731, 104], to: [721, 83], start: 4, end: 1 },
];

const blossomGroups = [
  [415, 48, 51, 27, 41], [466, 61, 37, 18, 27], [430, 104, 36, 16, 21],
  [541, 100, 40, 27, 27], [565, 35, 36, 20, 26], [620, 39, 31, 25, 24],
  [702, 44, 40, 22, 29], [658, 75, 36, 22, 22], [603, 132, 28, 19, 18],
  [373, 149, 45, 19, 28], [416, 179, 41, 23, 36], [334, 202, 35, 22, 28],
  [457, 220, 34, 19, 24], [388, 260, 34, 17, 22], [458, 297, 39, 21, 19],
  [505, 257, 29, 16, 19], [550, 256, 35, 18, 20], [725, 92, 35, 26, 29],
  [750, 132, 28, 23, 22], [756, 171, 34, 22, 22], [707, 197, 28, 20, 16],
];

function seededRandom() {
  let seed = 881;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function branchOutline(context, { from, bend, to, start, end }) {
  const sides = [[], []];
  for (let step = 0; step <= 24; step++) {
    const t = step / 24;
    const u = 1 - t;
    const x = u ** 3 * from[0] + 3 * u ** 2 * t * bend[0] + 3 * u * t ** 2 * bend[2] + t ** 3 * to[0];
    const y = u ** 3 * from[1] + 3 * u ** 2 * t * bend[1] + 3 * u * t ** 2 * bend[3] + t ** 3 * to[1];
    const dx = u ** 2 * (bend[0] - from[0]) + 2 * u * t * (bend[2] - bend[0]) + t ** 2 * (to[0] - bend[2]);
    const dy = u ** 2 * (bend[1] - from[1]) + 2 * u * t * (bend[3] - bend[1]) + t ** 2 * (to[1] - bend[3]);
    const radius = (end + (start - end) * u ** .93) / 2;
    const direction = Math.atan2(dy, dx) + Math.PI / 2;
    const nx = Math.cos(direction) * radius;
    const ny = Math.sin(direction) * radius;
    sides[0].push([x + nx, y + ny]);
    sides[1].push([x - nx, y - ny]);
  }

  context.beginPath();
  context.moveTo(...sides[0][0]);
  for (const point of [...sides[0].slice(1), ...sides[1].reverse()]) context.lineTo(...point);
  context.closePath();
  context.fill();
}

function makePetal() {
  const petal = new Path2D();
  petal.moveTo(0, -.09);
  petal.bezierCurveTo(-.42, -.24, -.62, -.68, -.45, -.91);
  petal.bezierCurveTo(-.32, -1.12, -.12, -1.06, 0, -.96);
  petal.bezierCurveTo(.09, -1.08, .32, -1.09, .46, -.92);
  petal.bezierCurveTo(.61, -.72, .39, -.31, 0, -.09);
  return petal;
}

function blossom(context, petal, x, y, size, palette, angle) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(size, size * .88);
  context.fillStyle = palette;
  for (let index = 0; index < 5; index++) {
    context.fill(petal);
    context.rotate(2 * Math.PI / 5);
  }
  if (size > 4) {
    context.fillStyle = '#af5d63';
    context.beginPath();
    for (let index = 0; index < 5; index++) {
      context.moveTo(.34, 0);
      context.arc(.24, 0, .077, 0, 2 * Math.PI);
      context.rotate(2 * Math.PI / 5);
    }
    context.fill();
  }
  context.restore();
}

function paintTree(context, petal) {
  const random = seededRandom();
  const bark = context.createLinearGradient(340, 100, 760, 505);
  bark.addColorStop(0, '#895b51');
  bark.addColorStop(.54, branchInk);
  bark.addColorStop(1, '#442f38');
  context.fillStyle = bark;
  branches.forEach(branch => branchOutline(context, branch));

  context.strokeStyle = '#a77967b3';
  context.lineWidth = 1.55;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(745, 503);
  context.bezierCurveTo(712, 406, 728, 340, 681, 260);
  context.moveTo(691, 272);
  context.bezierCurveTo(653, 236, 641, 176, 597, 151);
  context.moveTo(699, 317);
  context.bezierCurveTo(649, 302, 614, 277, 553, 262);
  context.stroke();

  context.strokeStyle = '#38292c77';
  context.lineWidth = 2.1;
  context.beginPath();
  context.moveTo(762, 520);
  context.bezierCurveTo(705, 403, 742, 331, 692, 272);
  context.moveTo(728, 430);
  context.bezierCurveTo(728, 405, 719, 366, 713, 355);
  context.moveTo(684, 257);
  context.bezierCurveTo(682, 232, 712, 194, 718, 178);
  context.stroke();

  blossomGroups.forEach(([centerX, centerY, spreadX, spreadY, count]) => {
    for (let index = 0; index < count; index++) {
      const angle = random() * 2 * Math.PI;
      const distance = Math.sqrt(random());
      const x = centerX + Math.cos(angle) * spreadX * distance;
      const y = centerY + Math.sin(angle) * spreadY * distance + (x - centerX) * .12;
      const size = 2.8 + random() ** 1.23 * 5.8;
      const palette = petalPalette[Math.floor(random() * petalPalette.length)];
      blossom(context, petal, x, y, size, palette, random() * Math.PI);
    }
  });
}

function paintHeroSky(context, width, height, compact) {
  const size = Math.min(width * (compact ? .21 : .16), height * .24);
  const x = width * (compact ? .73 : .74);
  const y = height * (compact ? .69 : .31);
  const haze = context.createRadialGradient(x, y, 2, x, y, size * 2.5);
  haze.addColorStop(0, '#a45f5865');
  haze.addColorStop(.47, '#6d42443a');
  haze.addColorStop(1, '#38262500');
  context.fillStyle = haze;
  context.fillRect(0, 0, width, height);

  const moon = context.createLinearGradient(x, y - size / 2, x, y + size / 2);
  moon.addColorStop(0, '#eabda38a');
  moon.addColorStop(1, '#b5736782');
  context.fillStyle = moon;
  context.beginPath();
  context.arc(x, y, size / 2, 0, 2 * Math.PI);
  context.fill();
}

export function mountSakura(canvas, { placement = 'footer' } = {}) {
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const petal = makePetal();
  const hero = placement === 'hero';
  let painted = false;

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(height * density);
    if (painted && canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    const compact = width < 680;
    context.scale(density, density);

    if (hero) paintHeroSky(context, width, height, compact);
    const widthLimit = compact ? (hero ? 550 : 615) : (hero ? 780 : 730);
    const heightLimit = hero ? 545 : 510;
    const scale = Math.min(width / widthLimit, height / heightLimit);
    const rootX = width * (compact ? 1.01 : .965);
    const rootY = height + (hero ? 12 : 21) * scale;
    context.translate(rootX - trunkBase.x * scale, rootY - trunkBase.y * scale);
    context.scale(scale, scale);
    context.globalAlpha = hero ? (compact ? .74 : .88) : (compact ? .49 : .73);
    paintTree(context, petal);
    painted = true;
  }

  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
  else window.addEventListener('resize', draw, { passive: true });
}
