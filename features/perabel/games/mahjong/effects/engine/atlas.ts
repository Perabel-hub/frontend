import * as THREE from "three";

/** Every small picture that flies, painted once on one sheet. Light ones are white, so that each piece has a colour of its own. */
export const SPRITES = ["soft", "mote", "streak", "glint", "ember", "smoke", "puff", "mist", "petal", "blossom", "leaf", "blade", "feather", "foil", "fleck", "shard", "rock", "stone", "blot", "splash", "drop", "lantern", "ash", "crystal", "ring", "east", "south", "west", "north", "green", "red", "one"] as const;
export type Sprite = (typeof SPRITES)[number];
const COLUMNS = 8, ROWS = 4;
/** These cover what is behind them; all others only add light. */
const SOLID = new Set<Sprite>(["smoke", "puff", "mist", "petal", "blossom", "leaf", "blade", "feather", "foil", "fleck", "shard", "rock", "stone", "blot", "splash", "lantern", "ash"]);
export const spriteOf = (name: Sprite) => SPRITES.indexOf(name);
export const isSolid = (name: Sprite) => SOLID.has(name);
const SIGNS: Partial<Record<Sprite, string>> = { east: "東", south: "南", west: "西", north: "北", green: "發", red: "中", one: "一" };

type Ctx = CanvasRenderingContext2D;
let seed = 5;
const luck = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const between = (a: number, b: number) => a + luck() * (b - a);
function glow(c: Ctx, r: number, stops: [number, number][], x = 0, y = 0) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, alpha] of stops) g.addColorStop(at, `rgba(255,255,255,${alpha})`);
  c.fillStyle = g; c.fillRect(-64, -64, 128, 128);
}
function shape(c: Ctx, points: [number, number][], tone: string | CanvasGradient) { c.beginPath(); for (const [x, y] of points) c.lineTo(x, y); c.closePath(); c.fillStyle = tone; c.fill(); }
function slope(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...tones: string[]) { const g = c.createLinearGradient(x0, y0, x1, y1); tones.forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone)); return g; }
/** An uneven closed line, like a broken stone or a drop of ink. */
const rough = (count: number, r: number, much: number): [number, number][] => Array.from({ length: count }, (_, i) => { const a = i / count * 6.283, d = r * (1 - much * luck()); return [Math.cos(a) * d, Math.sin(a) * d]; });
function cloud(c: Ctx, count: number, reach: number, size: number, alpha: number) { for (let i = 0; i < count; i++) { const a = luck() * 6.283, d = Math.sqrt(luck()) * reach, r = size * between(0.55, 1.1); const shade = Math.round(between(150, 255)), g = c.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, r); g.addColorStop(0, `rgba(${shade},${shade},${shade},${alpha})`); g.addColorStop(1, `rgba(${shade},${shade},${shade},0)`); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); } }

