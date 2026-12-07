import * as THREE from './vendor/three.module.js';
import { titleOutline } from './arrival-title-outline.js?v=roof-dragon';
import { createDojoDragon } from './dojo-dragon.js';

export const titlePosition = [0, 16.4, 15];
export const arrivalCameraPosition = [0, 23, 36];
export const arrivalScreenOffset = -.01;
const titleWidth = 18;
const titleDepth = .68;

export function arrivalFov(height, width) {
  const titlePixels = Math.min(width * .84, 740);
  const distance = Math.hypot(arrivalCameraPosition[1] - titlePosition[1], arrivalCameraPosition[2] - titlePosition[2]) - titleDepth;
  return THREE.MathUtils.radToDeg(2 * Math.atan(titleWidth * height / (2 * titlePixels * distance)));
}

export function createDojoArrival(canvas, onFailure) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true, powerPreference: 'high-performance',
  });
  renderer.localClippingEnabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setClearColor(0, 0);
  const resources = new Set();
  const keep = resource => { resources.add(resource); return resource; };
  const foreground = new THREE.Scene();
  const outline = new THREE.ShapePath();
  for (const [command, ...points] of titleOutline) {
    const coordinates = points.map(value => value * titleWidth);
    switch (command) {
      case 'M': outline.moveTo(...coordinates); break;
      case 'L': outline.lineTo(...coordinates); break;
      case 'Q': outline.quadraticCurveTo(...coordinates); break;
      case 'C': outline.bezierCurveTo(...coordinates); break;
      case 'Z': outline.currentPath.closePath(); break;
    }
  }

  const lettering = keep(new THREE.ExtrudeGeometry(outline.toShapes(), {
    depth: titleDepth, bevelEnabled: false, curveSegments: 5,
  }));
  const reveal = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -titleWidth * .55);
  const face = keep(new THREE.MeshBasicMaterial({ color: '#39271e', toneMapped: false, clippingPlanes: [reveal] }));
  const sides = keep(new THREE.MeshBasicMaterial({ color: '#a36943', toneMapped: false, clippingPlanes: [reveal] }));
  const title = new THREE.Mesh(lettering, [face, sides]);
  title.position.set(...titlePosition);
  title.rotation.y = -.075;
  foreground.add(title);

  const dragon = createDojoDragon(keep);
  dragon.group.position.copy(title.position);
  foreground.add(dragon.group, new THREE.HemisphereLight('#fff0d5', '#8a7453', 2.1));
  const sun = new THREE.DirectionalLight('#fff4df', 2.35);
  sun.position.set(-6, 14, 18);
  foreground.add(sun);

  const painting = new THREE.Scene();
  const paintingCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  paintingCamera.position.z = 1;
  const paper = keep(new THREE.MeshBasicMaterial({
    depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
  }));
  painting.add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), paper));
  const coveredSize = new THREE.Vector2();
  let disposed = false;
  let paintReady;
  function preparePainting() {
    paintReady ??= new Promise(resolve => {
      const image = new Image();
      image.onload = () => {
        if (!disposed) {
          const texture = keep(new THREE.Texture(image));
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.needsUpdate = true;
          paper.map = texture;
          paper.needsUpdate = true;
        }
        resolve();
      };
      image.onerror = () => resolve();
      image.src = new URL('./arrival-dojo-ink.webp', import.meta.url).href;
    });
    return paintReady;
  }

  const previewCamera = new THREE.PerspectiveCamera(46, 1, .12, 240);
  const target = new THREE.Vector3(...titlePosition);
  let frame = 0;
  let time = 0;
  let revealTime = 0;
  let previous;
  let active = false;
  let staticPose = false;
  let lastSnapshot = -Infinity;
  let lost = false;

  function resize() {
    if (disposed) return;
    const width = Math.max(1, canvas.clientWidth || innerWidth);
    const height = Math.max(1, canvas.clientHeight || innerHeight);
    previewCamera.position.set(...arrivalCameraPosition);
    previewCamera.fov = arrivalFov(height, width);
    previewCamera.setViewOffset(width, height, 0, height * arrivalScreenOffset, width, height);
    previewCamera.lookAt(target);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
  }

  function update(delta, paused) {
    revealTime = paused ? 1.45 : Math.min(1.45, revealTime + delta);
    reveal.constant = THREE.MathUtils.lerp(-titleWidth * .56, titleWidth * .56, THREE.MathUtils.smoothstep(revealTime, .21, 1.45));
    if (!paused) time += delta;
    dragon.update(paused && time === 0 ? 1.5 : time);
  }

  function drawForeground(camera) {
    renderer.render(foreground, camera);
  }

  function drawPainting(amount) {
    if (!paper.map || amount <= 0) return;
    renderer.getSize(coveredSize);
    THREE.TextureUtils.cover(paper.map, coveredSize.x / coveredSize.y);
    paper.opacity = amount;
    renderer.render(painting, paintingCamera);
  }

  function drawPreview(delta, paused) {
    update(delta, paused);
    renderer.setClearColor(0, 0);
    renderer.clear();
    drawForeground(previewCamera);
  }

  function tick(now) {
    if (!active) return;
    try {
      drawPreview(previous === undefined ? 0 : Math.min(.05, (now - previous) / 1000), staticPose);
    } catch (error) {
      lost = true;
      stopPreview();
      onFailure?.(error);
      return;
    }
    previous = now;
    if (staticPose || now - lastSnapshot >= 430) {
      canvas.dataset.sceneState = JSON.stringify({
        ready: true, webgl: true, destination: 'sky',
        camera: previewCamera.position.toArray(),
        floatingTitle: { position: title.position.toArray(), reveal: revealTime / 1.45 },
        dragon: dragon.getPosition().toArray(), paused: staticPose,
      });
      lastSnapshot = now;
    }
    if (!staticPose) frame = requestAnimationFrame(tick);
  }

  function startPreview(paused) {
    if (disposed || lost) return;
    cancelAnimationFrame(frame);
    staticPose = paused;
    active = true;
    previous = undefined;
    renderer.autoClear = false;
    resize();
    frame = requestAnimationFrame(tick);
  }

  function stopPreview() {
    active = false;
    cancelAnimationFrame(frame);
  }

  function refreshPreview() {
    if (!active || disposed || lost) return;
    resize();
    if (staticPose) { cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); }
  }

  function onLost(event) {
    event.preventDefault();
    lost = true;
    if (!active) return;
    stopPreview();
    onFailure?.(new Error('The 3D context was interrupted.'));
  }
  canvas.addEventListener('webglcontextlost', onLost);
  function dispose() {
    if (disposed) return;
    disposed = true;
    stopPreview();
    canvas.removeEventListener('webglcontextlost', onLost);
    resources.forEach(resource => resource.dispose());
    renderer.dispose();
  }

  return {
    renderer, camera: previewCamera, title, startPreview, stopPreview, refreshPreview, drawPainting, drawForeground, preparePainting,
    update, dispose, isLost: () => lost, getDragonPosition: dragon.getPosition,
  };
}
