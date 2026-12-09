import * as THREE from './vendor/three.module.js';

const restYaw = -.26;
const up = new THREE.Vector3(0, 1, 0);

function curvedBeam(width, height, depth, lift) {
  const shape = new THREE.Shape();
  const segments = 20;
  const edge = index => (index / segments - .5) * width;
  const rise = x => lift * Math.pow(Math.abs(x / (width * .5)), 2.5);

  shape.moveTo(edge(0), rise(edge(0)));
  for (let index = 1; index <= segments; index++) {
    const x = edge(index);
    shape.lineTo(x, rise(x));
  }
  for (let index = segments; index >= 0; index--) {
    const x = edge(index);
    shape.lineTo(x * .975, rise(x) - height);
  }
  shape.closePath();

  const beam = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: .022, bevelThickness: .018, bevelSegments: 1,
  });
  beam.translate(0, 0, -depth / 2);
  return beam;
}

function makeShadow() {
  const size = 40;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const falloff = Math.hypot(x + .5 - size / 2, y + .5 - size / 2) / (size / 2);
      pixels.set([255, 255, 255, Math.round(165 * Math.max(0, 1 - falloff) ** 2)], (y * size + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function buildGate(own) {
  const gate = new THREE.Group();
  const vermilion = own(new THREE.MeshStandardMaterial({ color: '#933c2f', roughness: .85 }));
  const trim = own(new THREE.MeshStandardMaterial({ color: '#6d2c24', roughness: .9 }));
  const charcoal = own(new THREE.MeshStandardMaterial({ color: '#332622', roughness: .84 }));
  const stone = own(new THREE.MeshStandardMaterial({ color: '#655954', roughness: 1 }));
  const plaque = own(new THREE.MeshStandardMaterial({ color: '#ac805b', roughness: .92 }));

  function add(geometry, material, x, y, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    gate.add(mesh);
    return mesh;
  }

  function box(width, height, depth, material, x, y, z = 0) {
    return add(own(new THREE.BoxGeometry(width, height, depth)), material, x, y, z);
  }

  function pillar(from, to, topRadius, bottomRadius, material) {
    const length = to.distanceTo(from);
    const center = from.clone().lerp(to, .5);
    const piece = add(own(new THREE.CylinderGeometry(topRadius, bottomRadius, length, 18)),
      material, center.x, center.y, center.z);
    piece.quaternion.setFromUnitVectors(up, to.clone().sub(from).normalize());
  }

  const footing = own(new THREE.CylinderGeometry(.19, .255, .12, 12));
  const sleeve = own(new THREE.CylinderGeometry(.147, .167, .20, 18));
  for (const side of [-1, 1]) {
    const bottom = new THREE.Vector3(side * 1.13, -1.19, 0);
    const top = new THREE.Vector3(side * 1.01, 1.01, 0);
    pillar(bottom, top, .133, .153, vermilion);
    add(sleeve, charcoal, bottom.x, -1.12).rotation.z = side * .054;
    add(footing, stone, bottom.x, -1.30);
  }

  box(3.09, .15, .23, vermilion, 0, .57);
  box(3.06, .035, .24, trim, 0, .491);
  box(.16, .45, .16, trim, 0, .81);
  const nameboard = box(.235, .33, .075, charcoal, 0, .82, .114);
  nameboard.rotation.z = -.018;
  box(.169, .257, .017, plaque, 0, .82, .16);

  add(own(curvedBeam(3.60, .205, .38, .16)), vermilion, 0, 1.13);
  add(own(curvedBeam(3.83, .108, .49, .18)), charcoal, 0, 1.211);

  const shadow = add(own(new THREE.PlaneGeometry(4.05, 1.72)), own(new THREE.MeshBasicMaterial({
    color: '#211916', map: own(makeShadow()), transparent: true, depthWrite: false,
  })), .10, -1.368, -.16);
  shadow.rotation.x = -Math.PI / 2;
  gate.rotation.y = restYaw;
  return gate;
}

export function mountReadingGate(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    canvas.hidden = true;
    return null;
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 1.7, -1.7, .1, 18);
  camera.position.set(0, 1.02, 6.2);
  camera.lookAt(0, .02, 0);

  const assets = new Set();
  const own = resource => {
    assets.add(resource);
    return resource;
  };
  const gate = buildGate(own);
  const key = new THREE.DirectionalLight('#ffe2ba', 1.8);
  key.position.set(-3, 4, 5);
  scene.add(gate, key, new THREE.HemisphereLight('#e4c9ad', '#423130', 1.25));

  const host = canvas.parentElement;
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let observer;
  let frame;
  let active = false;
  let disposed = false;
  let yaw = restYaw;
  let pitch = 0;

  function draw() {
    frame = undefined;
    if (!active || !canvas.clientWidth || !canvas.clientHeight) return;
    gate.rotation.y += (yaw - gate.rotation.y) * .15;
    gate.rotation.x += (pitch - gate.rotation.x) * .15;
    renderer.render(scene, camera);

    if (Math.abs(yaw - gate.rotation.y) + Math.abs(pitch - gate.rotation.x) > .001) {
      requestDraw();
    }
  }

  function requestDraw() {
    if (active && frame === undefined) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(1.62, 2.04 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(width, height, Math.min(devicePixelRatio || 1, 1.35, Math.sqrt(420000 / (width * height))));
    requestDraw();
  }

  function resetAngle() {
    yaw = restYaw;
    pitch = 0;
    requestDraw();
  }

  function followPointer(event) {
    if (!active || !pointer.matches || event.pointerType !== 'mouse') return;
    const bounds = host.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    yaw = restYaw + ((event.clientX - bounds.left) / bounds.width - .5) * .18;
    pitch = ((event.clientY - bounds.top) / bounds.height - .5) * .065;
    requestDraw();
  }

  function setActive(next) {
    if (disposed || next === active) return;
    active = next;
    canvas.hidden = !active;
    if (active) resize();
    else {
      cancelAnimationFrame(frame);
      frame = undefined;
      resetAngle();
    }
  }

  function dispose() {
    if (disposed) return;
    setActive(false);
    disposed = true;
    observer?.disconnect();
    window.removeEventListener('resize', resize);
    host?.removeEventListener('pointermove', followPointer);
    host?.removeEventListener('pointerleave', resetAngle);
    canvas.removeEventListener('webglcontextlost', dispose);
    assets.forEach(resource => resource.dispose());
    renderer.dispose();
  }

  host?.addEventListener('pointermove', followPointer, { passive: true });
  host?.addEventListener('pointerleave', resetAngle);
  canvas.addEventListener('webglcontextlost', dispose, { once: true });
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }
  return { setActive, dispose };
}
