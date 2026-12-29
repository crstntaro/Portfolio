import * as THREE from './vendor/three.module.js';
import { blossomTexture } from './dojo-blossoms.js';

const poses = [
  [[0, 3.1, 15.5], [4.6, 2.0, -5]],
  [[1.7, 3.35, 8.2], [5.3, 2.1, -7.5]],
  [[1.8, 3.1, 3.5], [6.8, 1.6, -11.0]],
  [[10.8, 3.8, -6.3], [6.3, 1.5, -17.5]],
  [[12.8, 3.2, -13.0], [7.0, 1.5, -27.0]],
  [[3.9, 5.4, -21.5], [8.4, 3.4, -31.0]],
];
const atmosphere = ['#251c25', '#30212b', '#46342f', '#1d2c31', '#33212d', '#171c26'].map(color => new THREE.Color(color));
const floorColors = ['#202126', '#272128', '#514336', '#202e31', '#2c242b', '#1d242b'].map(color => new THREE.Color(color));
const clamp = THREE.MathUtils.clamp;

function idleController(canvas) {
  if (canvas) canvas.dataset.spatialState = 'fallback';
  return { available: false, setChapter() {}, setProgress() {}, setPointer() {}, resize() {}, setActive() {}, dispose() {}, getStats: () => ({ available: false }) };
}

