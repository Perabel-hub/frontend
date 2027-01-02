import type { ActionKind, DeskBoard, DeskButton, DeskPlayer, DeskState } from "@/features/perabel/games/table/desk";
import { seeded } from "@/features/perabel/games/table/stage/seeded";

const INK = "#1f130b", SOFT = "#5a4433", LINE = "#d9c7a8", WARM = "#8a3a10", RED = "#a51f10";

export const family = () => getComputedStyle(document.body).fontFamily || "sans-serif";

/** Cuts a text that is too long and ends it with dots. */
export function shorten(c: Pick<CanvasRenderingContext2D, "measureText">, text: string, width: number) {
  if (c.measureText(text).width <= width) return text;
  const letters = [...text];
  while (letters.length && c.measureText(`${letters.join("")}…`).width > width) letters.pop();
  return `${letters.join("")}…`;
}
function round(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** Writes one line. A text that is too long gets smaller first, and only then loses its end. */
const writer = (c: CanvasRenderingContext2D) => (text: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left", width = Infinity) => {
  c.font = `${weight} ${size}px ${family()}`;
  c.textBaseline = "middle";
  c.textAlign = align;
  c.fillStyle = color;
  const wide = c.measureText(text).width;
  if (wide > width) c.font = `${weight} ${size * Math.max(0.55, width / wide * 0.99)}px ${family()}`;
  c.fillText(shorten(c, text, width), x, y);
};
function pebble(c: CanvasRenderingContext2D, tone: string, x: number, y: number, r: number) {
  c.beginPath(); c.arc(x, y, r, 0, 7);
  if (tone === "b" || tone === "w") {
    const shine = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r), dark = tone === "b";
    shine.addColorStop(0, dark ? "#77706a" : "#ffffff");
    shine.addColorStop(1, dark ? "#15120f" : "#d8d0c0");
    c.fillStyle = shine;
  } else c.fillStyle = tone;
  c.fill();
  c.strokeStyle = "#5c4a3a"; c.lineWidth = Math.max(1.5, r * 0.07); c.stroke();
}

const skins = ["#dfd5ff", "#ffdbe8", "#d3ecdf", "#fde6b8"];
/** The same face as `RoomAvatar` gives a player without a picture. */
function paintFace(c: CanvasRenderingContext2D, i: number, x: number, y: number, r: number) {
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  c.fillStyle = skins[i % skins.length];
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.translate(x - r * 0.92, y - r * 0.92);
  c.scale(r * 1.84 / 80, r * 1.84 / 80);
  c.lineCap = c.lineJoin = "round";
  const draw = (path: string, line: string, width: number, fill?: string) => {
    const shape = new Path2D(path);
    if (fill) { c.fillStyle = fill; c.fill(shape); }
    c.strokeStyle = line; c.lineWidth = width; c.stroke(shape);
  };
  const dot = (cx: number, cy: number, rx: number, ry: number, color: string) => { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fillStyle = color; c.fill(); };
  const line = "#44405a";
  draw("M19 35 17 14 34 25M47 25 64 14 62 36", line, 2.5, "white");
  draw("M64 43c0 16-10 25-24 25S16 59 16 43c0-15 10-23 24-23s24 8 24 23Z", line, 2.5, "white");
  dot(29, 43, 3, 4, line); dot(51, 43, 3, 4, line);
  draw("m37 50 3 3 3-3M40 53v4m-7-2c2 4 5 4 7 2 2 2 5 2 7-2", line, 2);
  dot(23, 51, 4, 4, "#ffb5c9"); dot(57, 51, 4, 4, "#ffb5c9");
  draw("M26 25c3-12 25-12 28 0M16 37h-4v15h6m46-15h4v15h-6", "#8b6cf2", 5);
  c.restore();
}

/** The same signs as in the menu, drawn on 24 by 24. */
const signs: Record<ActionKind, string> = {
  place: "M20 6 9 17l-5-5",
  undo: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11",
  pass: "M21 4v16M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z",
  draw: "m11 17 2 2a1 1 0 1 0 3-3M14 14l2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4M21 3l1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8",
  score: "M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM8 6h8M16 14v4M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01",
  resign: "M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528",
};
/** The colours of a button: its top and what is written on it. */
export const buttonColors = (kind: ActionKind): [top: string, ink: string] =>
  kind === "place" ? ["#e0a548", "#2b1607"] : kind === "resign" ? ["#6a2c22", "#fdeede"] : ["#f1e4c9", "#3b2412"];

