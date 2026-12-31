import * as THREE from "three";
import type { Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, matte, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { createBanners } from "@/features/perabel/solo/blocks/arcade/banner";
import { beach, createOcean, SAND, SUN, WATER } from "@/features/perabel/solo/blocks/arcade/ocean";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { weld } from "@/features/perabel/games/table/stage/weld";

const HAZE = 0xbfe6f2;

function palm(parent: THREE.Object3D, at: Place3, high: number, lean: number, bark: THREE.Material, green: THREE.Material[], seed: number) {
  const made = group(parent, at, seed), random = seeded(seed + 3), top: Place3 = [lean, high, 0];
  put(made, tube([[0, -4, 0], [lean * .12, high * .35, 0], [lean * .45, high * .7, 0], top], high * .024), bark);
  for (let i = 0; i < 11; i++) {
    const long = high * (.44 + random() * .14), blade = new THREE.PlaneGeometry(long * .2, long, 2, 9).translate(0, long / 2, 0).rotateX(Math.PI / 2 - .5), place = blade.getAttribute("position");
    for (let k = 0; k < place.count; k++) {
      const out = place.getZ(k) / long;
      place.setY(k, place.getY(k) - out * out * long * (.75 + random() * .02) - Math.abs(place.getX(k)) * .5);
      place.setX(k, place.getX(k) * Math.sin(Math.min(1, out * 1.05 + .12) * Math.PI) * 1.2);
    }
    blade.computeVertexNormals();
    put(made, blade, green[i % green.length], top, { y: i / 11 * Math.PI * 2 + random() * .3 });
  }
  for (let i = 0; i < 4; i++) put(made, new THREE.SphereGeometry(high * .03, 10, 8), bark, [lean + Math.cos(i * 1.7) * high * .035, high * .975, Math.sin(i * 1.7) * high * .035]);
}

/** A beach on a warm sea: waves that roll in, palms, clouds, an island, a boat, gulls and now and then a dolphin. */
export function createSea(scene: THREE.Scene, detailed: boolean) {
  const { time, water, sky, mirror } = createOcean(detailed), stuff = createStuff(detailed), sea = group(scene, [0, 0, 0]);
  const dome = put(sea, new THREE.SphereGeometry(1400, 40, 24), sky);
  const surface = put(sea, new THREE.PlaneGeometry(2600, 2600, detailed ? 260 : 150, detailed ? 260 : 150).rotateX(-Math.PI / 2), water, [0, WATER, 0]);
  surface.renderOrder = -1;
  // Most of the net of the surface lies near the player, where its waves are seen.
  const net = surface.geometry.getAttribute("position");
  for (let i = 0; i < net.count; i++) for (const axis of [0, 2]) { const at = net.getComponent(i, axis) / 1300; net.setComponent(i, axis, Math.sign(at) * Math.abs(at) ** 2.2 * 1300); }
  for (const each of [dome, surface]) { each.frustumCulled = false; each.userData.moves = true; }

  // Sand, dark where the waves have been
  const grains = picture(512, 512, c => {
    const random = seeded(31);
    c.fillStyle = "#f3dcaa"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15000; i++) { c.fillStyle = ["#fff3d255", "#c99d5e44", "#e8c98c66"][i % 3]; c.fillRect(random() * 512, random() * 512, 2, 2); }
  });
  grains.wrapS = grains.wrapT = THREE.RepeatWrapping;
  grains.repeat.set(15, 7);
  const ground = new THREE.PlaneGeometry(420, 190, 150, 110).rotateX(-Math.PI / 2).translate(0, 0, -35), lie = ground.getAttribute("position"), tint = new Float32Array(lie.count * 3);
  for (let i = 0; i < lie.count; i++) {
    const high = beach(lie.getX(i), lie.getZ(i)), damp = THREE.MathUtils.smoothstep(high, WATER + .2, WATER + 1.15);
    lie.setY(i, high);
    tint.set([.62 + .38 * damp, .55 + .45 * damp, .46 + .54 * damp], i * 3);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  ground.computeVertexNormals();
  put(sea, ground, stuff("stone", 0xffffff, .92, { map: grains, vertexColors: true }, { fine: .27, depth: 1.1 })).userData.moves = true;
  const sand = matte(0xf4dea6), bush = matte(0x3f9a4c), bark = stuff("wood", 0x8d6a45, .85, {}, { depth: 1.6 }), rock = matte(0x8f8a84), post = matte(0x9b6b3d);
  const leaves = [0x3aa34a, 0x2c8a43, 0x57b552].map(color => stuff("leather", color, .5, { side: THREE.DoubleSide }, { fine: .4, depth: .6, scatter: 0x9fd04a }));
  palm(sea, [-30, SAND, -20], 33, 7, bark, leaves, 4);
  palm(sea, [-37, SAND, -27], 25, -4, bark, leaves, 9);
  palm(sea, [39, SAND, -25], 30, -8, bark, leaves, 14);

  // Things for a day at the beach
  const white = finish(0xffffff, .4), coral = finish(0xff6b4a, .4), sun = finish(0xffcf3f, .4), aqua = finish(0x1fb8d0, .35);
  const stripes = picture(512, 256, c => ["#ffffff", "#ff6b4a", "#ffffff", "#ffcf3f", "#ffffff", "#1fb8d0"].forEach((color, i) => { c.fillStyle = color; c.fillRect(i * 86, 0, 87, 256); }));
  shade(sea, -17.6, SAND + .2, -3.6, 7, 6, .5);
  put(sea, new THREE.SphereGeometry(2.1, 32, 24), finish(0xffffff, .3, { map: stripes, clearcoat: .6 }), [-18, SAND + 2.05, -4], { x: .5, z: .5 });
  const parasol = group(sea, [25, SAND, -13]);
  parasol.rotation.set(.1, 0, .16);
  shade(sea, 24, SAND + .2, -12, 17, 11, .5);
  put(parasol, rod(.22, 13, .22, 12), white, [0, 6.2, 0]);
  for (let i = 0; i < 12; i++) put(parasol, new THREE.ConeGeometry(6.6, 3.1, 3, 1, true, i * Math.PI / 6, Math.PI / 6), stuff("cloth", i % 2 ? 0xffffff : 0xff6b4a, .85, { side: THREE.DoubleSide }, { scatter: 0xffb08a }), [0, 12, 0]);
  put(parasol, new THREE.SphereGeometry(.4, 12, 10), sun, [0, 13.7, 0]);
  const towel = picture(256, 128, c => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#1fb8d0"; c.fillRect(i * 32, 0, 32, 128); } });
  put(sea, new THREE.PlaneGeometry(8.5, 4.4).rotateX(-Math.PI / 2), stuff("cloth", 0xffffff, .95, { map: towel }, { fine: .7, depth: 1.6 }), [20.5, SAND + .2, -8], { y: -.25 });
  const board = group(sea, [-23.5, SAND + 5.6, -13]);
  board.rotation.set(-.1, .3, -.09);
  put(board, new THREE.SphereGeometry(1, 28, 24).scale(1.75, 7, .3), aqua);
  put(board, new THREE.SphereGeometry(1, 28, 24).scale(1.1, 6.5, .33), white);
  put(board, box(.22, 12.8, .7), coral);
  shade(sea, -23.5, SAND + .2, -12.4, 6, 4.4, .5);
  const pail = group(sea, [15.6, SAND + .1, -.5]);
  pail.scale.setScalar(.42);
  shade(pail, 0, .2, 0, 13, 13, .5);
  put(pail, lathe([[0, 0], [2.4, 0], [3.3, 5.6], [3.6, 5.7], [3.5, 6], [3, 5.8], [2.2, .4], [0, .4]], 28), coral);
  put(pail, tube([[-3.3, 5.6, 0], [-2.6, 9, 0], [0, 10.4, 0], [2.6, 9, 0], [3.3, 5.6, 0]], .2), white);
  put(pail, new THREE.SphereGeometry(2.9, 18, 10).scale(1, .5, 1), matte(0xf0d9a0), [0, 5.2, 0]);
  const castle = group(sea, [-14.5, SAND, -9.5]), packed = stuff("stone", 0xe2c07f, .95, {}, { depth: 1.6 });
  put(castle, box(5, 2, 4), packed, [0, 1, 0]);
  for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) {
    put(castle, rod(1, 3.3, .85, 16), packed, [x, 1.6, z]);
    put(castle, new THREE.ConeGeometry(1, 1.3, 16), packed, [x, 3.9, z]);
  }
  put(castle, rod(.06, 2.4, .06, 6), white, [0, 3.1, 0]);
  put(castle, box(1.3, .8, .06), coral, [.65, 3.9, 0]);
  shade(sea, -14.5, SAND + .2, -8.8, 10, 8, .5);
  for (const [x, z, material] of [[-13, 1.5, coral], [18.5, 2.5, sun]] as const) {
    const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .4 : 1, a = i * Math.PI / 5; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
    put(sea, new THREE.ExtrudeGeometry(star, { depth: .1, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 }).rotateX(-Math.PI / 2), material, [x, SAND + .2, z], { y: x });
  }

  // An island on the left, a rock with a lighthouse on the right
  const island = group(sea, [-235, WATER - 6, -330]);
  put(island, new THREE.SphereGeometry(1, 40, 16).scale(150, 19, 74), sand);
  for (const [x, y, z, r] of [[-40, 16, -12, 34], [8, 15, -22, 27], [44, 12, -14, 22]]) put(island, new THREE.IcosahedronGeometry(r, 3).scale(1, .58, .8), bush, [x, y, z]);
  for (const [x, z, high, lean] of [[34, 18, 74, 18], [62, 10, 60, 22], [-8, 24, 84, -16], [-52, 26, 66, -20], [90, 4, 48, 14]]) palm(island, [x, 13, z], high, lean, bark, leaves, Math.round(x + 100));
  const cape = group(sea, [150, WATER - 7, -470]), cliff = matte(0xc9bda9, { vertexColors: true, flatShading: true });
  // Broken rock, wet and dark at the water, with grass where it is flat
  for (const [x, z, r, high, own] of [[0, 0, 62, 34, 1], [52, 14, 34, 20, 5], [-52, 10, 36, 17, 9], [18, 34, 26, 12, 14]]) {
    const made = new THREE.CylinderGeometry(r * .62, r, high, 40, 12), at = made.getAttribute("position"), tone = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), up = py / high + .5, a = Math.atan2(pz, px), step = Math.abs((up * 5 + Math.sin(a * 3 + own)) % 1 - .5);
      const k = 1 + Math.sin(a * 5 + own) * .1 + Math.sin(a * 11 + own * 2 + up * 5) * .07 + Math.sin(a * 23 + up * 9) * .035 + step * .1;
      at.setXYZ(i, px * k, py + (up > .95 ? Math.sin(px * .2 + own) * 1.1 : 0), pz * k);
      const wet = THREE.MathUtils.smoothstep(up, .2, .42), green = up > .95 ? 1 : 0;
      tone.set(green ? [.52, .72, .34] : [.42 + .58 * wet, .4 + .55 * wet, .38 + .5 * wet], i * 3);
    }
    made.setAttribute("color", new THREE.BufferAttribute(tone, 3));
    made.computeVertexNormals();
    put(cape, made, cliff, [x, high / 2, z]).userData.moves = true;
  }
  // The lighthouse: a tower that narrows in one line, a gallery with a rail, a lantern behind glass and a dome
  const tower = group(cape, [0, 33, 0]), iron = finish(0x2c3a44, .5), brick = finish(0xffffff, .6, { map: picture(256, 1024, c => {
    const random = seeded(63);
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#f4efe4" : "#c8402f"; c.fillRect(0, i * 205, 256, 206); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? "#ffffff18" : "#3a201018"; c.fillRect(random() * 256, random() * 1024, 1 + random() * 3, 4 + random() * 40); }
    c.strokeStyle = "#0000001c"; c.lineWidth = 1;
    for (let y = 0; y < 1024; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
  }) });
  put(tower, lathe([[14.5, 0], [14.5, 3], [12.6, 4], [12.6, 5]], 48), rock);
  put(tower, lathe([[12, 5], [10.6, 22], [9.5, 42], [8.7, 62], [8.2, 78]], 48), brick);
  put(tower, lathe([[8.2, 76], [9, 78], [11.6, 80.4], [11.8, 81.6], [0, 81.6]], 48), white);
  for (const y of [83.4, 85.6]) put(tower, new THREE.TorusGeometry(11.3, .22, 6, 48).rotateX(Math.PI / 2), iron, [0, y, 0]);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; put(tower, rod(.2, 4.2, .2, 6), iron, [Math.cos(a) * 11.3, 83.6, Math.sin(a) * 11.3]); }
  put(tower, lathe([[6.6, 81.6], [6.6, 84.4], [0, 84.4]], 32), coral);
  put(tower, rod(5.9, 9, 5.9, 24), new THREE.MeshPhysicalMaterial({ color: 0xcfeaf2, roughness: .08, transparent: true, opacity: .34 }), [0, 88.9, 0]);
  put(tower, new THREE.SphereGeometry(2.5, 20, 14).scale(1, 1.4, 1), stuff("glaze", 0xfff0bd, .2, { emissive: 0xffd676, emissiveIntensity: 2 }), [0, 88.8, 0]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; put(tower, rod(.24, 9, .24, 6), iron, [Math.cos(a) * 6, 88.9, Math.sin(a) * 6]); }
  put(tower, lathe([[7.4, 93], [7.5, 93.9], [6.4, 96.2], [4.2, 98.4], [1.6, 99.8], [1, 100], [1, 101.6], [0, 102.2]], 40), coral);
  put(tower, rod(.18, 7, .1, 6), iron, [0, 105, 0]);
  put(tower, slab(5, 1.2, 8.4, .4, .1), post, [0, 13.4, 11.6], { x: -.08 });
  for (const [y, r] of [[30, 10.3], [48, 9.4], [66, 8.7]]) put(tower, box(2.2, 3.6, 1), iron, [0, y, r]);
  // The house of the keeper
  const home = group(cape, [-26, 33, 6], .35);
  put(home, box(22, 9, 13), white, [0, 4.5, 0]);
  const gable = new THREE.Shape([[-8, 0], [8, 0], [0, 7]].map(([x, y]) => new THREE.Vector2(x, y)));
  put(home, new THREE.ExtrudeGeometry(gable, { depth: 24, bevelEnabled: false }).translate(0, 0, -12).rotateY(Math.PI / 2), coral, [0, 8.8, 0]);
  put(home, box(2, 6, 2), rock, [7, 15, 0]);
  for (const x of [-7, 0, 7]) put(home, x ? box(3, 3.4, .4) : box(3, 6.4, .4), iron, [x, x ? 5 : 3.2, 6.6]);

  // Whatever moves by itself
  const boat = group(sea, [-70, WATER, -290], .5), gulls: { bird: THREE.Group; wings: THREE.Mesh[] }[] = [], cloth = matte(0xffffff, { side: THREE.DoubleSide });
  boat.userData.moves = true;
  put(boat, new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(30, 11, 9), white, [0, 6, 0]);
  put(boat, new THREE.CylinderGeometry(1, 1, .8, 28).scale(30, 1, 9), matte(0xb9824c), [0, 6, 0]);
  put(boat, rod(.7, 74), post, [2, 42, 0]);
  for (const [points, color] of [[[[4, 12], [4, 76], [31, 14]], cloth], [[[0, 14], [0, 70], [-27, 13]], matte(0xff8a62, { side: THREE.DoubleSide })]] as const) put(boat, new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))), color);
  for (let i = 0; i < 6; i++) {
    const bird = group(sea, [0, 0, 0]), wings = [-1, 1].map(side => put(bird, new THREE.PlaneGeometry(6.4, 1.9).rotateX(-Math.PI / 2).translate(side * 3.2, 0, 0), cloth));
    put(bird, new THREE.SphereGeometry(1, 10, 8).scale(.75, .7, 2.3), white);
    bird.userData.moves = true;
    gulls.push({ bird, wings });
  }
  const dolphin = group(sea, [0, 0, 0]), grey = finish(0x5b8fae, .25, { clearcoat: .6 });
  dolphin.userData.moves = true;
  put(dolphin, tube([[-13, -5, 0], [-6, 1, 0], [2, 3, 0], [9, .5, 0], [13, -3.4, 0]], 2.7), grey);
  put(dolphin, new THREE.SphereGeometry(2.75, 16, 12).scale(1.5, 1, 1), grey, [12.6, -3.2, 0], { z: -.7 });
  put(dolphin, rod(.95, 5, .45, 12), grey, [16.6, -6.9, 0], { z: -2.4 });
  put(dolphin, new THREE.ConeGeometry(2.1, 5, 4).scale(1, 1, .25), grey, [0, 7, 0], { z: .5 });
  put(dolphin, new THREE.ConeGeometry(4.4, 5, 3).scale(.6, 1, 1.4).rotateZ(Math.PI / 2), grey, [-14.4, -6.6, 0], { z: .9 });
  // A flag tells how the wind blows.
  put(sea, rod(.2, 21, .16, 10), white, [-21.5, SAND + 10, -17]);
  const flags = createBanners(sea, [{ at: [-21.4, SAND + 20, -17], w: 6.4, h: 4, flag: true, bar: white, wind: { x: 74, y: 9, z: -14 }, cloth: stuff("cloth", 0xffffff, .85, { map: stripes, side: THREE.DoubleSide }, { scatter: 0xffc8a0 }) }]);
  weld(sea);
  sea.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0xe6f7ff, 0x7fc0bf, 1.05));
  const day = new THREE.DirectionalLight(0xfff0d2, 1.5);
  day.position.set(-50, 90, 80);
  scene.add(day);
  scene.fog = new THREE.Fog(HAZE, 500, 3200);
  scene.background = new THREE.Color(HAZE);
  function step(seconds: number) {
    time.value = seconds;
    flags.step(seconds);
    boat.position.y = WATER + Math.sin(seconds * .9) * 1.3;
    boat.position.x = -70 + Math.sin(seconds * .05) * 40;
    boat.rotation.z = Math.sin(seconds * .8) * .045;
    gulls.forEach(({ bird, wings }, i) => {
      const turn = seconds * (.16 + i * .013) + i * 1.9, wide = 70 + i * 16;
      bird.position.set((i % 2 ? 95 : -100) + Math.cos(turn) * wide, 62 + i * 9 + Math.sin(seconds * .5 + i) * 5, -190 + Math.sin(turn) * 50);
      bird.rotation.y = -turn;
      const flap = Math.sin(seconds * 6 + i * 2) * (Math.sin(seconds * .6 + i) > -.2 ? .5 : .06) + .12;
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
    });
    // Every few seconds it leaps out of the water once.
    const leap = seconds % 9 / 1.9, x = Math.floor(seconds / 9) % 2 ? 92 : -128;
    dolphin.visible = leap < 1;
    dolphin.position.set(x + (leap - .5) * 74, WATER - 12 + Math.sin(leap * Math.PI) * 38, -150);
    dolphin.rotation.z = .95 - leap * 1.9;
  }
  step(4.2);
  return {
    step, flows: true,
    reflect(mirrors: Mirrors) { mirror(mirrors, surface); },
    air: {
      // Gaps between palms and clouds let the sun through in slanting shafts.
      light: `uniform vec3 sun; uniform float time;
        vec3 lightAt(vec3 here) {
          vec3 across = normalize(cross(sun, vec3(0.0, 1.0, 0.0))), over = cross(across, sun);
          vec2 at = vec2(dot(here, across), dot(here, over));
          float shaft = smoothstep(0.42, 0.72, noise3(vec3(at * vec2(0.16, 0.1), time * 0.06)) * 0.7 + noise3(vec3(at * 0.4, 7.0)) * 0.3);
          return vec3(1.0, 0.93, 0.76) * (0.02 + shaft) * smoothstep(0.0, -14.0, here.z) * smoothstep(${(SAND - 2).toFixed(1)}, ${(SAND + 8).toFixed(1)}, here.y) * smoothstep(130.0, 20.0, -here.z);
        }`,
      uniforms: { sun: { value: SUN } },
    },
  };
}
