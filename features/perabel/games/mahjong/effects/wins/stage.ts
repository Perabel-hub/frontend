import * as THREE from "three";
import type { Cine } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import { clamp, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { Shapes } from "@/features/perabel/games/mahjong/effects/yakuman/common";

/** Where the page keeps its places for the tiles and lines of a result. */
export type Places = { tiles: DOMRect[]; ura: DOMRect[]; rows: DOMRect[]; total: DOMRect | null; gains: { seat: number; box: DOMRect }[] };
/** One tile of the hand, which every show may move and light. */
export type Piece = { tile: number; kind: number; home: THREE.Vector3; size: number; /** Changes for this picture only. */ move: THREE.Vector3; lean: THREE.Vector3; scale: number; glow: number; sweep: number; tone: THREE.Color; here: THREE.Vector3; ura?: boolean };
/** The middle of the hand, half of its width and half of its height. */
export type Stage = { cine: Cine; pieces: Piece[]; mid: THREE.Vector3; wide: number; high: number; shapes: Shapes; /** What lies behind everything in this show. */ scene: (mode: number, strength: number, tone?: string, more?: number) => void; won: Piece; t: number };
/** One show for one yaku. It gets the seconds since its start and the part of its own time that is over, which goes on a little after 1. */
export type Draw = (t: number, u: number) => void;

const suits = (kind: number) => kind < 27 ? Math.floor(kind / 9) : 3;
/** The tiles of these kinds, each one only once. */
export function take(pieces: Piece[], kinds: number[]) { const left = [...pieces]; const found = kinds.map((kind) => { const i = left.findIndex((one) => one.kind === kind); return i < 0 ? null : left.splice(i, 1)[0]; }); return found.every(Boolean) ? found as Piece[] : []; }
const counts = (pieces: Piece[]) => { const sum = Array<number>(34).fill(0); for (const { kind } of pieces) sum[kind]++; return sum; };
/** Every three or four of the same kind. */
export const sets = (pieces: Piece[]) => counts(pieces).flatMap((count, kind) => count >= 3 ? [take(pieces, Array<number>(Math.min(4, count)).fill(kind))] : []);
export const pairs = (pieces: Piece[]) => counts(pieces).flatMap((count, kind) => count >= 2 ? [take(pieces, [kind, kind])] : []);
/** Runs that are there twice. */
export function twins(pieces: Piece[]) { const sum = counts(pieces), found: [Piece[], Piece[]][] = []; for (let kind = 0; kind < 27; kind++) while (kind % 9 < 7 && sum[kind] > 1 && sum[kind + 1] > 1 && sum[kind + 2] > 1) { const all = take(pieces, [kind, kind, kind + 1, kind + 1, kind + 2, kind + 2]); found.push([[all[0], all[2], all[4]], [all[1], all[3], all[5]]]); for (let i = 0; i < 3; i++) sum[kind + i] -= 2; } return found; }
/** The same run, or the same three, in all suits. */
export function across(pieces: Piece[], run: boolean) { for (let n = 0; n < (run ? 7 : 9); n++) { const all = [0, 1, 2].map((suit) => take(pieces, run ? [0, 1, 2].map((i) => suit * 9 + n + i) : Array<number>(3).fill(suit * 9 + n))); if (all.every(({ length }) => length)) return all; } return []; }
export function straight(pieces: Piece[]) { for (let suit = 0; suit < 3; suit++) { const all = take(pieces, Array.from({ length: 9 }, (_, i) => suit * 9 + i)); if (all.length) return all; } return []; }
/** The suit of a hand that keeps to one. */
export const suitOf = (pieces: Piece[]) => suits(pieces.find(({ kind }) => kind < 27)?.kind ?? 0);
export const SUITS = ["#ff5a3c", "#4aa6ff", "#4fd07a"];
/** The tile after the one that was turned over. */
export const doraOf = (kind: number) => kind < 27 ? Math.floor(kind / 9) * 9 + (kind % 9 + 1) % 9 : kind < 31 ? 27 + (kind - 26) % 4 : 31 + (kind - 30) % 3;
export const middle = (group: Piece[], to = v3()) => { to.set(0, 0, 0); for (const { here } of group) to.add(here); return to.multiplyScalar(1 / Math.max(1, group.length)); };
/** One after another, each with its own part of the time. */
export const turnOf = (u: number, i: number, count: number, long = 0.4) => clamp((u - i / Math.max(1, count) * (1 - long)) / long);

/** What lies behind a result: black lacquer in the night, and for each show the water, ink, moon or stone that belongs to it. */
export const SCENERY = /* glsl */ `
float drops(vec2 p, float n) { float s = 0.0; for (int i = 0; i < 7; i++) { float f = float(i) + n, h = fxHash(vec2(f, 1.0)), born = h * 0.42, age = a.y - born; if (age < 0.0) continue; vec2 o = b.xy + vec2((fxHash(vec2(f, 2.0)) - 0.5) * 2.6 * b.z, (fxHash(vec2(f, 3.0)) - 0.5) * 0.9); vec2 d = (p - o) * vec2(1.0, 1.9); float r = length(d); s += sin((r - age * 1.1) * 42.0) * exp(-abs(r - age * 0.9) * 7.0) * exp(-age * 2.0); } return s; }
vec4 paint(vec2 p) {
  float cl = folded(p * vec2(0.6, 0.9) + 2.0, t * 0.03), grain = fxNoise(p * vec2(3.0, 210.0)); vec3 c = mix(vec3(0.0035, 0.007, 0.0075), vec3(0.018, 0.036, 0.034), pow(cl, 1.8) * 1.3) * (0.93 + 0.14 * grain); c += vec3(0.12, 0.07, 0.022) * exp(-length((p - b.xy) * vec2(0.55, 1.5)) * 2.2) * 0.55;
  float gold = smoothstep(0.988, 1.0, fxNoise(floor(p * 74.0) + 3.0)) * smoothstep(0.52, 0.8, fbm(p * 1.4 + 8.0)); c += vec3(0.8, 0.5, 0.18) * gold * 0.5; float m = a.x, k = a.w, u = a.y; vec2 q = p - b.xy; float r = length(q);
  if (k > 0.001) {
    if (m < 1.5) { float w = drops(p, 0.0); c += tone.rgb * (0.1 * exp(-abs(q.y) * 1.2) + 0.5 * max(0.0, w) * max(0.0, w) + 0.12 * max(0.0, w)) * k; }
    else if (m < 2.5) { float x = p.x / ratio, roll = x * 2.4 - u * 5.2, h = b.y + 0.28 + 0.42 * sin(roll) * exp(-pow(x - u * 1.6 + 0.5, 2.0) * 1.1) + 0.07 * sin(p.x * 5.0 + t * 4.0), d = h - p.y; float n = flow(p * vec2(1.3, 1.0) + vec2(-d * 1.1, 0.0), -t * 1.3), line = pow(abs(sin((d * 7.0 + n * 4.5) * 2.2)), 7.0), foam = exp(-abs(d - 0.02) * 15.0) * (0.5 + fxNoise(p * 24.0 + t * 3.0)); vec3 sea = tone.rgb * (0.05 + 0.34 * n * n + 0.4 * line * n); c = mix(c, sea, smoothstep(0.0, 0.03, d) * k * 0.95 * smoothstep(-1.5, -0.1, p.y)); c += mix(tone.rgb, vec3(1.0), 0.75) * foam * k * 0.9; }
    else if (m < 3.5) { float n = folded(p * 1.5 + 5.0, t * 0.25), front = u * 2.3 - r * 0.8, in1 = smoothstep(0.0, 0.3, front + (n - 0.5) * 1.5), rim = exp(-abs(front + (n - 0.5) * 1.5 - 0.05) * 9.0); c = mix(c, tone.rgb * (0.02 + 0.5 * pow(n, 2.6)), in1 * k); c += tone.rgb * rim * 0.35 * k; }
    else if (m < 4.5) { float sea = b.y - b.w * 0.3, up = mix(-0.25, 0.5, smoothstep(0.0, 0.8, u)); vec2 o = vec2(0.0, sea + up); float moon = length(p - o), disc = smoothstep(0.34, 0.33, moon) * smoothstep(sea - 0.005, sea + 0.005, p.y); vec3 silver = vec3(0.86, 0.9, 1.0); float seas = fbm(p * 5.0 - vec2(0.0, up * 5.0)); c += silver * (disc * (0.34 + 0.42 * seas) + exp(-max(0.0, moon - 0.33) * 3.4) * 0.16 * step(sea, p.y)) * k; if (p.y < sea) { float d = sea - p.y, wave = sin(p.y * 130.0 / (0.3 + d) + t * 3.0) * 0.5 + 0.5, wide = 0.1 + d * 0.5; c += silver * exp(-pow(p.x + 0.03 * sin(d * 40.0 - t * 4.0), 2.0) / (wide * wide)) * wave * 0.34 * k * smoothstep(0.1, 0.6, u) + vec3(0.02, 0.05, 0.1) * k; } }
    else if (m < 5.5) { float open = smoothstep(0.05, 0.55, u) * (0.9 - 0.45 * smoothstep(0.75, 1.3, u)), edge = abs(p.x + 0.1 * sin(p.y * 5.0 + t * 2.0) + 0.06 * sin(p.y * 13.0 - t * 3.0)) - open * 0.55 * (1.1 - 0.5 * p.y); float n = flow(vec2(p.y * 1.4 + t * 0.9, abs(p.x) * 1.2), t * 0.5); vec3 wall = vec3(0.015, 0.1, 0.17) * (0.4 + 2.4 * n * n) + vec3(0.5, 0.85, 1.0) * exp(-abs(edge) * 16.0) * (0.35 + n); c = mix(c, wall, smoothstep(-0.01, 0.03, edge) * k * 0.9); c += vec3(1.0, 0.72, 0.3) * smoothstep(0.02, -0.25, edge) * 0.14 * k; }
    else if (m < 6.5) { c *= 1.0 - 0.75 * k; c += tone.rgb * exp(-r * 2.4) * 0.3 * k * smoothstep(0.2, 0.7, u); }
    else if (m < 7.5) { float n = ridged(q * 2.2 + 3.0), slab = 1.0 - smoothstep(0.7, 0.74, abs(q.x) / (b.z * 1.3) * (0.95 + 0.07 * n)), w = atan(q.y, q.x), crack = smoothstep(0.014, 0.0, abs(fbm(q * 1.5 + 7.0) - 0.5)) * smoothstep(u * 2.6, u * 2.0 - 0.4, r); c = mix(c, vec3(0.1, 0.092, 0.08) * (0.25 + 1.3 * n * n), k * 0.72 * exp(-pow(q.y * 1.35, 2.0)) * slab); c += tone.rgb * crack * k * 0.55 * exp(-r * 0.9); }
    else if (m < 8.5) { float leaves = fxNoise(p * 3.6 + t * 0.35) * fbm(p * 5.3 - t * 0.28 + 3.0); c += tone.rgb * (pow(leaves, 1.5) * 0.22 + shafts(p, vec2(-0.7 * ratio, 1.3), 0.5) * 0.4) * k; }
    else { float n = folded(p * 0.9 + vec2(t * 0.1, 0.0), t * 0.14); c = mix(c, vec3(0.012, 0.012, 0.02) + tone.rgb * pow(n, 2.8) * (0.8 + 2.6 * tone.w), k * 0.9); }
  }
  c *= 1.0 - 0.45 * smoothstep(0.55, 1.35, length(p * vec2(0.62, 0.85))); return vec4(c, a.z); }`;