/** The top of a button: a sign and its name, beside each other or, on a narrow one, below. */
export function paintButton(c: CanvasRenderingContext2D, { kind, label }: Pick<DeskButton, "kind" | "label">) {
  const { width: w, height: h } = c.canvas, [top, ink] = buttonColors(kind), beside = w > h * 1.7;
  c.fillStyle = top;
  c.fillRect(0, 0, w, h);
  const size = beside ? h * 0.42 : Math.min(h * 0.32, w * 0.27), sign = beside ? h * 0.5 : Math.min(h * 0.42, w * 0.5), gap = h * 0.16;
  c.font = `800 ${size}px ${family()}`;
  const wide = Math.min(c.measureText(label).width, beside ? w * 0.92 - sign - gap : w * 0.92), left = beside ? (w - sign - gap - wide) / 2 : (w - sign) / 2;
  c.save();
  c.translate(left, beside ? (h - sign) / 2 : h * 0.12);
  c.scale(sign / 24, sign / 24);
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = 2.4;
  c.strokeStyle = ink;
  c.stroke(new Path2D(signs[kind]));
  c.restore();
  writer(c)(label, beside ? left + sign + gap : w / 2, beside ? h * 0.52 : h * 0.76, size, ink, 800, beside ? "left" : "center", wide + 1);
}

type Photos = (url: string) => CanvasImageSource | null;
/** The picture of a player in a ring, or the usual face. */
export function portrait(c: CanvasRenderingContext2D, { photo, active }: Pick<DeskPlayer, "photo" | "active">, i: number, x: number, y: number, r: number, photos: Photos) {
  const picture = photo ? photos(photo) : null;
  if (picture) {
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
    c.drawImage(picture, x - r, y - r, r * 2, r * 2);
    c.restore();
  } else paintFace(c, i, x, y, r);
  c.beginPath(); c.arc(x, y, r, 0, 7);
  c.strokeStyle = active ? "#b8661f" : "#cdb48c"; c.lineWidth = r * 0.077; c.stroke();
}

/** Where the players stand on a card of this size. */
export function cardSpots(w: number, h: number, count: number, tall: boolean) {
  const many = count > 2, pad = 26, gap = many ? 12 : 16, across = many ? tall ? 1 : Math.ceil(count / (count > 3 ? 2 : 1)) : w > h * 3 ? count : 1, down = Math.ceil(count / Math.max(1, across));
  const wide = (w - pad * 2 - gap * (across - 1)) / across, high = Math.min((h - pad * 2 - gap * (down - 1)) / down, many ? 190 : Infinity);
  return Array.from({ length: count }, (_, i) => ({ x: pad + (i % across) * (wide + gap), y: pad + Math.floor(i / across) * (high + gap), wide, high }));
}
/** The card with the players. `tall` is a card that shows any number of them below each other. */
export function paintCard(c: CanvasRenderingContext2D, players: DeskPlayer[], tall: boolean, photos: Photos) {
  const w = c.canvas.width, h = c.canvas.height, many = players.length > 2, spots = cardSpots(w, h, players.length, tall);
  c.save();
  c.fillStyle = "#fbf3e1";
  c.fillRect(0, 0, w, h);
  players.forEach((player, i) => {
    const { name, tone, side, value, active } = player, { x, y, wide, high } = spots[i];
    round(c, x, y, wide, high, Math.min(26, high * 0.2));
    c.fillStyle = active ? "#f7dba6" : "#f3e7cf";
    c.fill();
    c.strokeStyle = active ? "#b8661f" : LINE;
    c.lineWidth = active ? 8 : 3;
    c.stroke();
    const write = writer(c), r = Math.min(high * 0.37, wide * 0.16), middle = y + high / 2, cx = x + high * 0.13 + r + (many ? 16 : 6), text = cx + r + 18, end = x + wide - 20;
    portrait(c, player, i, cx, middle, r, photos);
    const size = Math.min(76, high * 0.36, wide * 0.15), small = size * 0.7, low = middle + size * 0.66;
    write(value, end, middle, size * 1.1, active ? WARM : SOFT, 800, "right", wide * 0.4);
    const room = end - text - (value ? Math.min(wide * 0.4, c.measureText(value).width) + 12 : 0);
    write(name, text, middle - (side ? size * 0.5 : 0), size, INK, 800, "left", room);
    if (many) {
      c.fillStyle = tone;
      round(c, x + 12, y + high * 0.16, 9, high * 0.68, 4.5);
      c.fill();
      if (side) write(side, text, low, small, active ? WARM : SOFT, 650, "left", room);
    } else if (side) {
      pebble(c, tone, text + small * 0.42, low, small * 0.42);
      write(side, text + small * 1.15, low, small, SOFT, 650, "left", room - small * 1.15);
    }
  });
  c.restore();
}

