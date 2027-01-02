import { ICONS, type Icon } from "@/features/perabel/games/table-game/icons";
import { keeper } from "@/features/perabel/shared/keeper";
import { photoOf } from "@/features/perabel/games/table/photos";
import { portrait } from "@/features/perabel/games/table/stage/desk-paint";
import type { PlateText, Thing } from "@/features/perabel/games/table-game/things";

export type Ctx = CanvasRenderingContext2D;
/** The pictures of one game. */
export type Art = {
  /** Paints the table on a canvas that is 1000 wide. */
  ground: (c: Ctx, name: string, height: number) => void;
  /** Paints one face that is 100 wide. The height follows from the shape of the thing. */
  face: (c: Ctx, face: string, height: number) => void;
  /** Plates with two rows that look like the rest of the game, for a plate `w` by `h` in hundredths of the table. */
  plate?: (c: Ctx, text: PlateText & { foot: NonNullable<PlateText["foot"]> }, w: number, h: number) => void;
  /** The cloth changes its colour during the game. */
  washes?: boolean;
  /** The light around a thing that is pointed out, when it is not the usual one. */
  glow?: number;
  /** The wood of the table and its grain, when it is not the usual one. */
  wood?: readonly [base: string, grain: string];
};
export const SANS = '"Pretendard", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
export const SERIF = '"Noto Serif KR", "Batang", Georgia, "Times New Roman", serif';

export function rounded(c: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
export function write(c: Ctx, text: string, x: number, y: number, size: number, { color = "#222", font = SANS, weight = 700, align = "center", max }: { color?: string; font?: string; weight?: number; align?: CanvasTextAlign; max?: number } = {}) {
  c.font = `${weight} ${size}px ${font}`;
  if (max) {
    const wide = c.measureText(text).width;
    if (wide > max) {
      // Shrink a little first, then cut.
      const smaller = Math.max(size * 0.72, size * max / wide);
      c.font = `${weight} ${smaller}px ${font}`;
      if (c.measureText(text).width > max) {
        const letters = [...text];
        while (letters.length > 1 && c.measureText(letters.join("") + "…").width > max) letters.pop();
        text = letters.join("") + "…";
      }
    }
  }
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(text, x, y);
}
export function icon(c: Ctx, name: Icon, x: number, y: number, size: number, { stroke, fill, width = 1.6 }: { stroke?: string; fill?: string; width?: number }) {
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 24, size / 24);
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = width;
  const path = new Path2D(ICONS[name]);
  if (fill) { c.fillStyle = fill; c.fill(path); }
  if (stroke) { c.strokeStyle = stroke; c.stroke(path); }
  c.restore();
}
export const RANKS: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };
export function felt(c: Ctx, color: string, dark: string, line = "#ffffff1c", height = 1100) {
  const light = c.createRadialGradient(500, height * 0.42, 80, 500, height / 2, 820);
  light.addColorStop(0, color);
  light.addColorStop(1, dark);
  c.fillStyle = light;
  c.fillRect(0, 0, 1000, height);
  let seed = 11;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = random() > 0.5 ? "#ffffff09" : "#0000000d";
    c.fillRect(random() * 1000, random() * height, 2, 2);
  }
  c.strokeStyle = line;
  c.lineWidth = 3;
  rounded(c, 22, 22, 956, height - 44, 26);
  c.stroke();
  c.lineWidth = 1.5;
  rounded(c, 34, 34, 932, height - 68, 18);
  c.stroke();
}
export function planksOf(c: Ctx, x: number, y: number, w: number, h: number, base: string, dark: string) {
  c.fillStyle = base;
  c.fillRect(x, y, w, h);
  let seed = 23;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.strokeStyle = dark;
  for (let i = 0; i < h / 7; i++) {
    const at = y + random() * h, sway = 2 + random() * 6, wave = 0.004 + random() * 0.01, phase = random() * 7;
    c.globalAlpha = 0.04 + random() * 0.1;
    c.lineWidth = 0.6 + random() * 2.4;
    c.beginPath();
    for (let dx = 0; dx <= w; dx += 10) c.lineTo(x + dx, at + Math.sin(dx * wave + phase) * sway);
    c.stroke();
  }
  c.restore();
}