/** A small, original world shared by all reading chapters. No external models. */
export async function createReadingSpatialScene(canvas, { reducedMotion = matchMedia('(prefers-reduced-motion: reduce)') } = {}) {
  if (!canvas) return idleController(canvas);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'low-power' });
  } catch { return idleController(canvas); }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const resources = new Set();
  const keep = item => { resources.add(item); return item; };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(atmosphere[0]);
  scene.fog = new THREE.Fog(atmosphere[0], 13, 65);
  const world = new THREE.Group(); scene.add(world);
  const camera = new THREE.PerspectiveCamera(48, 1, .1, 140);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  let randomSeed = 281217;
  const random = () => ((randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const material = (color, properties = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: .9, metalness: 0, ...properties }));
  const ink = material('#493c3b');
  const wood = material('#6e4a3e');
  const edge = material('#9b6551');
  const paper = material('#dec6a3', { transparent: true, opacity: .65, side: THREE.DoubleSide, forceSinglePass: true });
  const stone = material('#68625a');
  const floor = material(floorColors[0]);
  const box = keep(new THREE.BoxGeometry(1, 1, 1));
  const cylinder = keep(new THREE.CylinderGeometry(1, 1, 1, 7));
  const plane = keep(new THREE.PlaneGeometry(1, 1));
  const batches = new Map();
  function addBox(x, y, z, w, h, d, mat, rotation = 0) {
    if (!batches.has(mat)) batches.set(mat, []);
    dummy.position.set(x, y, z); dummy.rotation.set(0, rotation, 0); dummy.scale.set(w, h, d); dummy.updateMatrix();
    batches.get(mat).push(dummy.matrix.clone());
  }
  const ambient = new THREE.HemisphereLight('#f4d6c4', '#26363c', 2.3); scene.add(ambient);
  const key = new THREE.DirectionalLight('#ffd7b5', 3.0); key.position.set(-6, 10, 9); scene.add(key);
  const rim = new THREE.DirectionalLight('#d9818a', 1.35); rim.position.set(8, 5, -12); scene.add(rim);

  const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(180, 180)), floor);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.9; world.add(ground);

  // Distant ridges are geometry, allowing the camera to move through their layers.
  const ridgeColors = ['#414149', '#303b40', '#29383f'];
  for (let layer = 0; layer < 3; layer++) {
    const positions = [], indices = [];
    for (let i = 0; i <= 42; i++) {
      const x = (i / 42 - .5) * 135;
      const h = 3.2 + Math.sin(i * .42 + layer) * 1.9 + Math.sin(i * 1.16) * 1.1 + random() * 1.1;
      positions.push(x, -2, -43 - layer * 10, x, h + layer * .65, -44 - layer * 10);
      if (i) { const a = (i - 1) * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geometry = keep(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    world.add(new THREE.Mesh(geometry, material(ridgeColors[layer], { side: THREE.DoubleSide })));
  }

  // A physical walkway leads past three differently oriented screens.
  for (let i = 0; i < 41; i++) {
    const z = 6.5 - i * .91, x = 5.3 + Math.sin(i * .105) * 1.3;
    addBox(x, -1.78, z, 4.7, .12, .76, i % 5 ? ink : wood, Math.sin(i * .2) * .022);
    addBox(x - 2.66, -1.76, z, .25, .18, .84, edge);
    addBox(x + 2.66, -1.76, z, .25, .18, .84, edge);
  }
  function screen(x, z, angle, width = 4.8, height = 5.2) {
    const group = new THREE.Group(); group.position.set(x, -1.72, z); group.rotation.y = angle; world.add(group);
    const panel = new THREE.Mesh(plane, paper); panel.scale.set(width, height, 1); panel.position.y = height / 2; group.add(panel);
    // Frame transforms are batched in world space.
    for (let column = 0; column <= 4; column++) {
      const local = new THREE.Vector3((column / 4 - .5) * width, height / 2, .04).applyAxisAngle(up, angle);
      addBox(x + local.x, -1.72 + local.y, z + local.z, column % 4 ? .045 : .14, height + .18, .16, wood, angle);
    }
    for (let row = 0; row <= 5; row++) addBox(x, -1.72 + row * height / 5, z + .045, width + .14, row % 5 ? .045 : .14, .15, wood, angle);
    return group;
  }
  screen(11.8, -3.0, -.72, 5.1, 5.7);
  screen(2.4, -15.5, .38, 4.7, 5.4);
  screen(10.9, -26, -.4, 5.6, 5.8);
  // Slender veranda posts create foreground occlusion, not flat transition masks.
  for (const [x, z] of [[-3.4, 4], [13.6, 4], [1.2, -12], [12.8, -12], [2.2, -28], [14.4, -28]]) {
    addBox(x, 1.18, z, .24, 6.2, .26, ink);
    addBox(x, 4.25, z, 3.4, .25, .42, wood, -.035);
  }

  const branchMatrices = [], clusterMatrices = [], clusterColors = [];
  const flowers = blossomTexture(resources);
  const flowerMat = keep(new THREE.MeshStandardMaterial({ map: flowers, color: '#ffffff', alphaTest: .28, side: THREE.DoubleSide, roughness: 1, depthWrite: true }));
  function limb(a, b, radiusA, radiusB = radiusA) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), length = start.distanceTo(end);
    dummy.position.copy(start).add(end).multiplyScalar(.5);
    dummy.quaternion.setFromUnitVectors(up, end.clone().sub(start).normalize());
    dummy.scale.set((radiusA + radiusB) / 2, length, (radiusA + radiusB) / 2); dummy.updateMatrix(); branchMatrices.push(dummy.matrix.clone());
  }
  function tree(x, y, z, scale = 1) {
    const transform = (a, b, c) => [x + a * scale, y + b * scale, z + c * scale];
    const trunk = [transform(0, 0, 0), transform(-.4, 1.8, .12), transform(-1.05, 3.3, -.12), transform(-1.95, 4.5, -.28)];
    for (let i = 1; i < trunk.length; i++) limb(trunk[i - 1], trunk[i], (.3 - i * .055) * scale);
    for (let branch = 0; branch < 13; branch++) {
      const angle = branch * 2.399;
      const height = 2.25 + random() * 2.1;
      const start = transform(-.3 - (height - 2) * .5, height, -.05);
      const end = transform(-1.3 + Math.cos(angle) * (1.0 + random() * 1.5), 4.3 + random() * 1.55, Math.sin(angle) * (1.0 + random() * 1.5));
      limb(start, end, (.065 + random() * .045) * scale);
      const twig = [end[0] + (random() - .5) * scale, end[1] + .5 * scale, end[2] + (random() - .5) * scale];
      limb(end, twig, .028 * scale);
    }
    for (let i = 0; i < 73; i++) {
      const angle = random() * Math.PI * 2, radius = Math.sqrt(random());
      dummy.position.set(x + (-1.35 + Math.cos(angle) * 2.65 * radius) * scale, y + (4.4 + Math.sqrt(1 - radius) * 1.25 + (random() - .5) * .6) * scale, z + Math.sin(angle) * 2.1 * radius * scale);
      dummy.rotation.set((random() - .5) * .8, (random() - .5) * 1.6, (random() - .5) * .55);
      const size = (.9 + random() * 1.2) * scale;
      dummy.scale.set(size, size * (.78 + random() * .3), 1); dummy.updateMatrix(); clusterMatrices.push(dummy.matrix.clone());
      clusterColors.push(new THREE.Color().setHSL(.95 + random() * .025, .13 + random() * .09, .69 + random() * .22));
    }
  }
  tree(12.8, -1.85, -1.0, 1.17);
  tree(-6.0, -1.88, -19.0, 1.05);
  tree(13.3, -1.88, -35.0, 1.55);
  const branchMesh = new THREE.InstancedMesh(cylinder, wood, branchMatrices.length);
  branchMatrices.forEach((matrix, i) => branchMesh.setMatrixAt(i, matrix)); branchMesh.computeBoundingSphere(); world.add(branchMesh);
  const blossomMesh = new THREE.InstancedMesh(plane, flowerMat, clusterMatrices.length);
  clusterMatrices.forEach((matrix, i) => { blossomMesh.setMatrixAt(i, matrix); blossomMesh.setColorAt(i, clusterColors[i]); });
  blossomMesh.computeBoundingSphere(); world.add(blossomMesh);

  const rocks = new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 0)), stone, 27);
  for (let i = 0; i < 27; i++) {
    dummy.position.set((i % 2 ? 10 : .2) + (random() - .5) * 2.2, -1.7, 5 - i * 1.3);
    dummy.rotation.set(random(), random() * Math.PI, random()); dummy.scale.set(.32 + random() * .55, .16 + random() * .23, .24 + random() * .45); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.computeBoundingSphere(); world.add(rocks);

  const moonCanvas = document.createElement('canvas'); moonCanvas.width = moonCanvas.height = 256;
  const moonPen = moonCanvas.getContext('2d');
  moonPen.fillStyle = '#a94d4b'; moonPen.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 21; i++) { moonPen.beginPath(); moonPen.fillStyle = i % 2 ? '#6a364033' : '#df85762a'; moonPen.ellipse(random() * 256, random() * 256, 8 + random() * 35, 8 + random() * 28, random(), 0, Math.PI * 2); moonPen.fill(); }
  const moonTexture = keep(new THREE.CanvasTexture(moonCanvas)); moonTexture.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Mesh(keep(new THREE.SphereGeometry(4.1, 40, 24)), material('#bd6e5a', { map: moonTexture, emissive: '#a84340', emissiveIntensity: .42, fog: false }));
  moon.position.set(13, 7.2, -42); world.add(moon);
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 128;
  const glowPen = glowCanvas.getContext('2d'), gradient = glowPen.createRadialGradient(64,64,8,64,64,64);
  gradient.addColorStop(0, '#d7787250'); gradient.addColorStop(.45, '#b4525030'); gradient.addColorStop(1, '#6f263700');
  glowPen.fillStyle = gradient; glowPen.fillRect(0,0,128,128);
  const glowTexture = keep(new THREE.CanvasTexture(glowCanvas)); glowTexture.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTexture, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  glow.position.copy(moon.position); glow.position.z -= .2; glow.scale.set(22,22,1); world.add(glow);

  // A hanging tanzaku is modeled within the world rather than used as a banner.
  const calligraphy = document.createElement('canvas'); calligraphy.width = 256; calligraphy.height = 768;
  const calligraphyPen = calligraphy.getContext('2d'); calligraphyPen.fillStyle = '#e5d0ae'; calligraphyPen.fillRect(0,0,256,768);
  calligraphyPen.strokeStyle = '#9c79675c'; calligraphyPen.strokeRect(18,18,220,732);
  calligraphyPen.fillStyle = '#352729'; calligraphyPen.textAlign = 'center'; calligraphyPen.font = '88px "Yu Mincho", "Noto Serif CJK JP", serif';
  [...'心を込めて'].forEach((letter, i) => calligraphyPen.fillText(letter, 128, 132 + i * 116));
  calligraphyPen.fillStyle = '#a24c3c'; calligraphyPen.fillRect(148,650,58,58);
  const calligraphyTexture = keep(new THREE.CanvasTexture(calligraphy)); calligraphyTexture.colorSpace = THREE.SRGBColorSpace;
  const scroll = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.05, 3.15, 1, 12)), material('#ffffff', { map: calligraphyTexture, side: THREE.DoubleSide }));
  scroll.position.set(10.1, 2.4, -22.2); scroll.rotation.set(-.035,-.27,-.035); world.add(scroll);
  addBox(10.1, 4.04, -22.2, 1.23, .09, .12, wood, -.27);
  addBox(10.1, .79, -22.2, 1.23, .09, .12, wood, -.27);

  async function loadTexture(file) {
    const image = new Image(); image.decoding = 'async'; image.src = new URL(file, import.meta.url).href;
    let timer;
    try {
      await Promise.race([image.decode(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Texture timeout')), 3000); })]);
      const texture = keep(new THREE.Texture(image)); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); texture.needsUpdate = true;
      renderer.initTexture(texture);
      return texture;
    } finally { clearTimeout(timer); }
  }
  const projectPanels = [];
  const projects = [
    { file: './project-previews/nippon.webp', position: [6.15, 1.95, -10.0], angle: -.18, width: 5.6 },
    { file: './project-previews/whered.webp', position: [10.4, 2.25, -21.3], angle: .25, width: 4.9 },
  ];
  await Promise.all(projects.map(async project => {
    try {
      const texture = await loadTexture(project.file);
      const aspect = texture.image.width / texture.image.height;
      const height = project.width / aspect;
      const group = new THREE.Group(); group.position.set(...project.position); group.rotation.y = project.angle; group.visible = false; world.add(group);
      const imageMaterial = keep(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
      const image = new THREE.Mesh(keep(new THREE.PlaneGeometry(project.width, height)), imageMaterial);
      image.position.z = .065; group.add(image);
      const frameMaterial = material('#32282a', { transparent: true, depthWrite: false });
      const frame = new THREE.Mesh(box, frameMaterial); frame.scale.set(project.width + .18, height + .18, .1); group.add(frame);
      projectPanels.push({ group, materials: [imageMaterial, frameMaterial] });
    } catch { /* The garden remains complete if a public screenshot is unavailable. */ }
  }));

  for (const [mat, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(box, mat, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); mesh.computeBoundingSphere(); world.add(mesh);
  }

  const petalCanvas = document.createElement('canvas'); petalCanvas.width = 32; petalCanvas.height = 48;
  const petalPen = petalCanvas.getContext('2d'); petalPen.fillStyle = '#f4bfcd';
  petalPen.beginPath(); petalPen.moveTo(16,44); petalPen.bezierCurveTo(-5,29,0,0,12,5); petalPen.lineTo(16,10); petalPen.lineTo(20,5); petalPen.bezierCurveTo(32,0,38,28,16,44); petalPen.fill();
  const petalTexture = keep(new THREE.CanvasTexture(petalCanvas)); petalTexture.colorSpace = THREE.SRGBColorSpace;
  const petalMaterial = keep(new THREE.MeshBasicMaterial({ map: petalTexture, color: '#efc4cf', transparent: true, alphaTest: .12, side: THREE.DoubleSide, depthWrite: false }));
  const petalCount = innerWidth < 700 ? 34 : 64;
  const petals = new THREE.InstancedMesh(plane, petalMaterial, petalCount);
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage); petals.frustumCulled = false; world.add(petals);
  const seeds = Array.from({ length: petalCount }, () => ({ x: -6 + random() * 24, y: random() * 11, z: 8 - random() * 48, speed: .24 + random() * .3, angle: random() * Math.PI * 2, size: .09 + random() * .14 }));

  const positionCurve = new THREE.CatmullRomCurve3(poses.map(pose => new THREE.Vector3(...pose[0])), false, 'catmullrom', .3);
  const targetCurve = new THREE.CatmullRomCurve3(poses.map(pose => new THREE.Vector3(...pose[1])), false, 'catmullrom', .3);
  const cameraPosition = new THREE.Vector3(), cameraTarget = new THREE.Vector3();
  let targetProgress = 0, progress = 0, pointerX = 0, pointerY = 0, pointerTargetX = 0, pointerTargetY = 0;
  let active = false, disposed = false, frame = 0, lastTick = 0, lastRender = 0, elapsed = 0, width = 0, height = 0, viewDirty = true;
  let contextLost = false;
  const reduced = () => typeof reducedMotion === 'boolean' ? reducedMotion : !!reducedMotion.matches;

  function atmosphereAt(value, palette, output) {
    const index = Math.min(4, Math.floor(value)), fraction = value - index;
    output.copy(palette[index]).lerp(palette[index + 1], fraction * fraction * (3 - 2 * fraction));
  }
  function paint(now, force = false) {
    const dt = lastTick ? Math.min(.08, (now - lastTick) / 1000) : .016;
    lastTick = now;
    const smoothing = 1 - Math.exp(-dt * 8.5);
    progress += (targetProgress - progress) * smoothing;
    pointerX += (pointerTargetX - pointerX) * smoothing;
    pointerY += (pointerTargetY - pointerY) * smoothing;
    const moving = Math.abs(targetProgress - progress) > .001 || Math.abs(pointerTargetX - pointerX) > .001 || Math.abs(pointerTargetY - pointerY) > .001;
    if (!force && !moving && !viewDirty && now - lastRender < 1000 / 30) return;
    if (Math.abs(targetProgress - progress) < .001) progress = targetProgress;
    if (!reduced()) elapsed += lastRender ? Math.min(.08, (now - lastRender) / 1000) : dt;
    positionCurve.getPoint(progress / 5, cameraPosition);
    targetCurve.getPoint(progress / 5, cameraTarget);
    cameraPosition.x += pointerX * .32; cameraPosition.y += pointerY * .16;
    cameraTarget.x += pointerX * .13; cameraTarget.y += pointerY * .08;
    camera.position.copy(cameraPosition); camera.lookAt(cameraTarget);
    atmosphereAt(progress, atmosphere, scene.background); scene.fog.color.copy(scene.background);
    atmosphereAt(progress, floorColors, floor.color);
    const appear = clamp((progress - 1.3) / .45, 0, 1), leave = clamp((progress - 3.1) / .65, 0, 1);
    const exhibitOpacity = .48 * appear * appear * (3 - 2 * appear) * (1 - leave * leave * (3 - 2 * leave));
    for (const exhibit of projectPanels) {
      exhibit.group.visible = exhibitOpacity > .001;
      exhibit.materials.forEach(mat => { mat.opacity = exhibitOpacity; });
    }
    for (let i = 0; i < petalCount; i++) {
      const seed = seeds[i];
      const y = (seed.y - elapsed * seed.speed) % 11;
      dummy.position.set(seed.x + Math.sin(elapsed * .3 + seed.angle) * .65, (y < 0 ? y + 11 : y) - 1.7, seed.z + Math.sin(elapsed * .19 + seed.angle) * .3);
      dummy.rotation.set(Math.sin(elapsed * .75 + seed.angle) * .8, seed.angle + elapsed * .22, Math.cos(elapsed * .6 + seed.angle) * .5);
      dummy.scale.set(seed.size, seed.size * 1.5, 1); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera); lastRender = now; viewDirty = false;
    return moving;
  }
  function tick(now) {
    frame = 0;
    if (!active || disposed || document.hidden || contextLost) return;
    const moving = paint(now);
    if (!reduced() || moving) frame = requestAnimationFrame(tick);
  }
  function wake() { if (active && !disposed && !document.hidden && !contextLost && !frame) frame = requestAnimationFrame(tick); }
  function resize() {
    if (disposed) return;
    const rect = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.round(rect.width || innerWidth)), nextHeight = Math.max(1, Math.round(rect.height || innerHeight));
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth; height = nextHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, width < 700 ? 1.3 : 1.5));
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.fov = width < 700 ? 57 : 48; camera.updateProjectionMatrix();
    if (active) paint(performance.now(), true);
  }
  function visibility() {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; lastTick = 0; }
    else wake();
  }
  function preference() { if (reduced()) { progress = targetProgress; pointerX = pointerY = pointerTargetX = pointerTargetY = 0; } wake(); }
  function lose(event) { event.preventDefault(); contextLost = true; cancelAnimationFrame(frame); frame = 0; canvas.dataset.spatialState = 'fallback'; }
  function restore() { contextLost = false; canvas.dataset.spatialState = 'ready'; resize(); wake(); }
  function setProgress(value, { immediate = false } = {}) {
    if (disposed || !Number.isFinite(Number(value))) return;
    const next = clamp(Number(value), 0, 5);
    if (Math.abs(next - targetProgress) > .00001 || immediate && Math.abs(next - progress) > .00001) viewDirty = true;
    targetProgress = next;
    if (immediate || reduced()) progress = targetProgress;
    wake();
  }
  canvas.addEventListener('webglcontextlost', lose);
  canvas.addEventListener('webglcontextrestored', restore);
  document.addEventListener('visibilitychange', visibility);
  if (typeof reducedMotion !== 'boolean') reducedMotion.addEventListener('change', preference);
  window.addEventListener('resize', resize, { passive: true });
  resize(); paint(performance.now(), true);
  canvas.dataset.spatialState = 'ready';

  return {
    get available() { return !disposed && !contextLost; },
    setChapter: setProgress,
    setProgress,
    setPointer(x = 0, y = 0) {
      if (disposed || reduced()) return;
      pointerTargetX = clamp(Number(x) || 0, -1, 1); pointerTargetY = clamp(Number(y) || 0, -1, 1); wake();
    },
    resize,
    setActive(value) {
      active = !!value;
      if (!active) { cancelAnimationFrame(frame); frame = 0; lastTick = 0; }
      else { resize(); wake(); }
    },
    getStats() { return { available: !disposed && !contextLost, progress: Number(progress.toFixed(3)), targetProgress, active, frameScheduled: !!frame, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }; },
    dispose() {
      if (disposed) return;
      disposed = true; active = false; cancelAnimationFrame(frame); frame = 0;
      canvas.removeEventListener('webglcontextlost', lose); canvas.removeEventListener('webglcontextrestored', restore);
      document.removeEventListener('visibilitychange', visibility); window.removeEventListener('resize', resize);
      if (typeof reducedMotion !== 'boolean') reducedMotion.removeEventListener('change', preference);
      resources.forEach(resource => resource.dispose?.()); renderer.dispose();
      canvas.dataset.spatialState = 'disposed';
    },
  };
}
