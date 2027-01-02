import * as THREE from "three";
import type { Emblem } from "@/features/perabel/games/yutnori/yut-config";

/** Every traditional pattern of the game, drawn as white on black in one picture. Each has a square of its own, from -1 to 1. */
export const ornaments = ["phoenix", "dragon", "tiger", "tortoise", "cloud", "mist", "knot", "roundel", "lattice", "head", "centre", "beads", "splash", "flower", "scroll", "claw"] as const;
export type Ornament = (typeof ornaments)[number];
export const ACROSS_ART = 4;
type C = CanvasRenderingContext2D;
type Point = [number, number];
const TAU = Math.PI * 2;

const line = (c: C, points: Point[], wide: number, closed = false) => { c.lineWidth = wide; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (closed) c.closePath(); c.stroke(); };
/** A soft line through these places. */
function soft(c: C, points: Point[]) { c.beginPath(); c.moveTo(...points[0]); for (let i = 1; i < points.length - 1; i++) { const [x, y] = points[i], [p, q] = points[i + 1]; c.quadraticCurveTo(x, y, i === points.length - 2 ? p : (x + p) / 2, i === points.length - 2 ? q : (y + q) / 2); } }
const curve = (c: C, wide: number, ...points: Point[]) => { c.lineWidth = wide; soft(c, points); c.stroke(); };
const disc = (c: C, x: number, y: number, r: number, hole = false) => { c.globalCompositeOperation = hole ? "destination-out" : "source-over"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalCompositeOperation = "source-over"; };
const ring = (c: C, x: number, y: number, r: number, wide: number, from = 0, to = TAU) => { c.lineWidth = wide; c.beginPath(); c.arc(x, y, r, from, to); c.stroke(); };
const around = (c: C, count: number, run: (i: number) => void, turn = 0) => { for (let i = 0; i < count; i++) { c.save(); c.rotate(turn + i * TAU / count); run(i); c.restore(); } };
/** A stroke that swells and runs out, as a brush leaves it. */
function brush(c: C, points: Point[], wide: (u: number) => number) {
  const way: Point[] = []; const many = 40;
  // Catmull-Rom through all places
  for (let i = 0; i <= many; i++) {
    const s = i / many * (points.length - 1), k = Math.min(points.length - 2, Math.floor(s)), t = s - k, p = (n: number) => points[Math.min(points.length - 1, Math.max(0, n))], [a, b, d, e] = [p(k - 1), p(k), p(k + 1), p(k + 2)];
    way.push([0, 1].map((n) => 0.5 * (2 * b[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * t ** 3)) as Point);
  }
  const edge = (side: number) => way.map(([x, y], i): Point => { const [p, q] = way[Math.max(0, i - 1)], [r, s] = way[Math.min(many, i + 1)], dx = r - p, dy = s - q, far = Math.hypot(dx, dy) || 1, half = wide(i / many) / 2 * side; return [x - dy / far * half, y + dx / far * half]; });
  c.beginPath(); [...edge(1), ...edge(-1).reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
}
const swell = (most: number, least = 0) => (u: number) => least + (most - least) * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) ** 0.8;
/** A curl, as on every old cloud: it winds in on itself. */
function curl(c: C, x: number, y: number, r: number, turn: number, side: 1 | -1, wide: number) {
  c.lineWidth = wide; c.beginPath();
  for (let i = 0; i <= 44; i++) { const u = i / 44, a = turn + side * u * TAU * 1.35, s = r * (1 - u * 0.86); const px = x + Math.cos(a) * s, py = y + Math.sin(a) * s; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
  c.stroke();
}

const draw: Record<Ornament, (c: C) => void> = {
  // A phoenix in a round: its head turned back, one wing raised, three long feathers that close the circle
  phoenix(c) {
    brush(c, [[-0.16, -0.4], [-0.3, -0.16], [-0.18, 0.12], [0.1, 0.24], [0.32, 0.12]], (u) => 0.1 + 0.3 * Math.sin(Math.PI * u) ** 0.9);
    brush(c, [[-0.02, -0.62], [-0.18, -0.6], [-0.22, -0.42], [-0.26, -0.24]], (u) => 0.15 + 0.05 * u);
    disc(c, -0.06, -0.62, 0.115); brush(c, [[0.02, -0.66], [0.14, -0.62], [0.2, -0.52]], (u) => 0.1 * (1 - u)); disc(c, -0.05, -0.645, 0.03, true);
    for (const [x, y] of [[-0.02, -0.92], [-0.18, -0.9], [-0.32, -0.8]] as Point[]) { brush(c, [[-0.1, -0.68], [(x - 0.1) / 2 - 0.03, (y - 0.68) / 2], [x, y]], () => 0.035); disc(c, x, y, 0.045); }
    [[0.18, -0.62], [0.42, -0.58], [0.62, -0.42], [0.74, -0.2], [0.76, 0.02]].forEach(([x, y], i) => brush(c, [[-0.06, 0.02], [x * 0.55, y * 0.62 - 0.02], [x, y]], swell(0.17 - i * 0.008, 0.02)));
    brush(c, [[0.24, 0.16], [0.6, 0.3], [0.68, 0.6], [0.36, 0.82], [0.02, 0.86]], swell(0.13, 0.02)); brush(c, [[0.18, 0.22], [0.4, 0.42], [0.24, 0.64], [-0.16, 0.7], [-0.46, 0.6]], swell(0.13, 0.02)); brush(c, [[0.06, 0.24], [0.08, 0.42], [-0.22, 0.48], [-0.6, 0.34], [-0.78, 0.06]], swell(0.12, 0.02));
    disc(c, 0.02, 0.86, 0.07); disc(c, -0.48, 0.6, 0.07); disc(c, -0.79, 0.04, 0.07); for (const [x, y] of [[0.02, 0.86], [-0.48, 0.6], [-0.79, 0.04]]) disc(c, x, y, 0.028, true);
  },
  // A dragon that coils round its pearl
  dragon(c) {
    brush(c, [[-0.3, -0.44], [0.16, -0.72], [0.66, -0.4], [0.72, 0.16], [0.34, 0.62], [-0.24, 0.66], [-0.62, 0.32], [-0.5, 0.0]], (u) => 0.25 * (1 - u) ** 0.5 + 0.03);
    c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 15; i++) { const a = -1.15 + i * 0.26, r = 0.69; c.lineWidth = 0.022; c.beginPath(); c.arc(Math.cos(a) * r * 0.98 + 0.03, Math.sin(a) * r * 0.9, 0.075, a + 1.0, a + 3.6); c.stroke(); } c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.36; brush(c, [[Math.cos(a) * 0.78 + 0.02, Math.sin(a) * 0.72], [Math.cos(a + 0.08) * 0.93, Math.sin(a + 0.08) * 0.87]], (u) => 0.09 * (1 - u)); }
    c.save(); c.translate(-0.34, -0.4); c.rotate(-0.25); brush(c, [[0.16, 0.0], [-0.08, -0.04], [-0.3, 0.06], [-0.42, 0.1]], (u) => 0.32 * (1 - u * 0.62)); brush(c, [[0.02, 0.14], [-0.14, 0.2], [-0.3, 0.24]], (u) => 0.1 * (1 - u * 0.6)); disc(c, -0.06, -0.06, 0.05, true); disc(c, -0.06, -0.06, 0.022); c.restore();
    brush(c, [[-0.22, -0.54], [-0.1, -0.78], [0.06, -0.94]], (u) => 0.08 * (1 - u) + 0.015); brush(c, [[-0.34, -0.56], [-0.34, -0.78], [-0.24, -0.96]], (u) => 0.07 * (1 - u) + 0.015);
    curve(c, 0.034, [-0.7, -0.24], [-0.9, -0.3], [-0.96, -0.06], [-0.84, 0.06]); curve(c, 0.034, [-0.66, -0.2], [-0.72, 0.04], [-0.9, 0.2]);
    for (const [x, y, a] of [[0.5, -0.06, 2.9], [0.1, 0.46, -1.9]]) { c.save(); c.translate(x, y); c.rotate(a); for (const t of [-0.5, 0, 0.5]) brush(c, [[0, 0], [0.14, t * 0.16], [0.24, t * 0.34]], (u) => 0.07 * (1 - u) + 0.01); c.restore(); }
    ring(c, -0.02, 0.0, 0.17, 0.045); disc(c, -0.02, 0.0, 0.08);
  },
  // The tiger of the folk paintings, full face
  tiger(c) {
    c.beginPath(); c.ellipse(0, 0.06, 0.66, 0.6, 0, 0, TAU); c.fill(); for (const s of [-1, 1]) { disc(c, s * 0.52, -0.48, 0.23); disc(c, s * 0.52, -0.48, 0.1, true); c.beginPath(); c.ellipse(s * 0.24, 0.42, 0.3, 0.25, 0, 0, TAU); c.fill(); }
    c.globalCompositeOperation = "destination-out";
    for (const s of [-1, 1]) {
      c.beginPath(); c.ellipse(s * 0.27, -0.06, 0.135, 0.12, s * 0.2, 0, TAU); c.fill();
      brush(c, [[s * 0.1, -0.3], [s * 0.26, -0.36], [s * 0.44, -0.26]], swell(0.07, 0.01));
      for (const [y, far] of [[0.0, 0.26], [0.16, 0.24], [0.32, 0.2]]) brush(c, [[s * 0.7, y - 0.03], [s * (0.7 - far * 0.5), y + 0.03], [s * (0.7 - far), y + 0.02]], (u) => 0.08 * (1 - u));
      curve(c, 0.045, [0, 0.36], [s * 0.1, 0.46], [s * 0.26, 0.42]); disc(c, s * 0.2, 0.28, 0.02, true); disc(c, s * 0.3, 0.33, 0.02, true); c.globalCompositeOperation = "destination-out";
    }
    brush(c, [[-0.18, -0.5], [0, -0.54], [0.18, -0.5]], swell(0.075, 0.01)); brush(c, [[-0.13, -0.37], [0, -0.41], [0.13, -0.37]], swell(0.06, 0.01)); brush(c, [[0, -0.5], [0, -0.3], [0, -0.16]], (u) => 0.07 * (1 - u * 0.7));
    c.beginPath(); c.moveTo(-0.12, 0.17); c.quadraticCurveTo(0, 0.12, 0.12, 0.17); c.quadraticCurveTo(0.06, 0.3, 0, 0.32); c.quadraticCurveTo(-0.06, 0.3, -0.12, 0.17); c.fill(); line(c, [[0, 0.3], [0, 0.38]], 0.04);
    c.globalCompositeOperation = "source-over"; for (const s of [-1, 1]) { disc(c, s * 0.26, -0.05, 0.062); for (const y of [0.3, 0.4, 0.5]) curve(c, 0.022, [s * 0.44, y], [s * 0.7, y - 0.02], [s * 0.92, y + (y - 0.36) * 0.9]); }
    curve(c, 0.05, [-0.14, 0.6], [0, 0.76], [0.14, 0.6]);
  },
  // A tortoise from above, as it was cut into roof tiles
  tortoise(c) {
    for (const [x, y, a] of [[0.5, -0.5, -0.8], [-0.5, -0.5, -2.35], [0.5, 0.5, 0.8], [-0.5, 0.5, 2.35]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0.08, 0, 0.22, 0.13, 0, 0, TAU); c.fill(); for (const t of [-0.07, 0, 0.07]) disc(c, 0.29, t, 0.035); c.restore(); }
    c.beginPath(); c.ellipse(0, -0.78, 0.15, 0.2, 0, 0, TAU); c.fill(); disc(c, -0.065, -0.84, 0.026, true); disc(c, 0.065, -0.84, 0.026, true); brush(c, [[0, 0.6], [0.06, 0.8], [-0.02, 0.96]], (u) => 0.12 * (1 - u) + 0.01);
    c.beginPath(); c.ellipse(0, 0, 0.56, 0.64, 0, 0, TAU); c.fill();
    c.globalCompositeOperation = "destination-out"; c.lineWidth = 0.045; c.beginPath(); c.ellipse(0, 0, 0.46, 0.54, 0, 0, TAU); c.stroke();
    const hexagon = (r: number): Point[] => Array.from({ length: 6 }, (_, i) => [Math.sin(i * TAU / 6) * r, Math.cos(i * TAU / 6) * r]);
    line(c, hexagon(0.25), 0.045, true); for (const [x, y] of hexagon(0.25)) line(c, [[x, y], [x * 1.9, y * 2.1]], 0.045); c.globalCompositeOperation = "source-over"; disc(c, 0, 0, 0.08, true); disc(c, 0, 0, 0.04);
  },
  // A cloud of good fortune: three curls and a tail that the wind draws out
  cloud(c) {
    curl(c, -0.3, -0.06, 0.27, 2.2, 1, 0.07); curl(c, 0.06, -0.22, 0.33, 2.6, 1, 0.075); curl(c, 0.42, 0.0, 0.25, 3.4, 1, 0.065);
    curve(c, 0.07, [-0.94, 0.34], [-0.7, 0.36], [-0.56, 0.18], [-0.56, 0.04]); curve(c, 0.07, [-0.94, 0.34], [-0.4, 0.42], [0.1, 0.3], [0.5, 0.36], [0.94, 0.26]); curve(c, 0.055, [0.67, 0.02], [0.72, 0.18], [0.94, 0.26]); curve(c, 0.045, [-0.6, 0.52], [-0.1, 0.56], [0.3, 0.46], [0.66, 0.5]);
  },
  // The same as a soft body without lines
  mist(c) { for (const [x, y, r] of [[-0.42, 0.06, 0.26], [-0.08, -0.14, 0.34], [0.34, 0.0, 0.3], [0.62, 0.16, 0.18], [-0.68, 0.2, 0.14]]) disc(c, x, y, r); brush(c, [[-0.96, 0.3], [-0.3, 0.26], [0.3, 0.28], [0.96, 0.28]], swell(0.26, 0.02)); },
  // The knot that hangs from a norigae: a lozenge of eight loops with its tassel
  knot(c) {
    c.save(); c.translate(0, -0.12); c.rotate(Math.PI / 4); const w = 0.062;
    for (const k of [-0.24, 0, 0.24]) { line(c, [[k, -0.36], [k, 0.36]], w); line(c, [[-0.36, k], [0.36, k]], w); }
    for (const s of [-1, 1]) for (const k of [-0.12, 0.12]) { const from = k < 0 ? 0 : 0; ring(c, k + from, s * 0.36, 0.12, w, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : TAU); ring(c, s * 0.36, k, 0.12, w, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5); }
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ring(c, x * 0.4, y * 0.4, 0.15, w);
    c.restore(); line(c, [[0, -0.98], [0, -0.78]], 0.05); disc(c, 0, 0.56, 0.085); for (let i = -3; i <= 3; i++) line(c, [[i * 0.016, 0.6], [i * 0.04, 0.99]], 0.021);
  },
  // Lotus and vine in a circle, as on the ends of temple rafters
  roundel(c) {
    ring(c, 0, 0, 0.95, 0.035); ring(c, 0, 0, 0.56, 0.026); ring(c, 0, 0, 0.18, 0.03); disc(c, 0, 0, 0.07);
    around(c, 8, () => { c.beginPath(); c.moveTo(0.2, 0); c.bezierCurveTo(0.28, -0.17, 0.44, -0.15, 0.53, 0); c.bezierCurveTo(0.44, 0.15, 0.28, 0.17, 0.2, 0); c.lineWidth = 0.032; c.stroke(); line(c, [[0.28, 0], [0.42, 0]], 0.022); });
    around(c, 8, (i) => { curl(c, 0.75, 0, 0.13, Math.PI, i % 2 ? 1 : -1, 0.036); curve(c, 0.034, [0.62, 0], [0.58, 0.14], [0.68, 0.27], [0.79, 0.28]); disc(c, 0.87, 0.16, 0.026); }, TAU / 16);
    around(c, 40, () => disc(c, 0.885, 0, 0.0135));
  },
  // The flowers of a latticed palace door
  lattice(c) {
    around(c, 6, () => { c.beginPath(); c.moveTo(0.06, 0); c.bezierCurveTo(0.2, -0.2, 0.44, -0.18, 0.5, 0); c.bezierCurveTo(0.44, 0.18, 0.2, 0.2, 0.06, 0); c.fill(); }); around(c, 6, () => line(c, [[0.5, 0], [0.92, 0]], 0.05)); around(c, 6, () => { line(c, [[0.92, 0], [0.46, 0.796]], 0.05); }, 0); disc(c, 0, 0, 0.13, true); disc(c, 0, 0, 0.075);
  },
  // The head of the great dragon in ink and gold, looking to the right
  head(c) {
    brush(c, [[-0.98, 0.2], [-0.66, 0.06], [-0.36, -0.06], [-0.08, -0.08]], (u) => 0.52 - 0.12 * u);
    c.beginPath(); c.moveTo(-0.3, -0.36); c.bezierCurveTo(-0.05, -0.5, 0.16, -0.4, 0.26, -0.28); c.bezierCurveTo(0.42, -0.3, 0.66, -0.34, 0.82, -0.2); c.bezierCurveTo(0.94, -0.08, 0.9, 0.06, 0.78, 0.07); c.bezierCurveTo(0.6, 0.06, 0.4, 0.02, 0.24, 0.1); c.bezierCurveTo(0.34, 0.22, 0.54, 0.24, 0.7, 0.3); c.bezierCurveTo(0.62, 0.44, 0.34, 0.46, 0.12, 0.38); c.bezierCurveTo(-0.14, 0.34, -0.34, 0.2, -0.3, -0.36); c.fill();
    c.globalCompositeOperation = "destination-out";
    brush(c, [[0.0, -0.14], [0.12, -0.22], [0.27, -0.13]], swell(0.1, 0.02)); curve(c, 0.03, [-0.08, -0.28], [0.1, -0.35], [0.28, -0.24]); disc(c, 0.8, -0.13, 0.035, true); c.globalCompositeOperation = "destination-out"; curve(c, 0.026, [0.36, -0.14], [0.56, -0.2], [0.72, -0.12]); curve(c, 0.026, [0.34, -0.05], [0.52, -0.09], [0.66, -0.04]);
    for (let i = 0; i < 9; i++) { ring(c, -0.86 + i * 0.095, 0.1 - i * 0.03 + (i % 2) * 0.13, 0.07, 0.018, 0.4, 2.8); ring(c, -0.84 + i * 0.09, 0.26 - i * 0.02 - (i % 2) * 0.05, 0.06, 0.016, 0.4, 2.8); }
    c.globalCompositeOperation = "source-over"; disc(c, 0.13, -0.155, 0.033);
    for (const [x, y] of [[0.42, 0.07], [0.54, 0.09], [0.67, 0.1]]) brush(c, [[x, y - 0.03], [x + 0.03, y + 0.1]], (u) => 0.055 * (1 - u)); for (const x of [0.4, 0.53]) brush(c, [[x, 0.27], [x + 0.02, 0.17]], (u) => 0.05 * (1 - u));
    // Horns, mane, whiskers and beard
    brush(c, [[-0.04, -0.4], [-0.16, -0.66], [-0.42, -0.8], [-0.66, -0.94]], (u) => 0.11 * (1 - u) + 0.018); brush(c, [[-0.24, -0.72], [-0.3, -0.88], [-0.26, -0.98]], (u) => 0.06 * (1 - u) + 0.01); brush(c, [[-0.18, -0.38], [-0.34, -0.56], [-0.62, -0.62], [-0.84, -0.72]], (u) => 0.1 * (1 - u) + 0.018);
    for (const [x, y, p, q] of [[-0.3, -0.3, -0.92, -0.44], [-0.34, -0.16, -0.98, -0.2], [-0.26, 0.24, -0.86, 0.5], [-0.14, 0.32, -0.66, 0.68], [0, 0.38, -0.36, 0.84]]) brush(c, [[x, y], [(x + p) / 2, (y + q) / 2 - 0.08], [p, q]], swell(0.1, 0.008));
    curve(c, 0.03, [0.78, -0.06], [0.98, 0.06], [0.86, 0.3], [0.96, 0.5], [0.8, 0.62]); curve(c, 0.026, [0.7, 0.02], [0.84, 0.22], [0.7, 0.44], [0.72, 0.72]); for (const x of [0.2, 0.34, 0.46]) brush(c, [[x, 0.4], [x - 0.06, 0.58], [x + 0.02, 0.76]], (u) => 0.05 * (1 - u) + 0.006);
  },
  // The middle of the board: three commas that chase each other, in a wreath
  centre(c) {
    ring(c, 0, 0, 0.94, 0.05); ring(c, 0, 0, 0.8, 0.02); around(c, 16, () => { c.beginPath(); c.moveTo(0.57, 0); c.bezierCurveTo(0.62, -0.1, 0.72, -0.08, 0.76, 0); c.bezierCurveTo(0.72, 0.08, 0.62, 0.1, 0.57, 0); c.fill(); }); ring(c, 0, 0, 0.53, 0.028);
    around(c, 3, () => brush(c, [[0.1, -0.24], [0.3, -0.18], [0.4, 0.04], [0.32, 0.26]], (u) => 0.3 * (1 - u) ** 0.7 + 0.012));
  },
  beads(c) { ring(c, 0, 0, 0.9, 0.024); ring(c, 0, 0, 0.72, 0.024); around(c, 24, (i) => disc(c, 0.81, 0, i % 2 ? 0.022 : 0.042)); },
  // Ink that was thrown onto paper
  splash(c) {
    let now = 77; const random = () => (now = now * 16807 % 2147483647) / 2147483647; disc(c, 0, 0, 0.46);
    for (let i = 0; i < 46; i++) { const a = random() * TAU, far = 0.5 + random() ** 2 * 0.46, r = 0.085 * (1.06 - far) + 0.012; brush(c, [[Math.cos(a) * 0.3, Math.sin(a) * 0.3], [Math.cos(a) * far * 0.8, Math.sin(a) * far * 0.8], [Math.cos(a) * far, Math.sin(a) * far]], (u) => 0.1 * (1 - u) ** 1.6 + 0.012); disc(c, Math.cos(a) * far, Math.sin(a) * far, r); }
  },
  flower(c) { around(c, 5, () => { c.beginPath(); c.ellipse(0.46, 0, 0.36, 0.28, 0, 0, TAU); c.fill(); }); disc(c, 0, 0, 0.2, true); around(c, 10, () => { disc(c, 0.3, 0, 0.03, true); }); disc(c, 0, 0, 0.1); },
  scroll(c) { curl(c, 0.3, 0, 0.3, Math.PI, 1, 0.07); curl(c, -0.3, 0, 0.3, 0, 1, 0.07); curve(c, 0.07, [-0.96, 0.4], [-0.5, 0.42], [0, 0], [0.5, -0.42], [0.96, -0.4]); },
  claw(c) { for (const t of [-0.62, -0.12, 0.4]) brush(c, [[-0.3, 0.1], [0.16, t * 0.5 - 0.1], [0.5, t * 0.9], [0.62, t + 0.22]], (u) => 0.24 * (1 - u) ** 0.8 + 0.015); brush(c, [[-0.3, 0.1], [-0.34, 0.44], [-0.1, 0.66]], (u) => 0.2 * (1 - u) + 0.015); brush(c, [[-0.98, -0.2], [-0.62, 0.02], [-0.26, 0.1]], () => 0.34); },
};
export const artOf = (name: Ornament | Emblem) => ornaments.indexOf(name);

