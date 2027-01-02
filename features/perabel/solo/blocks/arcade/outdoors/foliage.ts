import * as THREE from "three";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

/** What grows on the cells of the one picture that all leaves share. */
export const cells = { maple: 0, mapleThin: 1, mapleWide: 2, bamboo: 3, pine: 4, broad: 5, fern: 6, grass: 7 } as const;
export type Cell = keyof typeof cells;

/** The outline of one leaf of a Japanese maple: seven narrow lobes with small teeth, which meet near its stalk. */
export function mapleLeaf(c: CanvasRenderingContext2D, size: number, wobble = () => 0) {
  const lobes: [number, number][] = [[-2.3, .46], [-1.5, .74], [-.74, .95], [0, 1.06], [.74, .95], [1.5, .74], [2.3, .46]];
  const on = (a: number, r: number): [number, number] => [Math.sin(a) * r * size, -Math.cos(a) * r * size];
  c.beginPath(); c.moveTo(...on(Math.PI, .05));
  for (const [i, [a, r]] of lobes.entries()) {
    const long = r * (1 + wobble() * .12), turn = a + wobble() * .09;
    if (!i) c.lineTo(...on(a - .42, .2));
    // Each lobe is widest below its middle and ends in a point; teeth stand along both of its sides.
    for (const [t, w] of [[.3, .14], [.46, .17], [.52, .14], [.66, .115], [.71, .085], [.84, .05]]) c.lineTo(...on(turn - w / Math.max(.3, t), long * t));
    c.lineTo(...on(turn, long));
    for (const [t, w] of [[.84, .05], [.71, .085], [.66, .115], [.52, .14], [.46, .17], [.3, .14]]) c.lineTo(...on(turn + w / Math.max(.3, t), long * t));
    c.lineTo(...on(a + (i < 6 ? (lobes[i + 1][0] - a) / 2 : .42), i < 6 ? .25 : .2));
  }
  c.closePath();
}
/** Eight twigs on one picture. They are painted pale, because every twig gets a colour of its own later. */
const atlas = (size: number) => picture(size * 4, size * 2, c => {
  const random = seeded(77), S = size / 512, wobble = () => random() - .5;
  c.clearRect(0, 0, size * 4, size * 2);
  const cell = (i: number, draw: () => void) => { c.save(); c.beginPath(); c.rect(i % 4 * size, (i >> 2) * size, size, size); c.clip(); c.translate(i % 4 * size + size / 2, (i >> 2) * size + size * .97); c.scale(S, S); draw(); c.restore(); };
  const line = (w: number, tone: string, ...p: number[]) => { c.strokeStyle = tone; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); };
  const maple = (many: number, spread: number, big: number) => {
    line(6, "#6a4436", 0, 20, 10, -180, -8, -330);
    const leaves = Array.from({ length: many }, (_, i) => { const t = (i + .6) / many, s = i % 2 ? 1 : -1; return [s * spread * (1 - t * .62) * (.5 + random() * .6), -70 - t * 330 + random() * 40, s * (1.15 - t * .8) + wobble() * .8, big * (.72 + random() * .5)]; });
    for (const [x, y] of leaves) line(2.6, "#7d5040", x * .06, y + 46, x * .5, y + 34, x, y + 8);
    for (const [x, y, turn, r] of leaves) {
      c.save(); c.translate(x, y); c.rotate(turn); c.scale(1, .78 + random() * .22); mapleLeaf(c, r, wobble);
      const warm = random(), light = 50 + random() * 18, g = c.createRadialGradient(0, 0, 2, 0, 0, r); g.addColorStop(0, `hsl(${24 + warm * 26} 96% ${light + 8}%)`); g.addColorStop(.6, `hsl(${10 + warm * 28} 92% ${light}%)`); g.addColorStop(1, `hsl(${warm * 20} 88% ${light - 14}%)`);
      c.fillStyle = g; c.fill(); c.strokeStyle = "#ffe9b866"; c.lineWidth = 1.5;
      for (const a of [-1.5, -.74, 0, .74, 1.5]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * r * .8, -Math.cos(a) * r * .8); c.stroke(); }
      c.restore();
    }
  };
  cell(0, () => maple(11, 190, 92)); cell(1, () => maple(7, 170, 84)); cell(2, () => maple(15, 215, 78));
  // Bamboo: bunches of long leaves that hang from a thin twig
  cell(3, () => { for (let k = 0; k < 5; k++) { const x = (k - 2) * 62 + wobble() * 30, y = -130 - random() * 190; line(4, "#9aa35a", 0, 10, x * .3, y * .6, x, y); for (let i = 0; i < 6; i++) { c.save(); c.translate(x, y); c.rotate((i - 2.5) * .5 + wobble() * .4 + x * .004); const long = 120 + random() * 70, w = 12 + random() * 6; c.fillStyle = `hsl(${64 + random() * 26} 46% ${56 + random() * 26}%)`; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w, -long * .3, 0, -long); c.quadraticCurveTo(-w, -long * .3, 0, 0); c.fill(); line(1.4, "#f4f6c055", 0, 0, 0, -long * .5, 0, -long); c.restore(); } } });
  // Pine: candles of needles in a fan
  cell(4, () => { for (let k = 0; k < 9; k++) { const x = (k % 3 - 1) * 130 + wobble() * 50, y = -110 - (k / 3 | 0) * 120 + wobble() * 40; line(5, "#6b4f38", 0, 10, x * .4, y * .5, x, y); for (let i = 0; i < 46; i++) { const a = (i / 46 - .5) * 4.4 + wobble() * .2, r = 66 + random() * 44; line(2.6, `hsl(${84 + random() * 30} 34% ${46 + random() * 32}%)`, x, y, x + Math.sin(a) * r * .5, y - Math.cos(a) * r * .55, x + Math.sin(a) * r, y - Math.cos(a) * r * .9); } } });
  // Leaves of a plane tree or of a shrub
  cell(5, () => { line(6, "#7a6a4a", 0, 20, 14, -180, 0, -380); for (let i = 0; i < 21; i++) { const t = (i + .5) / 21, s = i % 2 ? 1 : -1, x = s * (40 + random() * 140) * (1 - t * .4), y = -40 - t * 390; c.save(); c.translate(x, y); c.rotate(s * (1.2 - t * .8) + wobble()); const r = 62 + random() * 34; c.fillStyle = `hsl(${62 + random() * 34} ${44 + random() * 16}% ${54 + random() * 28}%)`; c.beginPath(); c.moveTo(0, r * .55); c.bezierCurveTo(r * .75, r * .3, r * .6, -r * .5, 0, -r); c.bezierCurveTo(-r * .6, -r * .5, -r * .75, r * .3, 0, r * .55); c.fill(); c.strokeStyle = "#f6f4c455"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, r * .5); c.lineTo(0, -r * .85); for (const v of [-.4, -.05, .25]) { c.moveTo(0, v * r + 14); c.lineTo(r * .4, v * r - 10); c.moveTo(0, v * r + 14); c.lineTo(-r * .4, v * r - 10); } c.stroke(); c.restore(); } });
  // Fern: one frond
  cell(6, () => { line(6, "#8a9a4a", 0, 10, 0, -240, 0, -480); for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const t = i / 26, y = -40 - t * 430, long = 210 * Math.sin(Math.PI * Math.min(1, .2 + t * .8)) ** .8 * (.85 + random() * .2); c.fillStyle = `hsl(${78 + random() * 22} 46% ${46 + t * 18 + random() * 16}%)`; c.beginPath(); c.moveTo(0, y); for (let k = 1; k <= 8; k++) { const u = k / 8; c.lineTo(s * long * (u - .05), y - 40 * u - (1 - u) * 13 - 3); c.lineTo(s * long * u, y - 40 * u - (1 - u) * 5); } for (let k = 8; k >= 1; k--) { const u = k / 8; c.lineTo(s * long * (u - .05), y - 40 * u + (1 - u) * 13 + 3); c.lineTo(s * long * (u - .1), y - 40 * u + (1 - u) * 6); } c.closePath(); c.fill(); } });
  // Grass and moss sedge
  cell(7, () => { for (let i = 0; i < 46; i++) { const x = wobble() * 200, lean = wobble() * 300 + x * .6, h = 220 + random() * 260; c.fillStyle = `hsl(${58 + random() * 36} 44% ${46 + random() * 32}%)`; c.beginPath(); c.moveTo(x - 8, 20); c.quadraticCurveTo(x + lean * .25 - 5, -h * .6, x + lean, -h); c.quadraticCurveTo(x + lean * .25 + 7, -h * .55, x + 8, 20); c.fill(); } });
});