/** Polished gold, or dark red lacquer, for points. */
function metal(c: Ctx, mood: "good" | "bad", h: number) {
  const made = c.createLinearGradient(0, 0, 0, h), tones = mood === "good" ? ["#fff6cf", "#ffd766", "#f0b230", "#ffe08a"] : ["#8f3a3a", "#6b2428", "#551a20", "#3d1016"];
  tones.forEach((color, i) => made.addColorStop([0, 0.45, 0.55, 1][i], color));
  return made;
}
/** Two rows: the name with what the game says about the player, and below a line their picture with their points. */
function footed(c: Ctx, { title, value, flag, foot, mood, active }: Pick<PlateText, "title" | "value" | "flag" | "mood" | "active"> & { foot: NonNullable<PlateText["foot"]> }, ink: string, w: number, h: number) {
  const first = h * 0.25, second = h * 0.71, size = h * 0.27, r = h * 0.23, end = w - 14;
  c.font = `800 ${size}px ${SANS}`;
  const room = value === undefined ? 0 : c.measureText(value).width + 10;
  write(c, title, 24, first, size, { color: ink, align: "left", max: end - 24 - room });
  if (value !== undefined) write(c, value, end, first, size, { color: active && !mood ? "#a35400" : ink, align: "right", weight: 800 });
  c.strokeStyle = mood === "bad" ? "#ffffff40" : "#5a483040"; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(22, h * 0.445); c.lineTo(end, h * 0.445); c.stroke();
  portrait(c, { photo: foot.photo, active: !!active }, foot.seat, 24 + r, second, r, photoOf);
  c.font = `900 ${size * 1.2}px ${SANS}`;
  const points = c.measureText(foot.value).width;
  const from = 24 + r * 2 + 10, space = end - points - from - 8;
  if (flag) {
    c.font = `800 ${size * 0.74}px ${SANS}`;
    const full = c.measureText(flag).width + 12, wide = Math.min(space, full);
    rounded(c, from, second - size * 0.58, wide, size * 1.16, 6);
    c.fillStyle = "#c8281e"; c.fill();
    write(c, flag, from + wide / 2, second + 1, size * 0.74 * wide / full, { color: "#fff6dc", weight: 800 });
  } else write(c, foot.label, from, second, size * 0.78, { color: ink, align: "left", weight: 600, max: space });
  write(c, foot.value, end, second, size * 1.2, { color: ink, align: "right", weight: 900 });
}
function plate(c: Ctx, { title, value, sub, tone = "#c9a45c", active, bare, faint, face, big, mood, foot, flag }: PlateText, w: number, h: number) {
  const line = sub ? h * 0.33 : h / 2, size = Math.min(sub ? h * 0.36 : h * 0.5, big ? 70 : 40);
  if (!bare) {
    rounded(c, 2, 2, w - 4, h - 4, Math.min(16, h / 3));
    c.fillStyle = mood ? metal(c, mood, h) : active ? "#fff6d8" : faint ? "#fffdf59c" : "#fffdf5ee";
    c.fill();
    c.strokeStyle = mood ? mood === "good" ? "#8a5a10" : "#e08a7a" : active ? "#e0982b" : "#5a483035";
    c.lineWidth = active ? 5 : mood ? 3 : 2;
    c.stroke();
    c.fillStyle = tone;
    rounded(c, 8, h * 0.2, 6, h * 0.6, 3);
    c.fill();
  }
  const ink = bare || mood === "bad" ? "#fff5dc" : mood ? "#4a2c06" : faint ? "#5d5a50" : "#25302a", r = h * 0.36, pad = face ? 30 + r * 2 : bare ? 6 : 24;
  if (foot) return footed(c, { title, value, flag, foot, mood, active }, ink, w, h);
  if (face) portrait(c, { photo: face.photo, active: false }, face.seat, 20 + r, h / 2, r, photoOf);
  if (value === undefined && !sub && !bare && !face) return write(c, title, w / 2 + (mood ? 3 : 6), line, mood ? h * 0.62 : size, { color: ink, max: w - (mood ? 20 : 36), weight: mood ? 900 : 700 });
  c.font = `800 ${size}px ${SANS}`;
  const room = value === undefined ? 0 : c.measureText(value).width + 12;
  if (value === undefined && bare) write(c, title, w / 2, line, size, { color: ink, max: w - 12 });
  else write(c, title, pad, line, size, { color: ink, align: "left", max: w - pad - room - 10 });
  if (value !== undefined) write(c, value, w - 14, line, size, { color: active && !mood ? "#a35400" : ink, align: "right", weight: 800 });
  if (sub) write(c, sub, bare ? w / 2 : pad, h * 0.72, h * 0.29, { color: bare || mood === "bad" ? "#fff5dccc" : mood ? "#6b4710" : "#5c665e", align: bare ? "center" : "left", weight: 600, max: w - pad - 12 });
}
function spot(c: Ctx, h: number, face = "") {
  if (face === "none") return;
  if (face === "dot") {
    c.beginPath();
    c.arc(50, h / 2, 17, 0, 7);
    c.fillStyle = "#1d5a45d9";
    c.fill();
    c.strokeStyle = "#fff8e0d9";
    c.lineWidth = 5;
    c.stroke();
    return;
  }
  c.beginPath();
  c.arc(50, h / 2, 44, 0, 7);
  c.fillStyle = "#ffe07a55";
  c.fill();
  c.strokeStyle = "#ffcf4a";
  c.lineWidth = 7;
  c.stroke();
}

