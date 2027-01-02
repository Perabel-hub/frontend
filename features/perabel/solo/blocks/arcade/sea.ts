import * as THREE from "three";
import type { Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { createBanners } from "@/features/perabel/solo/blocks/arcade/banner";
import { createDolphins } from "@/features/perabel/solo/blocks/arcade/dolphin";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { beach, createOcean, edgeAt, SAND, SUN, WATER } from "@/features/perabel/solo/blocks/arcade/ocean";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createBrig } from "@/features/perabel/solo/blocks/arcade/sea/brig";
import { createFlock } from "@/features/perabel/solo/blocks/arcade/sea/flock";
import { createSeaShow } from "@/features/perabel/solo/blocks/arcade/sea/show";
import { createSand } from "@/features/perabel/solo/blocks/arcade/sands";
import { createCoast } from "@/features/perabel/solo/blocks/arcade/coast";
import { createLand, landAt, steepAt, thick } from "@/features/perabel/solo/blocks/arcade/land";
import { breezy } from "@/features/perabel/solo/blocks/arcade/growth";
import { createShore } from "@/features/perabel/solo/blocks/arcade/shore";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { body, dent, dye, fin, frond, join, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { createVillage } from "@/features/perabel/solo/blocks/arcade/village";
import { createWhale } from "@/features/perabel/solo/blocks/arcade/whale";
import { createWoods, type Woods } from "@/features/perabel/solo/blocks/arcade/woods";
import { weldApart } from "@/features/perabel/games/table/stage/weld";

const HAZE = 0xbfe6f2;

/** A palm: a trunk with the rings of old leaves, a crown of feathered fronds, some of them dry, and coconuts. */
function palm(parent: THREE.Object3D, at: Place3, high: number, lean: number, bark: THREE.Material, green: THREE.Material[], nut: THREE.Material, seed: number, far = false) {
  const made = group(parent, at, seed), random = seeded(seed + 3), top: Place3 = [lean, high, 0], rings = far ? 24 : 150;
  put(made, stem([[0, -4, 0], [lean * .1, high * .3, 0], [lean * .42, high * .68, 0], top], t => high * (.021 + .02 * (1 - t) ** 5 + .006 * Math.max(0, t - .92) / .08) * (far ? 1 : 1 + .09 * (1 - t * 26 % 1)), rings, far ? 8 : 18), bark);
  const many = far ? 11 : 17;
  for (let i = 0; i < many; i++) {
    const old = i >= many - 3, long = high * (.42 + random() * .12), young = i % 3 === 0;
    put(made, frond(long, { pairs: far ? 9 : 26, rise: old ? -.15 : young ? .85 : .42, droop: old ? .75 : young ? .9 : .82, wide: old ? .16 : .3, thin: far ? .05 : .022, seed: seed * 31 + i }), green[old ? green.length - 1 : i % (green.length - 1)], [top[0], top[1] - (old ? high * .015 : 0), 0], { y: i * 2.4 + random() * .4 });
  }
  if (far) return;
  for (let i = 0; i < 6; i++) put(made, new THREE.SphereGeometry(high * .023, 16, 12).scale(1, 1.18, 1), nut, [lean + Math.cos(i * 1.1) * high * .036, high * (.962 - i % 2 * .02), Math.sin(i * 1.1) * high * .036]);
}
/** A sail filled by the wind, sewn from strips. `w` is where its lower corner lies from the mast. */
function sail(w: number, h: number, belly: number) {
  const made = new THREE.PlaneGeometry(1, 1, 16, 24), place = made.getAttribute("position");
  for (let i = 0; i < place.count; i++) {
    const u = place.getX(i) + .5, v = place.getY(i) + .5, wide = (1 - v) ** 1.08 + .015;
    place.setXYZ(i, u * wide * w, v * h - u * (1 - v) * 1.5, Math.sin(u * Math.PI) * Math.sin(Math.min(1, v + .12) * Math.PI) * belly);
  }
  made.computeVertexNormals();
  return made;
}

/** Woods on the mountains: thick in some places and open in others, pines on dry crests, bushes at the edges, nothing on bare rock or between the houses. */
function forest(woods: Woods, detailed: boolean) {
  const random = seeded(91), many = detailed ? 5200 : 1700;
  for (let i = 0; i < many; i++) {
    const s = i % 2 ? 1 : -1, u = 168 + random() ** 1.3 * 470, x = s * u, z = -330 + random() * 500, y = landAt(x, z);
    if (y < WATER + 5 || steepAt(x, z) > .95) continue;
    const town = u < (s > 0 ? 334 : 306) && z > (s > 0 ? -140 : -100) && z < (s > 0 ? 90 : 58) && u > 205, wild = thick(x, z) + (random() - .5) * .12;
    if (town ? random() > .2 : wild < .36) { if (random() < (town ? .3 : .6)) woods.plant("bush", x, y - .4, z, 3 + random() * 3.4); continue; }
    const pine = random() < (y > 50 ? .6 : .3);
    woods.plant(town ? (random() < .4 ? "cypress" : "bush") : pine ? "pine" : "oak", x, y - .5, z, town ? 5 + random() * 6 : (pine ? 15 : 12) + random() * 8);
  }
  for (let i = 0; i < (detailed ? 420 : 160); i++) {
    const x = -235 + (random() - .5) * 250, z = -330 + (random() - .5) * 120, y = landAt(x, z);
    if (y > WATER + 7 && steepAt(x, z) < 1) woods.plant(random() < .4 ? "bush" : random() < .4 ? "pine" : "oak", x, y - .5, z, 7 + random() * 10);
  }
  for (let i = 0; i < 90; i++) { const x = 150 + (random() - .5) * 170, z = -470 + (random() - .5) * 80, y = landAt(x, z); if (y > WATER + 12 && steepAt(x, z) < .7 && Math.hypot((x - 138) / 1.9, z + 468) > 17) woods.plant(random() < .75 ? "bush" : "pine", x, y - .5, z, 5 + random() * 7); }
}

/** A beach on a warm sea: waves that roll in, palms, clouds, an island, a boat, gulls and now and then a dolphin. */
export function createSea(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer, tell: Tell, _rich: boolean, life: Life) {
  const { time, water, sky, swell, mirror, dispose } = createOcean(renderer, detailed, life.waves), gale = { value: 0 }, stuff = createStuff(detailed), sea = group(scene, [0, 0, 0]);
  const dome = put(sea, new THREE.SphereGeometry(1400, 40, 24), sky);
  const surface = put(sea, new THREE.PlaneGeometry(2600, 2600, detailed ? 340 : 180, detailed ? 340 : 180).rotateX(-Math.PI / 2), water, [0, WATER, 0]);
  surface.renderOrder = -1;
  // Most of the net of the surface lies near the player, where its waves are seen.
  const net = surface.geometry.getAttribute("position");
  for (let i = 0; i < net.count; i++) for (const axis of [0, 2]) { const at = net.getComponent(i, axis) / 1300; net.setComponent(i, axis, Math.sign(at) * Math.abs(at) ** 2.2 * 1300); }
  for (const each of [dome, surface]) { each.frustumCulled = false; each.userData.moves = true; }

  const ground = new THREE.PlaneGeometry(460, 200, 200, 130).rotateX(-Math.PI / 2).translate(0, 0, -35), lie = ground.getAttribute("position");
  for (let i = 0; i < lie.count; i++) lie.setY(i, beach(lie.getX(i), lie.getZ(i)));
  ground.computeVertexNormals();
  put(sea, ground, createSand(time, detailed, swell)).userData.moves = true;
  const sand = stuff("sand", 0xf0d9a4, .95, {}, { fine: .06 }), bark = breezy(stuff("wood", 0xa68e72, .9, {}, { fine: 1.4, depth: 3 }), time, SAND, false, gale), rock = stuff("rock", 0xa39c93, .9, {}, { fine: .5 }), post = stuff("wood", 0x9b6b3d, .5);
  const nut = breezy(stuff("fur", 0x6b4a2c, .85, {}, { fine: 1.6 }), time, SAND, false, gale), woods = createWoods(sea, time, detailed), land = createLand(sea, detailed);
  water.uniforms.land.value = land.map;
  const leaves = [0x4aa53f, 0x2f8a3d, 0x6cb648, 0xb08d4a].map(color => breezy(stuff("foliage", color, .42, { side: THREE.DoubleSide }, { depth: .5, scatter: 0xa6d64a }), time, SAND, true, gale));
  palm(sea, [-30, SAND, -20], 33, 7, bark, leaves, nut, 4);
  palm(sea, [-37, SAND, -27], 25, -4, bark, leaves, nut, 9);
  palm(sea, [39, SAND, -25], 30, -8, bark, leaves, nut, 14);
  // Shells and pebbles that the sea has left, and a log
  const shells = [0xfbe6d4, 0xf3b9a0, 0xe8d9c6].map(color => stuff("shell", color, .35, {}, { fine: 1.5, scatter: 0xffc0a0 })), random = seeded(77);
  for (let i = 0; i < 34; i++) {
    const x = (random() - .5) * 74, z = -14 + random() * 25, r = .16 + random() * .22, y = beach(x, z);
    if (Math.abs(x) < 12 && z < 3) continue;
    if (i % 3) put(sea, dent(new THREE.SphereGeometry(r, 14, 10).scale(1.3, .6, 1), at => 1 + .12 * Math.sin(at.x * 9 + i)), rock, [x, y + r * .2, z], { y: i });
    else put(sea, dent(new THREE.SphereGeometry(r * 1.6, 40, 10, 0, Math.PI * 2, 0, 1.3).scale(1, .55, 1), at => 1 + .07 * Math.cos(Math.atan2(at.z, at.x) * 14)), shells[i / 3 % 3 | 0], [x, y - r * .1, z], { x: .2, y: i });
  }
  const drift = stuff("bark", 0xc9b8a0, .95, {}, { fine: .9 });
  put(sea, stem([[28, SAND + .4, 2], [32, SAND + .7, .6], [36, SAND + .5, .8], [41, SAND + 1.7, -1]], (t, a) => (.75 - t * .4) * (1 + .1 * Math.sin(a * 3 + t * 9)), 60, 16), drift);
  put(sea, stem([[33.4, SAND + .8, .6], [34.6, SAND + 2, 1.4], [35, SAND + 3.1, 1.2]], t => .3 * (1 - t * .7), 20, 10), drift);

  // What the last flood has left: weed in loose tangles, and broken coral
  const weed = [0x5d5a2c, 0x3f5a34, 0x7a4a2c].map(color => stuff("leather", color, .4, {}, { fine: 1.2 })), reef = [0xfff1e6, 0xff9d8a].map(color => stuff("shell", color, .7, {}, { fine: 2.5 }));
  for (let i = 0; i < (detailed ? 22 : 12); i++) {
    const x = (random() - .5) * 120, z = edgeAt(x) + 2.5 + random() * 3.5, many = 2 + Math.floor(random() * 4);
    for (let k = 0; k < many; k++) { const a = random() * 6.28, long = 1.2 + random() * 2.2; put(sea, stem(Array.from({ length: 5 }, (_, n): Place3 => { const px = x + Math.cos(a) * long * (n / 4 - .5) + Math.sin(n * 2.1 + k) * .22, pz = z + Math.sin(a) * long * (n / 4 - .5) + Math.cos(n * 1.7 + i) * .22; return [px, beach(px, pz) + .07 + .05 * Math.sin(n * 2), pz]; }), t => .075 * (1 - t * .6), 18, 6), weed[(i + k) % 3]); }
  }
  for (let i = 0; i < 9; i++) {
    const x = (i % 2 ? 1 : -1) * (13 + random() * 30), z = -17 + random() * 15, y = beach(x, z);
    for (let k = 0; k < 4; k++) { const a = k * 1.6 + i; put(sea, stem([[x, y + .1, z], [x + Math.cos(a) * .4, y + .3, z + Math.sin(a) * .4], [x + Math.cos(a + .5) * .8, y + .35 + k * .08, z + Math.sin(a + .5) * .8]], t => .12 * (1 - t * .35), 12, 8), reef[i % 2]); }
  }

  // Things for a day at the beach
  const white = finish(0xffffff, .4), coral = finish(0xff6b4a, .4), sun = finish(0xffcf3f, .4);
  const stripes = picture(512, 256, c => ["#ffffff", "#ff6b4a", "#ffffff", "#ffcf3f", "#ffffff", "#1fb8d0"].forEach((color, i) => { c.fillStyle = color; c.fillRect(i * 86, 0, 87, 256); }));
  shade(sea, -17.6, SAND + .2, -3.6, 7, 6, .5);
  put(sea, new THREE.SphereGeometry(2.1, 32, 24), finish(0xffffff, .3, { map: stripes, clearcoat: .6 }), [-18, SAND + 2.05, -4], { x: .5, z: .5 });
  const parasol = group(sea, [25, SAND, -13]), canvas = [0xff6b4a, 0xffffff].map(color => stuff("cloth", color, .85, { side: THREE.DoubleSide }, { fine: .8, scatter: 0xffb08a }));
  parasol.rotation.set(.1, 0, .16);
  shade(sea, 24, SAND + .2, -12, 17, 11, .5);
  put(parasol, rod(.2, 14, .2, 14), post, [0, 6.7, 0]);
  // Cloth that hangs between eight ribs, with a frill along its edge
  for (let i = 0; i < 8; i++) {
    const panel = new THREE.PlaneGeometry(1, 1, 12, 14), place = panel.getAttribute("position");
    for (let k = 0; k < place.count; k++) {
      const u = place.getX(k) + .5, v = Math.min(1, (.5 - place.getY(k)) * 1.12), hang = Math.max(0, (.5 - place.getY(k)) * 1.12 - 1), a = (i + u) / 8 * Math.PI * 2, r = 6.9 * Math.sin(v * 1.35) / Math.sin(1.35) * (1 - .06 * Math.sin(u * Math.PI) * v);
      place.setXYZ(k, Math.cos(a) * r, 13.4 - (1 - Math.cos(v * 1.35)) * 4.1 - .34 * Math.sin(u * Math.PI) * v - hang * 6.5 * (.75 + .25 * Math.abs(Math.sin(u * Math.PI * 3))), Math.sin(a) * r);
    }
    panel.computeVertexNormals();
    put(parasol, panel, canvas[i % 2]);
    const a = i / 8 * Math.PI * 2, at = (v: number): Place3 => [Math.cos(a) * 6.85 * Math.sin(v * 1.35) / Math.sin(1.35), 13.32 - (1 - Math.cos(v * 1.35)) * 4.1, Math.sin(a) * 6.85 * Math.sin(v * 1.35) / Math.sin(1.35)];
    put(parasol, stem([at(0), at(.35), at(.7), at(1)], () => .07, 14, 6), white);
    put(parasol, new THREE.SphereGeometry(.16, 10, 8), white, at(1));
  }
  put(parasol, lathe([[.5, 13.3], [.42, 13.7], [.16, 13.9], [.3, 14.2], [.22, 14.5], [0, 14.6]], 20), sun);
  const towel = picture(256, 128, c => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#1fb8d0"; c.fillRect(i * 32, 0, 32, 128); } });
  const spread = new THREE.PlaneGeometry(8.5, 4.4, 60, 30).rotateX(-Math.PI / 2), folds = spread.getAttribute("position");
  for (let i = 0; i < folds.count; i++) { const x = folds.getX(i), z = folds.getZ(i); folds.setY(i, .1 * Math.sin(x * 1.3 + z * .7) * Math.sin(z * 1.6) + (x > 3.4 ? (x - 3.4) ** 1.4 * .8 : 0)); }
  spread.computeVertexNormals();
  put(sea, spread, stuff("cloth", 0xffffff, .95, { map: towel, side: THREE.DoubleSide }, { fine: .9, depth: 1.6 }), [20.5, SAND + .55, -8], { y: -.25 });
  const board = group(sea, [-23.5, SAND + 5.6, -13]);
  board.rotation.set(-.1, .3, -.09);
  // Shaped foam under glass: a point in front, a kick, three fins and a line for the foot
  const deck = picture(256, 1024, c => {
    c.fillStyle = "#19a9c4"; c.fillRect(0, 0, 256, 1024);
    c.fillStyle = "#f7f2e6"; c.beginPath(); c.moveTo(0, 620); c.bezierCurveTo(90, 520, 170, 700, 256, 560); c.lineTo(256, 700); c.bezierCurveTo(170, 830, 90, 640, 0, 760); c.fill();
    c.fillStyle = "#ff6b4a"; c.beginPath(); c.moveTo(0, 690); c.bezierCurveTo(90, 580, 170, 780, 256, 640); c.lineTo(256, 670); c.bezierCurveTo(170, 800, 90, 610, 0, 725); c.fill();
    c.fillStyle = "#ffcf3f"; c.beginPath(); c.arc(128, 300, 46, 0, 7); c.fill();
    for (let i = 0; i < 12; i++) { c.save(); c.translate(128, 300); c.rotate(i * Math.PI / 6); c.fillRect(-5, 56, 10, 26); c.restore(); }
    c.fillStyle = "#6b4427"; c.fillRect(126, 0, 4, 1024);
  });
  const foam = body([[7.1, .25, 0, 0, 0], [6.9, .2, .07, .06, .3], [6, .08, .15, .14, .92], [4, 0, .2, .2, 1.5], [1, -.02, .23, .22, 1.8], [-2, 0, .23, .21, 1.76], [-4.8, .04, .19, .17, 1.4], [-6.4, .12, .12, .1, .84], [-7, .18, .06, .05, .42], [-7.1, .2, 0, 0, 0]], 60, 28), lies = foam.getAttribute("position"), shown = foam.getAttribute("uv");
  for (let i = 0; i < lies.count; i++) shown.setXY(i, lies.getZ(i) / 3.7 + .5, lies.getX(i) / 14.4 + .5);
  put(board, foam.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), finish(0xffffff, .16, { map: deck, clearcoat: 1, clearcoatRoughness: .06 }));
  for (const [x, y] of [[0, -6.2], [-.9, -5.2], [.9, -5.2]]) put(board, fin([[0, .5, 0, 0, -.5, 0, .14], [0, .1, -.6, 0, -.62, -.6, .1], [0, -.5, -1.15, 0, -.86, -1.15, .02]], 8, 10), coral, [x, y, -.15]);
  shade(sea, -23.5, SAND + .2, -12.4, 6, 4.4, .5);
  const packed = stuff("sand", 0xe2bd7e, 1, {}, { fine: 1.6 }), dark = stuff("sand", 0x6f5433, 1);
  const pail = group(sea, [15.6, SAND + .1, -.5]);
  pail.scale.setScalar(.42);
  shade(pail, 0, .2, 0, 13, 13, .5);
  put(pail, lathe([[0, 0], [2.4, 0], [3.3, 5.6], [3.6, 5.7], [3.5, 6], [3, 5.8], [2.2, .4], [0, .4]], 28), coral);
  put(pail, tube([[-3.3, 5.6, 0], [-2.6, 9, 0], [0, 10.4, 0], [2.6, 9, 0], [3.3, 5.6, 0]], .2), white);
  put(pail, new THREE.SphereGeometry(2.9, 18, 10).scale(1, .5, 1), packed, [0, 5.2, 0]);
  const castle = group(sea, [-14.5, SAND, -9.5]);
  // Walls and towers that small hands have patted, with battlements, a gate and a ditch
  const pat = (made: THREE.BufferGeometry, own: number) => dent(made, at => 1 + .022 * Math.sin(at.x * 5 + own) * Math.sin(at.y * 6 + own * 2) + .014 * Math.sin(at.z * 11 + at.y * 9));
  put(castle, pat(new THREE.BoxGeometry(5, 2, 4, 20, 8, 16), 1), packed, [0, 1, 0]);
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { put(castle, pat(new THREE.BoxGeometry(.6, .5, .5, 4, 4, 4), i), packed, [i * .95, 2.2, s * 1.75]); if (Math.abs(i) < 2) put(castle, pat(new THREE.BoxGeometry(.5, .5, .6, 4, 4, 4), i + 7), packed, [s * 2.25, 2.2, i * .95]); }
  for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) {
    const tall = 3.3 + (x + z > 4 ? .9 : x < 0 && z < 0 ? .5 : 0);
    put(castle, pat(rod(1.05, tall, .86, 28), x + z), packed, [x, tall / 2, z]);
    put(castle, pat(lathe([[.86, 0], [1.02, .1], [1.02, .42], [.8, .42], [.8, .2], [0, .2]], 28), x), packed, [x, tall - .1, z]);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; put(castle, box(.26, .3, .22), packed, [x + Math.cos(a) * .9, tall + .42, z + Math.sin(a) * .9], { y: -a }); }
    if (x < 0 || z < 0) put(castle, new THREE.ConeGeometry(.72, 1.4, 24), packed, [x, tall + .8, z]);
    put(castle, box(.24, .55, .1), dark, [x, tall * .62, z + Math.sign(z) * .93]);
  }
  put(castle, rod(.62, .3, .62, 24).rotateX(Math.PI / 2), dark, [0, .85, 1.95]);
  put(castle, box(1.24, .85, .3), dark, [0, .42, 1.95]);
  put(castle, dent(new THREE.TorusGeometry(4.6, .5, 10, 60).rotateX(Math.PI / 2).scale(1, .5, .86), at => 1 + .03 * Math.sin(at.x * 4) * Math.sin(at.z * 5)), packed, [0, 0, 0]);
  put(castle, rod(.06, 2.4, .06, 6), white, [0, 3.1, 0]);
  put(castle, box(1.3, .8, .06), coral, [.65, 3.9, 0]);
  shade(sea, -14.5, SAND + .2, -8.8, 10, 8, .5);
  // Starfish with rough backs
  for (const [x, z, color] of [[-13, 1.5, 0xf0683f], [18.5, 2.5, 0xe8a23a]] as const) {
    const star = new THREE.SphereGeometry(1, 80, 24), place = star.getAttribute("position");
    for (let i = 0; i < place.count; i++) {
      const px = place.getX(i), py = place.getY(i), pz = place.getZ(i), a = Math.atan2(pz, px), arm = .42 + .85 * Math.abs(Math.cos(a * 2.5)) ** 2.6, r = Math.hypot(px, pz);
      place.setXYZ(i, px * arm, py * .3 * (1.15 - r * .55) + (py > .1 ? .025 * Math.sin(px * 26) * Math.sin(pz * 26) : 0), pz * arm);
    }
    star.computeVertexNormals();
    put(sea, star, stuff("leather", color, .75, {}, { fine: 3, depth: 1.6, scatter: 0xff9060 }), [x, SAND + .16, z], { y: x });
  }

  // Mountains behind the beach and beyond the bay, an island on the left, and a rock with a lighthouse on the right
  for (const [x, z, high, lean] of [[-201, -272, 62, 16], [-176, -284, 50, 18], [-243, -268, 70, -14], [-287, -272, 56, -16], [-150, -298, 42, 12], [-262, -262, 46, 9]]) palm(sea, [x, landAt(x, z) - 1, z], high, lean, bark, leaves, nut, Math.round(x + 300), true);
  const cape = group(sea, [150, WATER - 7, -470]);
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
  const boat = group(sea, [-70, WATER, -290], .5), gulls: { bird: THREE.Group; wings: THREE.Mesh[] }[] = [];
  boat.userData.moves = true;
  // A sloop: a white hull with a red line, a deck of planks, a cabin, and sails that the wind fills
  const hull = body([[31, 9.4, .2, .3, .1], [29, 8.6, .5, 3, 1.3], [24, 7.6, .7, 6, 3.6], [14, 6.8, .7, 8.4, 6.6], [2, 6.4, .7, 9.2, 8], [-10, 6.5, .7, 8.4, 7.8], [-20, 6.9, .7, 6.2, 6.6], [-27, 7.4, .7, 3.4, 5.2], [-28.4, 7.6, .5, 2.4, 4.8], [-28.5, 7.6, 0, 0, 0]], 80, 120);
  dye(hull, (at, _, out) => out.setHex(at.y < .8 ? 0xb8402c : at.y > 6 && at.y < 6.9 ? 0x274b66 : 0xfbf8f0));
  put(boat, hull, new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .25, clearcoat: .8 }));
  put(boat, dent(new THREE.SphereGeometry(1, 40, 20).scale(27, .5, 6.8), () => 1), post, [0, 7.3, 0]);
  put(boat, slab(15, 7.4, 3.4, 2.4, .7), white, [-3, 10.6, 0]);
  for (const x of [-7, -3, 1]) for (const z of [-3.74, 3.74]) put(boat, new THREE.SphereGeometry(1, 14, 10).scale(1.1, .6, .12), iron, [x, 9.2, z]);
  put(boat, rod(.55, 76, .34, 12), post, [6, 44, 0]);
  put(boat, rod(.34, 30, .28, 10), post, [-8.6, 13.4, 0], { z: Math.PI / 2 - .03 });
  for (const to of [[30, 9, 0], [-28, 8, 0], [6, 7, 7.6], [6, 7, -7.6]] as Place3[]) put(boat, tube([[6, 80, 0], [(6 + to[0]) / 2, 44, to[2] / 2], to], .08), iron);
  const strips = (ground: string, line: string) => picture(256, 512, c => { c.fillStyle = ground; c.fillRect(0, 0, 256, 512); c.strokeStyle = line; c.lineWidth = 2; for (let y = 20; y < 512; y += 46) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y - 14); c.stroke(); } });
  put(boat, sail(-29, 62, -4.5), stuff("cloth", 0xffffff, .9, { map: strips("#f27a4e", "#b34d2a88"), side: THREE.DoubleSide }, { fine: .3, scatter: 0xffa070 }), [5.2, 15, 0]);
  put(boat, sail(23, 58, -4), stuff("cloth", 0xffffff, .9, { map: strips("#fffaf0", "#b9ad9688"), side: THREE.DoubleSide }, { fine: .3, scatter: 0xffe8c0 }), [6.8, 12, 0]);
  const plume = dye(body([[2.9, .06, 0, 0, 0], [2.7, .05, .1, .09, .09], [2.3, .1, .16, .14, .15], [2.1, .16, .36, .3, .3], [1.6, .16, .46, .42, .4], [.9, .04, .6, .62, .56], [-.4, 0, .62, .66, .58], [-1.6, .06, .36, .34, .4], [-2.4, .1, .1, .1, .5], [-3.1, .12, 0, 0, .56]], 30, 16), (at, _, out) => out.setHex(at.x > 2.2 ? 0xf2a531 : at.y > .22 && at.x < 1.2 ? 0xc3ccd4 : 0xffffff));
  const feathers = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .8, side: THREE.DoubleSide }), wing = (s: number) => dye(fin([[.9, .2, s * .3, -.7, .16, s * .3, .2], [1.15, .5, s * 2.2, -.55, .42, s * 2.2, .14], [.7, .62, s * 4.2, -.62, .56, s * 4.2, .08], [-.4, .5, s * 6.2, -.9, .48, s * 6.2, .02]], 16, 10), (at, _, out) => out.setHex(Math.abs(at.z) > 5 ? 0x2e3338 : 0xc9d2da));
  for (let i = 0; i < 6; i++) {
    const bird = group(sea, [0, 0, 0]), wings = [-1, 1].map(side => put(bird, wing(side).rotateY(-Math.PI / 2), feathers));
    put(bird, plume.clone().rotateY(-Math.PI / 2), feathers);
    bird.userData.moves = true;
    gulls.push({ bird, wings });
  }
  const legs = [-.16, .16].map(x => dye(rod(.05, 1.1, .05, 5).translate(x, -.72, .1), (_at, _n, out) => out.setHex(0xe8912d))), flock = createFlock(sea, join([plume.clone().rotateY(-Math.PI / 2), ...[-1, 1].map(side => wing(side).rotateY(-Math.PI / 2)), ...legs]), beach), brig = createBrig(sea, WATER, stuff);
  const dolphins = createDolphins(sea, WATER, detailed, tell), whale = createWhale(sea, WATER, detailed, tell), shore = createShore(sea, stuff, { bark, leaves, sand, post, white, coral, iron, rock }), coast = createCoast(sea, detailed, stuff, { sand, post, white, coral, iron, rock, woods, palm: (at, high, lean, seed, far) => palm(sea, at, high, lean, bark, leaves, nut, seed, far) });
  const village = createVillage(sea, detailed, stuff, woods);
  forest(woods, detailed);
  woods.close();
  // A flag tells how the wind blows.
  put(sea, rod(.2, 21, .16, 10), white, [-21.5, SAND + 10, -17]);
  const flags = createBanners(sea, [{ at: [-21.4, SAND + 20, -17], w: 6.4, h: 4, flag: true, bar: white, wind: { x: 74, y: 9, z: -14 }, cloth: stuff("cloth", 0xffffff, .85, { map: stripes, side: THREE.DoubleSide }, { scatter: 0xffc8a0 }) }]);
  weldApart(sea);
  sea.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0xe6f7ff, 0x7fc0bf, 1.05));
  const day = new THREE.DirectionalLight(0xffe9c0, 2.1);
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
    dolphins.step(seconds, life.heat); flock.step(seconds); brig.step(seconds);
    shore.step(seconds); coast.step(seconds); village.step(seconds);
  }
  const show = createSeaShow(life, swell, gale, time, { dolphins, whale, brig, flock });
  step(4.2);
  return {
    step, flows: true,
    feel: show.feel,
    move(passed: number) { show.step(passed / 1000); return whale.step(passed / 1000); },
    dispose() { land.dispose(); dispose(); },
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
