import * as THREE from './vendor/three.module.js';
import { createDojoDragon } from './dojo-dragon.js';

export function mountPrintDragon(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.4));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const resources = new Set();
  const dragon = createDojoDragon(resource => {
    resources.add(resource);
    return resource;
  });
  dragon.group.scale.setScalar(.88);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#fff2d9', 2.2);
  sun.position.set(-6, 14, 18);
  scene.add(dragon.group, sun, new THREE.HemisphereLight('#fff0d5', '#987254', 2));
  const camera = new THREE.OrthographicCamera(-12, 12, 10, -10, .1, 65);
  camera.position.set(0, -3.65, 28);
  camera.lookAt(0, -3.65, 0);

  const print = canvas.parentElement;
  let active = false;
  let lost = false;
  let frame;
  let last;
  let elapsed = 1.5;

  function resize() {
    const width = print.clientWidth;
    const height = print.clientHeight;
    if (!width || !height) return;
    const halfHeight = 12 * height / width;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(print);
  resize();

  function tick(now) {
    if (!active) return;
    if (last === undefined || now - last >= 33) {
      elapsed += last === undefined ? 0 : Math.min(.09, (now - last) / 1000);
      last = now;
      dragon.update(elapsed * .73);
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(tick);
  }

  function setActive(value) {
    if (lost || active === value) return;
    active = value;
    canvas.hidden = !value;
    if (value) {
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