/** Paints one of them on any canvas, in the colour that is set there. */
export function paintOrnament(c: C, name: Ornament, x: number, y: number, size: number) {
  // Some of them cut holes, which must not reach what lies below.
  const own = document.createElement("canvas"); own.width = own.height = Math.ceil(size * 2); const o = own.getContext("2d")!;
  o.translate(size, size); o.scale(size, size); o.fillStyle = o.strokeStyle = "#fff"; o.lineCap = o.lineJoin = "round"; draw[name](o);
  o.globalCompositeOperation = "source-in"; o.setTransform(1, 0, 0, 1, 0, 0); o.fillStyle = c.fillStyle; o.fillRect(0, 0, own.width, own.height); c.drawImage(own, x - size, y - size);
}
/** All of them: red is the drawing itself, green the same with soft edges for light and for carving. */
export function ornamentPicture(size: number) {
  const canvas = document.createElement("canvas"), small = document.createElement("canvas"), cell = size / ACROSS_ART; canvas.width = canvas.height = size; small.width = small.height = size / 8;
  const c = canvas.getContext("2d", { willReadFrequently: true })!, s = small.getContext("2d")!; c.fillStyle = "#fff";
  ornaments.forEach((name, i) => paintOrnament(c, name, (i % ACROSS_ART + 0.5) * cell, (Math.floor(i / ACROSS_ART) + 0.5) * cell, cell * 0.47));
  s.imageSmoothingQuality = "high"; s.drawImage(canvas, 0, 0, size / 8, size / 8);
  const sharp = c.getImageData(0, 0, size, size).data; c.clearRect(0, 0, size, size); c.imageSmoothingQuality = "high"; c.drawImage(small, 0, 0, size, size);
  const near = c.getImageData(0, 0, size, size).data, data = new Uint8Array(size * size * 2);
  for (let i = 0; i < size * size; i++) { data[i * 2] = sharp[i * 4 + 3]; data[i * 2 + 1] = near[i * 4 + 3]; }
  // The first row of the picture is its upper edge, as on the canvas.
  const map = new THREE.DataTexture(data, size, size, THREE.RGFormat); map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.unpackAlignment = 1; map.needsUpdate = true;
  return map;
}
