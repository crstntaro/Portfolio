import * as THREE from './vendor/three.module.js';

/** The dojo's natural setting: eroded ridges, a layered forest, and drifting mist. */
export function createDojoEnvironment({ scene, world, resources = new Set(), blossoms, mobile = () => false } = {}) {
  const compact = typeof mobile === 'function' ? mobile() : !!mobile;
  const root = new THREE.Group(); root.name = 'Mountain woodland'; world.add(root);
  const ridges = new THREE.Group(); root.add(ridges);
  let seed = 634819;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const clamp = THREE.MathUtils.clamp;
  const smooth = value => value * value * (3 - 2 * value);
  const hash = (x, z) => {
    const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return value - Math.floor(value);
  };
  const noise = (x, z) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = smooth(x - ix), fz = smooth(z - iz);
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix, iz), hash(ix + 1, iz), fx), THREE.MathUtils.lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx), fz);
  };
  const keep = item => { resources.add(item); return item; };
  const standard = (color, options = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, ...options }));
  const mountainMaterial = standard('#ffffff', { vertexColors: true });
  const rockLow = new THREE.Color(), rockHigh = new THREE.Color(), shade = new THREE.Color();
  let mountainTriangles = 0;

  function ridge({ x = 0, z, width, depth, peaks, low, high, snow = false }) {
    const nx = compact ? 58 : 94, nz = compact ? 17 : 28;
    const positions = [], colors = [], indices = [];
    rockLow.set(low); rockHigh.set(high);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / nz;
      const px = x + (u - .5) * width, pz = z + (v - .5) * depth;
      let height = 0;
      for (const [peakX, peakZ, peakHeight, spread] of peaks) {
        const warpedX = px + (noise(px * .037, pz * .037) - .5) * 10;
        const dx = (warpedX - peakX) / spread, dz = (pz - peakZ) / (spread * .65);
        height += peakHeight * Math.exp(-(dx * dx * 1.32 + dz * dz * 1.85));
      }
      const edge = Math.pow(Math.sin(Math.PI * u), .32) * Math.pow(Math.sin(Math.PI * v), .5);
      const erosion = (.55 - noise(px * .16, pz * .13)) * 3.1 + (noise(px * .45, pz * .3) - .5) * 1.1;
      const ridgeLines = Math.abs(Math.sin(px * .5 + noise(px * .08, pz * .11) * 9 + pz * .23));
      height = Math.max(0, (height * (.89 + ridgeLines * .17) + erosion) * edge);
      positions.push(px, height - .08, pz);
      const rock = clamp(height / 34, 0, 1);
      shade.lerpColors(rockLow, rockHigh, rock * .75 + noise(px * .21, pz * .17) * .18);
      shade.multiplyScalar(.85 + ridgeLines * .12 + noise(px * .33, pz * .26) * .08);
      if (snow && height > 31 + noise(px * .13, pz * .14) * 5) shade.lerp(new THREE.Color('#e4e5d9'), clamp((height - 31) / 13, .08, .6));
      colors.push(shade.r, shade.g, shade.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + nx + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geometry = keep(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, mountainMaterial); mesh.name = 'Eroded mountain ridge';
    mesh.receiveShadow = false; mesh.castShadow = false; ridges.add(mesh);
    mountainTriangles += indices.length / 3;
  }

  ridge({ z: -103, width: 216, depth: 57, low: '#9badab', high: '#ccd5ce', snow: true,
    peaks: [[-75, -104, 27, 23], [-38, -102, 39, 23], [-8, -106, 36, 19], [29, -102, 42, 23], [69, -108, 33, 24]] });
  ridge({ z: -80, width: 192, depth: 46, low: '#688574', high: '#adbbaa',
    peaks: [[-74, -84, 21, 21], [-44, -78, 25, 17], [-15, -83, 30, 21], [22, -80, 26, 24], [55, -82, 25, 22], [82, -84, 22, 18]] });
  ridge({ x: -65, z: -45, width: 57, depth: 62, low: '#536e58', high: '#9cac8b',
    peaks: [[-76, -47, 18, 18], [-60, -53, 21, 14], [-48, -48, 16, 15]] });
  ridge({ x: 68, z: -54, width: 62, depth: 65, low: '#5e785d', high: '#a2b093',
    peaks: [[51, -59, 16, 17], [70, -57, 22, 18], [87, -50, 17, 16]] });

  // The distant mountains sit on a panoramic backdrop behind the modeled orchard.
  const panoramaMaterial = keep(new THREE.ShaderMaterial({
    uniforms: { landscape: { value: null }, night: { value: 0 } },
    vertexShader: `
      varying vec2 landscapeUV;
      void main() {
        landscapeUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D landscape;
      uniform float night;
      varying vec2 landscapeUV;
      void main() {
        float panoramaX = .5 + (landscapeUV.x - .5) * (552.0 / 406.0);
        panoramaX = 1.0 - abs(1.0 - abs(panoramaX));
        vec3 day = texture2D(landscape, vec2(panoramaX, landscapeUV.y)).rgb;
        float luminance = dot(day, vec3(.28, .55, .17));
        vec3 dusk = day * vec3(.064, .093, .17) + luminance * vec3(.009, .015, .027);
        float sky = smoothstep(.52, .69, landscapeUV.y) * smoothstep(.32, .61, luminance);
        float fade = smoothstep(.015, .22, landscapeUV.y) * (1.0 - smoothstep(.85, 1.0, landscapeUV.y));
        float sides = smoothstep(0.0, .075, min(landscapeUV.x, 1.0 - landscapeUV.x));
        gl_FragColor = vec4(mix(day, dusk, night), fade * sides * (1.0 - sky * night));
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  }));
  const panorama = new THREE.Mesh(keep(new THREE.PlaneGeometry(552, 125, 44, 1)), panoramaMaterial);
  const positions = panorama.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    positions.setZ(i, x * x * .0012);
  }
  panorama.position.set(0, 24, -143);
  panorama.renderOrder = -1;
  panorama.visible = false;
  scene.add(panorama);
  const gardenHorizon = new THREE.Mesh(panorama.geometry, panoramaMaterial);
  gardenHorizon.position.set(0, 17, 143);
  gardenHorizon.rotation.y = Math.PI;
  gardenHorizon.renderOrder = panorama.renderOrder;
  gardenHorizon.visible = false;
  scene.add(gardenHorizon);
  let disposed = false;
  const ready = new THREE.TextureLoader().loadAsync(new URL('./spring-valley.jpg', import.meta.url).href).then(texture => {
    if (disposed) { texture.dispose(); return; }
    texture.colorSpace = THREE.SRGBColorSpace;
    panoramaMaterial.uniforms.landscape.value = keep(texture);
    panorama.visible = gardenHorizon.visible = true;
    ridges.visible = false;
  }).catch(() => { /* Keep the modeled ridges if the image fails to load. */ });

  const sprays = keep(new THREE.PlaneGeometry(1, 1));
  const trunkGeometry = keep(new THREE.CylinderGeometry(.52, .78, 1, 8));
  const leafMaterials = ['#d6a4b0', '#e2b2c2', '#eac4cd', '#bf8d9f'].map(color =>
    standard(color, { map: blossoms, alphaTest: .37, side: THREE.DoubleSide })
  );
  const barkMaterial = standard('#56463e');
  const foliageMatrices = leafMaterials.map(() => []), branchMatrices = [];
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  let treeCount = 0;
  function branch(a, b, radius) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), difference = end.clone().sub(start);
    dummy.position.copy(start).add(end).multiplyScalar(.5);
    dummy.quaternion.setFromUnitVectors(up, difference.normalize());
    dummy.scale.set(radius, end.distanceTo(start), radius);
    dummy.updateMatrix();
    branchMatrices.push(dummy.matrix.clone());
  }

  function cherry(x, z, height) {
    const lean = (random() - .5) * 1.3;
    const base = [x + lean * .33, height * .37, z];
    branch([x, 0, z], base, height * .059);
    branch(base, [x + lean, height * .79, z], height * .039);
    const phase = random() * Math.PI * 2;
    for (let limb = 0; limb < 6; limb++) {
      const angle = phase + limb / 6 * Math.PI * 2;
      const reach = height * (.18 + random() * .18);
      const dx = Math.cos(angle) * reach, dz = Math.sin(angle) * reach;
      const y = height * (.68 + random() * .26);
      const fork = [x + lean * .53 + dx * .55, y * .82, z + dz * .55];
      const end = [x + lean + dx, y, z + dz];
      branch(base, fork, height * .025);
      branch(fork, end, height * .014);
      for (let i = 0; i < 12; i++) {
        const size = height * (.2 + random() * .21);
        dummy.position.set(end[0] + (random() - .5) * reach * 1.2, y + (random() - .35) * reach * .63, end[2] + (random() - .5) * reach * 1.2);
        dummy.rotation.set((random() - .5) * 1.5, random() * Math.PI, (random() - .5) * 1.2);
        dummy.scale.set(size * 1.33, size, 1);
        dummy.updateMatrix();
        foliageMatrices[Math.floor(random() * foliageMatrices.length)].push(dummy.matrix.clone());
      }
    }
    treeCount++;
  }
  const rearRows = compact ? [15, 18] : [22, 25];
  rearRows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const x = -73 + i / (count - 1) * 146 + (random() - .5) * 6;
      const z = -25 - row * 17 - random() * 12;
      cherry(x, z, 5.2 + random() * 6.2);
    }
  });
  for (const side of [-1, 1]) for (let i = 0; i < (compact ? 7 : 11); i++) {
    cherry(side * (26 + random() * 21), -19 + random() * 46, 6.1 + random() * 5.8);
  }
  for (const side of [-1, 1]) for (let i = 0; i < (compact ? 6 : 9); i++) {
    cherry(side * (7 + i * 4.9 + random() * 3), 39 + random() * 20, 5.8 + random() * 5.4);
  }
  foliageMatrices.forEach((matrices, index) => {
    const mesh = new THREE.InstancedMesh(sprays, leafMaterials[index], matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
  });
  const branches = new THREE.InstancedMesh(trunkGeometry, barkMaterial, branchMatrices.length);
  branchMatrices.forEach((matrix, i) => branches.setMatrixAt(i, matrix));
  branches.instanceMatrix.needsUpdate = true;
  branches.computeBoundingSphere();
  root.add(branches);

  return {
    ready,
    setTheme(mix) { panoramaMaterial.uniforms.night.value = mix; },
    stats: {
      trees: treeCount,
      mountainTriangles,
      forestInstances: branchMatrices.length + foliageMatrices.reduce((count, list) => count + list.length, 0),
      drawCalls: 6,
    },
    dispose() { disposed = true; world.remove(root); scene.remove(panorama, gardenHorizon); },
  };
}