/** How many pixels a unit of the table gets on a painted face. */
const DOTS = 128;
/** The same for equal pictures. */
export const faceKey = (thing: Thing, down = false) => {
  const shape = `${thing.kind}/${(thing.d / thing.w).toFixed(3)}/${down ? "back" : thing.face ?? ""}/`;
  return thing.text ? `${shape}${thing.w}/${JSON.stringify(thing.text)}` : shape;
};
export function paintFace(art: Art, thing: Thing, down = false): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  // Small things are painted a little larger than they are, for sharp screens.
  const sharp = thing.text?.foot ? 2.4 : 1;
  const wide = canvas.width = Math.round(thing.text ? thing.w * 100 * sharp : thing.kind === "plate" || thing.kind === "key" ? thing.w * 160 : thing.kind === "card" ? 420 : Math.min(420, Math.max(128, thing.w * DOTS * 1.4)));
  const high = canvas.height = Math.round(wide * thing.d / thing.w), c = canvas.getContext("2d")!;
  if (thing.text) { c.scale(sharp, sharp); const { text } = thing, [w, h] = [wide / sharp, high / sharp]; if (text.foot && art.plate) art.plate(c, { ...text, foot: text.foot }, w, h); else plate(c, text, w, h); }
  else {
    c.scale(wide / 100, wide / 100);
    const height = 100 * thing.d / thing.w;
    if (thing.kind === "spot") spot(c, height, thing.face);
    else art.face(c, down ? "back" : thing.face ?? "", height);
  }
  return canvas;
}
export function paintGround(art: Art, name: string, deep: number, scale = 1.4) {
  const canvas = document.createElement("canvas");
  canvas.width = 1000 * scale;
  canvas.height = deep * 100 * scale;
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  art.ground(c, name, deep * 100);
  return canvas;
}

let urls = new WeakMap<Art, Map<string, string>>();
/** Whoever shows painted pictures holds them. They are painted again when a later game needs them. */
export const holdPainted = keeper(() => { urls = new WeakMap(); });
/** A picture for the page. It is kept, because a table shows the same faces again and again. */
export function pictureUrl(art: Art, key: string, paint: () => HTMLCanvasElement) {
  let known = urls.get(art);
  if (!known) urls.set(art, known = new Map());
  let url = known.get(key);
  if (!url) {
    if (known.size > 700) known.clear();
    known.set(key, url = `url(${paint().toDataURL("image/webp", 0.92)})`);
  }
  return url;
}
