import * as THREE from './vendor/three.module.js';
import { titleOutline } from './arrival-title-outline.js';

export const titleWidth = 18;
export const titleDepth = .65;
export const titlePosition = [0, 85, 8];

export function createDojoArrival(scene, resources) {
  const keep = resource => { resources.add(resource); return resource; };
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
  const face = keep(new THREE.MeshBasicMaterial({ color: '#fff3de', toneMapped: false, fog: false }));
  const sides = keep(new THREE.MeshBasicMaterial({ color: '#8e6e58', toneMapped: false, fog: false }));
  const title = new THREE.Mesh(lettering, [face, sides]);
  title.position.set(...titlePosition);
  scene.add(title);

  const clouds = new THREE.Group();
  scene.add(clouds);
  const cloudPlane = keep(new THREE.PlaneGeometry(1, 1));
  const cloudMaterial = keep(new THREE.MeshBasicMaterial({
    color: '#deebf0', side: THREE.DoubleSide, transparent: true, opacity: .56,
    depthWrite: false, fog: false, toneMapped: false,
  }));
  for (const [x, y, z, width, length, rotation] of [
    [0, 76, -11, 114, 84, .08],
    [-41, 73, -28, 95, 69, -.79],
    [36, 74, -44, 101, 69, .38],
    [-16, 68, 30, 69, 50, .49],
    [14, 66, 7, 73, 48, -.35],
  ]) {
    const layer = new THREE.Mesh(cloudPlane, cloudMaterial);
    layer.position.set(x, y, z);
    layer.rotation.set(-Math.PI / 2, 0, rotation);
    layer.scale.set(width, length, 1);
    clouds.add(layer);
  }
  clouds.visible = false;
  let disposed = false;
  const image = new Image();
  image.onload = () => {
    if (disposed) return;
    const sheet = document.createElement('canvas');
    sheet.width = image.naturalWidth;
    sheet.height = image.naturalHeight;
    const pen = sheet.getContext('2d');
    pen.drawImage(image, 0, 0);
    pen.globalCompositeOperation = 'destination-in';
    pen.translate(sheet.width / 2, sheet.height / 2);
    pen.scale(sheet.width / 2, sheet.height / 2);
    const fade = pen.createRadialGradient(0, 0, .2, 0, 0, 1);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(.62, '#fffc');
    fade.addColorStop(1, '#fff0');
    pen.fillStyle = fade;
    pen.fillRect(-1, -1, 2, 2);
    cloudMaterial.map = keep(new THREE.CanvasTexture(sheet));
    cloudMaterial.map.colorSpace = THREE.SRGBColorSpace;
    cloudMaterial.needsUpdate = true;
  };
  image.src = new URL('./arrival-clouds.webp', import.meta.url).href;

  const dayCloud = new THREE.Color('#deebf0');
  const nightCloud = new THREE.Color('#839aae');
  return {
    title,
    setEnvironment(altitude, theme) {
      clouds.visible = Boolean(cloudMaterial.map) && altitude > 29;
      cloudMaterial.opacity = .72 * THREE.MathUtils.smoothstep(altitude, 29, 67);
      cloudMaterial.color.lerpColors(dayCloud, nightCloud, theme);
    },
    dispose() { disposed = true; },
  };
}
