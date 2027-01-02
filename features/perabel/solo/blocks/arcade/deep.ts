import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weldApart } from "@/features/perabel/games/table/stage/weld";
import { abyss } from "@/features/perabel/solo/blocks/arcade/abyss";
import { createBed, crusted, fillWater, openWater, submerge } from "@/features/perabel/solo/blocks/arcade/brine";
import { createCurrent, living, swaying } from "@/features/perabel/solo/blocks/arcade/lagoon/current";
import { createGiants } from "@/features/perabel/solo/blocks/arcade/lagoon/giants";
import { createJellies } from "@/features/perabel/solo/blocks/arcade/lagoon/jellies";
import { createShoals } from "@/features/perabel/solo/blocks/arcade/lagoon/shoals";
import { createDeepShow } from "@/features/perabel/solo/blocks/arcade/lagoon/show";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { kelp } from "@/features/perabel/solo/blocks/arcade/lagoon/kelp";
import { dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { furnish } from "@/features/perabel/solo/blocks/arcade/reef";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const BED = -13.6;
const WATER = 0x0a5a7c;

/** The floor of a warm sea: a reef, weed that sways, shoals of fish, jellyfish, and the ribs of an old ship. */
export function createDeep(scene: THREE.Scene, detailed: boolean, _renderer: THREE.WebGLRenderer, _tell: Tell, _rich: boolean, life: Life) {
  const stuff = createStuff(detailed), deep = group(scene, [0, 0, 0]), time = { value: 0 }, current = createCurrent(time), random = seeded(27);
  const high = (x: number, z: number) => BED + (Math.sin(x * .09 + 1) * Math.sin(z * .07) * 1.8 + Math.sin(x * .21 + z * .16) * .5) * Math.min(1, Math.max(0, Math.hypot(x, z) - 14) / 24) + Math.max(0, -z - 45) * .05;
  // Sand with ripples
  const ground = new THREE.PlaneGeometry(320, 240, 120, 90).rotateX(-Math.PI / 2).translate(0, 0, -50), lie = ground.getAttribute("position");
  for (let i = 0; i < lie.count; i++) lie.setY(i, high(lie.getX(i), lie.getZ(i)));
  ground.computeVertexNormals();
  put(deep, ground, createBed(detailed)).userData.moves = true;
  const rock = crusted(stuff("rock", 0x8a9896, .95, {}, { fine: .8 })), tones = [0xd9616c, 0xd9854a, 0x8a66b8, 0xd6b25a, 0xc8608f, 0x55ab9a], corals: THREE.Material[] = tones.map(color => living(color, false)), pale = tones.map(color => living(color, true));
  const boulder = (at: Place3, size: number, wide = 1.4, fine = 14) => {
    const made = dent(lump(size, fine), spot => { const [x, y, z] = [spot.x / size, spot.y / size, spot.z / size]; return 1 + .2 * Math.sin(x * 3 + at[0]) * Math.sin(y * 4 + 1) + .1 * Math.sin(z * 6 + x * 4 + at[0]) + .045 * Math.sin(x * 13 + at[0]) * Math.sin(y * 11) * Math.sin(z * 12) - .05 * Math.abs(Math.sin(y * 7 + x * 2)); }).scale(wide, .8, 1);
    put(deep, made, rock, at);
  };
  /** Three kinds of coral: branches, heads with furrows, and tubes. */
  const coral = (kind: number, at: Place3, size: number, made: THREE.Material, far = false) => {
    const root = group(deep, at, random() * 6), tip = pale[corals.indexOf(made)];
    if (kind === 0) {
      const grow = (from: THREE.Vector3, way: THREE.Vector3, long: number, left: number) => {
        const to = from.clone().addScaledVector(way, long);
        put(root, stem([[from.x, from.y, from.z], [(from.x + to.x) / 2 + .1 * long, (from.y + to.y) / 2, (from.z + to.z) / 2], [to.x, to.y, to.z]], (t, a) => long * (.15 - t * .045) * (1 + .09 * Math.sin(a * 5 + t * 14)), far ? 5 : 14, far ? 7 : 12), made);
        if (!left) { put(root, dent(lump(long * .17, far ? 2 : 3), at => 1 + .12 * Math.sin(at.x * 40 / long) * Math.sin(at.y * 37 / long)), tip, [to.x, to.y, to.z]); return; }
        for (let i = 0; i < 3; i++) grow(to, way.clone().add(new THREE.Vector3(Math.cos(i * 2.1 + left) * .7, .3, Math.sin(i * 2.1 + left) * .7)).normalize(), long * .72, left - 1);
      };
      grow(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), size * .42, detailed ? 2 : 1);
    } else if (kind === 1) {
      // Winding furrows, like a brain
      const head = dent(new THREE.SphereGeometry(size * .62, far ? 30 : size > 2.6 ? 84 : 48, far ? 18 : size > 2.6 ? 56 : 32), at => { const [x, y, z] = [at.x / size, at.y / size, at.z / size]; const bend = Math.sin(x * 7 + Math.sin(z * 6) * 1.6) + Math.sin(y * 8 + Math.sin(x * 5) * 1.8) + Math.sin(z * 7 + Math.sin(y * 7) * 1.4); return 1 + .05 * Math.sin(x * 3 + 1) + .035 * Math.tanh(Math.sin(bend * 5.5) * 2.2); }).scale(1, .76, 1);
      put(root, head, made, [0, size * .2, 0]);
    } else for (let i = 0; i < 7; i++) {
      const tall = size * (.5 + random() * .7), r = size * .13, tubeOf = lathe([[r * .7, 0], [r * .95, tall * .3], [r, tall * .6], [r * 1.12, tall * .92], [r * 1.32, tall], [r * 1.2, tall * 1.02], [r * .95, tall * .95], [r * .6, tall * .5], [0, tall * .4]], far ? 14 : 27);
      put(root, dent(tubeOf, at => 1 + .05 * Math.sin(Math.atan2(at.z, at.x) * 9 + at.y * 2 / size)), made, [Math.cos(i * 2.4) * size * .3, 0, Math.sin(i * 2.4) * size * .3], { x: (random() - .5) * .3, z: (random() - .5) * .3 });
    }
  };
  for (const [x, z, size] of [[-25, -16, 5], [-33, -10, 6.5], [28, -18, 6], [36, -9, 5], [-14, -44, 6], [17, -50, 7.5], [-52, -44, 12], [56, -50, 13]]) {
    boulder([x, high(x, z) + size * .2, z], size);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, r = size * (i % 2 ? 1.15 : .55), cx = x + Math.cos(a) * r * 1.3, cz = z + Math.sin(a) * r; coral(i % 3, [cx, i % 2 ? high(cx, cz) : high(x, z) + size * .85, cz], size * (.42 + random() * .3), corals[Math.floor(random() * 6)]); }
  }
  for (const [kind, x, z, size, tone] of [[1, -17, -4, 3, 3], [2, 17.5, -5, 3.4, 2], [0, -20.5, 0, 3.6, 0], [0, 21, 1, 3.4, 4]]) coral(kind, [x, high(x, z), z], size, corals[tone]);
  // Ribs of a ship, a mast, a jar and a chest of gold
  const old = stuff("wood", 0x86694a, .95, { side: THREE.DoubleSide }, { depth: 2.2 }), brass = stuff("metal", 0xe0ac4d, .35, { metalness: .9, emissive: 0x3a2404 }), clay = stuff("stone", 0xb0714c, .9, {}, { depth: 1.4 }), ship = group(deep, [-6, BED + 1, -66], .75);
  for (let i = 0; i < 9; i++) { const wide = 13 - Math.abs(i - 4) * 1.6, tall = 20 - i % 3 * 5; for (const s of [-1, 1]) put(ship, tube([[(i - 4) * 7, 0, 0], [(i - 4) * 7, 3, s * wide * .8], [(i - 4) * 7, tall, s * wide]], .8), old); }
  // What is left of the planks on its far side
  for (let k = 0; k < 7; k++) { const from = -31 + (k * 5) % 9, long = 60 - (k * 7) % 5 * 5 - k * 2, up = 3.4 + k * 2.1; put(ship, dent(new THREE.BoxGeometry(long, 1.85, .5, 24, 1, 1), at => 1 + .03 * Math.sin(at.x * .9 + k)), old, [from + long / 2, up, -9.6 - Math.min(3, k * .55)], { x: -.1 }); }
  put(ship, box(66, 1.6, 2), old, [0, 0, 0]);
  put(ship, rod(1, 42, .7, 14), old, [8, 17, 0], { z: -.42 });
  put(ship, rod(.5, 22, .4, 12), old, [13, 28, 0], { x: 1.2 });
  const chest = group(deep, [13.5, BED, -9], -.5);
  shade(chest, 0, .15, 0, 10, 8, .6);
  put(chest, box(5, 2.6, 3.4), old, [0, 1.2, 0]);
  const lid = group(chest, [0, 2.5, -1.7]);
  lid.rotation.x = -1.15;
  put(lid, new THREE.CylinderGeometry(1.7, 1.7, 5, 30, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), old, [0, 0, 1.7]);
  for (const x of [-2, 0, 2]) put(lid, new THREE.CylinderGeometry(1.78, 1.78, .4, 30, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), brass, [x, 0, 1.7]);
  put(chest, slab(1, .3, 1.1, .1, .05), brass, [0, 2.4, 1.8]);
  for (const x of [-2, 2]) put(chest, box(.4, 2.7, 3.5), brass, [x, 1.2, 0]);
  for (let i = 0; i < 46; i++) put(chest, rod(.36, .1, .36, 14), brass, [(random() - .5) * 4.2, 2.5 + random() * .7, (random() - .5) * 2.6], { x: random() * 1.2, z: random() * 1.2 });
  for (let i = 0; i < 7; i++) put(chest, rod(.36, .1, .36, 14), brass, [(random() - .5) * 7, .1, 2.4 + random() * 2]);
  put(deep, lathe([[0, 0], [.8, 0], [1.9, 1.8], [2, 3.2], [1, 4.8], [.7, 5.6], [1, 6]], 28), clay, [-13.5, BED + 1.2, -10], { z: 1.25, y: .5 });

  // Weed: blades that bend more the higher they are
  const sway = (material: THREE.Material, strength: number) => swaying(material, strength, current);
  const veins = picture(64, 256, c => { const across = c.createLinearGradient(0, 0, 64, 0); across.addColorStop(0, "#a8b48c"); across.addColorStop(.42, "#ffffff"); across.addColorStop(.5, "#c9d49a"); across.addColorStop(.58, "#ffffff"); across.addColorStop(1, "#a8b48c"); c.fillStyle = across; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? "#2f401a22" : "#fff8d833"; c.fillRect(random() * 64, random() * 256, 1 + random() * 2, 4 + random() * 22); } });
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), at = new THREE.Vector3(), axis = new THREE.Vector3(0, 1, 0);
  for (const [color, many, long, wide, strength] of [[0x3d8a58, 170, 7, .55, .014], [0x7d7a34, 21, 15, 1.5, .006], [0x6aa87a, 240, 2.6, .28, .03]] as const) {
    const tall = long > 12, blade = tall ? kelp(long, detailed ? 26 : 14, wide) : new THREE.PlaneGeometry(1, long, 4, 22).translate(0, long / 2, 0), p = blade.getAttribute("position");
    // A rib in the middle, edges that ripple, and a point at the top
    if (!tall) for (let i = 0; i < p.count; i++) { const t = p.getY(i) / long, u = p.getX(i) * 2, half = wide / 2 * Math.min(1, .35 + t * 2.4) * Math.sqrt(Math.max(0, 1 - t ** 3)); p.setX(i, u * half + Math.sin(t * 9) * wide * .22); p.setZ(i, Math.abs(u) * half * .4 + Math.sin(t * 34 + u * 1.5) * wide * .16 * Math.abs(u)); }
    if (!tall) blade.computeVertexNormals();
    const weed = new THREE.InstancedMesh(blade, sway(new THREE.MeshStandardMaterial({ color, roughness: .55, side: THREE.DoubleSide, map: veins, emissive: color, emissiveIntensity: .12 }), strength), many);
    for (let i = 0; i < many; i++) {
      const patch = tall ? 3 + i % 6 : i % 9, x = (patch % 2 ? 1 : -1) * (15 + patch * 5.4) + (random() - .5) * 8, z = (patch < 3 ? -4 : -14 - patch * 5) + (random() - .5) * 9;
      weed.setMatrixAt(i, matrix.compose(at.set(x, high(x, z) - .1, z), turn.setFromAxisAngle(axis, random() * 6), size.setScalar(.6 + random() * .7)));
    }
    weed.frustumCulled = false;
    weed.userData.moves = true;
    deep.add(weed);
  }
  const giants = createGiants(deep, detailed), shoals = createShoals(deep, high, detailed, giants.giants), jellies = createJellies(deep, BED, detailed);
  const { swim } = furnish({ deep, stuff, random, high, sway, detailed, rock, corals });
  const around = abyss({ deep, detailed, stuff, random, high, sway, rock, corals, boulder, coral });
  fillWater(deep, current, BED, detailed);
  put(deep, new THREE.SphereGeometry(300, 40, 24), openWater(current)).userData.moves = true;
  weldApart(deep);
  submerge(deep, current, detailed);
  deep.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0xbfeaff, 0x2c5560, 1.3));
  const above = new THREE.DirectionalLight(0xe2fbff, 2.1);
  above.position.set(-14, 60, 18);
  scene.add(above);
  scene.fog = new THREE.Fog(WATER, 260, 900);
  scene.background = new THREE.Color(WATER);
  const show = createDeepShow({ life, current, shoals, jellies, giants, floor: BED, narrow: innerWidth < innerHeight }); let last = -1;
  function step(seconds: number) {
    const passed = last < 0 ? 0 : Math.min(.05, Math.max(0, seconds - last)); last = time.value = seconds;
    shoals.step(seconds, passed); jellies.step(seconds, passed, current.dim.value);
    swim(seconds);
    around.swim(seconds);
  }
  step(4.2);
  return {
    step, flows: true, feel: show.feel, move: (passed: number) => show.step(passed / 1000),
    air: {
      // Shafts of light sink slanting through the water.
      light: `uniform float time, dim;
        vec3 lightAt(vec3 here) {
          vec2 at = here.xz + here.y * vec2(0.34, 0.16);
          float shaft = smoothstep(0.5, 0.78, noise3(vec3(at * 0.11, time * 0.12)) * 0.65 + noise3(vec3(at * 0.33 + 5.0, time * 0.2)) * 0.35);
          return vec3(0.4, 0.95, 0.88) * (1.0 - 0.9 * dim) * (0.05 + shaft) * smoothstep(-15.0, 26.0, here.y) * smoothstep(2.0, -14.0, here.z);
        }`,
      uniforms: { dim: current.dim },
    },
  };
}
