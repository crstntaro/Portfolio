import * as THREE from './vendor/three.module.js';

const floor = 1.023;
const twoPi = Math.PI * 2;

export function createDojoShiba({ world, resources }) {
  const keep = resource => { resources.add(resource); return resource; };
  const color = (value, options = {}) => keep(new THREE.MeshStandardMaterial({ color: value, roughness: .86, ...options }));
  const rust = color('#bf6a35');
  const copper = color('#d8884a');
  const cream = color('#f3dfb2');
  const earColor = color('#b36959');
  const dark = color('#2a201c', { roughness: .38 });
  const red = color('#994e3e');
  const brass = color('#c8a46d', { metalness: .38, roughness: .49 });
  const sphere = keep(new THREE.SphereGeometry(1, 18, 12));
  const coat = keep(sphere.clone());
  const coatPositions = coat.attributes.position;
  const top = new THREE.Color('#c6753d'), underside = new THREE.Color('#f0debb');
  const tint = new THREE.Color();
  const colors = [];
  for (let i = 0; i < coatPositions.count; i++) {
    const y = coatPositions.getY(i), x = coatPositions.getX(i), z = coatPositions.getZ(i);
    const border = -.18 + .075 * Math.sin(z * 8 + x * 4);
    const mantle = THREE.MathUtils.smoothstep(y, border - .12, border + .12);
    tint.copy(underside).lerp(top, mantle).multiplyScalar(1 + Math.sin(i * 2.399) * .022);
    colors.push(tint.r, tint.g, tint.b);
  }
  coat.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const fur = color('#ffffff', { vertexColors: true });
  const dog = new THREE.Group();
  dog.name = 'Shiba Inu';
  dog.position.set(-.7, floor, -.8);
  dog.rotation.y = .42;
  world.add(dog);

  function part(parent, material, position, scale, geometry = sphere) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const torso = new THREE.Group();
  dog.add(torso);
  part(torso, fur, [0, .69, -.01], [.31, .33, .69], coat);
  part(torso, fur, [0, .7, .38], [.275, .37, .32], coat);
  part(torso, cream, [0, .63, .57], [.21, .28, .146]);
  part(torso, rust, [0, .85, .49], [.23, .27, .235]);

  const head = new THREE.Group();
  head.position.set(0, 1.025, .6);
  torso.add(head);
  part(head, copper, [0, 0, .035], [.31, .296, .292]);
  part(head, cream, [0, -.128, .21], [.215, .133, .185]);
  part(head, cream, [0, -.073, .295], [.155, .111, .192]);
  part(head, dark, [0, -.045, .461], [.086, .045, .053]);
  part(head, dark, [0, -.176, .335], [.107, .015, .039]);

  const earProfile = new THREE.Shape();
  earProfile.moveTo(-.101, 0);
  earProfile.quadraticCurveTo(-.091, .14, -.028, .249);
  earProfile.quadraticCurveTo(-.004, .287, .026, .232);
  earProfile.quadraticCurveTo(.092, .105, .107, -.018);
  earProfile.closePath();
  const earGeometry = keep(new THREE.ExtrudeGeometry(earProfile, {
    depth: .052, bevelEnabled: true, bevelThickness: .024, bevelSize: .018, bevelSegments: 3, curveSegments: 10,
  }));
  const earInset = keep(new THREE.ShapeGeometry(earProfile, 10));
  const ears = [];
  const eyes = [];
  for (const side of [-1, 1]) {
    part(head, cream, [side * .186, -.102, .18], [.132, .128, .125]);
    const eye = part(head, dark, [side * .171, .011, .237], [.042, .037, .028]);
    eyes.push(eye);
    part(head, cream, [side * .161, .077, .238], [.053, .019, .017]).rotation.z = side * -.24;
    const ear = new THREE.Group();
    ear.position.set(side * .19, .166, .005);
    head.add(ear);
    part(ear, rust, [0, 0, 0], [1, 1, 1], earGeometry);
    part(ear, earColor, [0, .035, .079], [.64, .71, 1], earInset);
    ears.push(ear);
  }

  const collar = keep(new THREE.TorusGeometry(.207, .032, 8, 26));
  part(torso, red, [0, .87, .5], [1, .96, 1], collar).rotation.x = Math.PI * .43;
  part(torso, brass, [0, .806, .718], [.04, .052, .019]);

  const tail = new THREE.Group();
  tail.position.set(0, .84, -.58);
  torso.add(tail);
  const curl = new THREE.CatmullRomCurve3([
    [0, 0, 0], [0, .14, -.17], [.022, .38, -.21], [.047, .55, -.07], [.073, .55, .113],
    [.089, .422, .202], [.081, .303, .13], [.056, .319, .028],
  ].map(p => new THREE.Vector3(...p)));
  const tailGeometry = keep(new THREE.TubeGeometry(curl, 32, .092, 11, false));
  const tailPoints = tailGeometry.attributes.position;
  const tailColors = [];
  const tailEnd = new THREE.Color('#edd2a3'), tailStart = new THREE.Color('#c7783f');
  for (let segment = 0; segment <= 32; segment++) {
    const t = segment / 32, center = curl.getPointAt(t);
    const taper = 1.12 - t * t * .79;
    tint.copy(tailStart).lerp(tailEnd, THREE.MathUtils.smoothstep(t, .56, .98));
    for (let ring = 0; ring <= 11; ring++) {
      const index = segment * 12 + ring;
      tailPoints.setXYZ(index, center.x + (tailPoints.getX(index) - center.x) * taper, center.y + (tailPoints.getY(index) - center.y) * taper, center.z + (tailPoints.getZ(index) - center.z) * taper);
      tailColors.push(tint.r, tint.g, tint.b);
    }
  }
  tailGeometry.setAttribute('color', new THREE.Float32BufferAttribute(tailColors, 3));
  tailGeometry.computeVertexNormals();
  part(tail, fur, [0, 0, 0], [1, 1, 1], tailGeometry);

  const legs = [];
  for (const side of [-1, 1]) for (const front of [true, false]) {
    const hip = new THREE.Group();
    const shin = new THREE.Group();
    hip.position.set(side * .192, .617, front ? .394 : -.413);
    shin.position.y = -.27;
    hip.add(shin);
    dog.add(hip);
    part(hip, front ? copper : rust, [0, -.105, front ? 0 : -.014], [front ? .091 : .132, .207, front ? .089 : .131]);
    part(shin, cream, [0, -.142, .005], [.071, .178, .071]);
    part(shin, cream, [0, -.293, .046], [.102, .055, .122]);
    legs.push({ hip, shin, front, phase: side === (front ? 1 : -1) ? 0 : Math.PI });
  }

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 64;
  const ctx = shadowCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  gradient.addColorStop(0, '#24190c65');
  gradient.addColorStop(.52, '#24190c38');
  gradient.addColorStop(1, '#24190c00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.14, 1.86)), keep(new THREE.MeshBasicMaterial({
    map: keep(new THREE.CanvasTexture(shadowCanvas)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  })));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = floor + .012;
  world.add(shadow);

  const goal = new THREE.Vector2(1.45, -2.5);
  let state = 'wander';
  let elapsed = 0;
  let duration = 6.3;
  let gait = 0;
  let seat = 0;
  let restCount = 0;
  let reactions = 0;
  let face = null;
  const random = (low, high) => THREE.MathUtils.lerp(low, high, Math.random());
  function begin(next, seconds) {
    state = next;
    elapsed = 0;
    duration = seconds;
  }

  function chooseGoal() {
    const inward = dog.position.x > 0 ? -1 : 1;
    goal.set(inward * random(.55, 2.05), random(-4.95, 1.65));
  }

  function wander() {
    chooseGoal();
    begin('wander', random(4.4, 7.6));
  }

  function rest() {
    restCount++;
    if (restCount % 3 === 1 || Math.random() < .23) begin('sit', random(2.5, 5.7));
    else if (Math.random() < .66) begin('sniff', random(1.2, 2.4));
    else begin('pause', random(.8, 1.85));
  }

  function react(camera, reduced) {
    reactions++;
    face = Math.atan2(camera.x - dog.position.x, camera.z - dog.position.z);
    begin('surprised', 1.34);
    if (reduced) pose(0, true);
  }

  function pose(time, reduced) {
    const walking = state === 'wander' && !reduced;
    const sniff = state === 'sniff' ? Math.min(1, elapsed * 3) : 0;
    const surprise = state === 'surprised' ? (reduced ? 1 : 1 - THREE.MathUtils.smoothstep(elapsed, .5, 1.3)) : 0;
    const hop = state === 'surprised' && !reduced ? Math.sin(Math.min(1, elapsed / .42) * Math.PI) * .155 : 0;
    const bob = walking ? Math.sin(gait * 2) * .019 : 0;
    torso.position.y = bob - seat * .18;
    torso.rotation.x = -.17 * seat + .07 * sniff;
    head.position.y = 1.025 - sniff * .285 + surprise * .065;
    head.rotation.x = sniff * .46 - surprise * .23 + Math.sin(time * 2.4) * (reduced ? 0 : .026);
    head.rotation.y = reduced ? surprise * .24 : Math.sin(time * 1.08) * (walking ? .046 : .17);
    head.rotation.z = surprise * -.13;
    tail.rotation.y = Math.sin(time * (surprise ? 14 : 6.3)) * (reduced ? 0 : surprise ? .26 : .13);
    tail.rotation.x = seat * .18 - surprise * .13;
    ears.forEach((ear, i) => {
      ear.rotation.z = (i === 0 ? 1 : -1) * (.29 - surprise * .21);
      ear.rotation.x = .07 + sniff * .19 - surprise * .16;
    });
    const blink = !reduced && !surprise && (time + .6) % 4.7 < .13;
    eyes.forEach(eye => { eye.scale.y = blink ? .007 : .037 + surprise * .012; });
    for (const { hip, shin, front, phase } of legs) {
      const wave = walking ? Math.sin(gait + phase) : 0;
      hip.rotation.x = wave * .324 + (front ? -.075 : -.95) * seat + surprise * (front ? -.12 : .11);
      hip.position.y = .617 - seat * (front ? .037 : .31);
      shin.rotation.x = walking ? Math.max(0, Math.cos(gait + phase)) * .42 : seat * (front ? .12 : 1.35);
    }
    dog.position.y = floor + hop;
    shadow.position.x = dog.position.x;
    shadow.position.z = dog.position.z;
    shadow.rotation.z = -dog.rotation.y;
    shadow.material.opacity = 1 - hop * 1.9;
  }

  function update(time, delta, reduced) {
    if (reduced) {
      pose(0, true);
      return;
    }
    elapsed += delta;
    if (elapsed >= duration) {
      if (state === 'wander') rest();
      else wander();
    }
    seat = THREE.MathUtils.damp(seat, state === 'sit' ? 1 : 0, 5.5, delta);
    let heading = face;
    if (state === 'wander') heading = Math.atan2(goal.x - dog.position.x, goal.y - dog.position.z);
    if (heading !== null && (state === 'wander' || state === 'surprised')) {
      const angle = Math.atan2(Math.sin(heading - dog.rotation.y), Math.cos(heading - dog.rotation.y));
      dog.rotation.y += Math.sign(angle) * Math.min(Math.abs(angle), delta * (state === 'surprised' ? 5.4 : 3.2));
      if (state === 'wander') {
        const distance = Math.hypot(goal.x - dog.position.x, goal.y - dog.position.z);
        if (distance < .19) rest();
        else {
          const speed = .94 * (1 - seat) * THREE.MathUtils.clamp(1 - Math.abs(angle) * .62, .13, 1);
          const step = Math.min(distance, speed * delta);
          dog.position.x += Math.sin(dog.rotation.y) * step;
          dog.position.z += Math.cos(dog.rotation.y) * step;
          dog.position.x = THREE.MathUtils.clamp(dog.position.x, -2.19, 2.19);
          dog.position.z = THREE.MathUtils.clamp(dog.position.z, -5.05, 1.78);
          gait = (gait + delta * (4 + 5.6 * speed)) % twoPi;
        }
      }
    }
    pose(time, false);
  }

  pose(0, true);
  return {
    dog, react, update,
    restAfterStillReaction() { begin('pause', 1); face = null; pose(0, true); },
    getState() {
      return { state, reactions, position: dog.position.toArray().map(value => +value.toFixed(3)) };
    },
  };
}
