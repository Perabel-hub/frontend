import { rounded, SERIF, write, type Ctx } from "@/features/perabel/games/table-game/paint";

/** What the finely painted cards are made of: old paper, gilded frames, ropes, ribbons and small scenes. All sizes count for a card that is 100 wide. */
export type Paint = string | CanvasGradient | CanvasPattern;
export const seeded = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

export function across(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const made = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((color, i) => made.addColorStop(i / Math.max(1, stops.length - 1), color));
  return made;
}
export function glowing(c: Ctx, x: number, y: number, r: number, ...stops: string[]) {
  const made = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach((color, i) => made.addColorStop(i / Math.max(1, stops.length - 1), color));
  return made;
}
export const gold = (c: Ctx, x0: number, y0: number, x1: number, y1: number) => across(c, x0, y0, x1, y1, "#8f6420", "#f9e6a6", "#c1923c", "#fff3c4", "#a5772a", "#e9c874", "#7f5718");

/** Draws an outline given as an SVG path, moved, turned and scaled. */
export function shape(c: Ctx, path: string | Path2D, { fill, line, width = 1, x = 0, y = 0, size = 1, turn = 0, flip = false }: { fill?: Paint; line?: Paint; width?: number; x?: number; y?: number; size?: number; turn?: number; flip?: boolean } = {}) {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn * Math.PI / 180);
  c.scale(flip ? -size : size, size);
  c.lineCap = c.lineJoin = "round";
  const outline = typeof path === "string" ? new Path2D(path) : path;
  if (fill) { c.fillStyle = fill; c.fill(outline); }
  if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(outline); }
  c.restore();
}
export function disc(c: Ctx, x: number, y: number, r: number, fill?: Paint, line?: Paint, width = 1, tall = r) {
  c.beginPath();
  c.ellipse(x, y, r, tall, 0, 0, 7);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(); }
}
export function inside(c: Ctx, clip: () => void, draw: () => void) {
  c.save();
  clip();
  c.clip();
  draw();
  c.restore();
}
/** Fine parallel lines, as an engraver shades. They fill whatever is clipped. */
export function hatch(c: Ctx, color: string, step = 2.2, angle = -35, width = 0.35, reach = 130) {
  c.save();
  c.translate(50, 70);
  c.rotate(angle * Math.PI / 180);
  c.beginPath();
  for (let i = -reach; i < reach; i += step) { c.moveTo(-reach, i); c.lineTo(reach, i); }
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
  c.restore();
}

