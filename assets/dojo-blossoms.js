import * as THREE from './vendor/three.module.js';

export function blossomTexture(resources) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d');
  let seed = 1173;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const colors = ['#fff0e8', '#f4c4ce', '#e5a5bc', '#fadddf', '#cb829e'];
  const clusters = [[91, 77, 49], [163, 91, 45], [127, 143, 58], [185, 160, 39], [70, 154, 38], [132, 45, 32], [110, 195, 36]];
  for (const [cx, cy, spread] of clusters) {
    for (let i = 0; i < 33; i++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * spread;
      const size = 3 + random() * 6;
      pen.save();
      pen.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      pen.rotate(random() * Math.PI);
      pen.scale(1, .64 + random() * .36);
      pen.fillStyle = colors[Math.floor(random() * colors.length)];
      for (let petal = 0; petal < 5; petal++) {
        pen.beginPath();
        pen.ellipse(0, size * .57, size * .45, size * .67, 0, 0, Math.PI * 2);
        pen.fill();
        pen.rotate(Math.PI * .4);
      }
      pen.fillStyle = '#9e5370';
      pen.beginPath();
      pen.arc(0, 0, size * .18, 0, Math.PI * 2);
      pen.fill();
      pen.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  resources.add(texture);
  return texture;
}
