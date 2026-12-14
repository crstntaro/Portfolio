import * as THREE from './vendor/three.module.js';
import { createDojoEnvironment } from './dojo-environment.js';
import { createDojoStoryObjects, writingDeskZ } from './dojo-story-objects.js';
import { blossomTexture } from './dojo-blossoms.js';
import { createDojoPond } from './dojo-pond.js';
import { createDojoShiba } from './dojo-shiba.js';
import { arrivalCameraPosition, arrivalFov, arrivalScreenOffset, titlePosition } from './dojo-arrival.js?v=roof-dragon';

/**
 * The portfolio's continuous, locally rendered Japanese studio.
 * Geometry is deliberately stepped and tactile; the camera actually travels
 * from the cloud layer, along the approach, and through independent doors.
 */
export async function createDojoScene({ canvas, arrivalScene, onFailure, theme = 'day' }) {
  if (!arrivalScene || arrivalScene.isLost()) return null;
  const { renderer, camera } = arrivalScene;

  let disposed = false;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  let lastTime = performance.now();
  let ambientTime = 0;
  let travel = null;
  let destination = 'sky';
  let doorAmount = 0;
  let doorTarget = 0;
  let sceneReady = false;
  let dirty = true;
  let contextLost = false;
  let lastSnapshot = 0;
  let renderedFrames = 0;
  let themeMode = theme === 'night' ? 'night' : 'day';
  let themeMix = themeMode === 'night' ? 1 : 0;
  let themeTransition = null;
  let lanternProjectionDirty = true;
  let lanternPointsCache = [];
  let lampPull = 0, lampPullTarget = 0, selectedCeiling = 0;
  let seed = 31817;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const clamp = THREE.MathUtils.clamp;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const mobile = () => innerWidth < 700;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dce4dc');
  scene.fog = new THREE.Fog('#dce4dc', 48, 155);
  const gaze = new THREE.Vector3();
  const viewDirection = new THREE.Vector3();
  const viewRotation = new THREE.Quaternion();
  const viewMatrix = new THREE.Matrix4();
  let viewTurned = false;
  const world = new THREE.Group();
  scene.add(world);
  const resources = new Set();
  const materials = new Map();
  const batches = new Map();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCylinder = new THREE.CylinderGeometry(.42, .53, 1, 10, 1);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  resources.add(unitBox); resources.add(unitCylinder);

  function material(color, extra = {}) {
    const key = color + JSON.stringify(extra);
    if (!materials.has(key)) {
      const mat = new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0, ...extra });
      materials.set(key, mat); resources.add(mat);
    }
    return materials.get(key);
  }
  const mat = {
    wood: material('#604431'), woodLight: material('#98704a'), woodDark: material('#342e28'),
    vermilion: material('#9b4534'), redLight: material('#b15c43'), roof: material('#343f3d'),
    roofLine: material('#53605a'), roofEdge: material('#26322f'), paper: material('#e9dfc7'),
    plaster: material('#c9c5a8'), jade: material('#6a8063'), jadeDeep: material('#344f43'),
    straw: material('#b0b18a'), moss: material('#79845a'), ground: material('#c2c6ad'),
    stone: material('#9a9e89'), stoneTop: material('#b9b9a1'), gold: material('#bda36d'),
    pale: material('#eee7d3'), water: material('#456f67', { roughness: .38, metalness: .18 }),
    lamp: material('#f5d49c', { emissive: '#d59a4b', emissiveIntensity: .75 }),
  };
  const lanternMeshes = [];
  const lanternCenters = [];

  function box(x, y, z, w, h, d, material, rotation = 0, parent = world, batch = true) {
    if (material === mat.lamp && parent === world) lanternCenters.push(new THREE.Vector3(x, y, z));
    if (!batch || parent !== world) {
      const mesh = new THREE.Mesh(unitBox, material);
      mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.rotation.y = rotation;
      mesh.castShadow = false; mesh.receiveShadow = true; parent.add(mesh);
      if (material === mat.lamp) lanternMeshes.push(mesh);
      return mesh;
    }
    const key = 'box-' + material.uuid;
    if (!batches.has(key)) batches.set(key, { geometry: unitBox, material, transforms: [] });
    dummy.position.set(x, y, z); dummy.scale.set(w, h, d); dummy.rotation.set(0, rotation, 0); dummy.updateMatrix();
    batches.get(key).transforms.push(dummy.matrix.clone());
  }
  function between(start, end, radius, material) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end), difference = b.clone().sub(a);
    const key = 'branch-' + material.uuid;
    if (!batches.has(key)) batches.set(key, { geometry: unitCylinder, material, transforms: [] });
    dummy.position.copy(a).add(b).multiplyScalar(.5);
    dummy.quaternion.setFromUnitVectors(up, difference.clone().normalize());
    dummy.scale.set(radius * 2, difference.length(), radius * 2); dummy.updateMatrix();
    batches.get(key).transforms.push(dummy.matrix.clone());
  }
  function finishBatches() {
    for (const { geometry, material, transforms } of batches.values()) {
      const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
      transforms.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.computeBoundingSphere(); world.add(mesh);
      if (material === mat.lamp) lanternMeshes.push(mesh);
    }
    batches.clear();
  }
  function surfaceTexture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    paint(canvas.getContext('2d'));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    resources.add(texture);
    return texture;
  }

  const woodGrain = surfaceTexture(256, 256, pen => {
    pen.fillStyle = '#cbbb9f';
    pen.fillRect(0, 0, 256, 256);
    for (let fiber = 0; fiber < 310; fiber++) {
      const y = rng() * 256, undulation = (rng() - .5) * 9;
      pen.strokeStyle = fiber % 3 ? '#33251919' : '#fff7e337';
      pen.lineWidth = .18 + rng() * 1.8;
      pen.beginPath();
      pen.moveTo(0, y);
      pen.bezierCurveTo(85, y + undulation, 190, y - undulation, 256, y);
      pen.stroke();
    }
  });
  for (const timber of [mat.wood, mat.woodLight, mat.woodDark, mat.vermilion, mat.redLight]) timber.map = woodGrain;
  mat.paper.map = surfaceTexture(256, 256, pen => {
    pen.fillStyle = '#fff8ea';
    pen.fillRect(0, 0, 256, 256);
    for (let fiber = 0; fiber < 1100; fiber++) {
      const x = rng() * 256, y = rng() * 256, length = 1.2 + rng() * 6.8;
      pen.strokeStyle = fiber % 3 ? '#ac927633' : '#fffaf3bb';
      pen.lineWidth = .2 + rng() * .55;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + length * .55, y + (rng() - .5) * 3, x + length, y + (rng() - .5) * 6);
      pen.stroke();
    }
  });

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !mobile();
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const hemisphere = new THREE.HemisphereLight('#f6f1dc', '#536754', 2.5);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight('#fff0cd', 3.4);
  sun.position.set(-24, 38, 22); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -35; sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30; sun.shadow.camera.near = 1; sun.shadow.camera.far = 100;
  sun.shadow.bias = -.001; sun.shadow.normalBias = .04; scene.add(sun);
  const interiorLight = new THREE.PointLight('#eac589', 38, 21, 1.7);
  interiorLight.position.set(0, 5, -1); scene.add(interiorLight);
  const moonlight = new THREE.DirectionalLight('#eaa4a0', 0);
  moonlight.position.set(-33, 44, -85); scene.add(moonlight);
  const warmLights = [];
  for (const [x, y, z, power, reach] of [[-6.8, 5.3, -4.8, 13, 12], [6.45, 5.3, -4.8, 13, 12], [-7, 4.25, 8.35, 17, 12], [7, 4.25, 8.35, 17, 12], [6.16, 2.15, writingDeskZ - .53, 7, 6]]) {
    const light = new THREE.PointLight('#ffc580', 0, reach, 1.7);
    light.position.set(x, y, z); light.userData.nightPower = power;
    warmLights.push(light); scene.add(light);
  }

  // Mottled lawn and a worn stone path carry the orchard into the foreground.
  const lawnTexture = surfaceTexture(1024, 1024, pen => {
    pen.fillStyle = '#8d9975'; pen.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2350; i++) {
      const x = rng() * 1024, y = rng() * 1024, radius = 6 + rng() * 54;
      const mottling = pen.createRadialGradient(x, y, 0, x, y, radius);
      mottling.addColorStop(0, ['#576b4e40', '#c3b89655', '#56694435', '#85966c55'][i % 4]);
      mottling.addColorStop(1, '#82906a00');
      pen.fillStyle = mottling;
      pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 18000; i++) {
      pen.fillStyle = ['#4f673d35', '#d5c9984d', '#69784d35', '#e3d4b64d'][i % 4];
      pen.fillRect(rng() * 1024, rng() * 1024, 1 + rng() * 3, .4 + rng() * 2);
    }
  });
  lawnTexture.wrapS = lawnTexture.wrapT = THREE.RepeatWrapping;
  lawnTexture.repeat.set(4, 4);
  mat.ground.map = lawnTexture;
  mat.ground.transparent = true;
  mat.ground.depthWrite = false;
  mat.ground.onBeforeCompile = shader => {
    shader.vertexShader = `varying vec2 lawnUV;\n${shader.vertexShader}`.replace(
      '#include <uv_vertex>', '#include <uv_vertex>\nlawnUV = uv;'
    );
    shader.fragmentShader = `varying vec2 lawnUV;\n${shader.fragmentShader}`.replace(
      '#include <alphatest_fragment>',
      'diffuseColor.a *= 1.0 - smoothstep(.25, .48, length((lawnUV - .5) * vec2(.68, 1.0)));\n#include <alphatest_fragment>'
    );
  };
  const lawnGeometry = new THREE.PlaneGeometry(250, 250);
  resources.add(lawnGeometry);
  const lawn = new THREE.Mesh(lawnGeometry, mat.ground);
  lawn.position.y = -.02;
  lawn.rotation.x = -Math.PI / 2;
  lawn.renderOrder = -.5;
  lawn.receiveShadow = true;
  world.add(lawn);
  const blossoms = blossomTexture(resources);
  const environment = createDojoEnvironment({ scene, world, resources, blossoms, mobile });

  const stones = new THREE.IcosahedronGeometry(1, 1);
  resources.add(stones);
  function rock(x, y, z, width, height, depth, surface, angle) {
    const key = 'stone-' + surface.uuid;
    if (!batches.has(key)) batches.set(key, { geometry: stones, material: surface, transforms: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    batches.get(key).transforms.push(dummy.matrix.clone());
  }
  function shoreRadius(angle) { return 1 + Math.sin(angle * 3 + .7) * .10 + Math.sin(angle * 5 - 1) * .055; }
  const pondPath = new THREE.Shape();
  for (let i = 0; i <= 64; i++) {
    const angle = i / 64 * Math.PI * 2, spread = shoreRadius(angle);
    const x = Math.cos(angle) * 5.05 * spread, depth = Math.sin(angle) * 5.9 * spread;
    if (i === 0) pondPath.moveTo(x, depth); else pondPath.lineTo(x, depth);
  }
  const pondGeometry = new THREE.ShapeGeometry(pondPath);
  resources.add(pondGeometry);
  const pondCenter = new THREE.Vector3(-12, .047, 13);
  const pond = createDojoPond({ geometry: pondGeometry, center: pondCenter, world, resources, water: mat.water });
  for (let i = 0; i < 42; i++) {
    const angle = i / 42 * Math.PI * 2;
    const spread = shoreRadius(-angle);
    rock(-12 + Math.cos(angle) * 5.05 * spread, .05, 13 + Math.sin(angle) * 5.9 * spread,
      .31 + rng() * .62, .17 + rng() * .46, .32 + rng() * .62, i % 3 ? mat.stoneTop : mat.moss, angle);
  }
  for (let row = 0; row < 14; row++) {
    const z = 11.2 + row * 1.49;
    rock((rng() - .5) * .24, .02, z, 1.72 + rng() * .2, .15 + rng() * .05,
      .67 + rng() * .12, row % 3 ? mat.stoneTop : mat.stone, (rng() - .5) * .17);
  }
  for (let i = 0; i < 100; i++) {
    const x = (rng() - .5) * 59, z = (rng() - .48) * 56;
    if ((Math.abs(x) < 11 && Math.abs(z) < 10) || Math.abs(x) < 2.5 || Math.hypot(x + 12, z - 13) < 6) continue;
    const size = .16 + rng() * .62;
    rock(x, .01, z, size, size * .35, size * .65, i % 3 ? mat.moss : mat.stone, rng() * Math.PI);
  }
  const lamps = [];
  function stoneLantern(x, z, scale = 1) {
    box(x, .15 * scale, z, 1.25 * scale, .3 * scale, 1.25 * scale, mat.stone);
    box(x, .85 * scale, z, .32 * scale, 1.2 * scale, .32 * scale, mat.stoneTop);
    box(x, 1.48 * scale, z, .95 * scale, .18 * scale, .95 * scale, mat.stone);
    box(x, 1.88 * scale, z, .65 * scale, .65 * scale, .65 * scale, mat.lamp);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(x + .38 * scale * sx, 1.88 * scale, z + .38 * scale * sz, .12 * scale, .78 * scale, .12 * scale, mat.stone);
    }
    box(x, 1.52 * scale, z, .94 * scale, .1 * scale, .94 * scale, mat.stone);
    box(x, 2.24 * scale, z, .94 * scale, .1 * scale, .94 * scale, mat.stone);
    box(x, 2.33 * scale, z, 1.25 * scale, .23 * scale, 1.25 * scale, mat.stone);
    box(x, 2.52 * scale, z, .78 * scale, .2 * scale, .78 * scale, mat.stoneTop);
    box(x, 2.71 * scale, z, .3 * scale, .2 * scale, .3 * scale, mat.stone);
    const light = new THREE.PointLight('#f0c47d', 3.2, 6, 2); light.position.set(x, 1.9 * scale, z); scene.add(light); lamps.push(light);
  }
  stoneLantern(-4.6, 13.3); stoneLantern(4.6, 13.3); stoneLantern(-19, 5, .8);

  // Overlapping blossom clouds form a full spring crown; the lower limbs stay visible.
  const blossomGeometry = new THREE.PlaneGeometry(1, 1);
  resources.add(blossomGeometry);
  const sakuraColors = ['#fff0ed', '#f7d1db', '#e9a5bf'].map(color => {
    const bloom = material(color, { side: THREE.DoubleSide, alphaTest: .37 });
    bloom.map = blossoms;
    return bloom;
  });
  function foliage(x, y, z, radius, palette, amount, flatten = 1) {
    for (let i = 0; i < amount; i++) {
      const a = rng() * Math.PI * 2, v = rng() * 2 - 1;
      const distance = radius * Math.cbrt(rng());
      const side = Math.sqrt(1 - v * v), size = radius * (.23 + rng() * .48);
      const leafMaterial = palette[Math.floor(rng() * palette.length)];
      const key = 'blossoms-' + leafMaterial.uuid;
      if (!batches.has(key)) batches.set(key, { geometry: blossomGeometry, material: leafMaterial, transforms: [] });
      dummy.position.set(x + Math.cos(a) * side * distance, y + v * distance * flatten, z + Math.sin(a) * side * distance);
      dummy.rotation.set((rng() - .5) * Math.PI, rng() * Math.PI, rng() * Math.PI);
      dummy.scale.set(size * 1.58, size, 1);
      dummy.updateMatrix();
      batches.get(key).transforms.push(dummy.matrix.clone());
    }
  }
  function sakura(x, z, scale = 1, mirror = 1) {
    const trunk = mat.woodDark;
    const points = [[x, .1, z], [x + .25 * mirror * scale, 2.8 * scale, z], [x - .55 * mirror * scale, 5.9 * scale, z - .3 * scale], [x + .2 * mirror * scale, 8 * scale, z]];
    for (let i = 0; i < 3; i++) between(points[i], points[i + 1], (.47 - i * .1) * scale, trunk);
    for (let branch = 0; branch < 8; branch++) {
      const a = branch / 8 * Math.PI * 2 + .2;
      const start = [x - .2 * scale, (4.4 + rng() * 2.4) * scale, z];
      const end = [x + Math.cos(a) * (2.2 + rng() * 2) * scale, (7.5 + rng() * 3) * scale, z + Math.sin(a) * (2 + rng() * 2.2) * scale];
      const middle = [(start[0] + end[0]) / 2, end[1] - 1.1 * scale, (start[2] + end[2]) / 2];
      between(start, middle, .17 * scale, trunk);
      between(middle, end, .095 * scale, trunk);
      for (let spray = 0; spray < 3; spray++) {
        const spin = a + (spray - 1) * .85;
        const tip = [
          end[0] + Math.cos(spin) * (.55 + rng()) * scale,
          end[1] + (.06 + rng() * .95) * scale,
          end[2] + Math.sin(spin) * (.55 + rng()) * scale,
        ];
        const fork = spray === 1 ? end : middle.map((point, i) => THREE.MathUtils.lerp(point, end[i], .65));
        between(fork, tip, .037 * scale, trunk);
        foliage(...tip, (1.65 + rng() * .48) * scale, sakuraColors, mobile() ? 42 : 58, .68);
      }
    }
    // A second, lower tier joins the branch-tip clusters into one broad silhouette.
    for (let crown = 0; crown < 8; crown++) {
      const angle = crown / 8 * Math.PI * 2 + .28;
      foliage(
        x + Math.cos(angle) * 2.1 * scale,
        (8.05 + rng() * 1.05) * scale,
        z + Math.sin(angle) * 1.95 * scale,
        (2.05 + rng() * .4) * scale, sakuraColors, mobile() ? 58 : 82, .62
      );
    }
    foliage(x + .1 * mirror * scale, 9.45 * scale, z, 2.7 * scale, sakuraColors, mobile() ? 88 : 120, .58);
    box(x, .15, z, 1.5 * scale, .3, 1.3 * scale, mat.moss);
  }
  sakura(-14.2, 5, 1, 1); sakura(14.1, 2.5, 1.05, -1);
  sakura(-22, -13, .96, -1); sakura(21, 12, 1.15, 1);
  sakura(-20, 19, 1.16, -1); sakura(17, -11, .87, 1);
  sakura(-11, -13, .82, 1); sakura(10.5, -15.2, .92, -1);

  function bonsai(x, y, z, scale = 1) {
    box(x, y + .16 * scale, z, 1.6 * scale, .32 * scale, 1.05 * scale, mat.jadeDeep);
    box(x, y + .35 * scale, z, 1.78 * scale, .13 * scale, 1.22 * scale, mat.woodDark);
    box(x, y + .43 * scale, z, 1.52 * scale, .1 * scale, .96 * scale, mat.wood);
    const nodes = [[x, y + .4 * scale, z], [x - .25 * scale, y + 1.05 * scale, z], [x + .2 * scale, y + 1.7 * scale, z - .08 * scale], [x + .04 * scale, y + 2.4 * scale, z]];
    nodes.slice(1).forEach((end, index) => between(nodes[index], end, (.13 - index * .025) * scale, mat.woodDark));
    for (let branch = 0; branch < 5; branch++) {
      const a = branch * 2.24, by = y + (1.2 + branch * .24) * scale;
      const end = [x + Math.cos(a) * (1.05 - branch * .1) * scale, by + .2 * scale, z + Math.sin(a) * .7 * scale];
      between([x + .05 * scale, by - .3 * scale, z], end, .055 * scale, mat.woodDark);
      foliage(...end, .8 * scale, sakuraColors, 60, .27);
    }
    foliage(x, y + 2.5 * scale, z, .65 * scale, sakuraColors, 50, .3);
  }
  box(7.2, .6, 11.2, 2.8, 1.15, 1.8, mat.stone); bonsai(7.2, 1.18, 11.2, 1.1);

  // The building: raised timber floor, tatami, exposed posts and sliding facade.
  box(0, .2, 0, 21.4, .75, 15.6, mat.stone);
  box(0, .63, .3, 21.2, .23, 16.4, mat.woodDark);
  box(0, .78, 0, 20.3, .16, 14.2, mat.woodLight);
  box(0, .72, 8.25, 22, .2, 2.4, mat.woodLight);
  for (let plank = -10; plank <= 10; plank++) box(plank, .835, 8.25, .035, .025, 2.4, mat.wood);
  for (let step = 0; step < 3; step++) box(0, .15 + step * .18, 10.3 - step * .65, 8.5 - step * .4, .3, 1.12, step % 2 ? mat.woodLight : mat.wood);

  const weaveTexture = surfaceTexture(256, 256, weave => {
    weave.fillStyle = '#c4b58d'; weave.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      for (let x = 0; x < 256; x += 6) {
        weave.fillStyle = rng() > .46 ? '#947c5290' : '#e5d4aeb0';
        weave.fillRect(x + (y % 4), y, 4 + rng() * 3, 1);
      }
    }
  });
  weaveTexture.wrapS = weaveTexture.wrapT = THREE.RepeatWrapping;
  weaveTexture.repeat.set(3, 3);
  const tatami = new THREE.MeshStandardMaterial({ map: weaveTexture, color: '#ddd1a6', roughness: 1 });
  resources.add(tatami);
  const tatamiBinding = material('#465046');
  for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) {
    const x = -8.75 + col * 2.5, z = -5.17 + row * 3.44;
    box(x, .89, z, 2.485, .17, 3.43, tatamiBinding);
    box(x, .995, z, 2.39, .051, 3.355, tatami);
  }
  // Back and side walls remain real surfaces while the front opens on its track.
  const alcovePlaster = material('#bcac8b');
  box(0, 3.55, -7.31, 20.5, 5.6, .28, alcovePlaster);
  for (const sign of [-1, 1]) {
    box(sign * 6.51, 3.55, -7.04, 7.47, 5.6, .28, mat.paper);
    box(sign * 6.45, 1.45, -6.86, 7.35, 1.3, .10, mat.wood);
    box(sign * 2.76, 3.79, -6.96, .21, 5.6, .47, mat.woodDark);
  }
  box(0, 6.2, -6.98, 5.7, .32, .45, mat.woodDark);
  for (const side of [-1, 1]) {
    box(side * 10.15, 1.74, 0, .3, 1.88, 14.3, mat.wood);
    box(side * 10.15, 4.08, 0, .28, 2.76, 14.3, mat.paper);
    box(side * 10.15, 5.99, 0, .3, 1.09, 14.3, alcovePlaster);
    for (const y of [2.72, 5.45, 6.53]) box(side * 9.98, y, 0, .25, .14, 14.3, mat.woodDark);
    for (let z = -5.8; z <= 6; z += 2.35) {
      box(side * 9.99, 4.08, z - 1.14, .23, 2.7, .13, mat.woodDark);
      for (let n = -2; n <= 2; n++) box(side * 10.02, 4.07, z + n * .38, .19, 2.64, .051, mat.wood);
      for (const y of [3.38, 4.06, 4.74]) box(side * 10.00, y, z, .21, .05, 2.29, mat.wood);
    }
  }
  for (const x of [-10, -5, 0, 5, 10]) {
    if (x !== 0) box(x, 3.8, -7.0, .34, 6, .38, mat.woodDark);
    if (x !== 0) box(x, 3.8, 7.05, .38, 6, .38, mat.vermilion);
  }
  for (const x of [-10, 10]) for (const z of [-3.5, 0, 3.5]) box(x, 3.8, z, .35, 6, .35, mat.woodDark);
  for (const z of [-7, -3.5, 0, 3.5, 7]) box(0, 6.65, z, 20.9, .32, .32, mat.woodDark);
  for (const x of [-10, -5, 0, 5, 10]) box(x, 6.65, 0, .3, .32, 14.4, mat.woodDark);
  box(0, 6.92, 0, 20.1, .15, 14.05, mat.wood);
  for (let x = -9.75; x < 10; x += .59) {
    box(x, 6.82, 0, .555, .065, 14.04, Math.round(x * 2) % 3 ? mat.wood : mat.woodLight);
  }
  for (const x of [-9.75, -5, 5, 9.75]) {
    box(x, 6.4, -6.53, .63, .27, 1, mat.woodDark);
    box(x, 6.18, -6.73, .48, .24, .6, mat.wood);
  }
  box(0, 6.35, 7.08, 20.8, .45, .5, mat.vermilion);
  box(0, 5.97, 7.13, 20.4, .18, .35, mat.woodDark);
  box(0, 1.02, 7.13, 20.5, .08, .32, mat.woodDark);
  for (const side of [-1, 1]) {
    const x = side * 6.9;
    box(x, 3.55, 7.08, 6.5, 4.8, .18, mat.paper);
    box(x, 1.8, 7.2, 6.5, 1.5, .13, mat.wood);
    for (let n = 0; n <= 8; n++) box(side * 3.65 + side * n * .78, 4.22, 7.23, .07, 3.45, .08, mat.woodDark);
    for (let row = 0; row < 5; row++) box(x, 2.53 + row * .79, 7.24, 6.5, .065, .08, mat.woodDark);
  }

  const doors = [-1, 1].map(side => {
    const leaf = new THREE.Group(); leaf.position.set(side * 1.72, 0, 7.31); scene.add(leaf);
    box(0, 3.48, 0, 3.4, 4.86, .14, mat.paper, 0, leaf, false);
    box(0, 1.78, .08, 3.4, 1.45, .08, mat.jadeDeep, 0, leaf, false);
    box(0, 1.83, .13, 3.03, 1.08, .04, mat.gold, 0, leaf, false);
    for (const edge of [-1, 1]) box(edge * 1.65, 3.48, .13, .14, 4.95, .2, mat.woodDark, 0, leaf, false);
    for (let row = 0; row <= 5; row++) box(0, 2.52 + row * .67, .12, 3.38, .075, .18, mat.woodDark, 0, leaf, false);
    for (let col = -2; col <= 2; col++) box(col * .55, 4.2, .12, .06, 3.35, .18, mat.woodDark, 0, leaf, false);
    box(0, 1.04, .12, 3.4, .15, .19, mat.woodDark, 0, leaf, false);
    box(0, 5.94, .12, 3.4, .16, .19, mat.woodDark, 0, leaf, false);
    const handleGeometry = new THREE.TorusGeometry(.11, .025, 5, 12); resources.add(handleGeometry);
    const handle = new THREE.Mesh(handleGeometry, mat.woodDark); handle.position.set(-side * 1.3, 2.28, .25); leaf.add(handle);
    return leaf;
  });

  // Curved roof strips have fine raised tile seams and an upturned silhouette.
  const roofWidth = 12.2, roofDepth = 9.4;
  const roofHeight = (x, z) => {
    const t = Math.abs(z) / roofDepth;
    const hip = Math.max(0, Math.abs(x) - 8.8) * .38;
    return 6.55 + 4.3 * (1 - Math.pow(t, 1.45)) + .65 * Math.pow(t, 8) - hip + .15 * Math.pow(Math.abs(x) / roofWidth, 8);
  };
  const nx = 24, nz = 26, vertices = [], indices = [];
  for (let zIndex = 0; zIndex <= nz; zIndex++) for (let xIndex = 0; xIndex <= nx; xIndex++) {
    const x = -roofWidth + xIndex / nx * roofWidth * 2, z = -roofDepth + zIndex / nz * roofDepth * 2;
    vertices.push(x, roofHeight(x, z), z);
  }
  for (let zIndex = 0; zIndex < nz; zIndex++) for (let xIndex = 0; xIndex < nx; xIndex++) {
    const a = zIndex * (nx + 1) + xIndex, b = a + nx + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const roofGeometry = new THREE.BufferGeometry(); roofGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); roofGeometry.setIndex(indices); roofGeometry.computeVertexNormals(); resources.add(roofGeometry);
  const roof = new THREE.Mesh(roofGeometry, mat.roof); roof.castShadow = true; roof.receiveShadow = true; world.add(roof);
  for (let x = -12; x <= 12.01; x += .48) {
    for (let z = -9.2; z < 9.2; z += .72) {
      const z2 = Math.min(z + .73, 9.3), y1 = roofHeight(x, z), y2 = roofHeight(x, z2);
      const key = 'roof-' + mat.roofLine.uuid;
      if (!batches.has(key)) batches.set(key, { geometry: unitBox, material: mat.roofLine, transforms: [] });
      dummy.position.set(x, (y1 + y2) / 2 + .035, (z + z2) / 2); dummy.rotation.set(-Math.atan2(y2 - y1, z2 - z), 0, 0); dummy.scale.set(.055, .075, Math.hypot(z2 - z, y2 - y1)); dummy.updateMatrix(); batches.get(key).transforms.push(dummy.matrix.clone());
    }
  }
  for (const z of [-9.4, 9.4]) {
    for (let x = -12; x < 12; x += .5) box(x, roofHeight(x, z) -.04, z, .53, .21, .22, mat.roofEdge);
  }
  for (let x = -11.5; x < 11.6; x += .55) { box(x, roofHeight(x, 0) + .12, 0, .51, .3, .45, mat.roofEdge); box(x, roofHeight(x, 0) + .31, 0, .39, .11, .31, mat.roofLine); }
  for (const x of [-12.25, 12.25]) box(x, 7.13, 9.3, .4, .3, .55, mat.roofEdge, x > 0 ? -.22 : .22);

  // Interior stations. All content is HTML; these are their physical locations.
  box(-6.8, 1.16, -5.45, 5.3, .32, 2.7, mat.woodDark);
  box(-6.8, 1.36, -5.45, 5.05, .12, 2.5, mat.woodLight);
  box(-6.55, 1.48, -5.52, 2.05, .11, 1.18, mat.woodDark, -.12);
  const cupGeometry = new THREE.LatheGeometry([
    new THREE.Vector2(.104, 0), new THREE.Vector2(.139, .024), new THREE.Vector2(.178, .17),
    new THREE.Vector2(.173, .196), new THREE.Vector2(.155, .19), new THREE.Vector2(.12, .038),
  ], 24);
  resources.add(cupGeometry);
  for (const [x, z, color] of [[-7.06, -5.64, '#83958a'], [-6.54, -5.74, '#aa9d79'], [-5.99, -5.47, '#827b68']]) {
    const cup = new THREE.Mesh(cupGeometry, material(color, { roughness: .51 }));
    cup.position.set(x, 1.54, z);
    world.add(cup);
  }
  box(-7.62, 1.52, -5.34, .59, .083, .4, mat.straw, .25);

  // The alcove's hanging scroll carries a dry-brush ink circle on fibrous paper.
  let alcovePaper;
  function paintAlcoveScroll(ink) {
    ink.fillStyle = '#87715b';
    ink.fillRect(0, 0, 512, 768);
    ink.fillStyle = '#e9d8b4';
    ink.fillRect(30, 74, 452, 620);
    if (alcovePaper) ink.drawImage(alcovePaper, 132, 0, 495, 505, 30, 74, 452, 620);
    for (let stroke = 0; stroke < 72; stroke++) {
      const offset = (stroke - 36) * .58;
      const end = 5.82 + Math.sin(stroke * 30.42) * .19 - Math.abs(offset) * .009;
      ink.strokeStyle = stroke % 3 ? '#29201b4c' : '#51423649';
      ink.lineWidth = .8 + Math.abs(Math.sin(stroke * 18.35)) * 2.2;
      ink.beginPath();
      for (let angle = .32 + stroke / 220; angle <= end; angle += .031) {
        const pressure = .52 + .48 * Math.sin((angle - .20) * .56);
        const distance = offset * pressure + Math.sin(angle * 11 + stroke) * 1.1;
        const x = 252 + Math.cos(angle) * (144 + distance) + Math.sin(angle * 2) * 8;
        const y = 346 + Math.sin(angle) * (151 + distance) + Math.cos(angle * 2) * 7;
        if (angle < .36 + stroke / 220) ink.moveTo(x, y); else ink.lineTo(x, y);
      }
      ink.stroke();
    }
    ink.fillStyle = '#9f4536';
    ink.fillRect(365, 568, 39, 43);
    ink.strokeStyle = '#e9d8b4';
    ink.lineWidth = 2;
    ink.strokeRect(370, 573, 29, 33);
    ink.fillRect(375, 579, 19, 2);
    ink.fillRect(383, 579, 2, 22);
    ink.fillRect(375, 598, 19, 2);
  }
  const scrollTexture = surfaceTexture(512, 768, paintAlcoveScroll);
  const scrollMaterial = new THREE.MeshStandardMaterial({ map: scrollTexture, roughness: 1 }); resources.add(scrollMaterial);
  const inkPoint = (horizontal, y, depth = 0) => [-9.52 + depth, y, -3.35 - horizontal];
  const scroll = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 3.65), scrollMaterial);
  resources.add(scroll.geometry);
  scroll.position.set(...inkPoint(0, 3.7));
  scroll.rotation.y = Math.PI / 2;
  scene.add(scroll);
  for (const y of [1.86, 5.55]) {
    between(inkPoint(-1.22, y, .09), inkPoint(1.22, y, .09), .066, mat.woodDark);
    for (const side of [-1, 1]) between(inkPoint(side * 1.14, y, .09), inkPoint(side * 1.29, y, .09), .085, mat.gold);
  }
  between(inkPoint(-1.05, 5.53, .05), inkPoint(0, 6.02, .05), .013, mat.woodDark);
  between(inkPoint(0, 6.02, .05), inkPoint(1.05, 5.53, .05), .013, mat.woodDark);
  box(0, 1.19, -6.37, 5.46, .34, 1.67, mat.woodDark);
  box(0, 1.43, -6.35, 5.6, .14, 1.72, mat.woodLight);
  box(...inkPoint(0, 1.19, .48), .98, .34, 2.55, mat.woodDark);
  box(...inkPoint(0, 1.43, .48), 1.08, .14, 2.65, mat.woodLight);
  box(...inkPoint(.24, 1.52, .48), .62, .032, 1.15, mat.paper, -.14);
  box(...inkPoint(-.65, 1.54, .46), .32, .11, .31, mat.woodDark, .08);
  between(inkPoint(-.49, 1.555, .82), inkPoint(.05, 1.555, .43), .027, mat.woodDark);
  between(inkPoint(.05, 1.555, .43), inkPoint(.16, 1.545, .34), .038, mat.gold);
  const vaseProfile = [[.12, 0], [.22, .07], [.26, .29], [.22, .51], [.115, .66], [.13, .7]];
  const vaseGeometry = new THREE.LatheGeometry(vaseProfile.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  resources.add(vaseGeometry);
  const vase = new THREE.Mesh(vaseGeometry, material('#47716b', { roughness: .39 }));
  vase.position.set(1.58, 1.50, -6.22); world.add(vase);
  between([1.58, 2.06, -6.22], [1.44, 2.79, -6.19], .018, mat.woodDark);
  between([1.54, 2.31, -6.21], [1.89, 2.64, -6.31], .013, mat.woodDark);
  foliage(1.44, 2.79, -6.19, .23, sakuraColors, 12, .75);
  foliage(1.89, 2.64, -6.31, .18, sakuraColors, 8, .75);

  // Original project covers are UI illustrations, not screenshots of client data.
  await document.fonts.ready;
  function projectCover(index) {
    const paper = document.createElement('canvas'); paper.width = 512; paper.height = 768;
    const pen = paper.getContext('2d'); pen.fillStyle = '#e9dfc5'; pen.fillRect(0, 0, 512, 768);
    for (let i = 0; i < 1800; i++) { pen.fillStyle = i % 2 ? '#725d3d08' : '#fff6d80d'; pen.fillRect(rng() * 512, rng() * 768, rng() * 2 + .4, rng() * 4 + .5); }
    pen.fillStyle = '#a54b37'; pen.fillRect(59, 49, 35, 5); pen.font = '500 21px "Zen Kaku Gothic New"'; pen.fillText('制作 / 0' + (index + 1), 59, 94);
    pen.fillStyle = '#2f4035'; pen.font = '500 65px "Zen Old Mincho"';
    const names = [['Nippon', 'Hasha.'], ['CG.dev', ''], ['Bone', 'Appetite.']][index];
    names.forEach((name, line) => { if (name) pen.fillText(name, 59, 188 + line * 76); });
    pen.font = '400 23px "Zen Kaku Gothic New"';
    const subtitle = ['Every response matters.', 'Make room for the work.', 'A place for your plus-one.'][index]; pen.fillText(subtitle, 59, 315);
    pen.strokeStyle = '#33453b'; pen.lineWidth = 7; pen.lineCap = 'round'; pen.lineJoin = 'round';
    if (index === 0) {
      [[136, 447, 28], [256, 426, 38], [378, 457, 26]].forEach(([x,y,r]) => { pen.beginPath(); pen.ellipse(x, y, r, r * .91, -.15, .2, Math.PI * 1.93); pen.stroke(); });
      pen.lineWidth = 3; pen.beginPath(); pen.moveTo(136, 510); pen.quadraticCurveTo(250, 553, 378, 520); pen.stroke();
    } else if (index === 1) {
      pen.lineWidth = 4; [[113, 405], [154, 429], [195, 453]].forEach(([x,y],i) => { pen.strokeRect(x, y, 193, 121); pen.beginPath(); pen.moveTo(x + 25, y + 35); pen.lineTo(x + 145, y + 35); pen.moveTo(x + 25, y + 60); pen.lineTo(x + 110, y + 60); pen.stroke(); });
    } else {
      pen.lineWidth = 5; pen.beginPath(); pen.moveTo(106, 533); pen.bezierCurveTo(190, 400, 260, 568, 389, 425); pen.stroke();
      pen.fillStyle = '#33453b'; [[115, 513, 9], [225, 490, 8], [374, 439, 13]].forEach(([x,y,r]) => { pen.beginPath(); pen.arc(x, y, r, 0, Math.PI * 2); pen.fill(); });
      pen.strokeStyle = '#a54b37'; pen.lineWidth = 4; pen.beginPath(); pen.ellipse(374, 439, 26, 29, .1, 0, Math.PI * 2); pen.stroke();
    }
    pen.strokeStyle = '#8d795746'; pen.lineWidth = 1; pen.beginPath(); pen.moveTo(59, 636); pen.lineTo(451, 636); pen.stroke();
    pen.fillStyle = '#5d654e'; pen.font = '400 19px "Zen Kaku Gothic New"'; pen.fillText(['SURVEY / FULL STACK', 'DOCUMENTS / WEB APP', 'DISCOVERY / MAPS'][index], 59, 675);
    pen.fillStyle = '#a54b37'; pen.fillRect(405, 698, 35, 35); pen.strokeStyle = '#e9dfc5'; pen.lineWidth = 2; pen.strokeRect(412, 705, 21, 21);
    const texture = new THREE.CanvasTexture(paper); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; resources.add(texture);
    const coverMaterial = new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }); resources.add(coverMaterial); return coverMaterial;
  }
  for (let i = 0; i < 3; i++) {
    const x = 4.2 + i * 2.25;
    box(x, 3.7, -6.78, 1.98, 3.12, .035, mat.jadeDeep);
    const coverGeometry = new THREE.PlaneGeometry(1.73, 2.7); resources.add(coverGeometry);
    const cover = new THREE.Mesh(coverGeometry, projectCover(i)); cover.position.set(x, 3.7, -6.73); scene.add(cover);
    for (const y of [2.14, 5.26]) {
      between([x - 1.04, y, -6.7], [x + 1.04, y, -6.7], .075, mat.woodDark);
      for (const side of [-1,1]) between([x + side * 1.01, y, -6.7], [x + side * 1.15, y, -6.7], .095, mat.gold);
    }
    between([x - .75, 5.27, -6.76], [x, 5.72, -6.76], .012, mat.woodDark);
    between([x, 5.72, -6.76], [x + .75, 5.27, -6.76], .012, mat.woodDark);
  }
  box(6.45, 1.25, -5.85, 7.2, .4, 1.25, mat.woodDark); box(6.45, 1.51, -5.85, 7.5, .13, 1.42, mat.woodLight);

  // A miniature flowering cherry carries the garden into the practice hall.

  bonsai(-8.65, 1.05, 3.9, .62);

  // Low writing desk, paper, inkstone, and a warm lantern form Contact.
  const deskOutline = new THREE.Shape();
  const corner = .13, width = 2, length = 1.05;
  deskOutline.moveTo(-width + corner, -length);
  deskOutline.lineTo(width - corner, -length);
  deskOutline.quadraticCurveTo(width, -length, width, -length + corner);
  deskOutline.lineTo(width, length - corner);
  deskOutline.quadraticCurveTo(width, length, width - corner, length);
  deskOutline.lineTo(-width + corner, length);
  deskOutline.quadraticCurveTo(-width, length, -width, length - corner);
  deskOutline.lineTo(-width, -length + corner);
  deskOutline.quadraticCurveTo(-width, -length, -width + corner, -length);
  const deskGeometry = new THREE.ExtrudeGeometry(deskOutline, { depth: .12, bevelThickness: .025, bevelSize: .03, bevelSegments: 2, curveSegments: 4 });
  resources.add(deskGeometry);
  const desk = new THREE.Mesh(deskGeometry, mat.woodLight);
  desk.rotation.x = -Math.PI / 2;
  desk.position.set(4.8, 1.48, writingDeskZ);
  desk.receiveShadow = true;
  world.add(desk);
  for (const dx of [-1.6, 1.6]) for (const dz of [-.75, .75]) {
    between([4.8 + dx * 1.05, 1.02, writingDeskZ + dz * 1.08], [4.8 + dx, 1.53, writingDeskZ + dz], .078, mat.woodDark);
  }
  for (const side of [-1, 1]) box(4.8, 1.40, writingDeskZ + side * .77, 3.25, .11, .105, mat.wood);
  box(4.5, 1.67, writingDeskZ, 1.6, .035, .95, mat.paper, -.12);
  box(5.75, 1.7, writingDeskZ + .05, .4, .12, .6, mat.woodDark, .15);
  box(4.35, 1.72, writingDeskZ, .07, .05, 1.05, mat.woodDark, .45);
  box(4.8, 1.11, writingDeskZ + 2.02, 1.7, .14, 1.15, mat.jadeDeep);
  box(4.8, 1.19, writingDeskZ + 2.02, 1.55, .08, 1.02, mat.straw);
  box(6.16, 1.92, writingDeskZ - .53, .58, .52, .58, mat.lamp);
  box(6.16, 2.23, writingDeskZ - .53, .72, .12, .72, mat.woodDark);
  box(6.16, 1.63, writingDeskZ - .53, .72, .12, .72, mat.woodDark);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(6.16 + sx * .27, 1.92, writingDeskZ - .53 + sz * .27, .055, .61, .055, mat.woodDark);

  // Ceiling-anchored chochin lights have physical pull cords, not a floating UI lamp.
  const pendants = [];
  const pendantBodies = new THREE.Group(); world.add(pendantBodies);
  const pendantGeometry = new THREE.LatheGeometry([new THREE.Vector2(.2, 0), new THREE.Vector2(.28, .06), new THREE.Vector2(.36, .23), new THREE.Vector2(.38, .4), new THREE.Vector2(.34, .57), new THREE.Vector2(.24, .68)], 16); resources.add(pendantGeometry);
  const cordGeometry = new THREE.CylinderGeometry(.013, .013, 1, 7); resources.add(cordGeometry);
  const knobGeometry = new THREE.SphereGeometry(.075, 10, 6); resources.add(knobGeometry);
  const capGeometry = new THREE.CylinderGeometry(.24, .24, .06, 16); resources.add(capGeometry);
  const ribGeometries = [.29, .35, .38, .36, .3].map(radius => { const geometry = new THREE.TorusGeometry(radius, .012, 4, 20); resources.add(geometry); return geometry; });
  for (const [x, z] of [[-6.8, -4.8], [6.45, -4.8], [-5.7, -1.55], [4.8, writingDeskZ]]) {
    const center = new THREE.Vector3(x, 5.49, z);
    const body = new THREE.Mesh(pendantGeometry, mat.lamp); body.position.set(x, 5.15, z); pendantBodies.add(body); lanternMeshes.push(body); lanternCenters.push(center);
    for (const y of [5.15, 5.85]) { const cap = new THREE.Mesh(capGeometry, mat.woodDark); cap.position.set(x, y, z); pendantBodies.add(cap); }
    ribGeometries.forEach((geometry, i) => { const rib = new THREE.Mesh(geometry, mat.wood); rib.rotation.x = Math.PI / 2; rib.position.set(x, 5.24 + i * .12, z); pendantBodies.add(rib); });
    const suspension = new THREE.Mesh(cordGeometry, mat.woodDark); suspension.position.set(x, 6.2, z); suspension.scale.y = .72; pendantBodies.add(suspension);
    const cord = new THREE.Mesh(cordGeometry, mat.woodDark); pendantBodies.add(cord);
    const knob = new THREE.Mesh(knobGeometry, mat.gold); pendantBodies.add(knob);
    pendants.push({ x, z, cord, knob, center });
  }
  function applyLampPull() {
    pendants.forEach((pendant, index) => {
      const amount = index === selectedCeiling ? lampPull : 0;
      const bottom = 4.53 - amount * .42, length = 5.14 - bottom;
      pendant.cord.position.set(pendant.x, bottom + length / 2, pendant.z); pendant.cord.scale.y = length;
      pendant.knob.position.set(pendant.x, bottom, pendant.z);
    });
  }
  applyLampPull();
  const story = createDojoStoryObjects({ scene, resources, mat });
  const shiba = createDojoShiba({ world, resources });
  let stillReaction;

  finishBatches();
  renderer.shadowMap.needsUpdate = true;

  // Exterior petals tumble in their own real depth; no repeated DOM confetti.
  const petalGeometry = new THREE.BufferGeometry();
  petalGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-.07, -.1, 0, .065, -.08, 0, .085, .04, 0, .025, .105, 0, -.065, .06, 0], 3));
  petalGeometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); petalGeometry.computeVertexNormals(); resources.add(petalGeometry);
  const petalMaterial = new THREE.MeshStandardMaterial({ color: '#e5afaa', roughness: .75, side: THREE.DoubleSide }); resources.add(petalMaterial);
  const petalCount = mobile() ? 52 : 112;
  const petals = new THREE.InstancedMesh(petalGeometry, petalMaterial, petalCount);
  petals.frustumCulled = false; scene.add(petals);
  const petalData = Array.from({ length: petalCount }, () => ({ x: (rng() - .5) * 47, y: 1 + rng() * 17, z: 7 + (rng() - .5) * 37, speed: .3 + rng() * .65, phase: rng() * Math.PI * 2, size: .65 + rng() * 1.15 }));

  // A mottled crimson moon hangs beyond the sakura and is occluded by the dojo roof.
  const moonSurface = surfaceTexture(512, 256, pen => {
    pen.fillStyle = '#cf493e'; pen.fillRect(0, 0, 512, 256);
    for (let crater = 0; crater < 410; crater++) {
      const x = rng() * 512, y = rng() * 256, radius = 2 + rng() * 23;
      const stain = pen.createRadialGradient(x, y, 0, x, y, radius);
      stain.addColorStop(0, crater % 3 ? '#692d393d' : '#ffb98a40');
      stain.addColorStop(1, '#cf493e00');
      pen.fillStyle = stain; pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let grain = 0; grain < 2400; grain++) {
      pen.fillStyle = grain % 2 ? '#ffd1a918' : '#592c3817';
      pen.fillRect(rng() * 512, rng() * 256, 1 + rng() * 2, 1 + rng() * 2);
    }
  });
  const moonGeometry = new THREE.SphereGeometry(7.8, 32, 20); resources.add(moonGeometry);
  const moonMaterial = new THREE.MeshBasicMaterial({ map: moonSurface, transparent: true, opacity: 1, toneMapped: false, fog: false }); resources.add(moonMaterial);
  const moon = new THREE.Mesh(moonGeometry, moonMaterial); moon.position.copy(moonlight.position); scene.add(moon);
  const haloCanvas = document.createElement('canvas'); haloCanvas.width = haloCanvas.height = 128;
  const haloPen = haloCanvas.getContext('2d');
  const haloGradient = haloPen.createRadialGradient(64, 64, 10, 64, 64, 64);
  haloGradient.addColorStop(0, '#e85e5370'); haloGradient.addColorStop(.35, '#d84e3f2b'); haloGradient.addColorStop(1, '#d84e3f00');
  haloPen.fillStyle = haloGradient; haloPen.fillRect(0, 0, 128, 128);
  const haloTexture = new THREE.CanvasTexture(haloCanvas); resources.add(haloTexture);
  const haloMaterial = new THREE.SpriteMaterial({ map: haloTexture, color: '#f6b0a0', transparent: true, opacity: 0, depthWrite: false, fog: false }); resources.add(haloMaterial);
  const moonHalo = new THREE.Sprite(haloMaterial); moonHalo.position.copy(moon.position); moonHalo.scale.set(52, 52, 1); scene.add(moonHalo);
  let starSeed = 12931;
  const starRandom = () => { starSeed = (starSeed * 1664525 + 1013904223) >>> 0; return starSeed / 4294967296; };
  const starPositions = [];
  const starCount = mobile() ? 430 : 720, starColors = [];
  for (let i = 0; i < starCount; i++) {
    starPositions.push((starRandom() - .5) * 270, 14 + starRandom() * 92, -30 - starRandom() * 115);
    const brightness = .38 + Math.pow(starRandom(), .65) * .62;
    starColors.push(brightness * (.9 + starRandom() * .1), brightness * (.94 + starRandom() * .06), brightness);
  }
  const starGeometry = new THREE.BufferGeometry(); starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3)); resources.add(starGeometry);
  starGeometry.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
  const starMaterial = new THREE.PointsMaterial({ color: '#e8eff4', size: .21, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false }); resources.add(starMaterial);
  const stars = new THREE.Points(starGeometry, starMaterial); scene.add(stars);

  const highSkyDay = new THREE.Color('#eadcc2');
  const highSkyNight = new THREE.Color('#37222d');
  const highSky = new THREE.Color();
  const dayColors = {
    sky: new THREE.Color('#e0d6cd'), hemisphere: new THREE.Color('#f6f1dc'), ground: new THREE.Color('#536754'),
    sun: new THREE.Color('#fff0cd'), water: new THREE.Color('#456f67'),
  };
  const nightColors = {
    sky: new THREE.Color('#201b2a'), hemisphere: new THREE.Color('#b6a8cc'), ground: new THREE.Color('#343047'),
    sun: new THREE.Color('#abc6ed'), water: new THREE.Color('#263f52'),
  };
  mat.paper.emissive.set('#d59a60');
  mat.water.emissive.set('#759cbd');
  function applyEnvironment() {
    const mix = themeMix;
    const height = camera.position.y;
    const aboveCourtyard = THREE.MathUtils.smoothstep(height, 7, 23);
    highSky.lerpColors(highSkyDay, highSkyNight, mix);
    scene.background.lerpColors(dayColors.sky, nightColors.sky, mix).lerp(highSky, aboveCourtyard);
    scene.fog.color.copy(scene.background);
    scene.fog.near = THREE.MathUtils.lerp(48, 42, mix); scene.fog.far = THREE.MathUtils.lerp(155, 145, mix);
    hemisphere.color.lerpColors(dayColors.hemisphere, nightColors.hemisphere, mix);
    hemisphere.groundColor.lerpColors(dayColors.ground, nightColors.ground, mix);
    hemisphere.intensity = THREE.MathUtils.lerp(2.5, .44, mix);
    sun.color.lerpColors(dayColors.sun, nightColors.sun, mix); sun.intensity = THREE.MathUtils.lerp(3.4, .62, mix);
    moonlight.intensity = .38 * mix;
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 1.03, mix);
    environment.setTheme(mix);
    mat.lamp.emissiveIntensity = THREE.MathUtils.lerp(.75, 2.5, mix);
    mat.paper.emissiveIntensity = mix * .055;
    mat.water.color.lerpColors(dayColors.water, nightColors.water, mix);
    mat.water.emissiveIntensity = mix * .045;
    mat.water.roughness = THREE.MathUtils.lerp(.38, .24, mix); mat.water.metalness = THREE.MathUtils.lerp(.18, .35, mix);
    interiorLight.intensity = THREE.MathUtils.lerp(38, 44, mix) + (paused ? 0 : Math.sin(ambientTime * 1.5) * .55);
    lamps.forEach((lamp, index) => {
      lamp.intensity = THREE.MathUtils.lerp(3.15, 27, mix) + (paused ? 0 : Math.sin(ambientTime * 1.7 + index) * .08);
      lamp.distance = THREE.MathUtils.lerp(6, 10, mix);
    });
    warmLights.forEach((light, index) => { light.intensity = light.userData.nightPower * mix * (paused ? 1 : 1 + Math.sin(ambientTime * 1.7 + index) * .012); });
    moon.visible = moonHalo.visible = true;
    stars.visible = mix > .001;
    moonMaterial.opacity = THREE.MathUtils.lerp(.74, 1, mix);
    haloMaterial.opacity = THREE.MathUtils.lerp(.22, .72, mix); starMaterial.opacity = mix * .8;
  }
  function setTheme(mode, { instant = false } = {}) {
    if (disposed || contextLost) return;
    themeMode = mode === 'night' ? 'night' : 'day';
    const target = themeMode === 'night' ? 1 : 0;
    if (instant || paused || Math.abs(themeMix - target) < .001) {
      themeMix = target; themeTransition = null; applyEnvironment();
    } else themeTransition = { from: themeMix, target, start: performance.now(), duration: 1100 };
    dirty = true;
  }

  const anchors = {
    about: new THREE.Vector3(0, 4.48, -6.86),
    work: new THREE.Vector3(6.45, 4.58, -6.4),
    practice: new THREE.Vector3(-6.08, 2.16, 3.5),
    contact: new THREE.Vector3(4.8, 2.4, writingDeskZ + .16),
    ink: new THREE.Vector3(-9.35, 4.01, -3.35),
  };
  const locationBounds = {
    about: new THREE.Box3(new THREE.Vector3(-1.44, 1.5, -7.18), new THREE.Vector3(1.44, 4.76, -6.97)),
    work: new THREE.Box3(new THREE.Vector3(2.95, 2.02, -6.84), new THREE.Vector3(9.77, 5.44, -6.65)),
    practice: new THREE.Box3(new THREE.Vector3(-7.87, .99, 2.25), new THREE.Vector3(-4.44, 2.78, 4.62)),
    contact: new THREE.Box3(new THREE.Vector3(2.77, 1.45, writingDeskZ - 1.12), new THREE.Vector3(6.86, 2.32, writingDeskZ + 1.18)),
    ink: new THREE.Box3(new THREE.Vector3(-9.57, 1.37, -4.68), new THREE.Vector3(-8.49, 5.59, -2.02)),
  };
  const entranceBounds = new THREE.Box3(new THREE.Vector3(-3.35, .72, 7.02), new THREE.Vector3(3.35, 6.05, 7.55));
  const poseData = {
    sky: { p: arrivalCameraPosition, t: titlePosition, f: 46 },
    gate: { p: [0, 5.4, 34], t: [0, 7.6, 0], f: 47 },
    pond: { p: [-16.7, 8.5, 23.6], t: [-11.8, .1, 12.6], f: 48 },
    hub: { p: [0, 3.38, 3.35], t: [0, 3.35, -5.8], f: 76 },
    about: { p: [0, 3.3, 2.5], t: [0, 3.35, -6.25], f: 60 },
    work: { p: [-1.3, 3.45, 2], t: [6.5, 3.4, -6], f: 58 },
    practice: { p: [.55, 3.2, 1.9], t: [-6.08, 2.08, 3.42], f: 54 },
    contact: { p: [-.85, 3.45, 5.0], t: [4.8, 2.03, writingDeskZ], f: 56 },
    ink: { p: [-1.05, 3.4, -.4], t: [-9.48, 3.2, -3.35], f: 56 },
  };
  const insideNames = new Set(['hub', ...Object.keys(anchors)]);
  const screenOffset = new THREE.Vector2();
  function stationOffset(name) {
    if (name === 'sky') return new THREE.Vector2(0, arrivalScreenOffset);
    if (!anchors[name]) return new THREE.Vector2();
    if (canvas.clientWidth <= 690) return new THREE.Vector2(0, .25);
    return new THREE.Vector2(name === 'work' || name === 'contact' ? -.235 : .235, 0);
  }
  function pose(name) {
    const data = poseData[name === 'front' ? 'gate' : name] || poseData.hub;
    const result = { p: new THREE.Vector3(...data.p), t: new THREE.Vector3(...data.t), f: data.f };
    if (name === 'sky') {
      result.f = arrivalFov(canvas.clientHeight || innerHeight, canvas.clientWidth || innerWidth);
    } else if (mobile()) {
      if (name === 'gate' || name === 'front') { result.p.set(0, 6, Math.max(49, 29 / camera.aspect)); result.t.set(0, 10, 0); result.f = 55; }
      else if (name === 'pond') { result.p.set(-15, 10.7, 26.7); result.f = 62; }
      else if (name === 'hub') {
        result.p.set(0, 3.55, 6.45);
        result.f = clamp(THREE.MathUtils.radToDeg(2 * Math.atan(.71 / camera.aspect)), 110, 121);
      }
      else if (insideNames.has(name)) result.f = 67;
    }
    return result;
  }
  function projection() {
    const width = Math.max(1, canvas.clientWidth || innerWidth), height = Math.max(1, canvas.clientHeight || innerHeight);
    camera.aspect = width / height;
    if (screenOffset.lengthSq()) camera.setViewOffset(width, height, width * screenOffset.x, height * screenOffset.y, width, height);
    else { camera.clearViewOffset(); camera.updateProjectionMatrix(); }
  }
  function setPose(name, { preserveLook = false } = {}) {
    projection();
    const value = pose(name);
    if (preserveLook) gaze.sub(camera.position).add(value.p);
    else { gaze.copy(value.t); viewTurned = false; }
    camera.position.copy(value.p);
    screenOffset.copy(stationOffset(name));
    camera.fov = value.f; camera.up.set(0, 1, 0); projection(); camera.lookAt(gaze);
    dirty = true;
    lanternProjectionDirty = true;
  }
  function lookAround(yawDelta, pitchDelta) {
    if (disposed || contextLost || travel || !insideNames.has(destination)) return false;
    viewDirection.subVectors(gaze, camera.position).normalize();
    const yaw = Math.atan2(viewDirection.x, -viewDirection.z) + yawDelta;
    const limit = Math.PI * .423;
    const pitch = clamp(Math.asin(clamp(viewDirection.y, -1, 1)) + pitchDelta, -limit, limit);
    gaze.copy(camera.position).addScaledVector(viewDirection.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), 10);
    camera.lookAt(gaze);
    viewTurned = true;
    dirty = true;
    return true;
  }
  function centerView() {
    if (!disposed && !contextLost && !travel && insideNames.has(destination)) setPose(destination);
  }
  function resize() {
    if (disposed) return;
    renderer.setSize(Math.max(1, canvas.clientWidth || innerWidth), Math.max(1, canvas.clientHeight || innerHeight), false);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    if (!travel) setPose(destination, { preserveLook: viewTurned });
    else {
      projection();
      const end = pose(travel.name);
      travel.endpoint.copy(end.p);
      travel.curve.updateArcLengths();
      travel.toGaze.copy(end.t);
      travel.toFov = end.f;
      travel.toOffset.copy(stationOffset(travel.name));
      travel.toRotation?.setFromRotationMatrix(viewMatrix.lookAt(end.p, end.t, up));
    }
    renderer.shadowMap.needsUpdate = true;
  }
  function travelTo(requestedName, { duration = 1750, instant = false } = {}) {
    const name = requestedName === 'front' ? 'gate' : requestedName;
    if (disposed || contextLost) return Promise.resolve({ name, cancelled: true });
    if (!poseData[name]) return Promise.resolve({ name: destination, cancelled: false });
    const useRotation = viewTurned || Boolean(travel?.fromRotation);
    const arrival = name === 'gate' && (destination === 'sky' || Boolean(travel?.arrival));
    if (travel) { travel.resolve({ name: travel.name, cancelled: true }); travel = null; }
    destination = name;
    dirty = true;
    story.setStation(name, { instant: instant || paused || duration <= 0 });
    doorTarget = insideNames.has(name) ? 1 : 0;
    if (instant || paused || duration <= 0) { setPose(name); doorAmount = doorTarget; doors[0].position.x = -1.72 - doorAmount * 3.47; doors[1].position.x = 1.72 + doorAmount * 3.47; return Promise.resolve({ name, cancelled: false }); }
    const end = pose(name), start = camera.position.clone();
    const departing = !insideNames.has(name) && start.z < 9;
    const entering = insideNames.has(name) && start.z > 8.3;
    let curve;
    if (arrival) {
      curve = new THREE.CatmullRomCurve3([
        start,
        new THREE.Vector3(-6.8, 21, 39),
        new THREE.Vector3(-10.5, 14, Math.max(40, end.p.z)),
        new THREE.Vector3(-5.2, 8.2, Math.max(38, end.p.z + 3)),
        end.p,
      ]);
    } else if (departing) {
      curve = new THREE.CatmullRomCurve3([start, new THREE.Vector3(0, 3.55, 7.2), new THREE.Vector3(0, 3.65, 11), end.p]);
    } else if (entering) {
      curve = new THREE.CatmullRomCurve3([start, new THREE.Vector3(0, 3.65, 11), new THREE.Vector3(0, 3.55, 7.2), end.p]);
    } else {
      const delta = end.p.clone().sub(start);
      curve = new THREE.CubicBezierCurve3(start, start.clone().addScaledVector(delta, .34), end.p.clone().addScaledVector(delta, -.3), end.p);
    }
    const fromRotation = useRotation ? camera.quaternion.clone() : null;
    const toRotation = useRotation ? new THREE.Quaternion().setFromRotationMatrix(viewMatrix.lookAt(end.p, end.t, up)) : null;
    viewTurned = false;
    // Start the approach clock after the first full frame has been drawn.
    const startTime = arrival ? null : performance.now();
    return new Promise(resolve => {
      travel = { name, start: startTime, duration: Math.max(1, duration), curve, arrival, departing, entering, endpoint: end.p, fromGaze: gaze.clone(), toGaze: end.t, fromRotation, toRotation, fromFov: camera.fov, toFov: end.f, fromOffset: screenOffset.clone(), toOffset: stationOffset(name), fromDoor: doorAmount, resolve };
    });
  }
  function setMotion(value) {
    paused = !!value;
    dirty = true;
    if (paused && themeTransition) {
      themeMix = themeTransition.target; themeTransition = null;
    }
    applyEnvironment();
    if (paused && travel) {
      const active = travel; travel = null; setPose(active.name); doorAmount = doorTarget; active.resolve({ name: active.name, cancelled: false });
    }
    if (paused) doorAmount = doorTarget;
    if (paused) { story.setStation(destination, { instant: true }); lampPull = lampPullTarget; applyLampPull(); }
  }
  const projected = new THREE.Vector3();
  function getRoomLabels() {
    if (destination !== 'hub' || travel || disposed || contextLost) return {};
    camera.updateMatrixWorld();
    return Object.fromEntries(Object.entries(anchors).map(([key, point]) => [key, projectClient(point)]));
  }
  const lanternRay = new THREE.Raycaster();
  const lanternPointer = new THREE.Vector2();
  function pointRayAt(clientX, clientY) {
    if (disposed || contextLost || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height || clientX < bounds.left || clientX > bounds.right || clientY < bounds.top || clientY > bounds.bottom) return false;
    lanternPointer.set((clientX - bounds.left) / bounds.width * 2 - 1, -(clientY - bounds.top) / bounds.height * 2 + 1);
    camera.updateMatrixWorld();
    lanternRay.setFromCamera(lanternPointer, camera);
    return true;
  }

  const locationHit = new THREE.Vector3();
  const shibaBounds = new THREE.Box3();
  const shibaPoint = new THREE.Vector3();

  function getShibaPoint() {
    camera.updateMatrixWorld();
    shibaPoint.copy(shiba.dog.position);
    shibaPoint.y += .76;
    return projectClient(shibaPoint);
  }

  function isShibaAt(clientX, clientY) {
    if (travel || !insideNames.has(destination) || !pointRayAt(clientX, clientY)) return false;
    const { x, y, z } = shiba.dog.position;
    const width = .38 + Math.abs(Math.sin(shiba.dog.rotation.y)) * .63;
    const depth = .38 + Math.abs(Math.cos(shiba.dog.rotation.y)) * .67;
    shibaBounds.min.set(x - width, y - .06, z - depth);
    shibaBounds.max.set(x + width, y + 1.52, z + depth);
    return Boolean(lanternRay.ray.intersectBox(shibaBounds, locationHit));
  }

  function greetShiba() {
    if (disposed || contextLost || travel || !insideNames.has(destination) || !getShibaPoint().visible) return false;
    clearTimeout(stillReaction);
    shiba.react(camera.position, paused);
    if (paused) stillReaction = setTimeout(() => {
      shiba.restAfterStillReaction();
      dirty = true;
    }, 1050);
    dirty = true;
    return true;
  }

  function getLocationAt(clientX, clientY) {
    if (travel || !['hub', 'gate'].includes(destination) || !pointRayAt(clientX, clientY)) return null;
    if (destination === 'gate') return lanternRay.ray.intersectBox(entranceBounds, locationHit) ? 'hub' : null;
    let nearest = Infinity, location = null;
    for (const [name, bounds] of Object.entries(locationBounds)) {
      if (!lanternRay.ray.intersectBox(bounds, locationHit)) continue;
      const distance = lanternRay.ray.origin.distanceToSquared(locationHit);
      if (distance < nearest) { nearest = distance; location = name; }
    }
    return location;
  }

  function ripplePond(clientX, clientY) {
    if (disposed || contextLost || travel || insideNames.has(destination)) return false;
    let point = pondCenter;
    if (Number.isFinite(clientX) && Number.isFinite(clientY)) {
      if (!pointRayAt(clientX, clientY)) return false;
      pond.waterbed.updateWorldMatrix(true, false);
      const hit = lanternRay.intersectObject(pond.waterbed, false)[0];
      if (!hit) return false;
      point = hit.point;
    }
    pond.ripple(point.x, point.z, ambientTime);
    dirty = true;
    return true;
  }
  function isLanternAt(clientX, clientY) {
    if (!pointRayAt(clientX, clientY)) return false;
    scene.updateMatrixWorld();
    const hit = lanternRay.intersectObjects(lanternMeshes, false)[0];
    if (!hit) return false;
    const obstruction = lanternRay.intersectObjects([world, ...doors], true).find(candidate => candidate.distance < hit.distance - .03 && candidate.object.material !== mat.lamp);
    return !obstruction;
  }
  function getLanternScreenPoints() {
    const bounds = canvas.getBoundingClientRect();
    return lanternCenters.map((center, index) => {
      projected.copy(center).project(camera);
      const x = bounds.left + (projected.x * .5 + .5) * bounds.width, y = bounds.top + (-projected.y * .5 + .5) * bounds.height;
      const inView = projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < .98 && Math.abs(projected.y) < .98;
      return { index, x, y, visible: inView && isLanternAt(x, y) };
    });
  }
  function projectClient(point) {
    const bounds = canvas.getBoundingClientRect(); projected.copy(point).project(camera);
    return { x: bounds.left + (projected.x * .5 + .5) * bounds.width, y: bounds.top + (-projected.y * .5 + .5) * bounds.height, visible: projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < .96 && Math.abs(projected.y) < .96 };
  }
  function getEntrancePoint() { camera.updateMatrixWorld(); return projectClient(new THREE.Vector3(0, 2.67, 7.6)); }
  function getPondPoint() {
    camera.updateMatrixWorld();
    return projectClient(destination === 'pond' ? new THREE.Vector3(-12, .4, 13) : new THREE.Vector3(-10.1, .69, 13.4));
  }
  function getLightControl(fits = () => true) {
    if (disposed || contextLost) return { kind: 'courtyard', x: 0, y: 0, visible: false };
    if (travel) return { kind: insideNames.has(destination) ? 'ceiling' : 'courtyard', x: 0, y: 0, visible: false };
    if (!insideNames.has(destination)) {
      if (lanternProjectionDirty || !lanternPointsCache.length) { lanternPointsCache = getLanternScreenPoints(); lanternProjectionDirty = false; }
      const points = lanternPointsCache.slice(0, 3).filter(point => point.visible && fits(point));
      const point = points.sort((a, b) => b.x - a.x)[0];
      return { kind: 'courtyard', x: point?.x || 0, y: point?.y || 0, visible: !!point, label: 'Press the garden lantern' };
    }
    const preferred = { about: 1, ink: 0, work: 1, practice: 2, contact: 3 }[destination] ?? 1;
    const choices = pendants.map(({ center }, index) => ({ index, ...projectClient(center) }));
    const usable = choices.filter(point => point.visible && fits(point));
    let choice = usable.find(point => point.index === preferred) || usable.sort((a, b) => b.x - a.x)[0];
    if (!choice) return { kind: 'ceiling', x: 0, y: 0, visible: false };
    if (lampPull < .001) selectedCeiling = choice.index;
    else choice = choices[selectedCeiling];
    return { kind: 'ceiling', x: choice.x, y: choice.y, visible: choice.visible, label: 'Pull the ceiling light cord', pull: Number(lampPull.toFixed(3)) };
  }
  function hitTestLampControl(clientX, clientY) {
    const control = getLightControl();
    if (control.visible && Math.hypot(clientX - control.x, clientY - control.y) <= 26) return control.kind;
    if (!insideNames.has(destination) && isLanternAt(clientX, clientY)) return 'courtyard';
    return null;
  }
  function setLampPull(amount) {
    lampPullTarget = clamp(Number(amount) || 0, 0, 1);
    if (lampPullTarget > 0 || paused) lampPull = lampPullTarget;
    applyLampPull(); dirty = true;
  }
  function getState() {
    if (!travel && lanternProjectionDirty && !disposed && !contextLost) {
      lanternPointsCache = getLanternScreenPoints(); lanternProjectionDirty = false;
    }
    return {
      ready: sceneReady, destination, moving: !!travel, paused, doorOpen: Number(doorAmount.toFixed(3)),
      theme: themeMode, themeMix: Number(themeMix.toFixed(3)), changingTheme: !!themeTransition,
      ...story.getState(), starCount, environment: environment.stats, pond: pond.getState(), shiba: { ...shiba.getState(), screen: getShibaPoint() },
      lightControl: !travel ? getLightControl() : { visible: false }, entrance: getEntrancePoint(),
      lighting: { sky: `#${scene.background.getHexString()}`, hemisphere: Number(hemisphere.intensity.toFixed(3)), moonlight: Number(moonlight.intensity.toFixed(3)), sun: Number(sun.intensity.toFixed(3)), lantern: Number(mat.lamp.emissiveIntensity.toFixed(3)), interior: Number(interiorLight.intensity.toFixed(3)) },
      lanterns: travel ? [] : lanternPointsCache,
      floatingTitle: { position: arrivalScene.title.position.toArray(), visible: arrivalScene.title.visible && projectClient(arrivalScene.title.position).visible },
      dragon: arrivalScene.getDragonPosition().toArray(),
      camera: camera.position.toArray().map(value => Number(value.toFixed(2))),
      target: gaze.toArray().map(value => Number(value.toFixed(2))),
      renderer: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frames: renderedFrames },
      webgl: !contextLost, disposed,
    };
  }
  function publishState(time, force = false) {
    if (force || time - lastSnapshot >= 500) {
      canvas.dataset.sceneState = JSON.stringify(getState());
      lastSnapshot = time;
    }
  }
  function render(time) {
    if (disposed || contextLost) return;
    const delta = Math.min(.05, (time - lastTime) / 1000); lastTime = time;
    let finishedThisFrame = false;
    let painting = 0;
    const preview = destination === 'sky' && !travel;
    if (Math.abs(lampPull - lampPullTarget) > .001) {
      lampPull = paused ? lampPullTarget : THREE.MathUtils.damp(lampPull, lampPullTarget, 14, delta);
      applyLampPull(); dirty = true;
    }
    if (paused && !travel && !themeTransition && !dirty) {
      publishState(time);
      frame = requestAnimationFrame(render);
      return;
    }
    if (!paused) ambientTime += delta;
    if (themeTransition) {
      const progress = clamp((time - themeTransition.start) / themeTransition.duration, 0, 1);
      themeMix = THREE.MathUtils.lerp(themeTransition.from, themeTransition.target, ease(progress));
      dirty = true;
      if (progress >= 1) { themeMix = themeTransition.target; themeTransition = null; }
    }
    if (travel) {
      const progress = travel.start === null ? 0 : clamp((time - travel.start) / travel.duration, 0, 1);
      const smooth = progress * progress * (3 - 2 * progress);
      travel.curve.getPointAt(smooth, camera.position);
      if (travel.arrival) {
        painting = 1 - THREE.MathUtils.smoothstep(progress, 0, .24);
        const lookDown = THREE.MathUtils.smoothstep(progress, .2, .78);
        gaze.lerpVectors(travel.fromGaze, travel.toGaze, lookDown);
        gaze.x += Math.sin(progress * Math.PI) * 2.1;
      } else if (travel.fromRotation && progress < 1) {
        viewRotation.slerpQuaternions(travel.fromRotation, travel.toRotation, smooth);
        gaze.copy(camera.position).addScaledVector(viewDirection.set(0, 0, -1).applyQuaternion(viewRotation), 10);
      } else {
        gaze.lerpVectors(travel.fromGaze, travel.toGaze, smooth);
        if (travel.entering) gaze.x *= Math.min(1, Math.max(0, (camera.position.z - 9) / 9));
      }
      if (travel.arrival) camera.up.set(Math.sin(progress * Math.PI) * -.033, 1, 0);
      camera.fov = THREE.MathUtils.lerp(travel.fromFov, travel.toFov, smooth) + (travel.arrival ? Math.sin(progress * Math.PI) * 5 : 0);
      screenOffset.lerpVectors(travel.fromOffset, travel.toOffset, smooth);
      projection();
      if (travel.departing) {
        const closing = clamp((camera.position.z - 9) / 11, 0, 1);
        doorAmount = THREE.MathUtils.lerp(travel.fromDoor, 0, ease(closing));
      } else {
        doorAmount = THREE.MathUtils.lerp(travel.fromDoor, doorTarget, ease(clamp(progress * 2.7, 0, 1)));
      }
      if (progress >= 1) { const finished = travel; travel = null; finishedThisFrame = true; lanternProjectionDirty = true; camera.up.set(0, 1, 0); finished.resolve({ name: finished.name, cancelled: false }); }
    } else if (Math.abs(doorAmount - doorTarget) > .001) doorAmount = THREE.MathUtils.damp(doorAmount, doorTarget, 5, delta);
    doors[0].position.x = -1.72 - doorAmount * 3.47; doors[1].position.x = 1.72 + doorAmount * 3.47;
    camera.lookAt(gaze);
    for (let i = 0; i < petalData.length; i++) {
      const petal = petalData[i];
      if (!paused) { petal.y -= delta * petal.speed; petal.x += delta * .13; if (petal.y < .25) { petal.y = 15 + rng() * 4; petal.x = (rng() - .5) * 47; } }
      dummy.position.set(petal.x + Math.sin(ambientTime * .5 + petal.phase) * .65, petal.y, petal.z + Math.cos(ambientTime * .35 + petal.phase) * .4);
      dummy.rotation.set(ambientTime * .6 + petal.phase, ambientTime * .3 + petal.phase, Math.sin(ambientTime + petal.phase)); dummy.scale.setScalar(petal.size); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    applyEnvironment();
    story.update(delta, paused);
    pond.update(ambientTime, themeMix, paused);
    shiba.update(ambientTime, delta, paused);
    try {
      renderer.setClearColor(0, 0);
      renderer.clear();
      if (!preview) {
        renderer.render(scene, camera);
        arrivalScene.drawPainting(painting);
      }
      if (preview || travel?.arrival || destination === 'gate') {
        // The courtyard already has a live HTML heading; let the dragon stand alone.
        arrivalScene.title.visible = destination === 'sky';
        arrivalScene.update(delta, paused);
        arrivalScene.drawForeground(camera);
      }
      if (travel?.start === null) travel.start = performance.now();
    } catch (error) {
      contextLost = true; sceneReady = false;
      if (travel) { travel.resolve({ name: travel.name, cancelled: true }); travel = null; }
      publishState(time, true); onFailure?.(error); return;
    }
    renderedFrames++;
    publishState(time, dirty || finishedThisFrame);
    dirty = false;
    frame = requestAnimationFrame(render);
  }

  const loader = new THREE.TextureLoader();
  function applyTexture(path, apply) {
    return loader.loadAsync(new URL(path, import.meta.url).href).then(texture => {
      if (disposed || contextLost) texture.dispose();
      else { apply(texture); dirty = true; }
    }).catch(() => {});
  }
  const washiReady = applyTexture('./aged-washi.jpg', texture => {
    alcovePaper = texture.image;
    paintAlcoveScroll(scrollTexture.image.getContext('2d'));
    scrollTexture.needsUpdate = true;
    texture.dispose();
  });
  const portraitReady = applyTexture('../taro.webp', texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    resources.add(texture);
    story.setPortrait(texture);
  });
  // The existing painted shoji artwork is displayed on the physical lower panels.
  const shojiReady = applyTexture('./shoji-doors.webp', texture => {
    resources.add(texture);
    for (let i = 0; i < 2; i++) {
      const crop = texture.clone(); crop.colorSpace = THREE.SRGBColorSpace; crop.repeat.set(.5, .31); crop.offset.set(i * .5, 0); crop.needsUpdate = true; resources.add(crop);
      const painted = new THREE.MeshStandardMaterial({ map: crop, roughness: .9 }); resources.add(painted);
      const panelGeometry = new THREE.PlaneGeometry(3.05, 1.15); resources.add(panelGeometry);
      const panel = new THREE.Mesh(panelGeometry, painted); panel.position.set(0, 1.8, .17); doors[i].add(panel);
    }
  });
  const assetsReady = Promise.allSettled([environment.ready, washiReady, portraitReady, shojiReady]).then(() => {
    if (!disposed && !contextLost) dirty = true;
  });

  const onContextLost = event => {
    event.preventDefault();
    if (disposed || contextLost) return;
    contextLost = true; sceneReady = false; cancelAnimationFrame(frame);
    if (travel) { travel.resolve({ name: travel.name, cancelled: true }); travel = null; }
    publishState(performance.now(), true);
    onFailure?.(new Error('The 3D context was interrupted.'));
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  function dispose() {
    disposed = true; cancelAnimationFrame(frame);
    clearTimeout(stillReaction);
    if (travel) { travel.resolve({ name: travel.name, cancelled: true }); travel = null; }
    canvas.removeEventListener('webglcontextlost', onContextLost);
    environment.dispose?.(); resources.forEach(resource => resource.dispose?.()); arrivalScene.dispose();
  }
  arrivalScene.stopPreview();
  renderer.autoClear = false;
  setPose('sky'); resize(); applyEnvironment();
  sceneReady = true;
  frame = requestAnimationFrame(render);
  const api = {
    assetsReady,
    travelTo, setMotion, setTheme, resize, dispose, lookAround, centerView, ripplePond, isShibaAt, greetShiba, getLocationAt, getRoomLabels, getPondPoint, getLanternScreenPoints, isLanternAt, getLightControl, getEntrancePoint, hitTestLampControl, setLampPull, getState,
  };
  return api;
}