type Leaf = { cell: Cell; at: readonly [number, number, number]; /** Out of the plant */ out: readonly [number, number, number]; /** Which way the twig points */ up: readonly [number, number, number]; size: number; tone: THREE.Color; root: readonly [number, number]; /** How far it gives way to the wind, and how high it is over its root */ flex: number; /** How much light reaches it between the others */ open?: number };
/** With a `share` below 1 only some of them are kept, and those are larger, for weaker graphics cards.
 *  All leaves of a place: small bent cards, each of them a whole twig, in one picture and one call for each side. The wind moves the tree slowly, its boughs a little faster, and the leaves quickest of all. */
export function createFoliage(parent: THREE.Object3D, outdoors: Outdoors, detailed: boolean, name = "leaves", share = 1) {
  const sides = new Map<number, Leaf[]>(), map = atlas(detailed ? 512 : 256), material = outdoors.paint(`foliage ${name}`, {
    map, alphaTest: .4, side: THREE.DoubleSide, vertexHead: "attribute vec4 root; attribute float cell; attribute float open; varying float vOpen; varying vec2 vLeaf;",
    move: /* glsl */ `
      vOpen = open; vLeaf = (uv + vec2(mod(cell, 4.0), 1.0 - floor(cell / 4.0))) * vec2(0.25, 0.5);
      { mat3 turned = mat3(instanceMatrix); float size2 = dot(turned[0], turned[0]); vec3 w = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; float blow = windAt(root.xy), late = root.x * 0.05 + root.y * 0.07;
        // The whole plant leans, its boughs swing, and every twig flutters around its stalk.
        vec3 push = vec3(${.93}, 0.0, ${.37}) * root.z * (blow * 0.85 + sin(time * 1.25 + late) * 0.3 * blow) + vec3(sin(time * 2.3 + w.y * 0.16 + late), sin(time * 2.9 + w.x * 0.21), cos(time * 2.1 + w.z * 0.17)) * root.z * 0.24 * blow;
        float tip = uv.y * uv.y; push += vec3(sin(time * 7.3 + w.x * 1.1 + w.z), sin(time * 9.1 + w.z * 1.3 + w.y), cos(time * 8.2 + w.x * 0.9)) * tip * sqrt(size2) * 0.035 * min(2.2, blow) * root.w;
        transformed += transpose(turned) * push / size2; }`,
    head: "varying float vOpen; varying vec2 vLeaf;",
    look: /* glsl */ `vec4 leaf = texture2D(map, vLeaf); vec2 dots = vLeaf * ${detailed ? "vec2(2048.0, 1024.0)" : "vec2(1024.0, 512.0)"}; float level = max(0.0, 0.5 * log2(max(dot(dFdx(dots), dFdx(dots)), dot(dFdy(dots), dFdy(dots)))));
      // Small pictures of leaves lose their thin parts far away, which would make a tree thin out.
      if (leaf.a * (1.0 + level * 0.32) < 0.42) discard; diffuseColor.a = 1.0;
      #ifdef USE_INSTANCING_COLOR
      tone = vColor.rgb * leaf.rgb;
      #else
      tone = leaf.rgb;
      #endif
      ao = vOpen * vOpen; through = 0.72 * (0.35 + 0.65 * vOpen); rough = 0.92; tone *= 0.6 + 0.4 * vOpen; glow += tone * sunTone * 0.11 * vOpen;`,
  }), card = new THREE.PlaneGeometry(1, 1, detailed ? 2 : 1, 2).translate(0, .5, 0), p = card.getAttribute("position");
  // Each twig is bent like a shallow roof and hangs at its end.
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -.55 * x * x - .22 * y * y + .05); }
  card.computeVertexNormals();
  (material as THREE.MeshBasicMaterial).userData.leafy = true;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), matrix = new THREE.Matrix4();
  return {
    material,
    add(leaf: Leaf) { const side = Math.abs(leaf.at[0]) < 30 ? 0 : Math.sign(leaf.at[0]) * (Math.abs(leaf.at[0]) < 130 ? 1 : 2), list = sides.get(side) ?? []; sides.set(side, list); list.push(leaf); },
    close() {
      let many = 0;
      const random = seeded(3);
      for (const all of sides.values()) {
        // In no order, so that any part of them stands for the whole.
        for (let i = all.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; }
        const list = all.slice(0, Math.ceil(all.length * share)), larger = share ** -.4;
        const shape = card.clone(), made = new THREE.InstancedMesh(shape, material, list.length), root = new Float32Array(list.length * 4), cell = new Float32Array(list.length), open = new Float32Array(list.length);
        list.forEach((leaf, i) => {
          c.set(...leaf.out).normalize(); b.set(...leaf.up); b.addScaledVector(c, -b.dot(c)); if (b.lengthSq() < 1e-4) b.set(1, 0, 0).addScaledVector(c, -c.x); b.normalize(); a.crossVectors(b, c);
          made.setMatrixAt(i, matrix.makeBasis(a.multiplyScalar(leaf.size * larger), b.multiplyScalar(leaf.size * larger), c.multiplyScalar(leaf.size * larger)).setPosition(...leaf.at)); made.setColorAt(i, leaf.tone);
          root.set([leaf.root[0], leaf.root[1], leaf.flex, leaf.cell === "pine" ? .3 : 1], i * 4); cell[i] = cells[leaf.cell]; open[i] = leaf.open ?? 1;
        });
        shape.setAttribute("root", new THREE.InstancedBufferAttribute(root, 4)); shape.setAttribute("cell", new THREE.InstancedBufferAttribute(cell, 1)); shape.setAttribute("open", new THREE.InstancedBufferAttribute(open, 1));
        made.computeBoundingSphere(); made.boundingSphere!.radius += 6; made.userData.moves = true; made.userData.mirrored = .36; parent.add(made); many += list.length;
      }
      sides.clear();
      return many;
    },
  };
}
export type Foliage = ReturnType<typeof createFoliage>;
