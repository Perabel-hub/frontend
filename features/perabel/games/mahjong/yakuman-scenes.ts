import { kindOf, mahjongArt } from "@/features/perabel/games/mahjong/mahjong-art";
import { dragon, phoenix, sparrow } from "@/features/perabel/games/table-game/card-art/legends";
import { across, glowing, shape } from "@/features/perabel/games/table-game/card-art/ornament";
import { keeper } from "@/features/perabel/shared/keeper";
import { paintFace, SANS, SERIF, type Ctx } from "@/features/perabel/games/table-game/paint";

/** How long one show takes, and when the first sign of its name is stamped. Seconds. */
export const SHOW = 3.9, STAMP = 1.45, EACH = 0.17;
/** The middle of the picture is 0, 0 and its shorter side is 100 long. */
type Stage = { c: Ctx; W: number; H: number; t: number; tiles: number[] };
type Scene = { title: string; /** Light, body and edge of the letters. */ ink: [string, string, string]; draw: (stage: Stage) => void; /** Moments at which the ground shakes. */ quakes?: number[] };

const TAU = Math.PI * 2, clamp = (x: number) => Math.max(0, Math.min(1, x));
const part = (t: number, from: number, long: number) => clamp((t - from) / long);
const out = (x: number) => 1 - (1 - x) ** 3, into = (x: number) => x ** 3, over = (x: number) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
/** Always the same luck for the same number, so that nothing has to be remembered between two pictures. */
const luck = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 1.3) * 43758.5453; return x - Math.floor(x); };

