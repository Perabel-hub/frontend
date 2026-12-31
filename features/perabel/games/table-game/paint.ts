import { ICONS, type Icon } from "@/features/perabel/games/table-game/icons";
import { photoOf } from "@/features/perabel/games/table/photos";
import { portrait } from "@/features/perabel/games/table/stage/desk-paint";
import type { PlateText, Thing } from "@/features/perabel/games/table-game/things";

export type Ctx = CanvasRenderingContext2D;
/** The pictures of one game. Flat and 3D tables use the same ones. */
export type Art = {
  /** Paints the table on a canvas that is 1000 wide. */
  ground: (c: Ctx, name: string, height: number) => void;
  /** Paints one face that is 100 wide. The height follows from the shape of the thing. */
  face: (c: Ctx, face: string, height: number) => void;
};
export const SANS = '"Pretendard", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
export const SERIF = '"Noto Serif KR", "Batang", Georgia, "Times New Roman", serif';

export function rounded(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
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
export function paper(c: Ctx, height: number, color = "#fdf8ec", edge = "#cdbf9f") {
  rounded(c, 1, 1, 98, height - 2, 8);
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 1.6;
  c.stroke();
}
export function cardBack(c: Ctx, height: number, color: string, line: string, mark: Icon) {
  paper(c, height, "#f7efdc");
  rounded(c, 6, 6, 88, height - 12, 5);
  c.fillStyle = color;
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = line;
  c.globalAlpha = 0.45;
  c.lineWidth = 1.5;
  c.beginPath();
  for (let i = -height; i < 100 + height; i += 11) { c.moveTo(i, 0); c.lineTo(i + height, height); c.moveTo(i, 0); c.lineTo(i - height, height); }
  c.stroke();
  c.restore();
  c.beginPath();
  c.arc(50, height / 2, 23, 0, 7);
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = line;
  c.lineWidth = 2;
  c.stroke();
  icon(c, mark, 50, height / 2, 28, { stroke: line });
}
export const RANKS: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };
/** The sheet of a playing card: a little darker towards its edge, with a fine line around the picture. */
function sheet(c: Ctx, height: number, base: string, line: string) {
  paper(c, height, base);
  c.save();
  c.clip();
  const shade = c.createRadialGradient(50, height * 0.45, 20, 50, height / 2, height * 0.75);
  shade.addColorStop(0, "#ffffff66");
  shade.addColorStop(1, "#a07a3a38");
  c.fillStyle = shade;
  c.fillRect(0, 0, 100, height);
  c.restore();
  c.strokeStyle = line;
  c.lineWidth = 0.9;
  rounded(c, 5, 5, 90, height - 10, 5);
  c.stroke();
}
/** An ordinary card. Its number and sign stand in the corner, which stays visible when another card covers it. */
export function numberCard(c: Ctx, height: number, rank: string, color: string, sign: (x: number, y: number, size: number) => void, base = "#fdf8ec") {
  sheet(c, height, base, `${color}55`);
  const corner = () => {
    write(c, rank, rank.length > 1 ? 23 : 20, 23, 34, { color, font: SERIF, weight: 800 });
    sign(20, 48, 21);
  };
  corner();
  c.save();
  c.translate(100, height);
  c.rotate(Math.PI);
  corner();
  c.restore();
  sign(50, height * 0.5, 50);
}
/** A card with a character: its picture in a golden frame, its sign in the corner and its name on a ribbon. */
export function heroCard(c: Ctx, height: number, { name, color, picture, corner = picture }: { name: string; color: string; picture: (x: number, y: number, size: number, ink: string) => void; corner?: (x: number, y: number, size: number, ink: string) => void }) {
  paper(c, height, "#f4e3ba", "#8a6a2c");
  const gold = c.createLinearGradient(0, 0, 100, height);
  gold.addColorStop(0, "#f7dfa0"); gold.addColorStop(0.5, "#b98a3c"); gold.addColorStop(1, "#f1d38a");
  rounded(c, 4, 4, 92, height - 8, 6);
  c.fillStyle = gold;
  c.fill();
  rounded(c, 8, 8, 84, height - 16, 4);
  const light = c.createRadialGradient(50, height * 0.46, 6, 50, height * 0.46, height * 0.6);
  light.addColorStop(0, "#fff3d2"); light.addColorStop(0.28, color); light.addColorStop(1, "#17110c");
  c.fillStyle = light;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = "#fff6da12";
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    c.beginPath();
    c.moveTo(50, height * 0.46);
    c.lineTo(50 + Math.cos(a) * 120, height * 0.46 + Math.sin(a) * 120);
    c.lineTo(50 + Math.cos(a + 0.24) * 120, height * 0.46 + Math.sin(a + 0.24) * 120);
    c.fill();
  }
  c.restore();
  picture(50, height * 0.47, 56, "#fff6df");
  c.beginPath();
  c.arc(20, 21, 13.5, 0, 7);
  c.fillStyle = "#fbf0d2";
  c.fill();
  c.strokeStyle = "#9a7228";
  c.lineWidth = 1.8;
  c.stroke();
  corner(20, 21, 18, color);
  rounded(c, 3, height - 33, 94, 22, 4);
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = "#f3d995";
  c.lineWidth = 1.4;
  c.stroke();
  write(c, name, 50, height - 21.5, 17, { color: "#fff8e6", max: 86 });
}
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

