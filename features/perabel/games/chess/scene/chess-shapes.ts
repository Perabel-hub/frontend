import * as THREE from "three";

/**
 * The chessmen of Perabel, after the proportions of Staunton. One unit is the side of a square.
 * Bodies are turned here; what a lathe cannot turn is carved by `tools/chess-pieces/build.mjs` and read from a file.
 */
export const kinds = ["p", "n", "b", "r", "q", "k"] as const;
export type Kind = (typeof kinds)[number];
/** How tall each one is, and how wide its foot. The king stands out above all others. */
export const heights: Record<Kind, number> = { p: 0.72, n: 1.04, b: 1.047, r: 0.832, q: 1.245, k: 1.535 };
export const feet: Record<Kind, number> = { p: 0.285, n: 0.33, b: 0.315, r: 0.335, q: 0.355, k: 0.378 };

type Point = [r: number, y: number];
/** A part of the outline that is smooth in itself. Where two of them meet there is an edge. */
type Section = { line: Point[]; metal?: boolean };
const smooth = (points: Point[], steps: number): Point[] => new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(steps).map(({ x, y }): Point => [Math.max(0, x), y]);
/** A round moulding that swells out to `r` between two heights. */
const bead = (inner: number, r: number, low: number, high: number, steps = 7): Point[] => Array.from({ length: steps + 1 }, (_, i) => { const a = Math.PI * (i / steps - 0.5); return [inner + Math.cos(a) * (r - inner), (low + high) / 2 + Math.sin(a) * (high - low) / 2]; });
/** The weighted foot: a broad round moulding, a step and a hollow that leads up to the stem. */
function foot(r: number, neck: number, top: number): Section[] {
  return [
    { line: [[0, 0], [r * 0.93, 0]] }, { line: [[r * 0.93, 0], ...bead(r * 0.93, r, 0.004, 0.078)] },
    { line: [[r * 0.93, 0.078], [r * 0.9, 0.086]] }, { line: [[r * 0.9, 0.086], [r * 0.885, 0.108]] },
    { line: smooth([[r * 0.885, 0.108], [r * 0.79, 0.126], [r * 0.69, 0.158], [neck, top]], 10) },
  ];
}
/** A stem that grows slender and opens a little under the collar. Both its ends reach into the mouldings, so that no gap is seen between them. */
const stem = (wide: number, low: number, neck: number, high: number, flare = 1.1): Section => ({ line: smooth([[wide, low - 0.004], [neck + (wide - neck) * 0.42, low + (high - low) * 0.3], [neck, low + (high - low) * 0.72], [neck * flare, high + 0.005]], 16) });
/** The collar: a sharp disc between two small beads. */
function collar(neck: number, r: number, y: number, thick: number, metal = false): Section[] {
  return [
    { line: bead(neck, neck + (r - neck) * 0.5, y, y + thick * 0.34, 5), metal }, { line: [[neck + (r - neck) * 0.12, y + thick * 0.34], [r * 0.93, y + thick * 0.44]] },
    { line: bead(r * 0.93, r, y + thick * 0.44, y + thick * 0.64, 5) }, { line: smooth([[r * 0.93, y + thick * 0.64], [neck + (r - neck) * 0.45, y + thick * 0.76], [neck * 1.02, y + thick]], 7) },
  ];
}
const bodies: Record<Kind, () => Section[]> = {
  p: () => [...foot(0.285, 0.168, 0.2), { line: bead(0.16, 0.18, 0.2, 0.232, 5) }, stem(0.163, 0.232, 0.088, 0.418), ...collar(0.094, 0.168, 0.416, 0.066),
    { line: Array.from({ length: 17 }, (_, i): Point => { const a = -Math.PI * 0.5 + 0.72 + (Math.PI - 0.72) * i / 16; return [Math.max(0, Math.cos(a) * 0.14), 0.58 + Math.sin(a) * 0.14]; }) }],
  n: () => [...foot(0.33, 0.25, 0.186), { line: bead(0.243, 0.268, 0.186, 0.226, 6) }, { line: [[0.243, 0.226], [0.2, 0.238], [0, 0.24]] }],
  b: () => [...foot(0.315, 0.182, 0.21), { line: bead(0.172, 0.196, 0.21, 0.246, 5) }, stem(0.175, 0.246, 0.08, 0.552), ...collar(0.088, 0.165, 0.55, 0.058), { line: bead(0.085, 0.118, 0.604, 0.634, 5) }, { line: [[0.085, 0.634], [0, 0.64]] }],
  r: () => [...foot(0.335, 0.226, 0.204), { line: bead(0.214, 0.24, 0.204, 0.244, 5) }, stem(0.217, 0.244, 0.142, 0.486, 1.05), ...collar(0.15, 0.218, 0.484, 0.056), { line: [[0.153, 0.54], [0.16, 0.56]] }],
  q: () => [...foot(0.355, 0.208, 0.226), { line: bead(0.196, 0.222, 0.226, 0.266, 5) }, stem(0.199, 0.266, 0.09, 0.738), ...collar(0.099, 0.188, 0.736, 0.07, true), { line: bead(0.1, 0.136, 0.804, 0.838, 5) }, { line: [[0.1, 0.838], [0.11, 0.86]] }],
  k: () => [...foot(0.378, 0.226, 0.238), { line: bead(0.214, 0.242, 0.238, 0.282, 5) }, stem(0.217, 0.282, 0.098, 0.824), ...collar(0.108, 0.202, 0.822, 0.078, true), { line: bead(0.108, 0.148, 0.898, 0.938, 5) }, { line: [[0.108, 0.938], [0.118, 0.965]] }],
};

