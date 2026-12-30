const branchInk = '#6e4844';
const petalPalette = ['#cb718d', '#e593af', '#edb0c5', '#f5c9d7', '#fbe0e7'];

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
  [490, 111, 45, 27, 34], [530, 59, 49, 26, 36], [582, 76, 48, 29, 37],
  [652, 42, 42, 28, 32], [684, 119, 48, 31, 38], [626, 160, 47, 29, 35],
  [556, 162, 49, 27, 35], [493, 177, 47, 28, 34], [464, 141, 45, 26, 31],
  [584, 222, 48, 28, 35], [525, 217, 43, 30, 32], [636, 218, 44, 27, 31],
  [680, 172, 41, 28, 30], [445, 267, 44, 25, 30],
];

function seededRandom() {
  let seed = 881;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function branchPoint({ from, bend, to }, t) {
  const u = 1 - t;
  return [
    u ** 3 * from[0] + 3 * u ** 2 * t * bend[0] + 3 * u * t ** 2 * bend[2] + t ** 3 * to[0],
    u ** 3 * from[1] + 3 * u ** 2 * t * bend[1] + 3 * u * t ** 2 * bend[3] + t ** 3 * to[1],
  ];
}

function branchOutline(context, { from, bend, to, start, end }, progress = 1) {
  if (progress <= 0) return;
  const sides = [[], []];
  for (let step = 0; step <= 24; step++) {
    const t = step / 24 * progress;
    const u = 1 - t;
    const x = u ** 3 * from[0] + 3 * u ** 2 * t * bend[0] + 3 * u * t ** 2 * bend[2] + t ** 3 * to[0];
    const y = u ** 3 * from[1] + 3 * u ** 2 * t * bend[1] + 3 * u * t ** 2 * bend[3] + t ** 3 * to[1];
    const dx = u ** 2 * (bend[0] - from[0]) + 2 * u * t * (bend[2] - bend[0]) + t ** 2 * (to[0] - bend[2]);
    const dy = u ** 2 * (bend[1] - from[1]) + 2 * u * t * (bend[3] - bend[1]) + t ** 2 * (to[1] - bend[3]);
    // New wood narrows to a growing tip, then thickens as the limb extends.
    const tip = progress >= 1 ? 1 : Math.min(1, (progress - t) / .085);
    const girth = progress >= 1 ? 1 : .42 + .58 * (1 - (1 - progress) ** 2);
    const radius = (end + (start - end) * u ** .93) / 2 * tip * girth;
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

function paintBranches(context, progress) {
  const bark = context.createLinearGradient(340, 100, 760, 505);
  bark.addColorStop(0, '#895b51');
  bark.addColorStop(.54, branchInk);
  bark.addColorStop(1, '#442f38');
  context.fillStyle = bark;
  branches.forEach((branch, index) => branchOutline(context, branch, progress ? progress(index) : 1));
}

function paintBarkDetails(context) {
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
}

function paintBlossomGroup(context, petal, [centerX, centerY, spreadX, spreadY, count], random) {
    // Soft overlapping bloom masses give the individual flowers a full canopy.
    context.save();
    context.globalAlpha *= .55;
    context.fillStyle = '#b96888';
    for (let index = 0; index < 10; index++) {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * .7;
      context.beginPath();
      context.ellipse(centerX + Math.cos(angle) * spreadX * distance, centerY + Math.sin(angle) * spreadY * distance, spreadX * .42, spreadY * .5, random() * .6, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    for (let index = 0; index < Math.ceil(count * 1.8); index++) {
      const angle = random() * 2 * Math.PI;
      const distance = Math.sqrt(random());
      const x = centerX + Math.cos(angle) * spreadX * distance;
      const y = centerY + Math.sin(angle) * spreadY * distance + (x - centerX) * .12;
      const size = 3.8 + random() ** 1.23 * 7.2;
      const palette = petalPalette[Math.floor(random() * petalPalette.length)];
      blossom(context, petal, x, y, size, palette, random() * Math.PI);
    }
}

function paintTree(context, petal) {
  const random = seededRandom();
  paintBranches(context);
  paintBarkDetails(context);
  blossomGroups.forEach(group => paintBlossomGroup(context, petal, group, random));
}

function paintHeroSky(context, width, height, compact) {
  const size = Math.min(width * (compact ? .5 : .24), height * (compact ? .3 : .35));
  const x = width * (compact ? .75 : .49);
  const y = height * (compact ? .23 : .2);
  const haze = context.createRadialGradient(x, y, 2, x, y, size * 2.5);
  haze.addColorStop(0, '#ce4b676b');
  haze.addColorStop(.47, '#852c493b');
  haze.addColorStop(1, '#291c2700');
  context.fillStyle = haze;
  context.fillRect(0, 0, width, height);

  const moon = context.createLinearGradient(x, y - size / 2, x, y + size / 2);
  moon.addColorStop(0, '#ed8068');
  moon.addColorStop(.5, '#d44e59');
  moon.addColorStop(1, '#9e2f4b');
  context.fillStyle = moon;
  context.beginPath();
  context.arc(x, y, size / 2, 0, 2 * Math.PI);
  context.fill();
  context.save();
  context.clip();
  const random = seededRandom();
  for (let index = 0; index < 80; index++) {
    context.fillStyle = index % 2 ? '#72283b12' : '#ffd3ac0d';
    context.beginPath();
    context.ellipse(x + (random() - .5) * size, y + (random() - .5) * size, size * (.025 + random() * .11), size * (.015 + random() * .06), random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

const clamp = value => Math.min(1, Math.max(0, value));
const unfurl = value => value * value * (3 - 2 * value);

function makeGrowthModel(petal) {
  // Each child starts only after its parent has reached the actual junction.
  const parents = [-1, 0, 1, 2, 1, 1, 5, 5, 0, 8, 9, 9, 9, 8, 0, 14, 14];
  const paths = branches.map((branch, index) => {
    const samples = [];
    let length = 0;
    for (let step = 0; step <= 60; step++) {
      const point = branchPoint(branch, step / 60);
      if (step) length += Math.hypot(point[0] - samples[step - 1].point[0], point[1] - samples[step - 1].point[1]);
      samples.push({ point, length });
    }
    return { samples, length, parent: parents[index], distance: 0 };
  });
  function nearestSample(path, point) {
    return path.samples.reduce((nearest, sample) => {
      const distance = (sample.point[0] - point[0]) ** 2 + (sample.point[1] - point[1]) ** 2;
      return distance < nearest.distance ? { sample, distance } : nearest;
    }, { sample: path.samples[0], distance: Infinity });
  }
  paths.forEach((path, index) => {
    if (path.parent < 0) return;
    const parent = paths[path.parent];
    path.distance = parent.distance + nearestSample(parent, branches[index].from).sample.length;
  });
  const longest = Math.max(...paths.map(path => path.distance + path.length));
  paths.forEach(path => {
    path.start = path.distance / longest * .70;
    path.duration = path.length / longest * .70;
  });

  const random = seededRandom();
  const clusters = blossomGroups.map((group, index) => {
    const [x, y, spreadX, spreadY] = group;
    const attachment = paths.reduce((nearest, path) => {
      const candidate = nearestSample(path, [x, y]);
      return candidate.distance < nearest.distance
        ? { distance: candidate.distance, arrival: (path.distance + candidate.sample.length) / longest * .70 }
        : nearest;
    }, { distance: Infinity, arrival: 0 });
    const left = x - spreadX - 18, top = y - spreadY - spreadX * .12 - 18;
    const width = Math.ceil(spreadX * 2 + 36), height = Math.ceil(spreadY * 2 + spreadX * .24 + 36);
    const sprite = document.createElement('canvas');
    sprite.width = width * 2; sprite.height = height * 2;
    const pen = sprite.getContext('2d');
    pen.scale(2, 2); pen.translate(-left, -top);
    // Build the many petal paths once, rather than on every animation frame.
    paintBlossomGroup(pen, petal, group, random);
    return {
      sprite, x, y, left, top, width, height,
      start: Math.min(.79, attachment.arrival + .055 + (index * .037 % .075)),
      duration: .17 + index % 4 * .012,
      buds: Array.from({ length: 6 }, (_, bud) => {
        const angle = bud * 2.399 + index;
        return [x + Math.cos(angle) * spreadX * .45, y + Math.sin(angle) * spreadY * .45];
      }),
    };
  });
  return { paths, clusters };
}

function paintGrowingTree(context, model, progress) {
  paintBranches(context, index => {
    const path = model.paths[index];
    return clamp((progress - path.start) / path.duration);
  });
  if (progress > .70) {
    context.save();
    context.globalAlpha *= clamp((progress - .70) / .08);
    paintBarkDetails(context);
    context.restore();
  }
  for (const cluster of model.clusters) {
    const bud = clamp((progress - cluster.start + .065) / .09);
    const open = unfurl(clamp((progress - cluster.start) / cluster.duration));
    if (bud > 0 && open < .7) {
      context.save();
      context.globalAlpha *= bud * (1 - open);
      context.fillStyle = '#de8daa';
      context.beginPath();
      for (const [x, y] of cluster.buds) {
        context.moveTo(x + 2.4 * bud, y);
        context.ellipse(x, y, 2.4 * bud, 3.3 * bud, -.3, 0, Math.PI * 2);
      }
      context.fill(); context.restore();
    }
    if (open <= 0) continue;
    context.save();
    context.globalAlpha *= open;
    context.translate(cluster.x, cluster.y);
    context.scale(.48 + .52 * open, .22 + .78 * open);
    context.drawImage(cluster.sprite, cluster.left - cluster.x, cluster.top - cluster.y, cluster.width, cluster.height);
    context.restore();
  }
}

export function mountSakura(canvas, { placement = 'footer', growth = false, sky = true, layoutSize = false, pixelRatio = 2 } = {}) {
  const idleController = { grow: () => Promise.resolve(), finish() {}, setProgress() {} };
  if (!canvas) return idleController;
  const context = canvas.getContext('2d');
  if (!context) return idleController;
  const petal = makePetal();
  const hero = placement === 'hero';
  const animated = hero && growth;
  let state = animated ? 'waiting' : 'complete';
  let progress = animated ? 0 : 1;
  let painted = false;
  let frame = 0;
  let startedAt = 0;
  let lastPaint = -Infinity;
  let skyLayer;
  let model;
  let visibilityObserver;
  let resolveCompletion;
  const completion = new Promise(resolve => { resolveCompletion = resolve; });
  const duration = 2000;

  function publish() {
    canvas.dataset.growthState = state;
    canvas.dataset.growthProgress = String(Number(progress.toFixed(3)));
  }

  function draw(force = false) {
    const { width, height } = layoutSize ? { width: canvas.clientWidth, height: canvas.clientHeight } : canvas.getBoundingClientRect();
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, pixelRatio);
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(height * density);
    const resized = canvas.width !== pixelWidth || canvas.height !== pixelHeight;
    if (painted && !resized && !force) return;
    if (resized || !painted) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      if (hero && sky) {
        skyLayer = document.createElement('canvas');
        skyLayer.width = pixelWidth; skyLayer.height = pixelHeight;
        const sky = skyLayer.getContext('2d');
        sky.scale(density, density);
        paintHeroSky(sky, width, height, width < 680);
      }
    }
    const compact = width < 680;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, pixelWidth, pixelHeight);
    if (hero && sky) context.drawImage(skyLayer, 0, 0);
    context.setTransform(density, 0, 0, density, 0, 0);
    const widthLimit = compact ? (hero ? 650 : 615) : (hero ? 780 : 730);
    const heightLimit = hero ? 545 : 510;
    const scale = Math.min(width / widthLimit, height / heightLimit);
    const rootX = width * (compact ? 1.01 : .965);
    const rootY = height + (hero ? 12 : 21) * scale;
    context.save();
    context.translate(rootX - trunkBase.x * scale, rootY - trunkBase.y * scale);
    context.scale(scale, scale);
    context.globalAlpha = hero ? (compact ? .88 : .98) : (compact ? .7 : .9);
    if (progress >= 1) paintTree(context, petal);
    else if (progress > 0) paintGrowingTree(context, model, progress);
    context.restore();
    painted = true;
  }

  function stopWatchingGrowth() {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    visibilityObserver?.disconnect();
    visibilityObserver = undefined;
  }
  function finish() {
    cancelAnimationFrame(frame); frame = 0;
    stopWatchingGrowth();
    if (state !== 'complete') {
      state = 'complete'; progress = 1;
      publish(); draw(true);
    }
    resolveCompletion();
  }
  function setProgress(value) {
    if (!hero) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    const requested = Number(value);
    if (!Number.isFinite(requested)) return;
    const next = clamp(requested);
    const nextState = next <= 0 ? 'retracted' : next >= 1 ? 'complete' : 'scroll';
    // Scroll owns progress after the handoff; an old observer must not finish it.
    cancelAnimationFrame(frame); frame = 0;
    stopWatchingGrowth();
    resolveCompletion();
    if (state === nextState && Math.abs(next - progress) < .002) return;
    if (next > 0 && next < 1) model ??= makeGrowthModel(petal);
    state = nextState; progress = next;
    publish(); draw(true);
  }
  function onVisibilityChange() {
    if (document.hidden) finish();
  }
  function tick(now) {
    if (state !== 'growing') return;
    if (now - lastPaint >= 1000 / 30) {
      progress = clamp((now - startedAt) / duration);
      if (progress >= 1) { finish(); return; }
      publish(); draw(true); lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function grow() {
    if (state !== 'waiting') return completion;
    const bounds = canvas.getBoundingClientRect();
    if (document.hidden || bounds.bottom <= 0 || bounds.top >= innerHeight
      || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish(); return completion;
    }
    model ??= makeGrowthModel(petal);
    state = 'growing'; startedAt = performance.now();
    publish();
    document.addEventListener('visibilitychange', onVisibilityChange);
    if ('IntersectionObserver' in window) {
      visibilityObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => !entry.isIntersecting)) finish();
      });
      visibilityObserver.observe(canvas);
    }
    frame = requestAnimationFrame(tick);
    return completion;
  }

  publish();
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(() => draw()).observe(canvas);
  else window.addEventListener('resize', () => draw(), { passive: true });
  if (!animated) resolveCompletion();
  return { grow, finish, setProgress };
}
