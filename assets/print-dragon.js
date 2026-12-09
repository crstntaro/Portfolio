import * as THREE from './vendor/three.module.js';
import { createDojoDragon } from './dojo-dragon.js?v=courtyard';

const flightPoints = [
  [.8, .24, 0], [.62, .17, -1.4], [.42, .28, -1], [.16, .23, 1.6],
  [.09, .47, 1], [.32, .59, 2.2], [.62, .43, -1.1], [.87, .45, -1.6],
  [.92, .73, 1.9], [.73, .84, 2.4], [.44, .73, .6], [.17, .84, -1],
  [.29, .69, -1.4], [.53, .83, .7], [.8, .65, 2.1], [.92, .44, 1.2],
];
const bodyLength = 5.8;
const flightSpeed = 4.2;
const pixelBudget = 2_100_000;

export function mountPrintDragon(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const resources = new Set();
  const dragon = createDojoDragon(resource => {
    resources.add(resource);
    return resource;
  });
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#fff2d9', 2.2);
  sun.position.set(-6, 14, 18);
  scene.add(dragon.group, sun, new THREE.HemisphereLight('#fff0d5', '#987254', 2));
  const camera = new THREE.OrthographicCamera(-12, 12, 10, -10, .1, 65);
  camera.position.set(0, 0, 28);
  camera.lookAt(0, 0, 0);

  let active = false;
  let lost = false;
  let frame;
  let last;
  let elapsed = 0;
  let routeLength = 0;
  const flight = { route: null, progress: 0, bodySpan: 0 };

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const pixelsPerUnit = THREE.MathUtils.clamp(width / 45, 8, 18);
    const worldWidth = width / pixelsPerUnit;
    const worldHeight = height / pixelsPerUnit;
    camera.left = -worldWidth / 2;
    camera.right = worldWidth / 2;
    camera.top = worldHeight / 2;
    camera.bottom = -worldHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(width, height, Math.min(devicePixelRatio || 1, 1.4, Math.sqrt(pixelBudget / (width * height))));

    flight.route = new THREE.CatmullRomCurve3(flightPoints.map(([x, y, depth]) => new THREE.Vector3(
      (x - .5) * worldWidth,
      (.5 - y) * worldHeight,
      depth,
    )), true);
    routeLength = flight.route.getLength();
    flight.bodySpan = bodyLength / routeLength;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function tick(now) {
    if (!active) return;
    if (flight.route && (last === undefined || now - last >= 33)) {
      const delta = last === undefined ? 0 : Math.min(.09, (now - last) / 1000);
      last = now;
      elapsed += delta;
      const pace = flightSpeed + Math.sin(elapsed * .6) * .55;
      flight.progress = (flight.progress + delta * pace / routeLength) % 1;
      dragon.update(elapsed, flight);
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(tick);
  }

  function setActive(value) {
    if (lost || active === value) return;
    active = value;
    canvas.hidden = !value;
    if (value) {
      resize();
      last = undefined;
      frame = requestAnimationFrame(tick);
    } else cancelAnimationFrame(frame);
  }

  canvas.addEventListener('webglcontextlost', () => {
    setActive(false);
    lost = true;
    observer.disconnect();
    resources.forEach(resource => resource.dispose());
    renderer.dispose();
  }, { once: true });
  return setActive;
}
