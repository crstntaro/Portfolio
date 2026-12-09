import * as THREE from './vendor/three.module.js';

export function createDojoPond({ geometry, center, world, resources, water }) {
  const keep = resource => { resources.add(resource); return resource; };
  const surfaceLevel = .11;
  const waterbed = new THREE.Mesh(geometry, water);
  waterbed.rotation.x = -Math.PI / 2;
  waterbed.position.copy(center);
  world.add(waterbed);

  const reflections = keep(new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, night: { value: 0 } },
    vertexShader: `
      varying vec2 surfacePoint;
      void main() {
        surfacePoint = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float night;
      varying vec2 surfacePoint;
      void main() {
        vec2 p = surfacePoint;
        float sway = sin(p.x * 1.4 + time * .66) + sin(p.x * 2.73 - time * .39) * .4;
        float waves = sin(p.y * 4.5 + p.x * .6 + sway + time * 1.06);
        float edges = sin(p.y * 7.2 - p.x * 1.45 + sway * 1.3 - time * .94);
        float glint = smoothstep(.68, .985, waves) * smoothstep(.2, .9, edges);
        float mottling = .5 + .5 * sin(p.x * 1.3 + sin(p.y) + time * .45);
        vec3 sheen = mix(vec3(.42, .65, .62), vec3(.17, .31, .48), night);
        gl_FragColor = vec4(sheen, .085 + glint * (.36 - night * .08) + mottling * .07);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  }));
  const surface = new THREE.Mesh(geometry, reflections);
  surface.position.set(center.x, surfaceLevel, center.z);
  surface.rotation.x = -Math.PI / 2;
  surface.renderOrder = .5;
  world.add(surface);

  const spots = [
    { base: '#f5dfac', patch: '#cc4d2c' },
    { base: '#d78834', patch: '#72533a' },
    { base: '#eee7d5', patch: '#c24b3e' },
    { base: '#d5ccaa', patch: '#53504a' },
  ];
  const bodyMaterial = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .69 }));
  const bodyGeometries = spots.map(({ base, patch }, index) => {
    const shape = keep(new THREE.SphereGeometry(1, 23, 12));
    const attribute = shape.getAttribute('position');
    const colors = [];
    const main = new THREE.Color(base), markings = new THREE.Color(patch);
    const mix = new THREE.Color();
    for (let i = 0; i < attribute.count; i++) {
      const x = attribute.getX(i), y = attribute.getY(i), z = attribute.getZ(i);
      const pattern = Math.sin(9.5 * x + index * 2 + z * 2.6) + Math.cos(z * 3.9 + y * 2.1 - index);
      mix.copy(main).lerp(markings, THREE.MathUtils.smoothstep(pattern, .12, .68) * .96);
      colors.push(mix.r, mix.g, mix.b);
    }
    shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    shape.scale(.44, .063, .16);
    return shape;
  });
  const tailShape = new THREE.Shape();
  tailShape.moveTo(.06, 0);
  tailShape.quadraticCurveTo(-.12, -.09, -.30, -.15);
  tailShape.quadraticCurveTo(-.27, -.051, -.21, 0);
  tailShape.quadraticCurveTo(-.27, .045, -.31, .15);
  tailShape.quadraticCurveTo(-.12, .10, .06, 0);
  const tailGeometry = keep(new THREE.ShapeGeometry(tailShape));
  tailGeometry.rotateX(Math.PI / 2);
  const finGeometry = keep(new THREE.SphereGeometry(1, 11, 7));
  finGeometry.scale(.126, .012, .075);
  const eyeGeometry = keep(new THREE.SphereGeometry(.023, 7, 5));
  const eyeMaterial = keep(new THREE.MeshStandardMaterial({ color: '#332321' }));
  const fish = spots.map(({ base }, index) => {
    const swimmer = new THREE.Group();
    const tailMaterial = keep(new THREE.MeshStandardMaterial({ color: base, side: THREE.DoubleSide }));
    swimmer.add(new THREE.Mesh(bodyGeometries[index], bodyMaterial));
    const tail = new THREE.Mesh(tailGeometry, tailMaterial);
    tail.position.x = -.38;
    swimmer.add(tail);
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(finGeometry, tailMaterial);
      fin.position.set(-.025, -.011, side * .15);
      fin.rotation.y = side * .55;
      swimmer.add(fin);
      const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
      eye.position.set(.329, .036, side * .083);
      swimmer.add(eye);
    }
    swimmer.scale.setScalar(1.02 + index * .13);
    world.add(swimmer);
    return { swimmer, tail };
  });

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.absarc(0, 0, 1, .29, Math.PI * 2 - .27, false);
  leafShape.closePath();
  const leaf = keep(new THREE.ShapeGeometry(leafShape, 13));
  leaf.rotateX(-Math.PI / 2);
  const leaves = ['#617a41', '#526b3b', '#798552'].map(color => keep(new THREE.MeshStandardMaterial({ color, roughness: .92, side: THREE.DoubleSide })));
  const petalGeometry = keep(new THREE.SphereGeometry(1, 8, 5));
  petalGeometry.scale(.093, .027, .042);
  const petals = keep(new THREE.MeshStandardMaterial({ color: '#eeb2ba', roughness: .88 }));
  const lilyCore = keep(new THREE.MeshStandardMaterial({ color: '#d3b461' }));
  const coreGeometry = keep(new THREE.SphereGeometry(.037, 9, 6));
  const pads = [];
  const clusters = [[-2.75, -2.6, .41], [-2.15, -2.9, .31], [-2.92, -1.72, .35], [1.86, 2.58, .45], [2.54, 2.08, .33], [2.92, 2.71, .25]];
  clusters.forEach(([x, z, size], index) => {
    const pad = new THREE.Mesh(leaf, leaves[index % leaves.length]);
    pad.position.set(center.x + x, surfaceLevel + .012, center.z + z);
    pad.scale.set(size, 1, size * .92);
    pad.rotation.y = index * 1.53;
    world.add(pad);
    pads.push(pad);
    if (index !== 0 && index !== 3) return;
    const flower = new THREE.Group();
    flower.position.set(center.x + x, surfaceLevel + .047, center.z + z);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const petal = new THREE.Mesh(petalGeometry, petals);
      petal.position.set(Math.cos(angle) * .09, .011, Math.sin(angle) * .09);
      petal.rotation.set(0, -angle, .16);
      flower.add(petal);
    }
    flower.add(new THREE.Mesh(coreGeometry, lilyCore));
    world.add(flower);
  });

  const rippleGeometry = keep(new THREE.RingGeometry(.88, 1, 42));
  rippleGeometry.rotateX(-Math.PI / 2);
  const ripples = Array.from({ length: 4 }, () => {
    const rings = Array.from({ length: 3 }, () => {
      const ring = new THREE.Mesh(rippleGeometry, keep(new THREE.MeshBasicMaterial({
        color: '#daefe5', transparent: true, opacity: 0, depthWrite: false,
      })));
      ring.visible = false;
      ring.renderOrder = 2;
      world.add(ring);
      return ring;
    });
    return { rings, start: -10 };
  });
  let next = 0;
  let hits = 0;

  function update(time, night, reduced) {
    reflections.uniforms.time.value = time;
    reflections.uniforms.night.value = night;
    fish.forEach(({ swimmer, tail }, i) => {
      const angle = time * (.26 + i * .018) + i * 1.76;
      const width = 2.1 + i * .46, length = 2.6 + i * .41;
      const x = Math.cos(angle) * width;
      const z = Math.sin(angle) * length + Math.sin(angle * 2) * .40;
      swimmer.position.set(center.x + x, .085 + Math.sin(angle * 2.4) * .005, center.z + z);
      swimmer.rotation.y = -Math.atan2(Math.cos(angle) * length + .8 * Math.cos(angle * 2), -Math.sin(angle) * width);
      tail.rotation.y = Math.sin(time * 7 + i * 1.4) * .38;
    });
    pads.forEach((pad, index) => { pad.rotation.y = index * 1.53 + Math.sin(time * .37 + index) * .032; });
    for (const ripple of ripples) {
      ripple.rings.forEach((ring, i) => {
        const age = reduced ? .54 - i * .16 : time - ripple.start - i * .19;
        ring.visible = ripple.start >= 0 && age >= 0 && age < 1.35;
        if (!ring.visible) return;
        const progress = age / 1.35;
        ring.scale.setScalar(.16 + progress * 1.25);
        ring.material.opacity = (1 - progress) * .64;
      });
    }
  }

  return {
    waterbed,
    ripple(x, z, time) {
      const ripple = ripples[next];
      next = (next + 1) % ripples.length;
      hits++;
      ripple.start = time;
      for (const ring of ripple.rings) ring.position.set(x, surfaceLevel + .014, z);
    },
    update,
    getState() { return { ripples: hits, fish: fish.length }; },
  };
}