const PAINT: Partial<Record<Sprite, (c: Ctx) => void>> = {
  soft: (c) => glow(c, 60, [[0, 1], [0.25, 0.55], [0.6, 0.13], [1, 0]]),
  mote: (c) => glow(c, 60, [[0, 1], [0.14, 1], [0.24, 0.35], [0.6, 0.06], [1, 0]]),
  streak: (c) => { c.scale(1, 0.16); glow(c, 62, [[0, 1], [0.2, 0.9], [0.6, 0.25], [1, 0]]); },
  glint: (c) => { glow(c, 26, [[0, 1], [0.4, 0.3], [1, 0]]); for (const turn of [0, 1.5708]) { c.save(); c.rotate(turn); c.scale(1, 0.05); glow(c, 62, [[0, 1], [0.3, 0.5], [1, 0]]); c.restore(); } },
  ember: (c) => { glow(c, 50, [[0, 0.5], [0.4, 0.14], [1, 0]]); shape(c, rough(9, 20, 0.5), "#fff"); },
  smoke: (c) => cloud(c, 26, 30, 30, 0.13), puff: (c) => cloud(c, 40, 34, 22, 0.15), mist: (c) => { c.scale(1, 0.5); cloud(c, 26, 34, 30, 0.1); },
  petal: (c) => { c.beginPath(); c.moveTo(0, 46); c.bezierCurveTo(44, 24, 34, -34, 7, -44); c.lineTo(0, -34); c.lineTo(-7, -44); c.bezierCurveTo(-34, -34, -44, 24, 0, 46); c.fillStyle = slope(c, 0, 46, 0, -44, "#c98a98", "#fff", "#f6e2e6"); c.fill(); c.strokeStyle = "#00000018"; for (const x of [-12, 0, 12]) { c.beginPath(); c.moveTo(0, 42); c.quadraticCurveTo(x, 4, x * 1.2, -28); c.stroke(); } },
  blossom: (c) => { for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * 1.2566); c.translate(0, -26); c.scale(0.5, 0.5); PAINT.petal!(c); c.restore(); } c.fillStyle = "#f6cf6a"; for (let i = 0; i < 9; i++) { const a = i * 0.7; c.beginPath(); c.arc(Math.cos(a) * 9, Math.sin(a) * 9, 2.4, 0, 7); c.fill(); } },
  leaf: (c) => { c.beginPath(); c.moveTo(-58, 2); c.bezierCurveTo(-34, -17, 20, -15, 60, 0); c.bezierCurveTo(16, 11, -30, 15, -58, 2); c.fillStyle = slope(c, 0, -14, 0, 14, "#fff", "#b9b9b9", "#7c7c7c"); c.fill(); c.strokeStyle = "#ffffffaa"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-58, 2); c.lineTo(58, 0); c.stroke(); c.strokeStyle = "#0000001c"; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(-50, 2 + i); c.quadraticCurveTo(0, i * 4, 54, i * 0.4); c.stroke(); } },
  blade: (c) => { c.beginPath(); c.moveTo(-60, 10); c.quadraticCurveTo(0, -22, 60, 6); c.quadraticCurveTo(0, -6, -60, 10); c.fillStyle = slope(c, -60, 0, 60, 0, "#8d8d8d", "#fff", "#a5a5a5"); c.fill(); },
  feather: (c) => { c.beginPath(); c.moveTo(-58, 0); c.bezierCurveTo(-30, -24, 34, -26, 60, -3); c.bezierCurveTo(34, 20, -28, 18, -58, 0); c.fillStyle = slope(c, -58, 0, 60, 0, "#8a8a8a", "#fff", "#dedede"); c.fill(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 1.4; for (let i = 0; i < 9; i++) { const x = between(-34, 44), s = luck() > 0.5 ? 1 : -1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 18, s * 22); c.stroke(); } c.globalCompositeOperation = "source-over"; c.strokeStyle = "#fff"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-62, 0); c.lineTo(50, -2); c.stroke(); },
  foil: (c) => { shape(c, rough(13, 42, 0.5), slope(c, -40, -40, 40, 40, "#fff", "#9a9a9a", "#fff", "#c4c4c4")); c.strokeStyle = "#ffffff88"; c.beginPath(); c.moveTo(-26, 12); c.lineTo(6, -6); c.lineTo(24, 14); c.stroke(); },
  fleck: (c) => shape(c, rough(7, 34, 0.55), slope(c, -30, 30, 30, -30, "#8e8e8e", "#fff")),
  shard: (c) => { shape(c, [[-46, 8], [-6, -20], [48, -6], [8, 16]], "#a9a9a9"); shape(c, [[-46, 8], [-6, -20], [6, -2]], "#fff"); shape(c, [[6, -2], [48, -6], [8, 16]], "#6f6f6f"); },
  rock: (c) => { const p = rough(11, 48, 0.3); shape(c, p, "#8a8a8a"); shape(c, [p[6], p[7], p[8], p[9], [2, -6]], "#e0e0e0"); shape(c, [p[0], p[1], p[2], p[3], [4, 2]], "#4b4b4b"); shape(c, [p[9], p[10], p[0], [4, 2], [2, -6]], "#b4b4b4"); },
  stone: (c) => { const p = rough(8, 42, 0.34); shape(c, p, "#767676"); shape(c, [p[4], p[5], p[6], [0, 0]], "#dcdcdc"); shape(c, [p[1], p[2], p[3], [0, 0]], "#505050"); },
  blot: (c) => { shape(c, rough(26, 34, 0.25), "#fff"); c.fillStyle = "#fff"; for (let i = 0; i < 9; i++) { const a = luck() * 6.283, d = between(36, 56); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, between(1.5, 6), 0, 7); c.fill(); } },
  splash: (c) => { c.fillStyle = "#fff"; for (let i = 0; i < 22; i++) { const a = between(-0.5, 0.5), d = between(-46, 50), r = between(1.5, 8) * (1 - Math.abs(d) / 70); c.beginPath(); c.ellipse(d, a * 32, r * 2.1, r, a * 0.4, 0, 7); c.fill(); } c.beginPath(); c.moveTo(-56, 0); c.quadraticCurveTo(0, -15, 44, -2); c.quadraticCurveTo(0, 14, -56, 0); c.fill(); },
  drop: (c) => { glow(c, 44, [[0, 0.5], [0.7, 0.24], [0.86, 0.7], [1, 0]]); glow(c, 13, [[0, 1], [1, 0]], -12, -14); },
  lantern: (c) => { glow(c, 62, [[0, 0.5], [0.5, 0.16], [1, 0]]); c.fillStyle = slope(c, -22, 0, 22, 0, "#bbb", "#fff", "#bbb"); c.beginPath(); c.roundRect(-21, -25, 42, 50, 17); c.fill(); c.strokeStyle = "#00000030"; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(-21, i * 9); c.lineTo(21, i * 9); c.stroke(); } c.fillStyle = "#6a6a6a"; c.fillRect(-11, -30, 22, 5); c.fillRect(-11, 25, 22, 5); c.fillRect(-1, 30, 2, 16); },
  ash: (c) => shape(c, rough(9, 30, 0.6), "#fff"),
  crystal: (c) => { glow(c, 50, [[0, 0.35], [1, 0]]); c.strokeStyle = "#fff"; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -46); c.moveTo(0, -28); c.lineTo(10, -38); c.moveTo(0, -28); c.lineTo(-10, -38); c.stroke(); c.restore(); } },
  ring: (c) => glow(c, 60, [[0, 0], [0.7, 0.05], [0.84, 1], [0.94, 0.2], [1, 0]]),
};
/** The sheet with all of them. */
export function paintSprites() {
  const size = 128, canvas = document.createElement("canvas");
  canvas.width = size * COLUMNS; canvas.height = size * ROWS;
  const c = canvas.getContext("2d")!;
  seed = 5;
  SPRITES.forEach((name, i) => {
    c.save(); c.translate((i % COLUMNS + 0.5) * size, (Math.floor(i / COLUMNS) + 0.5) * size);
    c.beginPath(); c.rect(-63, -63, 126, 126); c.clip();
    if (SIGNS[name]) { c.font = '900 92px "Noto Serif KR", "Batang", "Yu Mincho", Georgia, serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = "#fff"; c.shadowBlur = 12; c.fillStyle = "#fff"; c.fillText(SIGNS[name], 0, 4); } else PAINT[name]?.(c);
    c.restore();
  });
  const made = new THREE.CanvasTexture(canvas);
  made.premultiplyAlpha = true; made.generateMipmaps = true; made.minFilter = THREE.LinearMipmapLinearFilter; made.anisotropy = 4;
  return made;
}
export const SHEET = { columns: COLUMNS, rows: ROWS };
