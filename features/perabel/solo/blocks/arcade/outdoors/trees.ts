import * as THREE from "three";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import type { Cell, Foliage } from "@/features/perabel/solo/blocks/arcade/outdoors/foliage";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

type Point = [number, number, number];
export type Kind = {
  cells: readonly Cell[]; tones: readonly number[]; /** Size of a twig of leaves for a tree of height 1 */ twig: number;
  /** Where the first bough leaves the trunk, how far boughs reach, how steeply they rise, and how flat the clouds of leaves are. */
  from: number; reach: number; rise: number; flat: number; boughs: number; thick: number; bend: number; bark: number;
};
export const kinds = {
  maple: { cells: ["maple", "mapleThin", "mapleWide"], tones: [0xff5030, 0xf06030, 0xff8038, 0xe03c28, 0xff9a40, 0xffc050], twig: .13, from: .24, reach: .5, rise: .5, flat: .62, boughs: 7, thick: .036, bend: .11, bark: 0x6a5548 },
  plane: { cells: ["broad"], tones: [0x9fbe5a, 0x88ad4c, 0xb4c862, 0x7c9f46, 0xc6c65e], twig: .13, from: .36, reach: .36, rise: .9, flat: .3, boughs: 8, thick: .026, bend: .04, bark: 0xa39a84 },
  pine: { cells: ["pine"], tones: [0x6f9a54, 0x5d8a4c, 0x83a85c], twig: .12, from: .3, reach: .44, rise: .22, flat: .9, boughs: 7, thick: .034, bend: .2, bark: 0x7a5038 },
  shrub: { cells: ["broad"], tones: [0x6f9a4a, 0x86a850, 0x5f8a44], twig: .34, from: .05, reach: .55, rise: .7, flat: .2, boughs: 6, thick: .02, bend: .05, bark: 0x6a5548 },
} satisfies Record<string, Kind>;

