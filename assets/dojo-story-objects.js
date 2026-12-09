import * as THREE from './vendor/three.module.js';

export const writingDeskZ = 2.35;

/** Original objects turn the room into a small narrative of learning and making. */
export function createDojoStoryObjects({ scene, resources, mat }) {
  const group = new THREE.Group(); scene.add(group);
  let active = 'hub', letterAmount = 0, letterTarget = 0;
  const own = value => { resources.add(value); return value; };
  const paint = (color, extra = {}) => own(new THREE.MeshStandardMaterial({ color, roughness: .8, ...extra }));
  const paper = paint('#eee3c7'), cloth = paint('#344e42');
  const portraitGroup = new THREE.Group();
  portraitGroup.position.set(0, 3.12, -7.10);
  group.add(portraitGroup);
  function mesh(geometry, material, parent = group, position = [0, 0, 0], rotation = [0, 0, 0]) {
    const item = new THREE.Mesh(own(geometry), material); item.position.set(...position); item.rotation.set(...rotation); item.castShadow = false; item.receiveShadow = true; parent.add(item); return item;
  }
  function block(w, h, d, material, parent, position, rotation) { return mesh(new THREE.BoxGeometry(w, h, d), material, parent, position, rotation); }
  function cylinder(radius, height, material, parent, position, rotation) { return mesh(new THREE.CylinderGeometry(radius, radius, height, 16), material, parent, position, rotation); }
  // A timber portrait frame identifies the profile station.
  block(2.87, 3.20, .14, mat.woodDark, portraitGroup, [0, 0, 0]);
  block(2.6, 2.93, .047, paper, portraitGroup, [0, 0, .08]);
  const portraitPlane = mesh(new THREE.PlaneGeometry(2.25, 2.53), paper, portraitGroup, [0, 0, .111]);
  const wire = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.92, 1.60, .034), new THREE.Vector3(0, 1.98, .034), new THREE.Vector3(.92, 1.60, .034),
  ]);
  mesh(new THREE.TubeGeometry(wire, 10, .013, 5, false), mat.woodDark, portraitGroup);

  // Training gear sits on a low timber rack along the wall, clear of the mats.
  const rack = new THREE.Group();
  rack.position.set(-6.15, 1.02, 3.42);
  rack.rotation.y = .48;
  group.add(rack);
  for (const side of [-1, 1]) {
    block(.27, .15, .94, mat.woodDark, rack, [side * 1.38, .11, 0]);
    block(.18, 1.55, .24, mat.wood, rack, [side * 1.38, .82, 0]);
  }
  for (const y of [.65, 1.23]) {
    block(3.17, .12, .26, mat.woodDark, rack, [0, y, 0]);
    const practiceWood = paint(y > 1 ? '#c19a5c' : '#9d663a');
    const points = [[-1.58, 0, 0], [-.72, -.025, 0], [.16, 0, 0], [1.12, .07, 0], [1.69, .16, 0]];
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    mesh(new THREE.TubeGeometry(curve, 18, .053, 8, false), practiceWood, rack, [0, y + .14, .145]);
    cylinder(.066, .61, cloth, rack, [-1.29, y + .13, .145], [0, 0, Math.PI / 2]);
    cylinder(.112, .04, mat.woodDark, rack, [-.97, y + .12, .145], [0, 0, Math.PI / 2]);
  }
  const gear = new THREE.Group();
  gear.position.set(-7.98, 1.18, 4.02);
  group.add(gear);
  for (let i = 0; i < 3; i++) {
    block(.79, .12, .55, i === 1 ? paper : cloth, gear, [0, .13 * i, 0], [0, i * .09, 0]);
    cylinder(.064, .76, i === 1 ? paper : cloth, gear, [0, .13 * i, .23], [0, 0, Math.PI / 2]);
  }

  // Contact is an invitation written on a small, unfolding letter.
  const letter = new THREE.Group(); letter.position.set(4.48, 1.71, writingDeskZ); letter.rotation.set(-Math.PI / 2, 0, -.1); group.add(letter);
  block(1.45, .92, .018, paper, letter, [0, 0, 0]);
  const flap = new THREE.Group(); flap.position.set(0, .45, .02); letter.add(flap);
  const flapShape = new THREE.Shape(); flapShape.moveTo(-.72, 0); flapShape.lineTo(.72, 0); flapShape.lineTo(0, -.51); flapShape.closePath();
  mesh(new THREE.ShapeGeometry(flapShape), paper, flap, [0, 0, .006]);
  cylinder(.09, .025, mat.vermilion, letter, [0, 0, .03], [Math.PI / 2, 0, 0]);

  function setStation(name, { instant = false } = {}) {
    active = name; letterTarget = name === 'contact' ? 1 : 0;
    if (instant) { letterAmount = letterTarget; flap.rotation.x = -Math.PI * .83 * letterAmount; }
  }
  function update(delta, paused) {
    letterAmount = paused ? letterTarget : THREE.MathUtils.damp(letterAmount, letterTarget, 4, delta);
    flap.rotation.x = -Math.PI * .83 * letterAmount;
  }
  function setPortrait(texture) {
    texture.repeat.set((2.25 / 2.53) / (1024 / 1014), 1); texture.offset.set((1 - texture.repeat.x) / 2, 0);
    portraitPlane.material = paint('#ffffff', { map: texture });
  }
  return { setStation, update, setPortrait, getState: () => ({ letterOpen: Number(letterAmount.toFixed(3)), practiceActive: active === 'practice' }) };
}