/** The name of the room in chalk, on one line or two. */
export function paintBoard(c: CanvasRenderingContext2D, title: string) {
  const { width: w, height: h } = c.canvas, write = writer(c), random = seeded(29);
  c.fillStyle = "#26352f";
  c.fillRect(0, 0, w, h);
  // What is left of earlier names
  for (let i = 0; i < 26; i++) {
    c.fillStyle = `rgba(235, 240, 232, ${0.008 + random() * 0.018})`;
    c.beginPath();
    c.ellipse(random() * w, random() * h, w * (0.05 + random() * 0.16), h * (0.03 + random() * 0.09), random() * 3, 0, 7);
    c.fill();
  }
  const free = w * 0.88, most = Math.min(h * 0.5, w * 0.17);
  const width = (text: string, size: number) => { c.font = `800 ${size}px ${family()}`; return c.measureText(text).width; };
  let lines = [title], size = Math.min(most, most * free / Math.max(1, width(title, most)));
  if (h > w * 0.4 && size < most * 0.75) {
    lines = halves(title);
    const longest = Math.max(...lines.map(line => width(line, most)));
    size = Math.min(h * 0.29, most * free / Math.max(1, longest));
  }
  size = Math.max(size, h * 0.16);
  lines.forEach((line, i) => write(line, w / 2, h * 0.51 + (i - (lines.length - 1) / 2) * size * 1.22, size, "#f2efe2", 800, "center", w * 0.92));
  // The grain of the board shows through the chalk.
  c.fillStyle = "rgba(38, 53, 47, 0.42)";
  for (let i = 0; i < w * h / 260; i++) c.fillRect(random() * w, random() * h, 1 + random() * 2.4, 1 + random() * 1.4);
}
/** Cuts a name in two about equal parts, at a space if there is one near the middle. */
export function halves(text: string) {
  const letters = [...text], middle = letters.length / 2;
  const spaces = letters.flatMap((letter, i) => letter === " " ? [i] : []).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  const at = spaces.length && Math.abs(spaces[0] - middle) <= letters.length / 4 ? spaces[0] : Math.ceil(middle);
  return [letters.slice(0, at).join("").trim(), letters.slice(at).join("").trim()].filter(Boolean);
}

/** The ring that runs out while a player thinks. */
export function paintTimer(c: CanvasRenderingContext2D, { left, urgent, tone }: Pick<DeskState["turn"], "left" | "urgent" | "tone">, dying = 0) {
  const s = c.canvas.width, m = s / 2, top = -Math.PI / 2;
  c.fillStyle = "#fdf6e6";
  c.fillRect(0, 0, s, s);
  if (left > 0) {
    c.beginPath();
    c.moveTo(m, m);
    c.arc(m, m, s * 0.37, top, top + Math.min(1, left) * 2 * Math.PI);
    c.closePath();
    c.fillStyle = tone ?? (urgent ? "#d2321c" : "#e08a2e");
    c.fill();
  }
  // The last of the time: a red ring that thins out and is gone.
  if (dying > 0) {
    c.globalAlpha = dying;
    c.strokeStyle = "#b83a22";
    c.lineWidth = s * 0.07 * dying;
    c.beginPath();
    c.arc(m, m, s * (0.37 - 0.06 * (1 - dying)), 0, 7);
    c.stroke();
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, long = i % 3 === 0;
    c.strokeStyle = long ? INK : "#a08c74";
    c.lineWidth = s * (long ? 0.024 : 0.012);
    c.beginPath();
    c.moveTo(m + Math.sin(a) * s * 0.47, m - Math.cos(a) * s * 0.47);
    c.lineTo(m + Math.sin(a) * s * 0.41, m - Math.cos(a) * s * 0.41);
    c.stroke();
  }
}

