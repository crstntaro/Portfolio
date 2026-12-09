import * as THREE from './vendor/three.module.js';

const paperProfile = [
  [.24, -1.11], [.36, -1.06], [.47, -.98],
  [.54, -.87], [.58, -.73], [.60, -.58], [.60, -.41],
  [.58, -.26], [.54, -.12], [.47, -.02], [.36, .05], [.24, .10],
];

function haloTexture() {
  const size = 48;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot(x - size / 2 + .5, y - size / 2 + .5) / (size / 2);
      const index = (y * size + x) * 4;
      pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - radius) ** 2.4)], index);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function mountReadingLantern(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    canvas.hidden = true;
    return null;
  }

  const scene = new THREE.Scene();
  const pendant = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-1.25, 1.25, 1.40, -1.40, .1, 15);
  camera.position.set(.3, -.02, 5);
  camera.lookAt(0, -.19, 0);
  renderer.setClearColor(0x000000, 0);

  const resources = new Set();
  const own = resource => {
    resources.add(resource);
    return resource;
  };
  const paper = own(new THREE.MeshStandardMaterial({
    color: '#e9c99a', roughness: 1, emissive: '#c67335', emissiveIntensity: .39,
  }));
  const wood = own(new THREE.MeshStandardMaterial({ color: '#3b2a22', roughness: .95 }));
  const ribs = own(new THREE.MeshStandardMaterial({ color: '#876041', roughness: .98 }));

  pendant.rotation.y = -.22;
  pendant.position.y = .72;
  const body = new THREE.Group();
  body.position.y = -.22;
  pendant.add(body);
  scene.add(pendant);

  const profile = paperProfile.map(([radius, y]) => new THREE.Vector2(radius, y));
  body.add(new THREE.Mesh(own(new THREE.LatheGeometry(profile, 30)), paper));
  const ringGeometry = own(new THREE.TorusGeometry(1, .018, 6, 30));
  for (const [radius, y] of paperProfile.slice(1, -1)) {
    const ring = new THREE.Mesh(ringGeometry, ribs);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    ring.scale.set(radius + .004, radius + .004, 1);
    body.add(ring);
  }

  const capGeometry = own(new THREE.CylinderGeometry(.255, .255, .085, 24));
  for (const y of [.12, -1.13]) {
    const cap = new THREE.Mesh(capGeometry, wood);
    cap.position.y = y;
    body.add(cap);
  }
  const cord = new THREE.Mesh(own(new THREE.CylinderGeometry(.014, .019, .66, 8)), wood);
  cord.position.y = .23;
  pendant.add(cord);
  const hook = new THREE.Mesh(own(new THREE.TorusGeometry(.055, .015, 8, 16)), wood);
  hook.position.y = .56;
  pendant.add(hook);

  const aura = new THREE.Sprite(own(new THREE.SpriteMaterial({
    map: own(haloTexture()), color: '#f0a957', depthWrite: false, opacity: .37,
  })));
  aura.position.set(0, -.5, -.84);
  aura.scale.set(3.2, 3.1, 1);
  body.add(aura);

  scene.add(new THREE.HemisphereLight('#fff3d7', '#ae7250', 1.0));
  const highlight = new THREE.DirectionalLight('#ffe1ad', 1.35);
  highlight.position.set(-3, 2, 3.5);
  scene.add(highlight);

  let observer;
  let frame;
  let lastTime;
  let elapsed = 0;
  let active = false;
  let disposed = false;

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(1.40, 1.02 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(width, height, Math.min(window.devicePixelRatio || 1, 1.35));
  }

  function draw(time) {
    if (!active) return;
    if (lastTime === undefined || time - lastTime >= 39) {
      elapsed += lastTime === undefined ? 0 : Math.min(.08, (time - lastTime) / 1000);
      lastTime = time;
      pendant.rotation.z = Math.sin(elapsed * .92) * .055 + Math.sin(elapsed * .43) * .014;
      paper.emissiveIntensity = .39 + Math.sin(elapsed * 1.31) * .038 + Math.sin(elapsed * 2.4) * .014;
      aura.material.opacity = .37 + Math.sin(elapsed * 1.31) * .028;
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(draw);
  }

  function setActive(next) {
    if (disposed || next === active) return;
    active = next;
    canvas.hidden = !active;
    if (active) {
      lastTime = undefined;
      resize();
      frame = requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(frame);
    }
  }

  function dispose() {
    if (disposed) return;
    setActive(false);
    disposed = true;
    observer?.disconnect();
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('webglcontextlost', dispose);
    resources.forEach(resource => resource.dispose());
    renderer.dispose();
  }

  canvas.addEventListener('webglcontextlost', dispose, { once: true });
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }
  return { setActive, dispose };
}
