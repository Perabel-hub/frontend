import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { madeOf, type Kind, type Surface } from "@/features/perabel/games/table/stage/effects/materials";
import { upright, type Part } from "@/features/perabel/games/table/stage/models";
import type { SceneGame } from "@/features/perabel/games/board/scene/scene-state";
import { pieceFace } from "@/features/perabel/games/board/scene/scene-textures";

export type PieceSet = {
  codes: string[];
  parts: (code: string) => Part[];
  /** How a piece rests: the height of its origin and its orientation. */
  lift: number;
  rest: (code: string) => THREE.Quaternion;
  height: (code: string) => number;
  /** Half the width of a piece where a player points at it. */
  reach: number;
};

type Profile = [number, number][];
const lathe = (profile: Profile, sides = 40) =>
  new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), sides);
const finish = (color: number, roughness: number, clearcoat: number, kind: Kind, more?: Omit<Surface, "kind">) =>
  madeOf(new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.33 }), kind, more);

/** Joins shapes into one, keeping carved edges sharp and turned curves smooth. */
function carve(shapes: THREE.BufferGeometry[]) {
  const loose = shapes.map(shape => (shape.index ? shape.toNonIndexed() : shape));
  const joined = mergeGeometries(loose);
  const carved = toCreasedNormals(joined, 0.6);
  for (const shape of new Set([...shapes, ...loose, joined])) if (shape !== carved) shape.dispose();
  return carved;
}

function stones(cell: number, compact: boolean): PieceSet {
  const radius = cell * 0.475, lift = radius * 0.42;
  const geometry = new THREE.SphereGeometry(1, compact ? 24 : 32, compact ? 12 : 16).scale(radius, lift, radius);
  const slate = [{ geometry, material: finish(0x17181b, 0.42, 0.35, "stone") }], shell = [{ geometry, material: finish(0xf3eee2, 0.3, 0.5, "shell", { scatter: 0xff9c6a }) }];
  return { codes: ["b", "w"], parts: code => (code === "w" ? shell : slate), lift, rest: () => upright, height: () => lift * 2, reach: radius };
}

/** One disc, white above and black below, so a turned disc really shows its other side. */
function discs(cell: number): PieceSet {
  const half: Profile = [[0.41, 0], [0.409, 0.044], [0.39, 0.061], [0.36, 0.066], [0, 0.066]];
  const paint = (profile: Profile, shade: number) => {
    const side = lathe(profile, 48);
    side.setAttribute("color", new THREE.BufferAttribute(new Float32Array(side.attributes.position.count * 3).fill(shade), 3));
    return side;
  };
  const geometry = carve([paint(half, 0.88), paint(half.map(([x, y]): [number, number] => [x, -y]).reverse(), 0.012)]).scale(cell, cell, cell);
  const material = finish(0xffffff, 0.36, 0.4, "glaze");
  material.vertexColors = true;
  const parts = [{ geometry, material }], turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
  return { codes: ["b", "w"], parts: () => parts, lift: 0.066 * cell, rest: code => (code === "w" ? upright : turned), height: () => 0.132 * cell, reach: 0.41 * cell };
}

const curve = (points: Profile, steps = 14) =>
  new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(steps).map(({ x, y }): [number, number] => [Math.max(0, x), y]);
const ball = (r: number, x: number, y: number, z = 0) => new THREE.SphereGeometry(r, 20, 14).translate(x, y, z);
const block = (w: number, h: number, d: number, y: number) => new THREE.BoxGeometry(w, h, d).translate(0, y, 0);
const around = (count: number, radius: number, shape: () => THREE.BufferGeometry) =>
  Array.from({ length: count }, (_, i) => shape().translate(0, 0, radius).rotateY(2 * Math.PI * i / count));
const foot = (r: number): Profile => [[0, 0], [r, 0], [r, 0.05], [r * 0.94, 0.09], [r * 0.8, 0.125], [r * 0.7, 0.19]];
/** A turned stem from the foot to a collar. */
const stem = (r: number, neck: number, top: number): Profile =>
  [...foot(r), ...curve([[r * 0.7, 0.19], [neck * 1.35, 0.19 + (top - 0.19) * 0.42], [neck, top]]).slice(1), [neck * 1.75, top + 0.015], [neck * 1.75, top + 0.045], [neck * 1.05, top + 0.065]];