/** Collects corners from the lathe and from the file into one shape. */
function gather() {
  const place: number[] = [], normal: number[] = [], made: number[] = [], index: number[] = [];
  return {
    turn(sections: Section[], sides: number, thin: number) {
      const all = sections.flatMap(({ line }) => line);
      /** How much light reaches a place of the outline past the mouldings beside it. */
      const open = ([r, y]: Point, [nr, ny]: Point) => {
        let sum = 0;
        for (const far of [0.018, 0.045, 0.08]) {
          const a = r + nr * far, b = y + ny * far; let least = far;
          for (const [x, h] of all) least = Math.min(least, Math.hypot(a - x, b - h));
          sum += least / far;
        }
        return Math.min(1, 0.12 + sum / 3 * 0.94);
      };
      for (const { line, metal } of sections) {
        const kept = line.length > 6 && thin > 1 ? line.filter((_, i) => i === line.length - 1 || i % thin === 0) : line, first = place.length / 3;
        kept.forEach(([r, y], i) => {
          const [ar, ay] = kept[Math.max(0, i - 1)], [br, by] = kept[Math.min(kept.length - 1, i + 1)], long = Math.hypot(br - ar, by - ay) || 1, nr = (by - ay) / long, ny = (ar - br) / long, light = open([r, y], [nr, ny]);
          for (let k = 0; k <= sides; k++) {
            const a = 2 * Math.PI * k / sides, c = Math.cos(a), s = Math.sin(a);
            place.push(r * c, y, r * s); normal.push(nr * c, ny, nr * s); made.push(metal ? 1 : 0, light);
            if (i && k) { const at = first + i * (sides + 1) + k; index.push(at - sides - 2, at - 1, at - sides - 1, at - sides - 1, at - 1, at); }
          }
        });
      }
      return this;
    },
    add(part: Carving) {
      const first = place.length / 3;
      for (const value of part.place) place.push(value);
      for (const value of part.normal) normal.push(value);
      for (const value of part.made) made.push(value);
      for (const value of part.index) index.push(first + value);
      return this;
    },
    shape(geometry = new THREE.BufferGeometry()) {
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
      geometry.setAttribute("made", new THREE.Float32BufferAttribute(made, 2));
      geometry.setIndex(index);
      return geometry;
    },
  };
}

/** Corners of one carving: where they are, which way they look and [metal, how open they lie]. */
export type Carving = { place: Float32Array; normal: Float32Array; made: Float32Array; index: Uint16Array };
type Level = { corners: number; at: number; normal: number; made: number; index: number; sides: number };
/** Reads the file of `tools/chess-pieces/build.mjs`. */
export function readCarvings(file: ArrayBuffer, rough: boolean): Record<string, Carving> {
  const long = new DataView(file).getUint32(0, true), { unit, table } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))) as { unit: number; table: Record<string, Level[]> }, from = 4 + long;
  return Object.fromEntries(Object.entries(table).map(([kind, levels]) => {
    const { corners, at, normal, made, index, sides } = levels[rough ? 1 : 0];
    const places = new Int16Array(file, from + at, corners * 4), ways = new Int8Array(file, from + normal, corners * 4), looks = new Uint8Array(file, from + made, corners * 4), out = { place: new Float32Array(corners * 3), normal: new Float32Array(corners * 3), made: new Float32Array(corners * 2), index: new Uint16Array(file, from + index, sides) };
    for (let i = 0; i < corners; i++) {
      for (let a = 0; a < 3; a++) { out.place[i * 3 + a] = places[i * 4 + a] * unit; out.normal[i * 3 + a] = ways[i * 4 + a] / 127; }
      out.made[i * 2] = looks[i * 4] / 255; out.made[i * 2 + 1] = looks[i * 4 + 1] / 255;
    }
    return [kind, out];
  }));
}
let file: Promise<ArrayBuffer> | null = null;
/** Fetched once for the whole visit. A failed attempt is tried again with the next table. */
export function loadCarvings() {
  return file ??= fetch("/models/chess/carvings.bin").then((answer) => { if (!answer.ok) throw new Error(String(answer.status)); return answer.arrayBuffer(); }).catch((cause: unknown) => { file = null; throw cause; });
}

/** Simple tops that stand in until the carvings have come, or for good when they cannot be loaded. */
const plain: Partial<Record<Kind, Section[]>> = {
  n: [{ line: smooth([[0.2, 0.24], [0.13, 0.5], [0.17, 0.72], [0.1, 0.95], [0, 1]], 16) }],
  b: [{ line: smooth([[0.085, 0.63], [0.148, 0.76], [0.082, 0.92], [0, 1]], 14) }],
  r: [{ line: [[0.16, 0.56], [0.247, 0.645], [0.247, 0.832], [0, 0.832]] }],
  q: [{ line: smooth([[0.11, 0.86], [0.158, 0.985], [0.236, 1.088]], 8) }, { line: smooth([[0.236, 1.088], [0.1, 1.11], [0.05, 1.2], [0, 1.245]], 8) }],
  k: [{ line: smooth([[0.118, 0.965], [0.158, 1.09], [0.212, 1.19]], 8) }, { line: smooth([[0.212, 1.2], [0.1, 1.3], [0.05, 1.5], [0, 1.535]], 8) }],
};
/** The shape of one kind. `into` is filled again once the carvings are there. */
export function shapeOf(kind: Kind, carvings: Record<string, Carving> | null, rough: boolean, into?: THREE.BufferGeometry) {
  const made = gather().turn(bodies[kind](), rough ? 28 : 48, rough ? 2 : 1), carving = carvings?.[kind];
  if (carving) made.add(carving); else if (plain[kind]) made.turn(plain[kind], rough ? 20 : 32, 1);
  return made.shape(into);
}
