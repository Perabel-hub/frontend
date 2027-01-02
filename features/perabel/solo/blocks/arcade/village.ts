import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { box, finish, group, lathe, put, rod, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { landAt } from "@/features/perabel/solo/blocks/arcade/land";
import { body } from "@/features/perabel/solo/blocks/arcade/models";
import { WATER } from "@/features/perabel/solo/blocks/arcade/ocean";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import type { Woods } from "@/features/perabel/solo/blocks/arcade/woods";

/** Which two directions lie in a wall, so that what is drawn on it is never stretched */
const flat = "vec3 facing = abs(normalize(cross(dFdx(vPlace), dFdy(vPlace)))); vec2 q = facing.y > 0.7 ? vPlace.xz : facing.x > facing.z ? vPlace.zy : vPlace.xy;";
const bump = "{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(bumps) * r1 + dFdy(bumps) * r2) * smoothstep(1.6, 0.3, length(fwidth(vPlace)))); }";
/** Plaster with stains that the rain has drawn, and stones where it has come off */
const plaster = (color: number) => patched(new THREE.MeshLambertMaterial({ color }), "plaster", {
  head: `${noise} float bumps;`, normal: bump,
  color: /* glsl */ `${flat} float patchy = noise3(vPlace * 0.22), fine = noise3(vPlace * 2.4), runs = noise3(vec3(q.x * 1.7, q.y * 0.16, 5.0)); diffuseColor.rgb *= 0.84 + 0.2 * patchy + 0.1 * (fine - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.6, 0.52), smoothstep(0.6, 0.85, runs) * 0.55);
    float off = smoothstep(0.7, 0.74, noise3(vPlace * 0.34 + 9.0) * 0.8 + fine * 0.2); vec2 cell = vec2(q.x * 0.9 + floor(q.y * 1.5) * 0.5, q.y * 1.5), in_ = fract(cell); float joint = smoothstep(0.0, 0.12, min(min(in_.x, 1.0 - in_.x), min(in_.y, 1.0 - in_.y))); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.3, 0.26, 0.21), mix(vec3(0.5, 0.42, 0.33), vec3(0.68, 0.58, 0.46), hash12(floor(cell))), joint), off); bumps = fine * 0.12 + off * (joint * 0.3 - 0.35);`,
});
/** A wall of stones that were laid by hand */
const stones = () => patched(new THREE.MeshLambertMaterial({ color: 0xffffff }), "stones", {
  head: `${noise} float bumps;`, normal: bump,
  color: /* glsl */ `${flat} vec2 cell = vec2(q.x * 0.62, q.y * 0.95); cell.x += (hash12(vec2(floor(cell.y), 3.0)) + noise3(vPlace * 0.4) * 0.3); cell.y += (noise3(vPlace * 0.3 + 4.0) - 0.5) * 0.5; vec2 in_ = fract(cell); float joint = smoothstep(0.02, 0.16, min(min(in_.x, 1.0 - in_.x), min(in_.y, 1.0 - in_.y))), own = hash12(floor(cell)); diffuseColor.rgb = mix(vec3(0.2, 0.18, 0.15), mix(vec3(0.42, 0.36, 0.29), vec3(0.72, 0.63, 0.51), own) * (0.8 + 0.4 * noise3(vPlace * 1.9)), joint); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.26, 0.1), smoothstep(0.62, 0.8, noise3(vPlace * 0.5 + 20.0)) * 0.6); diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(2.4, 0.4, vPlace.y - (${WATER.toFixed(1)})); bumps = joint * (0.35 + own * 0.25);`,
});
/** Round tiles in rows, each burnt a little differently, with lichen on the old ones */
const tiles = (color: number) => patched(new THREE.MeshLambertMaterial({ color }), "tiles", {
  vertexHead: "varying vec2 vRoof;", move: "vRoof = uv;",
  head: `varying vec2 vRoof; ${noise} float bumps;`,
  color: /* glsl */ `vec2 cell = vRoof * vec2(1.05, 0.8), in_ = fract(cell); float own = hash12(floor(cell)), round_ = sin(in_.x * 3.1416), seen = smoothstep(0.9, 0.3, length(fwidth(cell))); diffuseColor.rgb *= mix(0.82, (0.45 + 0.55 * round_) * (0.62 + 0.38 * smoothstep(0.0, 0.22, in_.y)), seen) * (0.72 + 0.5 * own); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.42, 0.28), smoothstep(0.58, 0.8, noise3(vPlace * 0.4)) * 0.45); bumps = (round_ * 0.4 + in_.y * 0.2) * seen;`, normal: bump,
});
/** A sheet of a roof. Its picture is as large as it is, so that all tiles are alike. */
function sheet(wide: number, long: number) { const made = box(wide, .45, long), uv = made.getAttribute("uv"), p = made.getAttribute("position"); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i), -p.getZ(i)); return made; }