/** The plate beside the ring: whose turn it is and the time that is left. It lights up for the viewer. */
export function paintTurn(c: CanvasRenderingContext2D, { text, time, mine, urgent }: Omit<DeskState["turn"], "left">) {
  const { width: w, height: h } = c.canvas, write = writer(c), pad = h * 0.12, beside = w > h * 2.6;
  c.fillStyle = mine ? urgent ? "#b3260f" : "#b8661f" : "#fbf3e1";
  c.fillRect(0, 0, w, h);
  const strong = mine ? "#fff8ea" : INK, count = !mine && urgent ? RED : strong;
  if (beside) {
    write(time, w - pad * 1.4, h * 0.52, h * 0.72, count, 800, "right", w * 0.46);
    const room = w - pad * 3.6 - (time ? Math.min(w * 0.46, c.measureText(time).width) : 0);
    write(text, pad * 1.4, h * 0.52, h * 0.42, strong, 800, "left", room);
    return;
  }
  const middle = w / 2, free = w - pad * 2;
  write(text, middle, h * (time ? 0.25 : 0.5), h * 0.27, strong, 800, "center", free);
  if (time) write(time, middle, h * 0.68, h * 0.5, count, 800, "center", free);
}

/** The name plate below the clock: the word for a turn and who has it, or a word and its value. */
export function paintWhose(c: CanvasRenderingContext2D, { label, name, tone, mine }: NonNullable<DeskState["whose"]>) {
  const { width: w, height: h } = c.canvas, write = writer(c), size = h * 0.44, pad = h * 0.2;
  c.fillStyle = mine ? "#b8661f" : "#fbf3e1";
  c.fillRect(0, 0, w, h);
  if (!tone && !label) return write(name, w / 2, h * 0.52, size * 1.05, INK, 800, "center", w - pad * 2);
  if (!tone) {
    write(name, w - pad, h * 0.52, size * 0.86, INK, 800, "right", w * 0.56);
    write(label, pad * 0.8, h * 0.52, size * 0.62, WARM, 800, "left", w - pad * 2.2 - Math.min(w * 0.56, c.measureText(name).width));
    return;
  }
  write(label, pad, h * 0.52, size * 0.86, mine ? "#ffe3b8" : WARM, 800, "left", w * 0.3);
  const from = pad * 2 + Math.min(w * 0.3, c.measureText(label).width), r = h * 0.13;
  pebble(c, tone, from + r, h * 0.5, r);
  write(name, from + r * 2 + pad * 0.6, h * 0.52, size, mine ? "#fff8ea" : INK, 800, "left", w - from - r * 2 - pad * 1.6);
}

/** The bars of a lit digit: top, upper right, lower right, bottom, lower left, upper left, middle. */
const BARS: Record<string, string> = { 0: "1111110", 1: "0110000", 2: "1101101", 3: "1111001", 4: "0110011", 5: "1011011", 6: "1011111", 7: "1110000", 8: "1111111", 9: "1111011", "–": "0000001" };
/** The front of the clock: lit digits on dark glass, and a small name below them. */
export function paintDigits(c: CanvasRenderingContext2D, { label, text }: DeskState["clock"]) {
  const { width: w, height: h } = c.canvas, write = writer(c), beside = w > h * 3.2;
  c.fillStyle = "#17100b";
  c.fillRect(0, 0, w, h);
  const sizes = [...text].map(letter => letter === ":" ? 0.32 : 0.62), whole = sizes.reduce((sum, size) => sum + size, 0);
  const free = beside ? w * 0.66 : w * 0.88, high = Math.min(h * (beside ? 0.68 : 0.58), free / Math.max(1, whole)), thick = high * 0.115;
  const top = beside ? (h - high) / 2 : h * 0.13;
  let x = beside ? w * 0.96 - whole * high : (w - whole * high) / 2;
  if (beside) write(label, w * 0.05, h * 0.53, h * 0.26, "#c99a63", 700, "left", w * 0.92 - whole * high - w * 0.05);
  else write(label, w / 2, h * 0.86, h * 0.15, "#c99a63", 700, "center", w * 0.9);
  c.lineCap = "round";
  [...text].forEach((letter, i) => {
    const wide = high * 0.4, l = x + (sizes[i] * high - wide) / 2, r = l + wide, m = top + high / 2, b = top + high, cut = thick * 0.75;
    const lit = (on: boolean) => { c.strokeStyle = c.fillStyle = on ? "#ffc46b" : "#2b1f15"; c.shadowColor = "#ff9a2e"; c.shadowBlur = on ? high * 0.14 : 0; };
    if (letter === ":") {
      lit(true);
      for (const at of [0.33, 0.67]) { c.beginPath(); c.arc(l + wide / 2, top + high * at, thick * 0.72, 0, 7); c.fill(); }
    } else {
      const bars = [[l + cut, top, r - cut, top], [r, top + cut, r, m - cut], [r, m + cut, r, b - cut], [l + cut, b, r - cut, b], [l, m + cut, l, b - cut], [l, top + cut, l, m - cut], [l + cut, m, r - cut, m]];
      c.lineWidth = thick;
      // The bars that are off are painted first, so that they never lie over the light.
      for (const on of [false, true]) bars.forEach(([ax, ay, bx, by], bar) => {
        if ((BARS[letter]?.[bar] === "1") !== on) return;
        lit(on);
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      });
    }
    x += sizes[i] * high;
  });
  c.shadowBlur = 0;
}