/** Trees that are grown, not drawn: a bent trunk with boughs, branches and twigs, each thinner than the one it leaves, and leaves only where light would reach them. */
export function createTrees(parent: THREE.Object3D, outdoors: Outdoors, foliage: Foliage, detailed: boolean) {
  const cells = new Map<number, { place: number[]; normal: number[]; uv: number[]; root: number[]; color: number[]; index: number[] }>();
  const bark = outdoors.paint("bark", {
    tinted: true, vertexHead: "attribute vec4 root; varying vec2 vGrown; varying float vLow;",
    move: `vGrown = uv; vLow = position.y - root.w; { vec3 w = transformed; float blow = windAt(root.xy), late = root.x * 0.05 + root.y * 0.07; transformed += vec3(.93, 0.0, .37) * root.z * (blow * 0.85 + sin(time * 1.25 + late) * 0.3 * blow) + vec3(sin(time * 2.3 + w.y * 0.16 + late), sin(time * 2.9 + w.x * 0.21), cos(time * 2.1 + w.z * 0.17)) * root.z * 0.24 * blow; }`,
    head: "varying vec2 vGrown; varying float vLow;",
    // Long plates with deep cracks between them, lichen on the shaded side and moss that climbs up from the roots
    look: /* glsl */ `vec3 q = vec3(vGrown.x * 7.0, vGrown.y * 0.34, 2.0); float bend = noise3(p * 0.35) * 1.4, plate = noise3(vec3(q.x * 1.3 + bend, q.y, 1.0)), fine = noise3(vec3(q.x * 4.0, vGrown.y * 1.6, 7.0)), crack = smoothstep(0.34, 0.5, plate) * (0.75 + 0.25 * fine);
      tone *= mix(0.34, 1.12, crack) * (0.8 + 0.4 * fine); tone = mix(tone, vec3(0.42, 0.45, 0.36), smoothstep(0.62, 0.74, noise3(p * 0.9 + 9.0)) * 0.45);
      float green = smoothstep(7.0, 0.0, vLow + (noise3(p * 0.7) - 0.5) * 7.0) * smoothstep(-0.5, 0.5, n.y + 0.4 + noise3(p * 2.0) * 0.4); tone = mix(tone, vec3(0.16, 0.24, 0.06) * (0.6 + 0.9 * noise3(p * 5.0)), green * 0.85); bumps = crack * 0.32 + fine * 0.06 + green * 0.1;`,
  });
  const curve = new THREE.CatmullRomCurve3(), v = new THREE.Vector3(), tone = new THREE.Color(), dark = new THREE.Color();
  /** One limb as a tube that grows thinner. */
  function limb(points: Point[], from: number, to: number, flex: [number, number], foot: Point, sides: number, rings: number, color: number) {
    const side = Math.abs(foot[0]) < 30 ? 0 : Math.sign(foot[0]) * (Math.abs(foot[0]) < 130 ? 1 : 2), cell = cells.get(side) ?? { place: [], normal: [], uv: [], root: [], color: [], index: [] }; cells.set(side, cell);
    curve.points = points.map(p => new THREE.Vector3(...p)); const frames = curve.computeFrenetFrames(rings), start = cell.place.length / 3, long = curve.getLength(); tone.set(color);
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, r = from + (to - from) * t; curve.getPointAt(t, v);
      for (let k = 0; k <= sides; k++) {
        const a = k / sides * Math.PI * 2, nx = frames.normals[i], bx = frames.binormals[i], c = Math.cos(a), s = Math.sin(a), own = flex[0] < .01 ? r * (1 + .9 * Math.max(0, 1 - t * 7) ** 2 * (.6 + .6 * Math.cos(a * 5 + foot[0]))) : r;
        const n = [nx.x * c + bx.x * s, nx.y * c + bx.y * s, nx.z * c + bx.z * s]; cell.place.push(v.x + n[0] * own, v.y + n[1] * own, v.z + n[2] * own); cell.normal.push(...n); cell.uv.push(k / sides, t * long); cell.root.push(foot[0], foot[2], flex[0] + (flex[1] - flex[0]) * t, foot[1]); cell.color.push(tone.r, tone.g, tone.b);
        if (i < rings && k < sides) { const at = start + i * (sides + 1) + k; cell.index.push(at, at + sides + 1, at + 1, at + 1, at + sides + 1, at + sides + 2); }
      }
    }
  }
  return {
    /** Plants a tree. `near` is how closely the player sees it, from 0 to 1, and `full` how many leaves it still has. */
    plant(name: keyof typeof kinds, [x, y, z]: Point, tall: number, { near = 1, full = 1, seed = x * 3.1 + z, lean = 0, tones }: { near?: number; full?: number; seed?: number; lean?: number; tones?: readonly number[] } = {}) {
      const kind: Kind = kinds[name], random = seeded(Math.abs(Math.round(seed * 7)) + 1), foot: Point = [x, y, z], own = tones ?? kind.tones, grade = detailed ? near : near * .45;
      const turn = random() * 6.283, wave = (t: number): Point => [x + tall * (lean * t * t + Math.sin(t * 4.2 + turn) * kind.bend * t), y - .6 + tall * .84 * t, z + tall * Math.cos(t * 3.6 + turn) * kind.bend * t], bendy = (h: number) => Math.max(0, h) ** 1.6 * tall * .035;
      const stems: { a: Point; way: [number, number]; long: number; r: number; h: number; level: number }[] = [], ends: { at: Point; way: [number, number]; h: number; out: number }[] = [];
      if (name !== "shrub") limb([wave(0), wave(.2), wave(.45), wave(.72), wave(1)], tall * kind.thick, tall * kind.thick * .24, [0, bendy(.84)], foot, near > .5 ? 12 : 6, near > .5 ? 18 : 7, kind.bark);
      for (let i = 0; i < kind.boughs; i++) { const t = kind.from + (1 - kind.from) * (i + random() * .5) / kind.boughs, a = turn + i * 2.4 + (random() - .5) * .7; stems.push({ a: wave(Math.min(1, t)), way: [a, kind.rise * (.55 + t * .9) + (random() - .5) * .3], long: tall * kind.reach * (1.12 - t * .55) * (.8 + random() * .35), r: tall * kind.thick * (.62 - t * .34), h: t * .84, level: 1 }); }
      while (stems.length) {
        const { a, way: [turned, rise], long, r, h, level } = stems.pop()!, sag = name === "maple" || name === "pine" ? .22 : .06, on = (t: number): Point => { const bow = Math.sin(t * 2.6 + a[0]) * long * .07; return [a[0] + Math.cos(turned) * long * t - Math.sin(turned) * bow, a[1] + long * (rise * t * (1 - t * .35) - sag * t * t * (level > 1 ? 1.1 : .5)), a[2] + Math.sin(turned) * long * t + Math.cos(turned) * bow]; };
        const high = (at: Point) => bendy((at[1] - y) / tall) + tall * .012 * level; 
        if (grade > .3 || level === 1) limb([a, on(.35), on(.7), on(1)], r, r * .3, [bendy(h) + tall * .012 * (level - 1), high(on(1))], foot, level === 1 ? (near > .5 ? 7 : 4) : 3, level === 1 ? 7 : 4, kind.bark);
        if (level < 3) { const many = level === 1 ? 5 : 3; for (let i = 0; i < many; i++) { const t = .3 + .66 * (i + random() * .5) / many, s = i % 2 ? 1 : -1; stems.push({ a: on(t), way: [turned + s * (.55 + random() * .5) * (1.1 - t * .3), rise * .5 + (random() - .3) * .35], long: long * (.56 - t * .2) * (.8 + random() * .4), r: r * (.5 - t * .2), h: (on(t)[1] - y) / tall, level: level + 1 }); } }
        for (let i = 0; i < (level === 1 ? 2 : 3); i++) { const t = level === 1 ? .8 + i * .2 : .4 + i * .3; ends.push({ at: on(t), way: [turned, rise], h: (on(t)[1] - y) / tall, out: level }); }
      }
      // Leaves stand in flat clouds around the ends of the twigs; those on the lower side stand in the shade of the rest.
      const many = Math.round(ends.length * (name === "shrub" ? 3 : 5.2) * grade * full), top = y + tall * (kind.from + 1) / 2, big = tall * kind.twig * (1 / Math.sqrt(Math.max(.22, grade))) ** .8;
      for (let i = 0; i < many; i++) {
        const { at, way: [turned] } = ends[i % ends.length], r = tall * .07 * Math.sqrt(random()) * 1.6, a = random() * 6.283, px = at[0] + Math.cos(a) * r, pz = at[2] + Math.sin(a) * r, py = at[1] + (random() - .4) * tall * .075 * (1.4 - kind.flat), ox = px - x, oz = pz - z, off = Math.hypot(ox, oz) / (tall * (kind.reach + .12)), up = (py - top) / tall;
        const open = THREE.MathUtils.clamp(.4 + off * .42 + up * .9 + random() * .22, .3, 1), patch = Math.sin(px * .13 + seed) * Math.sin(pz * .15 + py * .11), pick = THREE.MathUtils.clamp((patch * .5 + .5) * .7 + random() * .42 - .08, 0, .999);
        tone.set(own[Math.floor(pick * own.length)]).lerp(dark.set(own[Math.floor(random() * own.length)]), random() * .5).multiplyScalar(.82 + random() * .36);
        const wild = name === "maple" ? 1.15 : .9;
        foliage.add({ cell: kind.cells[i % kind.cells.length], at: [px, py, pz], out: [ox / tall * .8 + (random() - .5) * wild, kind.flat * .8 + .25 + (random() - .5) * wild, oz / tall * .8 + (random() - .5) * wild], up: [Math.cos(turned) + (random() - .5) * 1.6, name === "maple" ? -.3 + (random() - .5) * .6 : .35, Math.sin(turned) + (random() - .5) * 1.6], size: big * (.72 + random() * .56), tone: tone.clone(), root: [x, z], flex: bendy((py - y) / tall) + tall * .024, open });
      }
    },
    close() {
      for (const { place, normal, uv, root, color, index } of cells.values()) {
        const made = new THREE.BufferGeometry(); for (const [name, list, size] of [["position", place, 3], ["normal", normal, 3], ["uv", uv, 2], ["root", root, 4], ["color", color, 3]] as const) made.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); made.setIndex(index);
        const mesh = new THREE.Mesh(made, bark); mesh.userData.moves = true; parent.add(mesh);
      }
      cells.clear();
    },
  };
}
export type Trees = ReturnType<typeof createTrees>;
