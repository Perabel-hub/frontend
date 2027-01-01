import * as THREE from "three";
import { box, group, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { weld } from "@/features/perabel/games/table/stage/weld";
import type { Cabinet } from "@/features/perabel/solo/blocks/arcade/cabinet";
import type { Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import { dent, join } from "@/features/perabel/solo/blocks/arcade/models";
import { createStuff, type Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

const T = .24, GAP = .15;
/** The letters of the name, one high, drawn with strokes as wide as `T`. Bowls are half rounds. */
function letter(name: string): { shape: THREE.Shape; wide: number } {
  const points = (...all: [number, number][]) => new THREE.Shape(all.map(([x, y]) => new THREE.Vector2(x, y)));
  const bowl = (to: THREE.Path, from: number, low: number, high: number, right: number) => { const r = (high - low) / 2; to.lineTo(right - r, low); to.absarc(right - r, low + r, r, -Math.PI / 2, Math.PI / 2, false); to.lineTo(from, high); };
  const hole = (low: number, high: number, right: number) => { const path = new THREE.Path(); path.moveTo(T, low); bowl(path, T, low, high, right); path.closePath(); return path; };
  if (name === "E") return { wide: .62, shape: points([0, 0], [.62, 0], [.62, T * .9], [T, T * .9], [T, .5 - T * .43], [.56, .5 - T * .43], [.56, .5 + T * .43], [T, .5 + T * .43], [T, 1 - T * .9], [.62, 1 - T * .9], [.62, 1], [0, 1]) };
  if (name === "L") return { wide: .58, shape: points([0, 0], [.58, 0], [.58, T * .9], [T, T * .9], [T, 1], [0, 1]) };
  if (name === "A") {
    const shape = points([0, 0], [T * 1.05, 0], [T * 1.05 + .07, .2], [.85 - T * 1.05 - .07, .2], [.85 - T * 1.05, 0], [.85, 0], [.55, 1], [.3, 1]);
    shape.holes.push(new THREE.Path([[.37, .38], [.425, .7], [.48, .38]].map(([x, y]) => new THREE.Vector2(x, y))));
    return { wide: .85, shape };
  }
  const shape = new THREE.Shape(), wide = .7;
  if (name === "B") {
    shape.moveTo(0, 0); bowl(shape, .4, 0, .54, wide + .02); shape.lineTo(.4, .54); bowl(shape, 0, .54, 1, wide - .03); shape.closePath();
    shape.holes.push(hole(T * .8, .54 - T * .36, wide - T * .9), hole(.54 + T * .3, 1 - T * .8, wide - .03 - T * .9));
    return { wide: wide + .02, shape };
  }
  // P, and R with a leg
  shape.moveTo(0, 0);
  if (name === "R") for (const [x, y] of [[T, 0], [T, .38], [.3, .38], [.46, 0], [.74, 0], [.54, .42]]) shape.lineTo(x, y); else { shape.lineTo(T, 0); shape.lineTo(T, .36); }
  bowl(shape, 0, name === "R" ? .42 : .36, 1, wide); shape.closePath();
  shape.holes.push(hole(.36 + T * .85, 1 - T * .8, wide - T * .9));
  return { wide: name === "R" ? .74 : wide, shape };
}
/** A word of solid letters around the origin. */
function spell(word: string, high: number, deep: number, bevel = .05) {
  let x = 0;
  const parts = [...word].map(name => {
    const { shape, wide } = letter(name), made = new THREE.ExtrudeGeometry(shape, { depth: deep / high, bevelEnabled: bevel > 0, bevelSize: bevel * .5, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 }).translate(x, -.5, 0);
    x += wide + GAP;
    return made;
  });
  return { wide: (x - GAP) * high, made: join(parts).translate(-(x - GAP) / 2, 0, 0).scale(high, high, high) };
}

type Bench = { parent: THREE.Group; stuff: Stuff; wide: number; top: number };
type Sign = {
  /** Its height over the front, how far it stands before it, and how high its letters are. */
  y: number; z: number; high: number;
  letters: (stuff: Stuff) => THREE.Material;
  /** What the letters are fixed to. */
  back?: (bench: Bench) => void;
  /** Under the board instead of over it, or beside it where the machine has its loudspeaker. */
  low?: boolean;
  aside?: boolean;
  /** On the whole machine instead of its leaning front. */
  body?: boolean;
};
const glowing = (color: number, strength: number) => (stuff: Stuff) => stuff("glaze", color, .25, { emissive: color, emissiveIntensity: strength });
/** The name of the house in every place, made of what is found there. */
const signs: Record<Theme, Sign> = {
  arcade: { y: 3.15, z: 4.1, high: 2.1, body: true, letters: glowing(0xffe9a8, 1.25) },
  sea: { y: 1.95, z: -.55, high: 1.05, letters: stuff => stuff("shell", 0xfff6e2, .5), back({ parent, stuff, wide, top }) {
    // A board that the sea has washed ashore, on two ropes
    const plank = stuff("wood", 0x4f8f9c, .85, {}, { depth: 2.4 }), rope = stuff("cloth", 0xe6d3a4, .95, {}, { depth: 1.8 });
    put(parent, dent(new THREE.BoxGeometry(wide + 1.5, 1.75, .34, 40, 6, 1), at => 1 + .012 * Math.sin(at.x * 5 + at.y * 3) + .006 * Math.sin(at.x * 17)), plank, [0, 0, -.24]);
    for (const side of [-1, 1]) { put(parent, tube([[side * (wide / 2 + .35), -.5, .02], [side * (wide / 2 + .5), -1.2, .1], [side * (wide / 2 + .35), top - 1.95 - top - .1, -.5]], .08), rope); put(parent, new THREE.TorusGeometry(.17, .07, 8, 18), rope, [side * (wide / 2 + .35), -.5, 0]); }
  } },
  dojo: { y: -1.5, z: -.3, high: 1.15, low: true, letters: stuff => stuff("metal", 0xe0ae50, .32, { metalness: .9, emissive: 0x7a4c10, emissiveIntensity: .7 }), back({ parent, stuff, wide }) {
    const lacquer = stuff("glaze", 0x1a0f12, .2), gold = stuff("metal", 0xc8963c, .4, { metalness: .85 });
    put(parent, box(wide + 1.8, 2, .34), lacquer, [0, 0, -.24]);
    for (const s of [-1, 1]) { put(parent, box(wide + 2, .14, .44), gold, [0, s * 1, -.22]); put(parent, box(.14, 2.1, .44), gold, [s * (wide / 2 + .95), 0, -.22]); put(parent, tube([[s * wide * .36, 1, -.3], [s * wide * .36, 1.9, -.4]], .07), gold); }
  } },
  space: { y: 2.2, z: -.75, high: 1.15, letters: glowing(0xbfefff, 1.1), back({ parent, stuff, wide }) {
    const plate = stuff("brushed", 0x39465a, .4, { metalness: .6 }, { fine: .5 }), rim = stuff("brushed", 0xe4e9f0, .35, { metalness: .5 });
    put(parent, slab(wide + 1.5, 1.95, .26, .35, .08).rotateX(Math.PI / 2), plate, [0, 0, -.14]);
    for (const s of [-1, 1]) { put(parent, rod(.11, wide + .9, .11, 12), rim, [0, s * 1, -.12], { z: Math.PI / 2 }); put(parent, rod(.14, 1.1, .14, 12), rim, [s * wide * .36, -1.2, -.4]); for (const k of [-1, 1]) put(parent, new THREE.SphereGeometry(.09, 10, 8), rim, [s * (wide / 2 + .5), k * .7, 0]); }
  } },
  retro: { y: 0, z: -1.58, high: .82, aside: true, letters: stuff => stuff("glaze", 0x8a1f52, .35) },
  cafe: { y: 3.55, z: .1, high: 1.1, letters: stuff => stuff("glaze", 0xfff0d2, .35, { emissive: 0xffc98a, emissiveIntensity: .25 }), back({ parent, stuff, wide }) {
    const green = stuff("wood", 0x1f4638, .5, {}, { depth: .8 }), brass = stuff("metal", 0xd6a351, .3, { metalness: .9 }), bulb = stuff("glaze", 0xffe2b0, .3, { emissive: 0xffc070, emissiveIntensity: 2.4 });
    put(parent, slab(wide + 1.9, 1.95, .3, .5, .08).rotateX(Math.PI / 2), green, [0, 0, -.14]);
    for (const s of [-1, 1]) { put(parent, box(wide + 1.1, .07, .06), brass, [0, s * .76, .06]); put(parent, rod(.1, 1.2, .1, 10), brass, [s * wide * .4, -1.2, -.3]);
      // Two lamps on bent arms light it from above.
      put(parent, tube([[s * wide * .3, .9, -.2], [s * wide * .3, 1.5, .1], [s * wide * .3, 1.45, .75], [s * wide * .3, 1.2, .95]], .05), brass); put(parent, new THREE.ConeGeometry(.3, .34, 20, 1, true), brass, [s * wide * .3, 1.2, .95]); put(parent, new THREE.SphereGeometry(.13, 12, 10), bulb, [s * wide * .3, 1.06, .95]); }
  } },
  deep: { y: 2.25, z: -.5, high: 1.15, letters: stuff => stuff("metal", 0xe2b25c, .38, { metalness: .85, emissive: 0xa8742a, emissiveIntensity: .55 }, { depth: 1.4 }), back({ parent, stuff, wide }) {
    // The name board of the old ship, with what has grown on it
    const old = stuff("wood", 0x5f4a36, .95, {}, { depth: 2.4 }), brass = stuff("metal", 0x6f9a86, .6, { metalness: .6 }, { depth: 1.6 }), pearls = [0xff7f8a, 0xffd25c, 0xb58cff].map(color => stuff("plaster", color, .7, {}, { depth: 1.4, scatter: color }));
    for (const s of [-.48, .48]) put(parent, dent(new THREE.BoxGeometry(wide + 1.9 - s, .93, .3, 30, 4, 1), at => 1 + .015 * Math.sin(at.x * 4 + s * 9)), old, [s * .5, s, -.22]);
    for (const s of [-1, 1]) { put(parent, box(.34, 2.2, .44), brass, [s * (wide / 2 + .6), 0, -.2]); put(parent, rod(.16, 1.3, .16, 12), brass, [s * wide * .38, -1.35, -.35]); }
    for (let i = 0; i < 12; i++) put(parent, new THREE.SphereGeometry(.12 + i % 3 * .06, 12, 8), pearls[i % 3], [(i % 2 ? 1 : -1) * (wide / 2 + .55 - i % 4 * .22), i % 4 < 2 ? 1 : -1, .02 + i % 3 * .05]);
  } },
  lodge: { y: 2.9, z: -.55, high: 1.15, letters: glowing(0xffc878, .9), back({ parent, stuff, wide }) {
    // Half a log, cut smooth on its front, under a cap of snow
    const bark = stuff("bark", 0x6e4a30, .95, {}, { fine: 1.2 }), cut = stuff("wood", 0x94633a, .7, {}, { depth: 1.8 }), snow = stuff("snow", 0xf6fbff, .85, {}, { fine: 1.2, scatter: 0x9fc4ff }), iron = stuff("metal", 0x2c2b2e, .6, { metalness: .6 });
    put(parent, rod(1.05, wide + 1.9, .98, 28), bark, [0, 0, -.95], { z: Math.PI / 2 });
    put(parent, slab(wide + 1.4, 1.62, .5, .3, .08).rotateX(Math.PI / 2), cut, [0, 0, -.55]);
    for (let i = 0; i < 9; i++) put(parent, new THREE.SphereGeometry(1, 18, 10).scale(.95 + i % 3 * .2, .24 + (i * 7 % 4) * .05, .72), snow, [(i - 4) * (wide + 1) / 8.6, .98, -.8]);
    for (const s of [-1, 1]) put(parent, rod(.1, 1, .1, 10), iron, [s * wide * .36, -1.35, -.5]);
  } },
};
/** Puts up the name over the board, and once more in small letters where an upright screen has room for it. */
export function createSign(theme: Theme, { body, face }: Cabinet, layout: Layout, detailed: boolean) {
  const { y, z, high, letters, back, body: whole, low, aside } = signs[theme], stuff = createStuff(detailed), top = layout.h / 2, made = letters(stuff), size = layout.row ? high * .9 : high;
  const at: Place3 = [0, low ? y - top : top + y, z], parent = group(whole ? body : face, at), { wide, made: word } = spell("PERABEL", size, .2);
  if (!aside) { put(parent, word, made); back?.({ parent, stuff, wide, top }); weld(parent); }
  if (!layout.row && !aside) return;
  const { x, y: middle, h, w } = layout.spare[layout.row ? 0 : 1], small = spell("PERABEL", 1, .16);
  const spot: Place3 = layout.row ? [x, middle, .3] : [x, middle - h / 2 + 1.3, -1.58], share = (w - (layout.row && !aside ? .5 : 1)) / small.wide;
  if (layout.row && aside) spot[2] = -1.58;
  put(face, small.made.scale(share, share, share), made, spot);
  // On a small screen a dark plate keeps the letters clear of the plants and the sand behind them.
  if (layout.row && !aside && !whole) put(face, slab(w, 1.15, .2, .2, .06).rotateX(Math.PI / 2), stuff("glaze", 0x14161c, .4), [x, middle, .02]);
}