/** One card of the flip counter: cream on black with the fold across the middle. */
export function paintDigit(c: CanvasRenderingContext2D, digit: string) {
  const { width: w, height: h } = c.canvas;
  const shade = c.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of [[0, "#3a3029"], [0.5, "#241c17"], [0.5, "#352b24"], [1, "#2a211b"]] as const) shade.addColorStop(at, color);
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  writer(c)(digit, w / 2, h * 0.53, h * 0.78, "#fff1d2", 800, "center", w * 0.86);
}
export function paintPlate(c: CanvasRenderingContext2D, label: string) {
  const { width: w, height: h } = c.canvas;
  c.fillStyle = "#dcb469";
  c.fillRect(0, 0, w, h);
  writer(c)(label, w / 2, h * 0.53, h * 0.62, "#33200f", 800, "center", w * 0.9);
}

type Face = { x: number; y: number; cell: number; board: DeskBoard };
/** The small board in the notebook, in the colours of the real one. */
function paintFaceOfBoard(c: CanvasRenderingContext2D, { x, y, cell, board: { width, height, look, squares } }: Face) {
  const rim = squares ? 0 : 1, wide = cell * (width + rim), high = cell * (height + rim), start = squares ? 0 : cell, more = squares ? 1 : 0;
  c.fillStyle = look === "othello" ? "#2f6b50" : look === "janggi" ? "#e2b063" : "#e9c88f";
  c.fillRect(x, y, wide, high);
  if (look === "chess") {
    c.fillStyle = "#8a5230";
    for (let i = 0; i < width * height; i++) if ((i % width + Math.floor(i / width)) % 2) c.fillRect(x + i % width * cell, y + Math.floor(i / width) * cell, cell, cell);
  }
  c.strokeStyle = look === "othello" ? "#143226" : look === "janggi" ? "#5b3414" : "#9b7440";
  c.lineWidth = Math.max(1, cell * 0.08);
  c.beginPath();
  if (look !== "chess") {
    for (let i = 0; i < height + more; i++) { c.moveTo(x + start, y + start + i * cell); c.lineTo(x + wide - start, y + start + i * cell); }
    for (let i = 0; i < width + more; i++) { c.moveTo(x + start + i * cell, y + start); c.lineTo(x + start + i * cell, y + high - start); }
  }
  if (look === "janggi") for (const top of [1, height - 2]) {
    // The two palaces
    c.moveTo(x + 4 * cell, y + top * cell); c.lineTo(x + 6 * cell, y + (top + 2) * cell);
    c.moveTo(x + 6 * cell, y + top * cell); c.lineTo(x + 4 * cell, y + (top + 2) * cell);
  }
  c.stroke();
  if (look === "chess" || look === "othello") {
    c.strokeStyle = "#4a2614"; c.lineWidth = cell * 0.3;
    c.strokeRect(x, y, wide, high);
  }
  if (look === "othello") {
    c.fillStyle = "#143226";
    for (const dx of [2, 6]) for (const dy of [2, 6]) { c.beginPath(); c.arc(x + dx * cell, y + dy * cell, cell * 0.13, 0, 7); c.fill(); }
  }
}
/** The piece that moved: a letter on eight sides in Janggi, a chessman, or a stone. */
function paintMover(c: CanvasRenderingContext2D, px: number, py: number, { cell, board: { look, piece, tone, squares, width, height } }: Face) {
  if (!piece) { pebble(c, tone, px, py, cell * (squares ? 0.42 : Math.max(width, height) > 12 ? 1.05 : 0.5)); return; }
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  if (look === "janggi") {
    const r = cell * 0.88;
    c.beginPath();
    for (let i = 0; i < 8; i++) c.lineTo(px + Math.cos(Math.PI * (i + 0.5) / 4) * r, py + Math.sin(Math.PI * (i + 0.5) / 4) * r);
    c.closePath();
    c.fillStyle = "#f9e6bb"; c.fill();
    c.strokeStyle = "#7d5423"; c.lineWidth = cell * 0.11; c.stroke();
    c.font = `800 ${cell * 1.12}px "Malgun Gothic", "Apple SD Gothic Neo", serif`;
    c.fillStyle = tone;
    c.fillText(piece, px, py + cell * 0.06);
    return;
  }
  // Text style, because some phones would put a coloured emoji in its place
  const dark = tone === "b", sign = `${piece}\uFE0E`;
  c.font = `${cell * 1.35}px "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", "DejaVu Sans", sans-serif`;
  c.strokeStyle = dark ? "#fff2d2" : "#2a1710"; c.lineWidth = cell * 0.16;
  c.strokeText(sign, px, py + cell * 0.04);
  c.fillStyle = dark ? "#1d1512" : "#fffaf0";
  c.fillText(sign, px, py + cell * 0.04);
}

