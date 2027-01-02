import * as THREE from "three";
import { box, group, lathe, put, rod, tube } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { body, dent, dye, fin, join, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { ruinOf } from "@/features/perabel/solo/blocks/arcade/lagoon/current";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Reef = { deep: THREE.Group; stuff: Stuff; random: () => number; high: (x: number, z: number) => number; sway: (material: THREE.Material, strength: number) => THREE.Material; detailed: boolean; rock: THREE.Material; corals: THREE.Material[] };

/** What else lives and lies on the floor of the sea: a sunken temple, anemones, sea fans, a clam with its pearl, an anchor, a turtle and a ray. */
export function furnish({ deep, stuff, random, high, sway, detailed, rock, corals }: Reef) {
  // Columns of a temple, some of them broken, with grooves and capitals, and a fallen lintel with the name of its sea
  const marble = ruinOf(stuff("stone", 0xb9c4b8, .85, {}, { fine: .7, depth: 1.5 })), temple = group(deep, [34, 0, -62], -.3);
  const column = ([x, z]: [number, number], tall: number, whole: boolean) => {
    const y = high(34 + x, -62 + z), root = group(temple, [x, y - .6, z]);
    for (const [r, h, at] of [[3.3, 1.1, .5], [2.8, .8, 1.4]]) put(root, rod(r, h, r, 32), marble, [0, at, 0]);
    const shaft = new THREE.CylinderGeometry(1.75, 2.15, tall, 80, 18).translate(0, tall / 2, 0);
    put(root, dent(shaft, at => { const a = Math.atan2(at.z, at.x), r = Math.hypot(at.x, at.z), k = r > 1 ? 1 - .05 * Math.abs(Math.sin(a * 10)) : 1; return at.y > tall - .1 && !whole ? k * (1 - .05 * (1 + Math.sin(a * 3))) : k; }), marble, [0, 1.8, 0]);
    if (whole) { put(root, lathe([[1.7, 0], [2, .3], [1.9, .6], [3, 1.6], [3, 2], [0, 2]], 40), marble, [0, tall + 1.6, 0]); put(root, box(6.4, 1, 6.4), marble, [0, tall + 4, 0]); }
  };
  column([-15, 0], 21, true); column([-4, 0], 21, true); column([7, -2], 12, false); column([17, 1], 17, false); column([-13, -14], 9, false);
  put(temple, box(19, 3, 5.6), marble, [-9.5, high(25, -62) + 27.3, 0], { z: -.02 });
  put(temple, dent(new THREE.CylinderGeometry(1.9, 2.1, 13, 60, 6), at => 1 - .05 * Math.abs(Math.sin(Math.atan2(at.z, at.x) * 10)) * Number(Math.hypot(at.x, at.z) > 1)), marble, [4, high(38, -50) + 1.4, 12], { z: 1.5, y: .5 });
  // Anemones: soft arms in a ring that the water combs, each with fish of its own
  const arm = new THREE.CapsuleGeometry(.09, 1.5, 4, 8).translate(0, .8, 0), place = new THREE.Object3D();
  for (const [x, z, size, tone] of [[-22.5, -7, 1.5, 0xff8fc0], [23.5, -8, 1.7, 0xb6ff8a], [-30, -4, 1.2, 0x9f9bff], [31, -3, 1.3, 0xffb46a]] as const) {
    const many = detailed ? 90 : 46, y = high(x, z), made = new THREE.InstancedMesh(arm, sway(new THREE.MeshStandardMaterial({ color: tone, roughness: .4, emissive: tone, emissiveIntensity: .28 }), .09), many);
    for (let i = 0; i < many; i++) {
      const r = Math.sqrt(i / many), a = i * 2.4;
      place.position.set(x + Math.cos(a) * r * size, y + size * (.62 - r * .25), z + Math.sin(a) * r * size); place.rotation.set(Math.sin(a) * r * .8, 0, -Math.cos(a) * r * .8); place.scale.setScalar(size * (.75 + random() * .4)); place.updateMatrix();
      made.setMatrixAt(i, place.matrix);
    }
    made.frustumCulled = false; made.userData.moves = true;
    deep.add(made);
    put(deep, dent(lathe([[0, 0], [1, 0], [.82, .5], [1.06, .8], [0, .84]], 36), at => 1 + .05 * Math.sin(Math.atan2(at.z, at.x) * 12)).scale(size, size, size), corals[3], [x, y - .1, z]);
  }
  // Sea fans: flat nets of fine branches
  const net = picture(512, 512, c => {
    const grow = (x: number, y: number, a: number, long: number, wide: number) => {
      if (wide < .8 || long < 7) return;
      const tx = x + Math.cos(a) * long, ty = y + Math.sin(a) * long;
      c.lineWidth = wide; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
      for (const turn of [-.42, .1, .5]) if (random() > .12) grow(tx, ty, a + turn + (random() - .5) * .24, long * (.72 + random() * .12), wide * .68);
    };
    c.clearRect(0, 0, 512, 512); c.strokeStyle = "#ffffff"; c.lineCap = "round"; grow(256, 510, -1.57, 104, 17);
  });
  for (const [x, z, size, tone, turn] of [[-27, -13, 9, 0xb45cff, .3], [-40, -24, 13, 0xff5f86, -.2], [29.5, -14, 10, 0xff8a3c, -.35], [43, -26, 14, 0xa24dff, .2], [16.5, -26, 8, 0xff5fae, .1]] as const) {
    const fan = new THREE.PlaneGeometry(size, size, 10, 10).translate(0, size / 2, 0), at = fan.getAttribute("position");
    for (let i = 0; i < at.count; i++) at.setZ(i, Math.cos(at.getX(i) / size * 2.6) * size * .12);
    fan.computeVertexNormals();
    const coat = new THREE.MeshStandardMaterial({ color: tone, map: net, alphaTest: .35, side: THREE.DoubleSide, roughness: .7, emissive: tone, emissiveIntensity: .22 });
    coat.userData.alive = 1;
    const made = put(deep, fan, coat, [x, high(x, z) - .4, z], { y: turn });
    made.userData.moves = true;
  }
  // A giant clam that lies half open, with its pearl
  const clam = group(deep, [-15.5, high(-15.5, -7) + .2, -7], .5), shell = stuff("shell", 0xe9dfd0, .5, { side: THREE.DoubleSide }, { depth: 1.8, scatter: 0xffc0a0 }), flesh = stuff("glaze", 0x3f78d8, .3, { emissive: 0x1a3a8a });
  for (const s of [0, 1]) { const half = dent(new THREE.SphereGeometry(2.6, 72, 20, 0, Math.PI * 2, 0, 1.5).scale(1.35, .62, 1), at => 1 + .08 * Math.cos(Math.atan2(at.x, at.z + 2.4) * 15) * Math.min(1, Math.hypot(at.x, at.z) / 2)); put(clam, half, shell, [0, s ? 1.1 : .9, 0], s ? { x: -.62 } : { x: Math.PI }); }
  put(clam, dent(new THREE.TorusGeometry(2.35, .34, 12, 90).rotateX(Math.PI / 2).scale(1.3, 1, .96), at => 1 + .05 * Math.sin(Math.atan2(at.z, at.x) * 22)), flesh, [0, 1, .05]);
  put(clam, new THREE.SphereGeometry(.72, 36, 26), new THREE.MeshPhysicalMaterial({ color: 0xfff6ee, roughness: .12, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, emissive: 0x554a48 }), [0, 1.25, .5]);
  // An anchor in the sand with its chain
  const iron = stuff("metal", 0x6f5a4a, .8, { metalness: .5 }, { depth: 2.2 }), anchor = group(deep, [24, high(24, -3) + 4.4, -3.5], -.5);
  anchor.rotation.z = .42;
  put(anchor, rod(.34, 9, .28, 16), iron); put(anchor, rod(.24, 5, .24, 14), iron, [0, 3.4, 0], { z: Math.PI / 2 }); put(anchor, new THREE.TorusGeometry(.72, .17, 12, 32), iron, [0, 5.2, 0]);
  put(anchor, stem([[-3.7, -2.1, 0], [-2.7, -3.9, 0], [0, -4.7, 0], [2.7, -3.9, 0], [3.7, -2.1, 0]], t => .2 + .24 * Math.sin(Math.PI * t), 40, 14), iron);
  for (const s of [-1, 1]) put(anchor, new THREE.ConeGeometry(.85, 1.7, 4).scale(1, 1, .35), iron, [s * 3.55, -2, 0], { z: s * .5 });
  for (let i = 0; i < 15; i++) { const x = 22 - i * .62, z = -3.6 + Math.sin(i * .7) * 1.2; put(deep, new THREE.TorusGeometry(.42, .12, 8, 20).scale(1.35, 1, 1), iron, [x, high(x, z) + .25 + Math.max(0, 3 - i) * 1.4, z], { x: i % 2 ? 1.5 : .2, y: .3 }); }
  // Stars, urchins and shells on the sand, and pots that the ship has lost
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .36 : 1, a = i * Math.PI / 5; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })), starry = new THREE.ExtrudeGeometry(star, { depth: .1, bevelSize: .13, bevelThickness: .16, bevelSegments: 4 }).rotateX(-Math.PI / 2);
  for (const [x, z, size, tone] of [[-19, 2, 1.1, 1], [17, 4, .9, 0], [-14, 5.5, .7, 4], [27.5, .5, 1, 3], [-25, 1, .8, 3], [13.5, 6, .6, 1]]) put(deep, starry.clone().scale(size, size, size), corals[tone], [x, high(x, z) + .1, z], { y: x });
  const spine = new THREE.ConeGeometry(.045, 1.1, 5).translate(0, .8, 0), dark = stuff("plastic", 0x35204a, .5), urchins: THREE.BufferGeometry[] = [];
  for (const [x, z, size] of [[-21, -1, .7], [20, -1.5, .8], [-28.5, 1.5, .9], [15.5, 1.5, .55]]) {
    const y = high(x, z) + size * .5;
    urchins.push(new THREE.SphereGeometry(size * .6, 16, 12).translate(x, y, z));
    for (let i = 0; i < 70; i++) { const u = 1 - i / 60, r = Math.sqrt(Math.max(0, 1 - u * u)), a = i * 2.4; place.position.set(x, y, z); place.scale.setScalar(size); place.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * r, u, Math.sin(a) * r).normalize()); place.updateMatrix(); urchins.push(spine.clone().applyMatrix4(place.matrix)); }
  }
  put(deep, join(urchins), dark);
  const clay = stuff("stone", 0xb0714c, .9, {}, { depth: 1.5 });
  for (const [x, z, size, tilt] of [[-31, -34, 1.5, 1.4], [-26, -37, 1.3, .15], [20, -36, 1.4, 1.1]]) {
    const pot = group(deep, [x, high(x, z) + size, z], x); pot.rotation.z = tilt; pot.scale.setScalar(size);
    put(pot, lathe([[0, -1], [.5, -1], [1.8, 1.4], [2, 2.8], [1.1, 4.3], [.65, 4.9], [.7, 5.9], [1, 6.2], [.6, 6]], 36), clay);
    for (const s of [-1, 1]) put(pot, tube([[s * .7, 5.6, 0], [s * 1.7, 5.4, 0], [s * 1.8, 3.7, 0]], .17), clay);
  }
  for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * (14 + random() * 26), z = 6 - random() * 24, r = .25 + random() * .5; put(deep, dent(lump(r, 4), at => 1 + .14 * Math.sin(at.x * 5 / r + i)).scale(1.4, .6, 1), rock, [x, high(x, z) + r * .2, z]); }

  // A turtle and a ray that swim their rounds
  const skin = stuff("leather", 0x7d9a5c, .6, {}, { fine: 1.4, depth: 1.2 }), plates = picture(256, 256, c => {
    c.fillStyle = "#4a3a1e"; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const cx = x * 64 + y % 2 * 32, cy = y * 56, glow = c.createRadialGradient(cx, cy, 3, cx, cy, 34); glow.addColorStop(0, "#c99a4a"); glow.addColorStop(.6, "#8a6a30"); glow.addColorStop(1, "#5c4622"); c.fillStyle = glow; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(cx + Math.cos(k * 1.047 + .52) * 33, cy + Math.sin(k * 1.047 + .52) * 33); c.fill(); }
  }), turtle = group(deep, [0, 0, 0]), flippers: THREE.Mesh[] = [];
  put(turtle, new THREE.SphereGeometry(2.3, 44, 18, 0, Math.PI * 2, 0, 1.62).scale(1.22, .52, 1), stuff("shell", 0xffffff, .4, { map: plates }, { depth: 1 }));
  put(turtle, new THREE.SphereGeometry(2.24, 32, 10).scale(1.18, .2, .95), stuff("shell", 0xe8d9a4, .6), [0, -.05, 0]);
  put(turtle, body([[4.5, .3, 0, 0, 0], [4.4, .3, .26, .2, .24], [3.9, .36, .5, .4, .42], [3.3, .25, .48, .42, .42], [2.6, .05, .5, .4, .5], [2, 0, .3, .3, .4]], 30, 22), skin);
  for (const s of [-1, 1]) {
    put(turtle, new THREE.SphereGeometry(.1, 12, 10), stuff("glaze", 0x0a0d10, .1), [4.1, .5, s * .38]);
    for (const [x, long, k] of [[1.6, 3.4, 0], [-1.9, 1.7, 1]]) { const root = group(turtle, [x, -.05, s * 1.6]); flippers.push(put(root, fin([[.5, 0, 0, -.5, 0, 0, .3], [.5 - k * .4, .1, s * long * .4, -.8, .1, s * long * .4, .22], [-.2, .1, s * long * .8, -1.3, .1, s * long * .75, .12], [-1.1, 0, s * long, -1.4, 0, s * long, .03]], 16, 14), skin)); }
  }
  turtle.scale.setScalar(1.15);
  const wing = new THREE.PlaneGeometry(2, 2, 40, 26).rotateX(-Math.PI / 2), spots = wing.getAttribute("position");
  for (let i = 0; i < spots.count; i++) { const z = spots.getZ(i), x = spots.getX(i), w = Math.abs(z), front = 1.5 * (1 - w ** 1.5) + .1 * (1 - w), rear = -1.2 * (1 - w ** .75); spots.setXYZ(i, THREE.MathUtils.lerp(rear, front, (x + 1) / 2), .34 * (1 - w) ** 2 * (1 - x * x), z * 3.1); }
  wing.computeVertexNormals();
  const ray = group(deep, [0, 0, 0]); put(ray, dye(wing, (_, __, out) => out.set(0x3d5a78)), stuff("leather", 0xffffff, .5, { vertexColors: true, side: THREE.DoubleSide }, { depth: .8 })); const flat = Float32Array.from(spots.array);
  put(ray, tube([[-1.1, .05, 0], [-3, .1, .1], [-5.4, 0, -.2]], .05), stuff("leather", 0x2a3f55, .6));
  ray.scale.setScalar(1.7);
  turtle.userData.moves = ray.userData.moves = true;
  for (const [x, z, s] of [[-24, -20, 11], [30, -22, 10]]) shade(deep, x, high(x, z) + .1, z, s, s, .3);

  return {
    swim(seconds: number) {
      const a = seconds * .09 + 2.5;
      turtle.position.set(Math.cos(a) * 32, 7 + Math.sin(seconds * .2) * 3, -25 + Math.sin(a) * 15);
      turtle.rotation.set(0, -Math.atan2(Math.cos(a) * 15, -Math.sin(a) * 32), Math.sin(seconds * .4) * .1);
      flippers.forEach((each, i) => { const s = i < 2 ? -1 : 1; each.rotation.x = s * Math.sin(seconds * 1.5 - i % 2 * .8) * (i % 2 ? .25 : .5); });
      const b = -seconds * .07 + .6;
      ray.position.set(Math.cos(b) * 46, 15 + Math.sin(seconds * .15) * 3, -46 + Math.sin(b) * 20);
      ray.rotation.set(0, -Math.atan2(-Math.cos(b) * 20, Math.sin(b) * 46), 0);
      for (let i = 0; i < spots.count; i++) { const w = Math.abs(flat[i * 3 + 2]) / 3.1; spots.setY(i, flat[i * 3 + 1] + Math.sin(seconds * 1.7 - w * 1.9 + flat[i * 3] * .4) * w * w * 1.15); }
      spots.needsUpdate = true;
    },
  };
}