let fibres: HTMLCanvasElement | null = null;
/** Fibres, specks and clouds of old paper, painted once and laid over every card. */
function paperGrain() {
  if (fibres) return fibres;
  fibres = document.createElement("canvas");
  fibres.width = 400;
  fibres.height = 560;
  const c = fibres.getContext("2d")!, random = seeded(71);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 400, 560);
  for (let i = 0; i < 26; i++) {
    const x = random() * 400, y = random() * 560, r = 40 + random() * 110, dark = random() * 0.1;
    c.fillStyle = glowing(c, x, y, r, `rgba(150,105,45,${dark})`, "rgba(150,105,45,0)");
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 1500; i++) {
    const x = random() * 400, y = random() * 560, a = random() * 7, long = 3 + random() * 13;
    c.strokeStyle = random() > 0.5 ? "rgba(110,75,30,.075)" : "rgba(255,255,255,.4)";
    c.lineWidth = 0.4 + random() * 0.6;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * long * 0.6, y + Math.sin(a) * long * 0.4, x + Math.cos(a + 0.5) * long, y + Math.sin(a + 0.5) * long);
    c.stroke();
  }
  for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(95,60,20,${0.05 + random() * 0.16})`; c.fillRect(random() * 400, random() * 560, 0.6 + random() * 1.4, 0.6 + random() * 1.4); }
  return fibres;
}
/** A sheet of paper with worn edges. What is drawn afterwards may use the whole card. */
export function parchment(c: Ctx, h: number, base = "#f3e5c3", worn = "#8a5f28") {
  rounded(c, 0.6, 0.6, 98.8, h - 1.2, 7);
  c.fillStyle = base;
  c.fill();
  inside(c, () => rounded(c, 0.6, 0.6, 98.8, h - 1.2, 7), () => {
    c.globalCompositeOperation = "multiply";
    c.drawImage(paperGrain(), 0, 0, 100, h);
    const edge = c.createRadialGradient(50, h / 2, h * 0.28, 50, h / 2, h * 0.72);
    edge.addColorStop(0, `${worn}00`);
    edge.addColorStop(1, `${worn}8c`);
    c.fillStyle = edge;
    c.fillRect(0, 0, 100, h);
  });
  rounded(c, 0.9, 0.9, 98.2, h - 1.8, 6.8);
  c.strokeStyle = worn;
  c.lineWidth = 0.9;
  c.stroke();
}

const CURL = "M0 0C8 .5 13 3 14 8 14.6 11.5 11 13.4 9 11.4 7.4 9.7 9.4 7.4 11 8.6M0 0C.5 8 3 13 8 14 11.5 14.6 13.4 11 11.4 9M2.5 2.5C6 4 7.4 5.6 7.2 7.2M14 8C16 5.6 19 4.4 23 4.6M8 14C5.6 16 4.4 19 4.6 23";
/** Scrolls in the four corners, and a thin double line between them. */
export function filigree(c: Ctx, h: number, color: Paint, { inset = 4.5, size = 1, width = 0.8 } = {}) {
  for (const [x, y, turn] of [[inset, inset, 0], [100 - inset, inset, 90], [100 - inset, h - inset, 180], [inset, h - inset, 270]]) shape(c, CURL, { line: color, width, x, y, size, turn });
  c.strokeStyle = color;
  c.lineWidth = width * 0.7;
  const from = inset + 24 * size, end = 100 - from, low = h - from;
  c.beginPath();
  for (const gap of [0, 1.9]) {
    const near = inset + 4.6 * size - 1.9 + gap;
    c.moveTo(from, near); c.lineTo(end, near);
    c.moveTo(from, h - near); c.lineTo(end, h - near);
    c.moveTo(near, from); c.lineTo(near, low);
    c.moveTo(100 - near, from); c.lineTo(100 - near, low);
  }
  c.stroke();
}
/** A twisted rope along the outline that is current. */
export function rope(c: Ctx, width = 3, light = "#e2bd78", dark = "#5d3c14") {
  c.save();
  c.lineCap = "butt";
  c.setLineDash([]);
  c.strokeStyle = dark; c.lineWidth = width; c.stroke();
  c.strokeStyle = light; c.lineWidth = width * 0.68; c.stroke();
  c.strokeStyle = dark; c.lineWidth = width * 0.7; c.setLineDash([width * 0.16, width * 0.5]); c.stroke();
  c.strokeStyle = "#fff4d0aa"; c.lineWidth = width * 0.22; c.setLineDash([width * 0.4, width * 0.26]); c.stroke();
  c.restore();
}
/** A round or oval picture in a gilded rim. */
export function medallion(c: Ctx, x: number, y: number, rx: number, ry: number, scene: () => void, { rim = 3, cord = false, metal }: { rim?: number; cord?: boolean; metal?: Paint } = {}) {
  c.save();
  c.shadowColor = "#3a220a99";
  c.shadowBlur = 5;
  c.shadowOffsetY = 1.5;
  disc(c, x, y, rx + rim, metal ?? gold(c, x - rx, y - ry, x + rx, y + ry), undefined, 1, ry + rim);
  c.restore();
  inside(c, () => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); }, () => {
    scene();
    // The rim throws a shadow into the picture.
    c.strokeStyle = "#1a0e0466";
    c.lineWidth = 3.4;
    c.beginPath();
    c.ellipse(x, y + 1, rx + 0.8, ry + 0.8, 0, 0, 7);
    c.stroke();
  });
  disc(c, x, y, rx, undefined, "#5a3a10", 0.7, ry);
  if (cord) { c.beginPath(); c.ellipse(x, y, rx + rim, ry + rim, 0, 0, 7); rope(c, rim * 0.9); } else disc(c, x, y, rx + rim, undefined, "#5a3a10", 0.7, ry + rim);
}
/** A ribbon with folded ends and a word on it. */
export function ribbon(c: Ctx, y: number, text: string, color: string, { wide = 76, tall = 13, ink = "#fff6dc", size = 9.5, dark = "#0006" } = {}) {
  const left = 50 - wide / 2, right = 50 + wide / 2, down = y + tall;
  for (const side of [-1, 1]) {
    const at = side < 0 ? left : right;
    c.beginPath();
    c.moveTo(at - side * 7, y + 3); c.lineTo(at + side * 7, y + 3); c.lineTo(at + side * 3.4, y + 3 + tall / 2); c.lineTo(at + side * 7, down + 3); c.lineTo(at - side * 7, down + 3);
    c.closePath();
    c.fillStyle = color; c.fill();
    c.fillStyle = "#0000004d"; c.fill();
    c.strokeStyle = "#2a180899"; c.lineWidth = 0.6; c.stroke();
    c.beginPath(); c.moveTo(at, down); c.lineTo(at - side * 7, down); c.lineTo(at - side * 7, down + 3); c.closePath(); c.fillStyle = "#160b03"; c.fill();
  }
  c.beginPath();
  c.moveTo(left, y); c.quadraticCurveTo(50, y - 2.4, right, y); c.lineTo(right, down); c.quadraticCurveTo(50, down - 2.4, left, down);
  c.closePath();
  c.fillStyle = color; c.fill();
  c.fillStyle = across(c, 0, y, 0, down, "#ffffff40", "#ffffff00", dark); c.fill();
  c.strokeStyle = "#f2d58c"; c.lineWidth = 0.8; c.stroke();
  write(c, text, 50, y + tall / 2 - 0.9, size, { color: "#1a0d0480", font: SERIF, weight: 900, max: wide - 8 });
  write(c, text, 50, y + tall / 2 - 1.5, size, { color: ink, font: SERIF, weight: 900, max: wide - 8 });
}
/** Large writing with a dark edge and a light from above, readable on any ground. */
export function numeral(c: Ctx, text: string, x: number, y: number, size: number, color: string, { edge = "#fff6de", font = SERIF, max }: { edge?: string; font?: string; max?: number } = {}) {
  c.save();
  c.font = `900 ${size}px ${font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const wide = c.measureText(text).width, narrow = max && wide > max ? max / wide : 1;
  c.translate(x, y);
  c.scale(narrow, 1);
  c.strokeStyle = edge; c.lineWidth = size * 0.17; c.strokeText(text, 0, 0);
  c.fillStyle = color; c.fillText(text, 0, 0);
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = across(c, 0, -size * 0.45, 0, size * 0.45, "#ffffff4d", "#ffffff00", "#00000033");
  c.fillText(text, 0, 0);
  c.restore();
}
/** The same corner at the top left and, turned around, at the bottom right. */
export function corners(c: Ctx, h: number, draw: () => void) {
  draw();
  c.save();
  c.translate(100, h);
  c.rotate(Math.PI);
  draw();
  c.restore();
}
/** Light that streams out from a point. */
export function rays(c: Ctx, x: number, y: number, r: number, color: string, count = 16, wide = 0.45) {
  c.fillStyle = glowing(c, x, y, r, color, `${color.slice(0, 7)}00`);
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const a = i * 2 * Math.PI / count, b = a + Math.PI * 2 / count * wide;
    c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r);
  }
  c.fill();
}
/** Rows of waves, each darker and nearer than the one before. */
export function sea(c: Ctx, top: number, bottom: number, tones: string[], foam = "#ffffff66") {
  tones.forEach((tone, row) => {
    const y = top + (bottom - top) * row / tones.length, wave = 7 + row * 2.4, high = 1.1 + row * 0.6, shift = row * 5.3;
    c.beginPath();
    c.moveTo(-6 - shift % wave, bottom + 4);
    for (let x = -6 - shift % wave; x < 108; x += wave) { c.lineTo(x, y); c.quadraticCurveTo(x + wave * 0.3, y - high * 1.7, x + wave * 0.62, y - high * 0.4); c.quadraticCurveTo(x + wave * 0.8, y + high * 0.5, x + wave, y); }
    c.lineTo(110, bottom + 4);
    c.closePath();
    c.fillStyle = tone; c.fill();
    c.strokeStyle = foam; c.lineWidth = 0.35 + row * 0.1; c.stroke();
  });
}
export function clouds(c: Ctx, places: [x: number, y: number, size: number][], color: string) {
  c.fillStyle = color;
  for (const [x, y, size] of places) {
    c.beginPath();
    for (const [dx, dy, r] of [[-9, 1, 3.4], [-4, -1.6, 4.6], [2, -2.4, 5.2], [7.4, 0, 3.8], [12, 1.6, 2.4]]) { c.moveTo(x + (dx + r) * size, y + dy * size); c.arc(x + dx * size, y + dy * size, r * size, 0, 7); }
    c.rect(x - 10 * size, y, 23 * size, 4 * size);
    c.fill();
  }
}
/** The back of a finely painted card: a woven ground, a frame and one sign in the middle, the same from both sides. */
export function wovenBack(c: Ctx, h: number, { color, dark, line, sign }: { color: string; dark: string; line: string; sign: () => void }) {
  parchment(c, h, "#eedcb4");
  rounded(c, 5, 5, 90, h - 10, 4.5);
  c.fillStyle = glowing(c, 50, h / 2, h * 0.62, color, dark);
  c.fill();
  inside(c, () => rounded(c, 5, 5, 90, h - 10, 4.5), () => {
    c.strokeStyle = line;
    c.lineWidth = 0.42;
    c.globalAlpha = 0.5;
    const step = 9;
    for (let row = 0; row * step * 0.5 < h + step; row++) for (let x = row % 2 ? 0 : step / 2; x < 104; x += step) {
      const y = row * step * 0.5;
      c.beginPath();
      c.moveTo(x, y - 4.2); c.quadraticCurveTo(x + 1, y - 1, x + 4.2, y); c.quadraticCurveTo(x + 1, y + 1, x, y + 4.2); c.quadraticCurveTo(x - 1, y + 1, x - 4.2, y); c.quadraticCurveTo(x - 1, y - 1, x, y - 4.2);
      c.stroke();
      disc(c, x, y, 0.5, line);
    }
  });
  rounded(c, 8.5, 8.5, 83, h - 17, 3.4);
  c.strokeStyle = gold(c, 0, 0, 100, h); c.lineWidth = 1.5; c.stroke();
  filigree(c, h, line, { inset: 11.5, size: 0.78, width: 1 });
  c.beginPath();
  for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, r = i % 2 ? 27 : 30.5; c.lineTo(50 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); }
  c.closePath();
  c.fillStyle = gold(c, 20, h / 2 - 30, 80, h / 2 + 30); c.fill();
  c.strokeStyle = "#4a2f0c"; c.lineWidth = 0.6; c.stroke();
  medallion(c, 50, h / 2, 22.5, 22.5, () => { c.fillStyle = glowing(c, 50, h / 2 - 6, 30, color, dark); c.fillRect(20, h / 2 - 30, 60, 60); }, { rim: 1.8 });
  sign();
}
/** Where the signs of an ordinary card stand, from 0 to 1 in both directions. The lower half is upside down. */
export function pipPlaces(rank: number): [x: number, y: number][] {
  const [left, middle, right] = [0, 0.5, 1], pair = (y: number): [number, number][] => [[left, y], [right, y]];
  switch (rank) {
    case 2: return [[middle, 0], [middle, 1]];
    case 3: return [[middle, 0], [middle, 0.5], [middle, 1]];
    case 4: return [...pair(0), ...pair(1)];
    case 5: return [...pair(0), [middle, 0.5], ...pair(1)];
    case 6: return [...pair(0), ...pair(0.5), ...pair(1)];
    case 7: return [...pair(0), [middle, 0.25], ...pair(0.5), ...pair(1)];
    case 8: return [...pair(0), [middle, 0.25], ...pair(0.5), [middle, 0.75], ...pair(1)];
    case 9: return [...pair(0), ...pair(1 / 3), [middle, 0.5], ...pair(2 / 3), ...pair(1)];
    default: return [...pair(0), [middle, 1 / 6], ...pair(1 / 3), ...pair(2 / 3), [middle, 5 / 6], ...pair(1)];
  }
}
