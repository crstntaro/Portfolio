import * as THREE from './vendor/three.module.js';

const rings = 45;
const sides = 9;

export function createDojoDragon(keep) {
  const dragon = new THREE.Group();
  const jade = keep(new THREE.MeshLambertMaterial({ color: '#496c59' }));
  const pale = keep(new THREE.MeshLambertMaterial({ color: '#d8b878' }));
  const crest = keep(new THREE.MeshLambertMaterial({ color: '#28473c' }));
  const horn = keep(new THREE.MeshLambertMaterial({ color: '#f2d29a' }));
  const ink = keep(new THREE.MeshBasicMaterial({ color: '#221d17' }));
  const gold = keep(new THREE.MeshBasicMaterial({ color: '#f2c463' }));
  const orb = keep(new THREE.SphereGeometry(1, 11, 8));
  const spike = keep(new THREE.ConeGeometry(1, 1, 6));
  const cylinder = keep(new THREE.CylinderGeometry(.65, 1, 1, 6));
  const up = new THREE.Vector3(0, 1, 0);

  function part(parent, geometry, material, position, size) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }

  function branch(parent, from, to, width, material = horn) {
    const direction = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
    const branch = part(parent, cylinder, material, from, [width, direction.length(), width]);
    branch.position.addScaledVector(direction, .5);
    branch.quaternion.setFromUnitVectors(up, direction.normalize());
  }

  function whisker(side) {
    const points = [[.23, -.02, .62], [.53, -.12, .81], [.84, -.3, .56], [1.14, -.25, .14], [1.15, -.13, -.15]]
      .map(([x, y, z]) => new THREE.Vector3(x * side, y, z));
    const curve = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 12, .025, 5)), horn);
    return mesh;
  }

  const head = new THREE.Group();
  dragon.add(head);
  part(head, orb, jade, [0, .04, .06], [.43, .37, .53]);
  part(head, orb, jade, [0, -.06, .44], [.32, .2, .4]);
  part(head, orb, pale, [0, -.18, .42], [.26, .11, .32]);

  for (const side of [-1, 1]) {
    part(head, orb, jade, [side * .29, .12, .33], [.17, .16, .26]);
    part(head, orb, gold, [side * .449, .137, .395], [.037, .069, .083]);
    part(head, orb, ink, [side * .479, .137, .417], [.021, .049, .041]);
    part(head, orb, ink, [side * .148, .044, .754], [.055, .036, .024]);
    part(head, spike, crest, [side * .39, .02, -.19], [.12, .52, .18]).rotation.x = -1.2;
    branch(head, [side * .22, .23, -.16], [side * .3, .61, -.39], .084);
    branch(head, [side * .3, .61, -.39], [side * .4, .84, -.7], .055);
    branch(head, [side * .29, .57, -.38], [side * .36, .73, -.29], .04);
    head.add(whisker(side));
  }

  const frames = Array.from({ length: rings }, () => ({
    point: new THREE.Vector3(), tangent: new THREE.Vector3(),
    right: new THREE.Vector3(), top: new THREE.Vector3(),
  }));
  const skin = keep(new THREE.BufferGeometry());
  const positions = new THREE.BufferAttribute(new Float32Array(rings * sides * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const normals = new THREE.BufferAttribute(new Float32Array(rings * sides * 3), 3).setUsage(THREE.DynamicDrawUsage);
  skin.setAttribute('position', positions);
  skin.setAttribute('normal', normals);
  const indices = [[], []];
  for (let ring = 0; ring < rings - 1; ring++) {
    for (let side = 0; side < sides; side++) {
      const first = ring * sides + side;
      const next = ring * sides + (side + 1) % sides;
      const material = side >= 3 && side <= 5 ? 1 : 0;
      indices[material].push(first, next, next + sides, first, next + sides, first + sides);
    }
  }
  skin.setIndex(indices.flat());
  skin.addGroup(0, indices[0].length, 0);
  skin.addGroup(indices[0].length, indices[1].length, 1);
  const body = new THREE.Mesh(skin, [jade, pale]);
  body.frustumCulled = false;
  dragon.add(body);

  const spines = Array.from({ length: 15 }, (_, i) => {
    const fin = part(dragon, spike, crest, [0, 0, 0], [1, 1, 1]);
    return { mesh: fin, ring: 3 + i * 2 };
  });
  const legs = [8, 20].map(ring => {
    const pair = new THREE.Group();
    for (const side of [-1, 1]) {
      branch(pair, [side * .15, -.08, 0], [side * .39, -.33, -.12], .087, jade);
      branch(pair, [side * .39, -.33, -.12], [side * .44, -.44, .17], .064, jade);
      for (let toe = 0; toe < 3; toe++) {
        const x = side * (.36 + toe * .075);
        branch(pair, [x, -.44, .17], [x + side * .025, -.5, .29], .026);
      }
    }
    dragon.add(pair);
    return { mesh: pair, ring };
  });

  const track = new THREE.CatmullRomCurve3([
    [-10.1, 1.15, 2.8], [-8.7, 3.03, 1.0], [-4.7, 2.28, -2.5],
    [-1.92, .17, -.35], [1.7, -.17, 2.8], [5.05, 1.26, 2.0],
    [8.7, 2.55, -.65], [10.2, 1.1, -3.5], [7.05, -.24, -2.4],
    [3.4, .12, .9], [-2.2, -1.6, 1.2], [-6.9, -.9, -.9],
    [-9.85, .38, -1.6],
  ].map(point => new THREE.Vector3(...point)), true);
  const matrix = new THREE.Matrix4();
  const sample = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const windPhase = Math.random() * Math.PI * 2;

  function orient(object, frame) {
    matrix.makeBasis(frame.right, frame.top, frame.tangent);
    object.quaternion.setFromRotationMatrix(matrix);
    object.position.copy(frame.point);
  }

  function radius(ring) {
    return .065 + .25 * (1 - Math.pow(ring / (rings - 1), 2.1));
  }

  function update(time, flight) {
    const progress = flight?.progress ?? time * .066 + .08 + Math.sin(time * .53) * .013;
    const route = flight?.route ?? track;
    const ringSpacing = flight ? flight.bodySpan / (rings - 1) : .00285;
    for (let ring = 0; ring < rings; ring++) {
      const phase = progress - ring * ringSpacing;
      const frame = frames[ring];
      route.getPointAt(THREE.MathUtils.euclideanModulo(phase, 1), frame.point);
      frame.point.y += Math.sin(time * .95 - ring * .13) * .22 + Math.sin(time * .4 + windPhase) * .16;
      frame.point.z += Math.sin(time * .70 - ring * .095) * .27;
    }

    for (let ring = 0; ring < rings; ring++) {
      const frame = frames[ring];
      frame.tangent.subVectors(frames[Math.max(0, ring - 1)].point, frames[Math.min(ring + 1, rings - 1)].point).normalize();
      frame.right.crossVectors(up, frame.tangent).normalize();
      frame.top.crossVectors(frame.tangent, frame.right).normalize();
      const width = radius(ring);
      for (let side = 0; side < sides; side++) {
        const angle = side / sides * Math.PI * 2;
        normal.copy(frame.right).multiplyScalar(Math.sin(angle)).addScaledVector(frame.top, Math.cos(angle));
        sample.copy(frame.point).addScaledVector(normal, width);
        const index = ring * sides + side;
        positions.setXYZ(index, sample.x, sample.y, sample.z);
        normals.setXYZ(index, normal.x, normal.y, normal.z);
      }
    }
    positions.needsUpdate = normals.needsUpdate = true;

    orient(head, frames[0]);
    for (const { mesh, ring } of legs) orient(mesh, frames[ring]);
    for (const { mesh, ring } of spines) {
      const frame = frames[ring];
      const width = radius(ring);
      orient(mesh, frame);
      mesh.position.addScaledVector(frame.top, width * 1.12);
      mesh.scale.set(width * .45, width * 1.2, width * .65);
      mesh.rotateX(-.45);
    }
  }

  update(0);
  return { group: dragon, update, getPosition: () => head.position.clone().add(dragon.position) };
}