/** A village on the slope: houses of one to three floors along alleys, with shutters, balconies, roofs of round tiles, terraces held by walls of stone, a long stair, a church, and a quay with boats. */
export function createVillage(sea: THREE.Object3D, detailed: boolean, stuff: Stuff, woods: Woods) {
  const random = seeded(2211), pick = <T,>(of: readonly T[]) => of[Math.floor(random() * of.length)];
  const walls = [0xfff4e2, 0xf7dcb6, 0xf0c49c, 0xf6e7cf, 0xe9b894, 0xfaf3ea].map(plaster), stone = stones(), roofs = [tiles(0xd9784c), tiles(0xc4623e), tiles(0xdf8f5e)], paint = [0x2f6f86, 0x4d7f5c, 0x8a4632, 0x3f5f8f].map(color => stuff("wood", color, .7)), wood = stuff("wood", 0x6a4a30, .8), frame = stuff("wood", 0xf3ead9, .6), iron = finish(0x25292c, .5), pale = stuff("stone", 0xe9dcc4, .9);
  const pane = new THREE.MeshStandardMaterial({ color: 0x1c2c36, roughness: .12, metalness: .55 }), warm = new THREE.MeshStandardMaterial({ color: 0x6b4a22, roughness: .5, emissive: 0xffb257, emissiveIntensity: .9 }), leaf = stuff("foliage", 0x5f9a3c, .8), blossom = [0xe2557a, 0xf08a3c, 0xd63d3d].map(color => stuff("foliage", color, .7));
  const cloth = [0xffffff, 0xf4b65a, 0x6fb3c9, 0xe57a62].map(color => stuff("cloth", color, .9, { side: THREE.DoubleSide }));

  /** A window in a wall that faces +z: glass behind a frame with a cross, a sill, and shutters that stand open */
  function opening(it: THREE.Object3D, x: number, y: number, z: number, turn: number, shutter: THREE.Material | null, high = 3.4, flowers = false) {
    const at = group(it, [x, y, z], turn);
    put(at, box(2.2, high, .1), random() < .09 ? warm : pane, [0, 0, .06]);
    for (const s of [-1, 1]) { put(at, box(.28, high + .5, .4), frame, [s * 1.2, 0, .14]); put(at, box(2.7, .28, .4), frame, [0, s * (high / 2 + .1), .14]); }
    put(at, box(.12, high, .16), frame, [0, 0, .14]); put(at, box(2.2, .12, .16), frame, [0, high * .12, .14]);
    put(at, box(3.1, .24, .8), pale, [0, -high / 2 - .3, .34]);
    if (shutter) for (const s of [-1, 1]) put(at, box(1.25, high, .16), shutter, [s * 1.98, 0, .3], { y: -s * (.16 + random() * .5) });
    if (flowers) { put(at, box(2.6, .6, .7), wood, [0, -high / 2 + .12, .62]); for (let i = 0; i < 6; i++) put(at, new THREE.SphereGeometry(.34 + random() * .2, 6, 5), i % 3 ? leaf : pick(blossom), [-1.1 + i * .44, -high / 2 + .62, .66 + random() * .2]); }
  }
  function house(x: number, z: number, turn: number, w: number, d: number, floors: number) {
    const y = landAt(x, z), it = group(sea, [x, y + 1.6, z], turn), h = floors * 6.4, wall = pick(walls), roof = pick(roofs), shutter = pick(paint), style = random();
    put(it, box(w + .7, 24, d + .7), stone, [0, -11.5, 0]); put(it, box(w, h, d), wall, [0, h / 2 + .4, 0]);
    put(it, box(w + .5, .4, d + .5), pale, [0, h + .3, 0]); if (floors > 1) put(it, box(w + .16, .26, d + .16), pale, [0, 6.8, 0]);
    const many = Math.max(2, Math.round(w / 5.4)), door = Math.floor(random() * many), ledge = floors > 1 && random() < .6 ? Math.floor(random() * many) : -1;
    for (let f = 0; f < floors; f++) {
      const up = f * 6.4 + 3.9;
      for (let i = 0; i < many; i++) {
        const a = (i + .5) / many * w - w / 2;
        if (!f && i === door) {
          put(it, box(2.9, 5, .3), pick(paint), [a, 2.9, d / 2 + .05]); for (const s of [-1, 1]) put(it, box(.5, 5.4, .55), pale, [a + s * 1.65, 3, d / 2 + .1]); put(it, rod(1.95, .5, 1.95, 16).rotateX(Math.PI / 2), pale, [a, 5.5, d / 2 + .06]); put(it, rod(1.4, .56, 1.4, 16).rotateX(Math.PI / 2), wood, [a, 5.3, d / 2 + .08]);
          for (let k = 0; k < 3; k++) put(it, box(4, .5, 1), stone, [a, .1 - k * .5, d / 2 + .6 + k * .8]);
        } else if (f === 1 && i === ledge) {
          opening(it, a, up - .3, d / 2, 0, shutter, 4.2); put(it, slab(5.4, 2.4, .35, .1), pale, [a, up - 2.6, d / 2 + 1.1]); for (const s of [-1, 1]) put(it, box(.3, .8, 1.4), pale, [a + s * 1.9, up - 3.1, d / 2 + .7]);
          put(it, box(5.2, .14, .14), iron, [a, up - .5, d / 2 + 2.2]); for (let k = 0; k <= 12; k++) put(it, box(.08, 2, .08), iron, [a - 2.6 + k * .433, up - 1.5, d / 2 + 2.2]); for (const s of [-1, 1]) { put(it, box(.14, .14, 2.2), iron, [a + s * 2.6, up - .5, d / 2 + 1.1]); put(it, lathe([[.3, 0], [.45, .7], [0, .7]], 8), roof, [a + s * 2, up - 2.4, d / 2 + 1.7]); put(it, new THREE.SphereGeometry(.6, 7, 6), random() < .6 ? pick(blossom) : leaf, [a + s * 2, up - 1.4, d / 2 + 1.7]); }
        } else opening(it, a, up, d / 2, 0, shutter, 3.4, random() < .22);
      }
      for (const s of [-1, 1]) if (random() < .85) opening(it, s * w / 2, up, (random() - .5) * d * .4, s * Math.PI / 2, random() < .5 ? shutter : null, 3);
    }
    if (random() < .22) { const a = (door + .5) / many * w - w / 2, awning = pick(cloth); put(it, box(5.4, .1, 3), awning, [a, 7, d / 2 + 1.4], { x: .35 }); }
    if (style < .2) {
      // A flat roof on which the washing dries
      for (const s of [-1, 1]) { put(it, box(w, 1.5, .5), wall, [0, h + 1.1, s * (d / 2 - .25)]); put(it, box(.5, 1.5, d), wall, [s * (w / 2 - .25), h + 1.1, 0]); put(it, rod(.1, 4, .1, 6), iron, [s * w * .36, h + 2.3, 0]); }
      put(it, tube([[-w * .36, h + 4, 0], [0, h + 3.6, 0], [w * .36, h + 4, 0]], .04), iron); for (let i = 0; i < 5; i++) put(it, new THREE.PlaneGeometry(1.5, 1.6 + random()), pick(cloth), [-w * .26 + i * w * .13, h + 2.9, 0], { x: (random() - .5) * .3 });
    } else {
      const along = style < .68, a = along ? d : w, b = along ? w : d, rise = a * .27, long = Math.hypot(a / 2 + .9, rise * (1 + 1.8 / a)), lean = Math.atan2(rise, a / 2), top = group(it, [0, h + .5, 0], along ? 0 : Math.PI / 2);
      const gable = new THREE.ExtrudeGeometry(new THREE.Shape([[-a / 2, 0], [a / 2, 0], [0, rise]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: b, bevelEnabled: false }).translate(0, 0, -b / 2).rotateY(Math.PI / 2);
      put(top, gable, wall); for (const s of [-1, 1]) put(top, sheet(b + 1.6, long), roof, [0, rise / 2 + .1 - .2, s * (a / 4 + .25)], { x: s * lean }); put(top, rod(.34, b + 1.7, .34, 8).rotateZ(Math.PI / 2), roof, [0, rise + .25, 0]);
      const cx = (random() - .5) * b * .6; put(top, box(1.3, 4, 1.3), wall, [cx, rise + .4, a * .17]); put(top, box(1.7, .3, 1.7), pale, [cx, rise + 2.4, a * .17]); for (const s of [-1, 1]) put(top, box(.16, .8, 1.5), roof, [cx + s * .5, rise + 2.9, a * .17], { z: s * .5 }); put(top, sheet(2, 1.8), roof, [cx, rise + 3.2, a * .17]);
    }
    if (random() < .5) put(it, rod(.13, h, .13, 6), iron, [w / 2 - .5, h / 2, d / 2 + .18]);
  }
  const ALLEY = -26, rows = [[1, 5, 9], [-1, 3, 6]] as const;
  for (const [s, deep, across] of rows) {
    const facing = -s * Math.PI / 2, first = s > 0 ? 222 : 236;
    for (let r = 0; r < deep; r++) for (let i = 0; i < across; i++) {
      const z = (s > 0 ? -118 : -84) + i * 22 + r % 2 * 9 + (random() - .5) * 5, x = first + r * 21 + (random() - .5) * 6 + Math.abs(z + 20) * .06;
      if (Math.abs(z - ALLEY) < 9.5 || landAt(s * x, z) < WATER + 4 || random() < .1) { if (Math.abs(z - ALLEY) > 12 && landAt(s * x, z) > WATER + 3) woods.plant(random() < .6 ? "cypress" : "oak", s * x, landAt(s * x, z) - .5, z, 15 + random() * 8); continue; }
      house(s * x, z, facing + (random() - .5) * .34, 12.5 + random() * 5, 10.5 + random() * 3, 1 + Math.floor(random() * (r < 2 ? 2.9 : 2.3)));
      if (random() < .5) woods.plant(random() < .55 ? "cypress" : "bush", s * (x - 8.5), landAt(s * (x - 8.5), z + 8) - .4, z + 9 + random() * 3, random() < .5 ? 12 : 5);
      // The terrace before the house, held by a wall
      for (let k = 0; k < 2; k++) { const wz = z - 6 + k * 11, wx = s * (x - 9.6); put(sea, box(1.1, 9, 11.4), stone, [wx, landAt(wx, wz) - 2.6 + k * .2, wz], { y: (random() - .5) * .08 }); }
    }
    // The long stair, with low walls and lamps
    const steps = detailed ? 62 : 34;
    for (let i = 0; i < steps; i++) { const x = s * (first - 18 + i * (deep * 21 + 14) / steps), y = landAt(x, ALLEY); if (y < WATER + 2) continue; put(sea, box(118 / steps + .3, 5, 7), stone, [x, y - 1.6, ALLEY]); if (i % 4 === 0) for (const k of [-1, 1]) put(sea, box(9.6, 4, .9), stone, [x, y + .2, ALLEY + k * 4.2]); if (i % 15 === 7) { put(sea, rod(.18, 9, .14, 8), iron, [x, y + 4, ALLEY + 4]); put(sea, lathe([[0, 0], [.7, .3], [.9, 1.6], [0, 2.1]], 8), warm, [x, y + 8.6, ALLEY + 4]); } }
  }
  // The church: a nave, and a tower with open arches, a bell and a dome
  const cy = landAt(262, 4), church = group(sea, [262, cy + 2, 4], -Math.PI / 2), white = walls[5], blue = stuff("glaze", 0x2f8fa8, .35);
  put(church, box(15, 30, 26), stone, [0, -14.6, -6]); put(church, box(14, 14, 25), white, [0, 7, -6]); for (const s of [-1, 1]) { put(church, sheet(26.5, 9.2).rotateY(Math.PI / 2), roofs[0], [s * 3.9, 16, -6], { z: -s * .5 }); opening(church, s * 4, 7, 6.5, 0, null, 5); }
  put(church, new THREE.ExtrudeGeometry(new THREE.Shape([[-7, 0], [7, 0], [0, 3.9]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 25, bevelEnabled: false }), white, [0, 14, -18.5]);
  put(church, box(3.6, 6.4, .4), wood, [0, 3.2, 6.6]); put(church, rod(2.3, .5, 2.3, 20).rotateX(Math.PI / 2), pale, [0, 6.4, 6.55]); put(church, new THREE.TorusGeometry(1.5, .3, 8, 28), pale, [0, 12, 6.7]); put(church, rod(1.5, .2, 1.5, 24).rotateX(Math.PI / 2), pane, [0, 12, 6.6]);
  put(church, box(7, 46, 7), white, [-10.4, 3, 1]); for (const y of [14, 26]) put(church, box(7.7, .6, 7.7), pale, [-10.4, y, 1]); for (const a of [-1, 1]) for (const b of [-1, 1]) put(church, box(1.5, 7.4, 1.5), white, [-10.4 + a * 2.7, 30, 1 + b * 2.7]);
  put(church, box(7.6, .9, 7.6), pale, [-10.4, 34, 1]); put(church, lathe([[3.6, 0], [3.5, 1.6], [2.5, 3.6], [1, 4.9], [.3, 5.4], [.2, 6.6], [0, 6.7]], 28), blue, [-10.4, 34.4, 1]); put(church, rod(.1, 3, .1, 6), iron, [-10.4, 42, 1]); put(church, box(1.5, .2, .2), iron, [-10.4, 42.4, 1]); put(church, lathe([[1.5, 0], [1.2, .5], [.9, 1.9], [0, 2.4]], 16), stuff("metal", 0xb98a3c, .35), [-10.4, 29, 1]);

  // The quay, where the boats of the village lie
  const boats: { it: THREE.Group; y: number; n: number }[] = [], quay = group(sea, [232, WATER, -168], -.42);
  put(quay, box(74, 12, 13), stone, [0, -2.4, 0]); put(quay, box(75, .6, 14), pale, [0, 3.8, 0]); for (let i = 0; i < 8; i++) put(quay, lathe([[.6, 0], [.5, 1.1], [.9, 1.4], [0, 1.8]], 12), iron, [-32 + i * 9, 4, -6]); for (const x of [-30, 0, 30]) { put(quay, rod(.2, 11, .15, 8), iron, [x, 9, 4]); put(quay, lathe([[0, 0], [.8, .3], [1, 1.8], [0, 2.4]], 8), warm, [x, 14.4, 4]); }
  for (let i = 0; i < 7; i++) put(quay, box(2 + random() * 1.4, 1.8, 2), wood, [-26 + i * 7.4, 5, 2 + random() * 2.5], { y: random() });
  const hulls = [0xe8efe9, 0x2f7fa0, 0xd65a3c, 0xf0c04a, 0x3f8f72].map(color => stuff("glaze", color, .35));
  for (let i = 0; i < 6; i++) {
    const it = group(quay, [-31 + i * 12.4, 0, -12.6 - random() * 2], .1 + random() * .2); it.userData.moves = true; boats.push({ it, y: 0, n: i });
    put(it, body([[8, 2.9, .1, .2, .1], [7, 2.2, .5, 1.6, .8], [3, 1.5, .6, 2.1, 2.1], [-3, 1.4, .6, 2.1, 2.3], [-6.4, 1.8, .6, 1.9, 1.8], [-6.8, 1.9, 0, 0, 0]], 24, 16), hulls[i % 5]); put(it, new THREE.SphereGeometry(1, 20, 8).scale(6.4, .2, 1.9), wood, [0, 2.1, 0]); put(it, tube([[7.6, 3.6, 0], [0, 2.4, 2.2], [-6.4, 2.6, 1.8]], .1), frame); put(it, tube([[7.6, 3.6, 0], [0, 2.4, -2.2], [-6.4, 2.6, -1.8]], .1), frame);
    if (i % 2) { put(it, box(3.4, 3, 2.6), hulls[0], [-2.4, 3.6, 0]); put(it, box(3.9, .3, 3), hulls[(i + 2) % 5], [-2.4, 5.2, 0]); put(it, box(2.4, 1.2, 2.7), pane, [-2.2, 4.1, 0]); } else { put(it, rod(.14, 13, .09, 8), wood, [1, 8, 0]); put(it, rod(.3, 7, .3, 8).rotateZ(Math.PI / 2), cloth[i % 4], [-2.4, 4.2, 0]); }
  }
  return { step(seconds: number) { for (const { it, n } of boats) { it.position.y = Math.sin(seconds * .9 + n * 1.7) * .35; it.rotation.z = Math.sin(seconds * .8 + n) * .04; it.rotation.x = Math.sin(seconds * 1.1 + n * 2.3) * .05; } } };
}