/** The page of the notebook: where the last move went, on a small board and in words, or a few lines about the round. */
export function paintNote(c: CanvasRenderingContext2D, { label, text, board, lines }: NonNullable<DeskState["note"]>) {
  const { width: w, height: h } = c.canvas, write = writer(c), beside = w > h * 1.35;
  c.fillStyle = "#fffaf0";
  c.fillRect(0, 0, w, h);
  if (!board) {
    write(label, w / 2, h * 0.15, h * (beside ? 0.13 : 0.085), SOFT, 700, "center", w * 0.9);
    const step = Math.min(h * (beside ? 0.36 : 0.2), h * 0.72 / Math.max(1, lines.length)), size = step * (beside ? 0.6 : 0.48);
    lines.forEach(([name, value], i) => {
      const y = h * 0.25 + step * (i + 0.5);
      c.strokeStyle = "#d9e2ea"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(w * 0.07, y + step * 0.44); c.lineTo(w * 0.93, y + step * 0.44); c.stroke();
      write(value, w * 0.93, y, size, INK, 800, "right", w * 0.52);
      write(name, w * 0.07, y, size * 0.8, SOFT, 700, "left", w * 0.84 - Math.min(w * 0.52, c.measureText(value).width));
    });
    return;
  }
  const { width, height, squares, look, at, from } = board, rim = squares ? 0 : 1;
  const room = beside ? h * 0.82 : Math.min(w * 0.8, h * 0.56), cell = room / (Math.max(width, height) + rim), wide = cell * (width + rim), high = cell * (height + rim);
  const x = beside ? h * 0.12 : (w - wide) / 2, y = beside ? (h * 1.02 - high) / 2 : h * 0.25;
  if (!beside) write(label, w / 2, h * 0.17, h * 0.075, SOFT, 700, "center", w * 0.9);
  const face = { x, y, cell, board };
  paintFaceOfBoard(c, face);
  const spot = ([column, row]: [number, number]) => [x + (column + (squares ? 0.5 : 1)) * cell, y + (row + (squares ? 0.5 : 1)) * cell];
  if (at) {
    const [px, py] = spot(at);
    if (look === "chess" || look === "othello") {
      // The same gold as on the board marks the squares.
      c.fillStyle = look === "chess" ? "#f3b63acc" : "#d9f2c066";
      for (const [sx, sy] of [[px, py], ...(from ? [spot(from)] : [])]) c.fillRect(sx - cell / 2, sy - cell / 2, cell, cell);
    }
    c.strokeStyle = look === "othello" ? "#ffcf5c" : "#c8431f"; c.lineWidth = Math.max(2, cell * 0.2);
    c.beginPath();
    if (from) {
      // A piece came from somewhere
      const [fx, fy] = spot(from);
      c.moveTo(fx, fy); c.lineTo(px, py); c.stroke();
      c.beginPath(); c.arc(fx, fy, cell * 0.3, 0, 7); c.fillStyle = "#fffaf0"; c.fill();
    } else {
      // Lines from the edges lead the eye to the place.
      c.moveTo(x, py); c.lineTo(x + wide, py); c.moveTo(px, y); c.lineTo(px, y + high);
    }
    c.stroke();
    paintMover(c, px, py, face);
  }
  if (!beside) { write(text, w / 2, h * 0.9, h * 0.11, INK, 800, "center", w * 0.92); return; }
  const middle = (x + wide + w) / 2, free = w - x - wide - h * 0.16;
  write(label, middle, h * 0.33, h * 0.15, SOFT, 700, "center", free);
  write(text, middle, h * 0.6, h * 0.24, INK, 800, "center", free);
}