const carvings: Record<string, () => THREE.BufferGeometry[]> = {
  p: () => [lathe(stem(0.29, 0.115, 0.42)), ball(0.15, 0, 0.6)],
  r: () => [
    lathe([...stem(0.33, 0.19, 0.52), [0.25, 0.62], [0.27, 0.78], [0.18, 0.78], [0.17, 0.71], [0, 0.71]]),
    ...around(6, 0.222, () => block(0.13, 0.1, 0.085, 0.82)),
  ],
  n: () => {
    // The same silhouette as the flat piece, cut from a block and set on a turned foot.
    const head = new THREE.Shape();
    const at = (x: number, y: number): [number, number] => [(x - 28) * 0.0132, (49 - y) * 0.018];
    head.moveTo(...at(14, 49));
    head.quadraticCurveTo(...at(14, 43), ...at(24, 37));
    head.quadraticCurveTo(...at(32, 32), ...at(31, 24));
    for (const [x, y] of [[26, 31], [19, 34], [15, 39]]) head.lineTo(...at(x, y));
    head.quadraticCurveTo(...at(10, 39), ...at(7, 33));
    for (const [x, y] of [[10, 27], [19, 17], [18, 8], [26, 12], [32, 6], [34, 13]]) head.lineTo(...at(x, y));
    head.quadraticCurveTo(...at(50, 19), ...at(44, 49));
    const horse = new THREE.ExtrudeGeometry(head, { depth: 0.09, bevelSize: 0.028, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 10 });
    return [lathe([...foot(0.33), [0.29, 0.21], [0.29, 0.235], [0, 0.235]]), horse.translate(0, 0.25, -0.045),
      ...[-0.045, 0.045].map(z => new THREE.ConeGeometry(0.04, 0.15, 10).rotateZ(-0.25).translate(0.045, 1.06, z))];
  },
  b: () => [lathe([...stem(0.31, 0.115, 0.56), ...curve([[0.11, 0.63], [0.17, 0.74], [0.12, 0.88], [0.025, 0.97]])]), ball(0.042, 0, 0.99)],
  q: () => [
    lathe([...stem(0.35, 0.13, 0.74), [0.15, 0.83], [0.24, 1.03], [0.2, 1.035], [0.12, 0.99], [0, 1.02]]),
    ...around(8, 0.215, () => ball(0.038, 0, 1.05)), ball(0.06, 0, 1.06),
  ],
  k: () => [
    lathe([...stem(0.36, 0.14, 0.8), [0.155, 0.89], [0.235, 1.07], [0.21, 1.11], [0.06, 1.16], [0, 1.16]]),
    block(0.075, 0.26, 0.075, 1.27), block(0.23, 0.075, 0.075, 1.3),
  ],
};
/** How tall the pieces stand on their squares. */
const STATURE = 0.84 * 1.2;
const chessHeights: Record<string, number> = { p: 0.75, r: 0.87, n: 1.12, b: 1.03, q: 1.12, k: 1.4 };

function chessmen(cell: number): PieceSet {
  const light = finish(0xf1e2c2, 0.36, 0.4, "wood", { upright: true, fine: 2.4, depth: 0.5, scatter: 0xc8683a }), dark = finish(0x211a1b, 0.36, 0.5, "wood", { upright: true, fine: 2.4, depth: 0.7 });
  const parts: Record<string, Part[]> = {};
  for (const kind of Object.keys(carvings)) {
    const geometry = carve(carvings[kind]()).scale(cell, cell * STATURE, cell);
    parts[kind.toUpperCase()] = [{ geometry, material: light }];
    parts[kind] = [{ geometry, material: dark }];
  }
  return { codes: Object.keys(parts), parts: code => parts[code], lift: 0, rest: () => upright, height: code => chessHeights[code.toLowerCase()] * STATURE * cell, reach: 0.27 * cell };
}

const letters: Record<string, string> = { K: "楚", A: "士", E: "象", N: "馬", R: "車", C: "包", P: "卒", k: "漢", a: "士", e: "象", n: "馬", r: "車", c: "砲", p: "兵" };

function tiles(cell: number): PieceSet {
  const thick = 0.22;
  const wood = finish(0xe9c88c, 0.5, 0.2, "wood", { fine: 2 });
  const body = carve([lathe([[0, 0], [0.42, 0], [0.455, 0.03], [0.455, thick - 0.05], [0.415, thick], [0, thick]], 8).rotateY(Math.PI / 8)]);
  const face = new THREE.CircleGeometry(0.405, 8, Math.PI / 8).rotateX(-Math.PI / 2).translate(0, thick + 0.002, 0);
  const parts: Record<string, Part[]> = {};
  for (const [code, letter] of Object.entries(letters)) {
    const kind = code.toLowerCase(), size = cell * (kind === "k" ? 1.09 : kind === "p" ? 0.8 : 0.96);
    const painted = finish(0xffffff, 0.8, 0, "wood", { fine: 2, depth: 0.7, engraved: 0.7 });
    painted.map = pieceFace(letter, code === kind ? "#b0291d" : "#17683c");
    parts[code] = [
      { geometry: body.clone().scale(size, size, size), material: wood },
      { geometry: face.clone().scale(size, size, size), material: painted },
    ];
  }
  body.dispose();
  face.dispose();
  return { codes: Object.keys(parts), parts: code => parts[code], lift: 0, rest: () => upright, height: () => thick * cell, reach: 0.44 * cell };
}

export function createPieces(game: SceneGame, cell: number, compact: boolean): PieceSet {
  if (game === "chess") return chessmen(cell);
  if (game === "janggi") return tiles(cell);
  return game === "othello" ? discs(cell) : stones(cell, compact);
}