function plate(c: Ctx, { title, value, sub, tone = "#c9a45c", active, bare, faint, face, big, fill }: PlateText, w: number, h: number) {
  const line = sub ? h * 0.33 : h / 2, size = Math.min(sub ? h * 0.36 : h * 0.5, big ? 70 : 40);
  if (!bare) {
    rounded(c, 2, 2, w - 4, h - 4, Math.min(16, h / 3));
    c.fillStyle = fill ?? (active ? "#fff6d8" : faint ? "#fffdf59c" : "#fffdf5ee");
    c.fill();
    c.strokeStyle = active ? "#e0982b" : "#5a483035";
    c.lineWidth = active ? 5 : 2;
    c.stroke();
    c.fillStyle = tone;
    rounded(c, 8, h * 0.2, 6, h * 0.6, 3);
    c.fill();
  }
  const ink = bare ? "#fff5dc" : faint ? "#5d5a50" : "#25302a", r = h * 0.36, pad = face ? 30 + r * 2 : bare ? 6 : 24;
  if (face) portrait(c, { photo: face.photo, active: false }, face.seat, 20 + r, h / 2, r, photoOf);
  if (value === undefined && !sub && !bare && !face) return write(c, title, w / 2 + 6, line, size, { color: ink, max: w - 36 });
  c.font = `800 ${size}px ${SANS}`;
  const room = value === undefined ? 0 : c.measureText(value).width + 12;
  if (value === undefined && bare) write(c, title, w / 2, line, size, { color: ink, max: w - 12 });
  else write(c, title, pad, line, size, { color: ink, align: "left", max: w - pad - room - 10 });
  if (value !== undefined) write(c, value, w - 14, line, size, { color: active ? "#a35400" : ink, align: "right", weight: 800 });
  if (sub) write(c, sub, bare ? w / 2 : pad, h * 0.72, h * 0.29, { color: bare ? "#fff5dccc" : "#5c665e", align: bare ? "center" : "left", weight: 600, max: w - pad - 12 });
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
  const wide = canvas.width = Math.round(thing.text ? thing.w * 100 : thing.kind === "plate" ? thing.w * 160 : Math.min(420, Math.max(128, thing.w * DOTS * 1.4)));
  const high = canvas.height = Math.round(wide * thing.d / thing.w), c = canvas.getContext("2d")!;
  if (thing.text) plate(c, thing.text, wide, high);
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

const urls = new WeakMap<Art, Map<string, string>>();
/** A picture for the page. It is kept, because a table shows the same faces again and again. */
export function pictureUrl(art: Art, key: string, paint: () => HTMLCanvasElement) {
  let known = urls.get(art);
  if (!known) urls.set(art, known = new Map());
  let url = known.get(key);
  if (!url) {
    if (known.size > 700) known.clear();
    known.set(key, url = `url(${paint().toDataURL()})`);
  }
  return url;
}