const sprites = new Map<string, HTMLCanvasElement>();
/** A great hand is rare, so its pictures do not stay after the game. */
export const holdSprites = keeper(() => sprites.clear());
function sprite(key: string, wide: number, high: number, paint: (c: Ctx) => void) {
  let canvas = sprites.get(key);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = wide; canvas.height = high;
    paint(canvas.getContext("2d")!);
    sprites.set(key, canvas);
  }
  return canvas;
}
const tileFace = (face: string) => sprite(`tile/${face}`, 128, 174, (c) => c.drawImage(paintFace(mahjongArt, { id: "", kind: "tile", face, x: 0, z: 0, w: 0.64, d: 0.87 }), 0, 0, 128, 174));
/** A creature from the cards on its own, if need be in another colour. */
const creature = (name: "dragon" | "phoenix" | "sparrow", tone = ""): HTMLCanvasElement => sprite(`${name}/${tone}`, 560, 560, (c) => {
  if (!tone) { c.translate(280, 280); c.scale(7, 7); ({ dragon, phoenix, sparrow })[name](c); return; }
  const plain = creature(name);
  c.drawImage(plain, 0, 0);
  c.globalCompositeOperation = tone === "white" ? "saturation" : "color"; c.fillStyle = tone === "white" ? "#808080" : tone; c.fillRect(0, 0, 560, 560);
  if (tone === "white") { c.globalCompositeOperation = "soft-light"; c.fillStyle = "#fff"; c.fillRect(0, 0, 560, 560); }
  c.globalCompositeOperation = "destination-in"; c.drawImage(plain, 0, 0);
});
function light(c: Ctx, color: string, x: number, y: number, r: number, alpha = 1) {
  const spot = sprite(`light/${color}`, 96, 96, (g) => { g.fillStyle = glowing(g, 48, 48, 48, color, `${color}88`, `${color}00`); g.fillRect(0, 0, 96, 96); });
  c.globalAlpha = clamp(alpha); c.globalCompositeOperation = "lighter";
  c.drawImage(spot, x - r, y - r, r * 2, r * 2);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
}
function picture(c: Ctx, image: HTMLCanvasElement, x: number, y: number, size: number, { turn = 0, flip = false, alpha = 1 } = {}) {
  c.save(); c.globalAlpha = clamp(alpha); c.translate(x, y); c.rotate(turn); c.scale(flip ? -1 : 1, 1);
  c.drawImage(image, -size / 2, -size / 2, size, size); c.restore();
}
/** A tile with a jade back. `spin` turns it over: 0 shows its face, π its back. */
function tile(c: Ctx, kind: number, x: number, y: number, w: number, { turn = 0, spin = 0, alpha = 1, glow = "" } = {}) {
  const h = w * 1.36, wide = Math.cos(spin), thick = w * 0.13;
  if (glow) light(c, glow, x, y, w * 1.35, alpha * 0.8);
  c.save(); c.globalAlpha = clamp(alpha); c.translate(x, y); c.rotate(turn);
  c.fillStyle = "#174c36"; c.beginPath(); c.roundRect(-w / 2 * Math.abs(wide) - thick * 0.2, -h / 2 + thick, w * Math.abs(wide) + thick * 0.4, h, w * 0.12); c.fill();
  c.fillStyle = "#d8cfb4"; c.beginPath(); c.roundRect(-w / 2 * Math.abs(wide), -h / 2 + thick * 0.45, w * Math.abs(wide), h, w * 0.12); c.fill();
  c.scale(Math.max(0.02, Math.abs(wide)), 1);
  c.drawImage(tileFace(wide < 0 ? "back" : String(kind * 4 + 1)), -w / 2, -h / 2, w, h);
  c.restore();
}
function fill({ c, W, H }: Stage, paint: string | CanvasGradient) { c.fillStyle = paint; c.fillRect(-W / 2 - 4, -H / 2 - 4, W + 8, H + 8); }
const sky = ({ c, H }: Stage, ...tones: string[]) => across(c, 0, -H / 2, 0, H / 2, ...tones);
/** Light that streams from one point. */
function beams({ c, W, H, t }: Stage, x: number, y: number, color: string, count: number, alpha: number, pace = 0.12) {
  const far = Math.hypot(W, H);
  c.save(); c.translate(x, y); c.rotate(t * pace); c.globalCompositeOperation = "lighter"; c.globalAlpha = clamp(alpha);
  c.fillStyle = glowing(c, 0, 0, far, color, `${color}55`, `${color}00`);
  for (let i = 0; i < count; i++) { const a = i / count * TAU + luck(i) * 0.2, wide = (0.25 + luck(i, 1) * 0.5) * Math.PI / count; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, far, a - wide, a + wide); c.fill(); }
  c.restore();
}
/** Small lights or flakes that rise, or fall when `pace` is below 0, and start again at the other side. */
function drift({ c, W, H, t }: Stage, count: number, pace: number, draw: (x: number, y: number, i: number) => void) {
  for (let i = 0; i < count; i++) {
    const way = (luck(i) + t * pace * (0.6 + luck(i, 1) * 0.8) / 100 + 10) % 1;
    c.save(); draw((luck(i, 2) - 0.5) * W * 1.1 + Math.sin(t * 1.4 + i) * 3, (0.55 - way * 1.1) * H, i); c.restore();
  }
}
function shock(c: Ctx, x: number, y: number, k: number, color: string, reach = 46, flat = 0.4) {
  if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha = (1 - k) * 0.9; c.strokeStyle = color; c.lineWidth = 2.6 * (1 - k) + 0.3;
  c.beginPath(); c.ellipse(x, y, reach * out(k), reach * flat * out(k), 0, 0, TAU); c.stroke(); c.restore();
}
/** A jagged way from one point to another. */
function jagged(c: Ctx, x0: number, y0: number, x1: number, y1: number, rough: number, seed: number, shown = 1, bits = 12) {
  c.beginPath(); c.moveTo(x0, y0);
  const nx = -(y1 - y0), ny = x1 - x0;
  for (let i = 1; i <= bits * shown; i++) { const k = i / bits, off = i === bits ? 0 : (luck(seed, i) - 0.5) * rough; c.lineTo(x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off); }
}
function bolt(c: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, alpha: number, tone = "#8fc4ff") {
  if (alpha <= 0) return;
  c.save(); c.globalAlpha = clamp(alpha); c.lineJoin = "round"; c.globalCompositeOperation = "lighter";
  for (const [width, color] of [[4.5, `${tone}44`], [1.8, tone], [0.7, "#ffffff"]] as const) { jagged(c, x0, y0, x1, y1, 0.16, seed); c.lineWidth = width; c.strokeStyle = color; c.stroke(); }
  for (let i = 0; i < 3; i++) { const k = 0.25 + i * 0.2, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; jagged(c, x, y, x + (luck(seed, 40 + i) - 0.5) * 34, y + 18, 0.3, seed + i + 1, 1, 6); c.lineWidth = 0.6; c.strokeStyle = tone; c.stroke(); }
  c.restore();
}
function cloud(c: Ctx, x: number, y: number, size: number, top: string, low: string) {
  c.fillStyle = across(c, 0, y - size * 0.6, 0, y + size * 0.4, top, low);
  c.beginPath();
  for (const [dx, dy, r] of [[-0.75, 0.08, 0.3], [-0.35, -0.12, 0.42], [0.12, -0.22, 0.5], [0.55, -0.02, 0.38], [0.95, 0.12, 0.26]]) { c.moveTo(x + dx * size + r * size, y + dy * size); c.arc(x + dx * size, y + dy * size, r * size, 0, TAU); }
  c.rect(x - size * 0.8, y, size * 1.8, size * 0.34);
  c.fill();
}
function sign(c: Ctx, text: string, x: number, y: number, size: number, color: string, alpha = 1, turn = 0) {
  c.save(); c.globalAlpha = clamp(alpha); c.translate(x, y); c.rotate(turn); c.font = `900 ${size}px ${SERIF}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(text, 0, 0); c.restore();
}
/** The kinds the hand holds at least `many` times, filled up so that there are always four. */
function sets(tiles: number[], many: number, spare: number[]) {
  const count = new Map<number, number>();
  for (const one of tiles) count.set(kindOf(one), (count.get(kindOf(one)) ?? 0) + 1);
  return [...new Set([...[...count].filter(([, n]) => n >= many).map(([kind]) => kind), ...spare])].slice(0, 4);
}
const WINDS = "東南西北";
/** Where four things stand around the name, on a wide and on a tall screen. */
const around = (i: number, W: number, H: number): [number, number] => W > H * 1.25 ? [(i % 2 ? 1 : -1) * Math.min(W * 0.34, 66), i < 2 ? -29 : 31] : [(i % 2 ? 1 : -1) * W * 0.25, (i < 2 ? -1 : 1) * Math.min(H * 0.3, 44) + (i < 2 ? 0 : 4)];

export const SCENES: Record<string, Scene> = {
  /** Heaven opens: clouds part, light falls down and a phoenix comes with it. */
  tenhou: { title: "天和", ink: ["#fffdf0", "#ffd75e", "#8a4a08"], draw(s) {
    const { c, W, H, t } = s, open = out(part(t, 0.2, 1.8));
    fill(s, sky(s, "#16275c", "#4a4f9a", "#e39a5a")); c.globalAlpha = open; fill(s, sky(s, "#fff0b8", "#ffcf6e", "#e88a4a")); c.globalAlpha = 1;
    beams(s, 0, -H / 2 - 10, "#fff3c0", 18, open * 0.75, 0.05);
    light(c, "#fff6cc", 0, -H * 0.36, 60 * open + 1, open);
    const y = -H * 0.8 + out(part(t, 0.55, 1.5)) * (H * 0.8 - 27);
    light(c, "#ffb53a", 0, y, 44, 0.6); picture(c, creature("phoenix"), 0, y + Math.sin(t * 3) * 1.2, 50, { alpha: part(t, 0.5, 0.3) });
    for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1, x = side * (8 + luck(i) * W * 0.42 + open * W * 0.3), high = (luck(i, 1) - 0.5) * H * 1.05; cloud(c, x, high, 15 + luck(i, 2) * 14, i % 3 ? "#fffaf0ee" : "#ffe7c4ee", "#f1b07ecc"); }
    drift(s, 46, -26, (x, y, i) => { c.translate(x, y); c.rotate(t * 2 + i); c.globalAlpha = open; c.scale(1, Math.abs(Math.cos(t * 3 + i)) + 0.1); c.fillStyle = i % 3 ? "#ffe07a" : "#ffffff"; c.fillRect(-0.9, -0.9, 1.8, 1.8); });
  } },
  /** The earth breaks open and glows from below. */
  chiihou: { title: "地和", ink: ["#fff3b0", "#ff8a2a", "#4a0f04"], quakes: [0.25, 0.6, 0.95], draw(s) {
    const { c, W, H, t } = s, k = out(part(t, 0.25, 1.3)), hot = part(t, 0.4, 1.2);
    fill(s, glowing(c, 0, 12, Math.hypot(W, H) * 0.6, "#5a2c14", "#2b150c", "#0e0705"));
    for (let i = 0; i < 90; i++) { const x = (luck(i) - 0.5) * W, y = (luck(i, 1) - 0.5) * H; c.fillStyle = i % 2 ? "#00000030" : "#c98a5a18"; c.beginPath(); c.ellipse(x, y, 2 + luck(i, 2) * 6, 1 + luck(i, 3) * 2.4, luck(i, 4) * 3, 0, TAU); c.fill(); }
    light(c, "#ff5a14", 0, 6, 74, hot * 0.55);
    c.save(); c.lineJoin = c.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * TAU + luck(i) * 0.4, far = Math.max(W, H) * (0.4 + luck(i, 1) * 0.25);
      for (const [width, color] of [[4.6, "#160703"], [3, "#d1330a"], [1.7, "#ff9a2a"], [0.6, "#fff2b0"]] as const) { jagged(c, 0, 6, Math.cos(a) * far, 6 + Math.sin(a) * far * 0.8, 0.22, i * 7 + 3, k); c.lineWidth = width * (0.7 + 0.3 * Math.sin(t * 5 + i)); c.strokeStyle = color; c.stroke(); }
    }
    c.restore();
    for (let i = 0; i < 13; i++) {
      const up = out(part(t, 0.5 + luck(i) * 0.7, 1.8)), x = (luck(i, 1) - 0.5) * W * 0.95, y = H * 0.56 - up * H * (0.2 + luck(i, 2) * 0.75), size = 2.5 + luck(i, 3) * 5.5;
      shape(c, "M-1-.3-.5-1 .4-.9 1-.2 .7 .7-.1 1-.8 .6Z", { x, y, size, turn: t * 40 * (luck(i, 4) - 0.5) + i * 50, fill: across(c, -1, -1, 1, 1, "#8a5a3a", "#3a2014"), line: "#ff7a2a88", width: 0.09 });
    }
    drift(s, 60, 34, (x, y, i) => light(c, i % 2 ? "#ff8a2a" : "#ffd45e", x, y, 1 + luck(i, 5) * 1.6, hot));
  } },
  /** The seven signs circle round. */
  tsuuiisou: { title: "字一色", ink: ["#ffffff", "#cda6ff", "#2a0a5a"], draw(s) {
    const { c, W, H, t } = s, near = out(part(t, 0, 1.3)), wide = Math.min(W * 0.4, 66), tall = Math.min(H * 0.34, 46);
    fill(s, glowing(c, 0, 0, Math.hypot(W, H) * 0.6, "#6a35b8", "#2c1160", "#0d0524"));
    for (let i = 0; i < 26; i++) sign(c, "東南西北白發中"[i % 7], (luck(i) - 0.5) * W, ((luck(i, 1) + t * 0.05 * (1 + luck(i, 2))) % 1 - 0.5) * H * 1.15, 6 + luck(i, 3) * 13, "#e7d4ff", 0.05 + luck(i, 4) * 0.09);
    for (let i = 0; i < 3; i++) { c.save(); c.rotate(t * (0.25 - i * 0.2)); c.strokeStyle = `#d9b8ff${["66", "44", "33"][i]}`; c.lineWidth = 0.5; c.setLineDash([5 + i * 4, 3]); c.beginPath(); c.arc(0, 0, (26 + i * 9) * near, 0, TAU); c.stroke(); c.restore(); }
    [...Array(7).keys()].map((i) => ({ i, a: i / 7 * TAU + 5.2 * (1 - near) + t * 0.45 })).sort((a, b) => Math.sin(a.a) - Math.sin(b.a)).forEach(({ i, a }) => {
      const x = Math.cos(a) * wide * (2 - near), y = Math.sin(a) * tall * (2 - near), size = 12 + Math.sin(a) * 2.4;
      for (let k = 3; k > 0; k--) light(c, "#a56bff", Math.cos(a - k * 0.13) * wide * (2 - near), Math.sin(a - k * 0.13) * tall * (2 - near), size * (0.7 - k * 0.12), 0.35);
      tile(c, 27 + i, x, y, size, { glow: "#b98aff", spin: (1 - near) * 9, turn: Math.cos(a) * 0.12 });
    });
  } },
  /** Thirteen tiles, none like the other, and one cut of the sword. */
  kokushi: { title: "国士無双", ink: ["#fff6da", "#ff5a4a", "#3a0208"], quakes: [1.2], draw(s) {
    const { c, W, H, t } = s, cut = part(t, 1.15, 0.22), after = part(t, 1.2, 0.5), far = Math.hypot(W, H);
    fill(s, glowing(c, 0, 0, far * 0.6, "#7a0f1c", "#38060f", "#0c0104"));
    beams(s, 0, 0, "#ff3a3a", 26, 0.3 + after * 0.35, 0.25);
    [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33].forEach((kind, i) => {
      const k = out(part(t, i * 0.055, 0.5)), a = i / 13 * TAU - Math.PI / 2 + t * 0.18, push = 1 + out(after) * 0.09, rx = Math.min(W * 0.42, 70) * push, ry = Math.min(H * 0.38, 58) * push;
      tile(c, kind, Math.cos(a) * rx * (3 - 2 * k), Math.sin(a) * ry * (3 - 2 * k), 9.6, { alpha: k * 2, spin: (1 - k) * 7, turn: (1 - k) * 4 + Math.cos(a) * 0.1, glow: "#ff7a4a" });
    });
    if (cut > 0) {
      c.save(); c.rotate(-0.42); c.globalCompositeOperation = "lighter";
      const long = far * 1.2 * cut, thin = 1 - part(t, 1.35, 0.9);
      c.fillStyle = across(c, -far * 0.6, 0, far * 0.6, 0, "#ffffff00", "#ffd9a0", "#ffffff", "#ffd9a0", "#ffffff00");
      c.beginPath(); c.moveTo(-far * 0.6, 0); c.quadraticCurveTo(-far * 0.6 + long / 2, -3.4 * thin, -far * 0.6 + long, 0); c.quadraticCurveTo(-far * 0.6 + long / 2, 3.4 * thin, -far * 0.6, 0); c.fill();
      c.restore();
    }
    if (after > 0) for (let i = 0; i < 34; i++) { const k = part(t, 1.25, 0.6 + luck(i) * 0.9), along = (luck(i, 1) - 0.5) * W; light(c, i % 2 ? "#ffcf7a" : "#ff6a4a", along + (luck(i, 2) - 0.5) * 30 * k, -along * 0.44 + (luck(i, 3) - 0.6) * 46 * k + 20 * k * k, 1.5, 1 - k); }
  } },
  /** Ones on the left, nines on the right, and lightning between them. */
  chinroutou: { title: "清老頭", ink: ["#ffffff", "#8fd0ff", "#0a2350"], quakes: [0.35, 0.75, 1.15], draw(s) {
    const { c, W, H, t } = s, strikes = [0.35, 0.75, 1.15, 2.2, 2.9], flash = Math.max(0, ...strikes.map((at) => t >= at ? 1 - (t - at) * 4 : 0));
    fill(s, sky(s, "#050b1e", "#14305e", "#2b5a8a"));
    for (let i = 0; i < 12; i++) cloud(c, (luck(i) - 0.5) * W * 1.1 + t * (i % 2 ? 2 : -2), -H * 0.46 + luck(i, 1) * 14, 20 + luck(i, 2) * 14, "#4a6288", "#0c1a38");
    c.globalAlpha = flash * 0.4; fill(s, "#cfe6ff"); c.globalAlpha = 1;
    const x = Math.min(W * 0.37, 64), size = Math.min(15, H * 0.13);
    for (const side of [-1, 1]) {
      light(c, "#4a9aff", side * x, 6, 40, 0.5);
      for (let i = 0; i < 3; i++) { const k = over(part(t, 0.25 + i * 0.4, 0.3)), y = H * 0.36 - i * size * 1.42; if (k > 0) tile(c, i * 9 + (side > 0 ? 8 : 0), side * x, y + (1 - k) * -H * 0.5, size, { glow: "#8fc4ff", turn: side * (1 - k) * 0.5 }); }
      strikes.forEach((at, i) => bolt(c, side * x * (0.6 + luck(i, side) * 0.8), -H * 0.52, side * x, H * 0.36 - Math.min(i, 2) * size * 1.42 - size * 0.6, i * 9 + side, t >= at ? 1 - (t - at) * 2.8 : 0));
    }
    if (t > 1.15) bolt(c, -x + size * 0.6, -2 + Math.sin(t * 9) * 3, x - size * 0.6, 2 + Math.cos(t * 8) * 3, Math.floor(t * 16), 0.55);
    drift(s, 70, -190, (dx, dy) => { c.strokeStyle = "#bcd8ff44"; c.lineWidth = 0.25; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx - 1.4, dy + 6); c.stroke(); });
  } },
  /** Four triplets nobody has seen turn over in the dark. */
  suuankou: { title: "四暗刻", ink: ["#f6e9ff", "#a77bff", "#120428"], draw(s) {
    const { c, W, H, t, tiles } = s, size = Math.min(W * 0.1, 13.5);
    fill(s, glowing(c, 0, 0, Math.hypot(W, H) * 0.6, "#1d1036", "#0b0618", "#020105"));
    for (let i = 0; i < 16; i++) { const a = i * 2.4 + t * 0.2 * (i % 2 ? 1 : -1), r = 20 + luck(i) * 50; light(c, "#4a2a8a", Math.cos(a) * r, Math.sin(a) * r * 0.7, 26, 0.22); }
    sets(tiles, 3, [31, 32, 33, 27]).forEach((kind, i) => {
      const [x, y] = around(i, W, H), k = part(t, 0.35 + i * 0.27, 0.42), shown = part(t, 0.55 + i * 0.27, 0.5);
      light(c, "#8a4aff", x, y, 34 * out(shown) + 1, 0.9 - shown * 0.35);
      for (let j = 0; j < 3; j++) { const own = clamp(k * 1.3 - j * 0.12); tile(c, kind, x + (j - 1) * (size + 0.7), y - Math.sin(own * Math.PI) * 7, size, { spin: Math.PI * (1 - out(own)), alpha: part(t, 0.02 + i * 0.05, 0.3) }); }
      shock(c, x, y, shown, "#c9a2ff", 30, 0.7);
    });
    drift(s, 40, 12, (x, y, i) => light(c, "#a77bff", x, y, 1.1, 0.4 + 0.5 * Math.sin(t * 4 + i)));
  } },
  /** Four times four tiles crash down. */
  suukantsu: { title: "四槓子", ink: ["#fff4d0", "#e0a24a", "#3a1c06"], quakes: [0.42, 0.7, 0.98, 1.26], draw(s) {
    const { c, W, H, t, tiles } = s, size = Math.min(W * 0.072, 11.5);
    fill(s, glowing(c, 0, 0, Math.hypot(W, H) * 0.62, "#8a5a2a", "#40240f", "#120803"));
    c.save(); c.strokeStyle = "#e9b86a22"; c.lineWidth = 0.4; for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(i * 13, -H); c.lineTo(i * 13, H); c.moveTo(-W, i * 13); c.lineTo(W, i * 13); c.stroke(); } c.restore();
    sets(tiles, 4, [31, 32, 33, 27]).forEach((kind, i) => {
      const [x, y] = around(i, W, H), at = 0.42 + i * 0.28, fall = into(part(t, at - 0.3, 0.3)), since = part(t, at, 0.7);
      if (since > 0) { c.save(); c.lineJoin = "round"; for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + luck(i, j); jagged(c, x, y, x + Math.cos(a) * 25, y + Math.sin(a) * 17, 0.3, i * 9 + j, out(since), 8); c.strokeStyle = "#0d0502"; c.lineWidth = 0.8; c.stroke(); } c.restore(); }
      shock(c, x, y, since, "#ffd98a", 44, 0.6); shock(c, x, y, part(t, at + 0.08, 0.7), "#ffffff", 32, 0.6);
      if (fall > 0) for (let j = 0; j < 4; j++) tile(c, kind, x + (j - 1.5) * (size + 0.5), y - (1 - fall) * H * 0.9, size * (1 + (1 - fall) * 0.7), { turn: (1 - fall) * (j - 1.5) * 0.3 });
      if (since > 0) for (let j = 0; j < 12; j++) { const a = luck(j, i) * TAU, k = out(since); light(c, "#d9a86a", x + Math.cos(a) * 28 * k, y + 6 + Math.sin(a) * 12 * k - k * 5, 3.6 * (0.4 + k), (1 - since) * 0.6); }
    });
  } },
  /** White, green and red: three dragons fly round their tiles. */
  daisangen: { title: "大三元", ink: ["#fff8d8", "#ffcf4a", "#5a1204"], draw(s) {
    const { c, W, H, t } = s, near = out(part(t, 0, 1.5)), tones = ["#e8f0ff", "#5ae08a", "#ff5a3a"], rx = Math.min(W * 0.37, 62), ry = Math.min(H * 0.3, 40);
    fill(s, glowing(c, 0, 0, Math.hypot(W, H) * 0.6, "#3c4f7a", "#141c3c", "#05070f"));
    beams(s, 0, 0, "#ffcf6a", 20, 0.35 * near, 0.15);
    for (let i = 0; i < 10; i++) cloud(c, (luck(i) - 0.5) * W * 1.1 + Math.sin(t * 0.7 + i) * 4, (luck(i, 1) - 0.5) * H, 14 + luck(i, 2) * 12, "#6a80b055", "#1c284a55");
    tones.forEach((tone, i) => {
      const at = (back: number) => { const a = i / 3 * TAU + 0.5 + (t - back) * 1.15, r = 1 + (1 - near) * 1.6; return [Math.cos(a) * rx * r, Math.sin(a) * ry * r] as const; };
      for (let k = 16; k > 0; k--) { const [x, y] = at(k * 0.05); light(c, tone, x, y, 9 * (1 - k / 18), 0.32); }
      const [x, y] = at(0);
      light(c, tone, x, y, 27, 0.55);
      picture(c, creature("dragon", ["white", "", "#d8281c"][i]), x, y, 44, { flip: Math.sin(i / 3 * TAU + 0.5 + t * 1.15) < 0, turn: Math.sin(t * 2.2 + i) * 0.12 });
    });
    [31, 32, 33].forEach((kind, i) => { const k = over(part(t, 0.7 + i * 0.17, 0.35)); if (k > 0) tile(c, kind, (i - 1) * 14, -24, 11 * k, { glow: tones[i] }); });
  } },
  /** The four great winds as one storm. */
  daisuushii: { title: "大四喜", ink: ["#ffffff", "#7af0e0", "#04363e"], quakes: [0.3, 0.55, 0.8, 1.05], draw(s) {
    const { c, W, H, t } = s, up = out(part(t, 0, 1));
    fill(s, sky(s, "#06222c", "#0f4a55", "#2a7a78"));
    c.save(); c.lineCap = "round";
    for (let i = 0; i < 60; i++) { const y = (luck(i) - 0.5) * H, x = ((luck(i, 1) + t * (0.5 + luck(i, 2))) % 1.3 - 0.65) * W * 1.2; c.strokeStyle = `rgba(210,255,248,${0.06 + luck(i, 3) * 0.16})`; c.lineWidth = 0.3 + luck(i, 4) * 0.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 3, x + 22 + luck(i, 5) * 20, y + 1); c.stroke(); }
    for (let i = 0; i < 26; i++) {
      const k = i / 25, y = H * (0.5 - k * up), wide = 4 + k ** 1.4 * Math.min(W * 0.42, 54), x = Math.sin(t * 2.4 + k * 4) * 5 * (1 - k * 0.4);
      c.strokeStyle = `rgba(${190 + k * 50},255,${236 + k * 16},${0.2 + 0.24 * luck(i)})`; c.lineWidth = 1 + k * 2.4;
      const a = t * (9 - k * 4) + i * 0.9;
      c.beginPath(); c.ellipse(x, y, wide, wide * 0.2, 0, a, a + 3.6); c.stroke();
    }
    c.restore();
    for (let i = 0; i < 22; i++) { const k = (luck(i) + t * 0.5) % 1, a = t * 5 + i * 1.7, wide = 6 + k ** 1.4 * Math.min(W * 0.44, 58); tile(c, 27 + i % 4, Math.cos(a) * wide, H * (0.5 - k), 3.2 + k * 2, { turn: a * 1.3, spin: a * 2, alpha: (1 - k) * 2 * up }); }
    [...WINDS].forEach((one, i) => {
      const [x, y] = around(i, W, H), at = 0.3 + i * 0.25, k = part(t, at, 0.22);
      if (!k) return;
      light(c, "#5af0dc", x, y, 34, 0.6); shock(c, x, y, part(t, at + 0.05, 0.6), "#c8fff6", 36, 0.7);
      sign(c, one, x + 0.8, y + 1, 27 * (2.6 - 1.6 * out(k)), "#03262c", k); sign(c, one, x, y, 27 * (2.6 - 1.6 * out(k)), "#eafffb", k, Math.sin(t * 6 + i) * 0.03);
    });
  } },
  /** The four winds as a mild evening: petals and four lanterns. */
  shousuushii: { title: "小四喜", ink: ["#fffaf4", "#ff9ab8", "#5a1236"], draw(s) {
    const { c, W, H, t } = s;
    fill(s, sky(s, "#3a2a6a", "#c05a8a", "#ffc79a"));
    light(c, "#fff0cc", W * 0.2, -H * 0.24, 44, 0.8); c.fillStyle = "#fff6de"; c.beginPath(); c.arc(W * 0.2, -H * 0.24, 9, 0, TAU); c.fill();
    for (const [i, tone] of ["#9a4a86", "#6a2f6c", "#3c1b4a"].entries()) { c.fillStyle = tone; c.beginPath(); c.moveTo(-W / 2 - 4, H / 2 + 4); for (let x = -W / 2 - 4; x <= W / 2 + 6; x += 4) c.lineTo(x, H * (0.26 + i * 0.08) + Math.sin(x * 0.07 + i * 2.1) * 6 + Math.sin(x * 0.17 + i) * 2); c.lineTo(W / 2 + 6, H / 2 + 4); c.fill(); }
    [...WINDS].forEach((one, i) => {
      const [x, y0] = around(i, W, H), k = out(part(t, i * 0.22, 1.4)), y = y0 + (1 - k) * H * 0.8 + Math.sin(t * 1.6 + i * 1.4) * 1.6, turn = Math.sin(t * 1.3 + i) * 0.06;
      light(c, "#ffb04a", x, y, 28, 0.75 + 0.1 * Math.sin(t * 9 + i * 3));
      c.save(); c.translate(x, y); c.rotate(turn);
      c.fillStyle = "#4a1c14"; c.fillRect(-4.6, -12.6, 9.2, 2.4); c.fillRect(-4.6, 10.2, 9.2, 2.4);
      c.fillStyle = across(c, -10, 0, 10, 0, "#e0522a", "#ffc05a", "#fff0b4", "#ffc05a", "#d8441e"); c.beginPath(); c.ellipse(0, 0, 10, 11, 0, 0, TAU); c.fill();
      c.strokeStyle = "#a3300f55"; c.lineWidth = 0.35; for (const wide of [3.4, 7]) { c.beginPath(); c.ellipse(0, 0, wide, 11, 0, 0, TAU); c.stroke(); }
      c.strokeStyle = "#ffcf7a"; c.lineWidth = 0.5; for (const dx of [-1.4, 0, 1.4]) { c.beginPath(); c.moveTo(dx, 12.6); c.lineTo(dx - turn * 20, 18); c.stroke(); }
      sign(c, one, 0, 0.6, 12, "#6a1408"); c.restore();
    });
    drift(s, 64, -17, (x, y, i) => { c.translate(x + ((t * 9 + i * 7) % 24) - 12, y); c.rotate(t * 1.4 + i); c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))); c.fillStyle = i % 3 ? "#ffd0de" : "#fff2f4"; c.beginPath(); c.ellipse(0, 0, 1.6, 1, 0, 0, TAU); c.fill(); });
  } },
  /** Bamboo shoots up on every side, and the sparrows of the tiles fly out of it. */
  ryuuiisou: { title: "緑一色", ink: ["#f6ffe8", "#7ae06a", "#06381c"], draw(s) {
    const { c, W, H, t } = s;
    fill(s, sky(s, "#d6f2a8", "#5fb86a", "#0d4a30"));
    light(c, "#fbffd0", 0, -H * 0.3, 70, 0.7); beams(s, -W * 0.2, -H * 0.62, "#f4ffc0", 14, 0.4, 0.04);
    for (let i = 0; i < 24; i++) {
      const deep = i / 24, k = out(part(t, 0.05 + luck(i) * 0.7, 1.1)), x = (i % 2 ? 1 : -1) * (W * (0.13 + luck(i, 1) * 0.4)) * (1 - 0.1 * deep), wide = 1.6 + deep * 3.4, high = H * 1.15 * k, joint = 11 + deep * 7, sway = Math.sin(t * 1.1 + i) * 0.012;
      c.save(); c.translate(x, H * 0.56); c.rotate(sway); c.globalAlpha = 0.45 + deep * 0.55;
      c.fillStyle = across(c, -wide / 2, 0, wide / 2, 0, "#0f5a2e", "#6fce5a", "#c4f59a", "#3f9a44", "#0b4022"); c.fillRect(-wide / 2, -high, wide, high);
      for (let y = joint; y < high; y += joint) { c.fillStyle = "#0a3a1e99"; c.fillRect(-wide * 0.58, -y, wide * 1.16, 0.7); c.fillStyle = "#e6ffc099"; c.fillRect(-wide * 0.58, -y - 0.5, wide * 1.16, 0.4); if (luck(i, y) > 0.45) for (const a of [-0.5, 0.1, 0.6]) shape(c, "M0 0C3-1.6 8-1.4 12 0 8 1.2 3 1.4 0 0Z", { x: 0, y: -y, turn: (luck(i, y + 1) > 0.5 ? 180 : 0) + a * 50 + Math.sin(t * 2 + y) * 5, size: 0.6 + deep * 0.6, fill: a > 0 ? "#2f8a3c" : "#7ad05a" }); }
      c.restore();
    }
    drift(s, 40, -30, (x, y, i) => shape(c, "M0 0C1.6-1.4 4-1.2 6 0 4 1 1.6 1.2 0 0Z", { x, y, turn: t * 90 + i * 40, fill: i % 2 ? "#e4ffb0" : "#4aa84a" }));
    for (let i = 0; i < 3; i++) { const k = part(t, 0.7 + i * 0.3, 1.9), way = i % 2 ? -1 : 1; if (k > 0 && k < 1) picture(c, creature("sparrow"), way * (k - 0.5) * W * 1.3, -H * (0.36 - i * 0.05) + Math.sin(k * 9 + i) * 5 + i * 24, 22, { flip: way < 0, turn: Math.sin(t * 12 + i) * 0.12 }); }
  } },
  /** Nine lotus lanterns rise from a lake at night. */
  chuuren: { title: "九蓮宝燈", ink: ["#fffbe8", "#ffb8d8", "#4a0a48"], draw(s) {
    const { c, W, H, t } = s, shore = H * 0.24;
    fill(s, sky(s, "#080a2c", "#2a1858", "#7a3a80"));
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,240,${(0.3 + 0.6 * Math.abs(Math.sin(t * 2 + i))) * luck(i, 3)})`; c.fillRect((luck(i) - 0.5) * W, (luck(i, 1) - 0.52) * H * 0.9, 0.5, 0.5); }
    beams(s, 0, shore, "#ff9ac8", 22, part(t, 0.9, 1) * 0.45, 0.06);
    c.fillStyle = across(c, 0, shore, 0, H / 2, "#5a2a78", "#1a1248", "#070620"); c.fillRect(-W / 2 - 4, shore, W + 8, H / 2 - shore + 4);
    const lotus = (size: number) => { for (const [turn, tone] of [[-66, "#e85a9a"], [66, "#e85a9a"], [-40, "#ff8abc"], [40, "#ff8abc"], [-17, "#ffc4dc"], [17, "#ffc4dc"], [0, "#fff0f4"]] as const) shape(c, "M0 3C-4-1-3.4-7 0-11 3.4-7 4-1 0 3Z", { size, turn, fill: across(c, 0, -11, 0, 3, "#fff6fa", tone), line: "#a8286a66", width: 0.3 }); };
    for (let i = 0; i < 9; i++) {
      const k = out(part(t, 0.15 + Math.abs(i - 4) * 0.13, 1.3)), a = Math.PI * (0.06 + i / 8 * 0.88), x = -Math.cos(a) * Math.min(W * 0.44, 74), top = shore - Math.sin(a) * Math.min(H * 0.6, 58) + 4, y = shore + 7 + (top - shore - 7) * k + Math.sin(t * 1.8 + i) * 1.1, size = 0.95;
      light(c, "#ff8ac0", x, shore + (shore - y) * 0.28 + 6, 11, 0.28); light(c, "#ffb45e", x, y - 4, 19, 0.85);
      c.save(); c.translate(x, y); lotus(size); light(c, "#fff2b0", 0, -3, 6 + Math.sin(t * 11 + i) * 0.6); c.restore();
    }
    c.save(); c.strokeStyle = "#ffc4e444"; c.lineWidth = 0.4; for (let i = 0; i < 24; i++) { const y = shore + 2 + luck(i) * (H / 2 - shore), x = (luck(i, 1) - 0.5) * W + Math.sin(t + i) * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 + luck(i, 2) * 14, y); c.stroke(); } c.restore();
    drift(s, 44, 14, (x, y, i) => light(c, i % 2 ? "#ffd45e" : "#ff9ac8", x, y, 1.3, 0.4 + 0.5 * Math.sin(t * 5 + i)));
  } },
  /** Enough small things add up as well: thirteen bars of gold. */
  counted: { title: "数え役満", ink: ["#fffbe0", "#ffc83a", "#4a2604"], draw(s) {
    const { c, W, H, t } = s, step = Math.min(W * 0.9, 150) / 13, count = Math.min(13, Math.floor(part(t, 0.1, 1.2) * 13.99));
    fill(s, glowing(c, 0, 0, Math.hypot(W, H) * 0.6, "#6a4a14", "#2a1a08", "#080402"));
    beams(s, 0, H * 0.1, "#ffd45e", 24, 0.25 + part(t, 1.2, 0.4) * 0.35, 0.2);
    for (let i = 0; i < 13; i++) {
      const k = over(part(t, 0.1 + i * 0.09, 0.28)), x = (i - 6) * step, high = H * (0.2 + i * 0.045) * Math.max(0, k);
      if (k <= 0) continue;
      light(c, "#ffc83a", x, H / 2 - high, 9, 0.7);
      c.fillStyle = across(c, x - step * 0.4, 0, x + step * 0.4, 0, "#8a5a14", "#ffe08a", "#fff6cc", "#e0a02a", "#7a4a0c"); c.fillRect(x - step * 0.4, H / 2 - high, step * 0.8, high + 4);
    }
    sign(c, String(count), 0, -H * 0.27, 26 + 3 * (1 - part(t * 11.6 % 1, 0, 1)), "#ffe9a8", 0.95);
    drift(s, 50, -40, (x, y, i) => { c.translate(x, y); c.scale(Math.abs(Math.cos(t * 4 + i)) + 0.12, 1); c.fillStyle = i % 2 ? "#ffd45e" : "#c98a1e"; c.beginPath(); c.arc(0, 0, 1.3, 0, TAU); c.fill(); });
  } },
};

/** Draws one moment of a show over the whole canvas. `label` is the name in the language of the player. */
export function drawYakuman(c: Ctx, wide: number, high: number, name: string, label: string, t: number, tiles: number[]) {
  const scene = SCENES[name] ?? SCENES.counted, unit = Math.min(wide, high) / 100, W = wide / unit, H = high / unit, letters = [...scene.title];
  const stamped = letters.map((_, i) => STAMP + i * EACH), size = Math.min(27, W * 0.92 / letters.length);
  // Every blow shakes the picture for a moment.
  let shake = 0;
  for (const at of [...scene.quakes ?? [], ...stamped]) if (t > at && t < at + 0.35) shake += (1 - (t - at) / 0.35) ** 2 * 1.7;
  c.setTransform(unit, 0, 0, unit, wide / 2 + Math.sin(t * 91) * shake * unit, high / 2 + Math.cos(t * 77) * shake * unit);
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  scene.draw({ c, W, H, t, tiles });
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.lineJoin = "round"; c.textAlign = "center"; c.textBaseline = "middle";
  const dark = part(t, STAMP - 0.1, 0.4) * 0.5;
  c.globalAlpha = dark; c.save(); c.scale(1, 0.42); c.fillStyle = glowing(c, 0, 0, letters.length * size * 0.72, `${scene.ink[2]}ff`, `${scene.ink[2]}cc`, `${scene.ink[2]}00`); c.fillRect(-W, -H * 2, W * 2, H * 4); c.restore(); c.globalAlpha = 1;
  const [bright, body, edge] = scene.ink;
  letters.forEach((letter, i) => {
    const k = part(t, stamped[i] - 0.12, 0.12), x = (i - (letters.length - 1) / 2) * size;
    if (!k) return;
    c.save(); c.translate(x, 0); c.scale(3.2 - 2.2 * into(k), 3.2 - 2.2 * into(k)); c.globalAlpha = k;
    c.font = `900 ${size * 0.96}px ${SERIF}`;
    c.strokeStyle = edge; c.lineWidth = size * 0.17; c.strokeText(letter, 0, size * 0.05);
    c.strokeStyle = bright; c.lineWidth = size * 0.05; c.strokeText(letter, 0, 0);
    c.fillStyle = across(c, 0, -size / 2, 0, size / 2, bright, body, bright, body); c.fillText(letter, 0, 0);
    c.restore();
    shock(c, x, 0, part(t, stamped[i], 0.5), bright, size * 1.2, 1);
  });
  const said = out(part(t, stamped[letters.length - 1] + 0.18, 0.35)), low = size * 0.62 + 7;
  if (said > 0) {
    c.globalAlpha = said; c.font = `800 7px ${SANS}`;
    const reach = c.measureText(label).width / 2 + 7;
    c.fillStyle = across(c, -reach, 0, reach, 0, `${edge}00`, `${edge}ee`, `${edge}ee`, `${edge}00`); c.fillRect(-reach * 1.5, low - 5.6, reach * 3, 11.2);
    c.fillStyle = across(c, -reach, 0, reach, 0, `${body}00`, body, `${body}00`); c.fillRect(-reach * 1.4, low - 5.6, reach * 2.8, 0.4); c.fillRect(-reach * 1.4, low + 5.2, reach * 2.8, 0.4);
    c.fillStyle = "#fffdf6"; c.fillText(label, 0, low + 0.3 + (1 - said) * 5);
  }
  // It begins and ends in light.
  const flash = Math.max(1 - t * 4, part(t, SHOW - 0.3, 0.3) * 0.9, 0.35 * (1 - part(t, STAMP, 0.3)) * Number(t > STAMP));
  if (flash > 0) { c.globalAlpha = clamp(flash); c.fillStyle = "#fff"; c.fillRect(-W, -H, W * 2, H * 2); }
  c.globalAlpha = 1;
}
