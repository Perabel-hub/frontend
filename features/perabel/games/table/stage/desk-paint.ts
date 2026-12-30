import type { DeskPlayer, DeskState } from "@/features/perabel/games/table/desk";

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

const writer = (c: CanvasRenderingContext2D) => (text: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left", width = Infinity) => {
  c.font = `${weight} ${size}px ${family()}`;
  c.textBaseline = "middle";
  c.textAlign = align;
  c.fillStyle = color;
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

type Photos = (url: string) => CanvasImageSource | null;
function portrait(c: CanvasRenderingContext2D, { photo, active }: DeskPlayer, i: number, x: number, y: number, r: number, photos: Photos) {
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

/** The card with the room and the players. `tall` is a card higher than it is wide. */
export function paintCard(c: CanvasRenderingContext2D, { title, players }: DeskState, tall: boolean, photos: Photos) {
  const { width: w, height: h } = c.canvas, write = writer(c), pad = tall ? 54 : 36, many = players.length > 2;
  c.fillStyle = "#fbf3e1";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = LINE;
  c.lineWidth = 4;
  round(c, 16, 16, w - 32, h - 32, 26);
  c.stroke();
  const head = tall ? 170 : 92, foot = tall ? 54 : 36;
  write(title, w / 2, tall ? 100 : 58, tall ? 78 : 48, INK, 800, "center", w - pad * 2);
  const across = tall ? 1 : players.length > 3 ? Math.ceil(players.length / 2) : players.length, down = Math.ceil(players.length / Math.max(1, across));
  const gap = many ? 14 : tall ? 28 : 20, wide = (w - pad * 2 - gap * (across - 1)) / across, high = Math.min((h - head - foot - gap * (down - 1)) / down, many ? 190 : Infinity);
  players.forEach((player, i) => {
    const x = pad + (i % across) * (wide + gap), y = head + Math.floor(i / across) * (high + gap);
    round(c, x, y, wide, high, Math.min(26, high * 0.2));
    c.fillStyle = player.active ? "#f7dba6" : "#f3e7cf";
    c.fill();
    c.strokeStyle = player.active ? "#b8661f" : LINE;
    c.lineWidth = player.active ? 8 : 3;
    c.stroke();
    if (many) paintRow(c, player, i, x, y, wide, high, photos);
    else paintSide(c, player, i, x, y, wide, high, tall, photos);
  });
}
/** One of two players, with room for everything. */
function paintSide(c: CanvasRenderingContext2D, player: DeskPlayer, i: number, x: number, y: number, wide: number, high: number, tall: boolean, photos: Photos) {
  const { name, tone, side, status, value, left, active, urgent } = player, write = writer(c), inner = tall ? 32 : 20, end = x + wide - inner;
  const r = tall ? 92 : 50, cx = x + inner + r, cy = y + (tall ? 128 : high * 0.35);
  portrait(c, player, i, cx, cy, r, photos);
  const text = cx + r + (tall ? 30 : 18), small = tall ? 48 : 34;
  write(name, text, cy - small * 0.78, tall ? 72 : 46, INK, 800, "left", end - text);
  pebble(c, tone, text + small * 0.42, cy + small * 0.8, small * 0.42);
  write(side, text + small * 1.15, cy + small * 0.82, small, SOFT, 600, "left", end - text - small);
  const low = y + high * (tall ? 0.77 : 0.76);
  write(value, end, low, tall ? 116 : 62, urgent ? RED : active ? WARM : SOFT, 800, "right");
  const taken = c.measureText(value).width;
  write(status, x + inner, low, tall ? 56 : 36, active ? WARM : SOFT, 700, "left", wide - inner * 2 - taken - 14);
  if (left === null) return;
  const bar = y + high - (tall ? 28 : 18), long = wide - inner * 2, thick = tall ? 12 : 8;
  round(c, x + inner, bar, long, thick, thick / 2);
  c.fillStyle = "#dcc9a6"; c.fill();
  if (active && left > 0) { round(c, x + inner, bar, Math.max(thick, long * left), thick, thick / 2); c.fillStyle = urgent ? RED : "#b8661f"; c.fill(); }
}
/** One of several players on a single line. */
function paintRow(c: CanvasRenderingContext2D, player: DeskPlayer, i: number, x: number, y: number, wide: number, high: number, photos: Photos) {
  const { name, tone, side, status, value, active } = player, write = writer(c), r = Math.min(high * 0.36, wide * 0.13), middle = y + high / 2, inner = high * 0.12;
  c.fillStyle = tone;
  round(c, x + inner * 0.8, y + high * 0.16, 9, high * 0.68, 4.5);
  c.fill();
  const cx = x + inner + 20 + r, text = cx + r + 16, end = x + wide - 18, below = status || side;
  portrait(c, player, i, cx, middle, r, photos);
  const size = Math.min(56, high * 0.42, wide * 0.13);
  write(value, end, middle, size * 1.1, active ? WARM : SOFT, 800, "right", wide * 0.4);
  const room = end - text - (value ? Math.min(wide * 0.4, c.measureText(value).width) + 12 : 0);
  write(name, text, middle - (below ? size * 0.42 : 0), size, INK, 800, "left", room);
  if (below) write(below, text, middle + size * 0.62, size * 0.7, active ? WARM : SOFT, 650, "left", room);
}

/** The dial of the desk clock. Its hands are real and lie on top of it. */
export function paintDial(c: CanvasRenderingContext2D, { label, text }: DeskState["clock"]) {
  const s = c.canvas.width, m = s / 2, write = writer(c);
  c.fillStyle = "#fdf6e6";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 60; i++) {
    const a = i * Math.PI / 30, five = i % 5 === 0;
    c.strokeStyle = five ? INK : "#a08c74";
    c.lineWidth = s * (five ? 0.016 : 0.006);
    c.beginPath();
    c.moveTo(m + Math.sin(a) * s * 0.465, m - Math.cos(a) * s * 0.465);
    c.lineTo(m + Math.sin(a) * s * (five ? 0.41 : 0.435), m - Math.cos(a) * s * (five ? 0.41 : 0.435));
    c.stroke();
  }
  write(label, m, s * 0.83, s * 0.078, SOFT, 700, "center", s * 0.5);
  round(c, s * 0.2, s * 0.57, s * 0.6, s * 0.2, s * 0.04);
  c.fillStyle = "#2b1d14"; c.fill();
  write(text, m, s * 0.675, s * (text.length > 5 ? 0.125 : 0.165), "#ffd890", 800, "center");
}

/** One card of the flip counter: cream on black with the fold across the middle. */
export function paintDigit(c: CanvasRenderingContext2D, digit: string, urgent = false) {
  const { width: w, height: h } = c.canvas;
  const shade = c.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of [[0, "#3a3029"], [0.5, "#241c17"], [0.5, "#352b24"], [1, "#2a211b"]] as const) shade.addColorStop(at, color);
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  writer(c)(digit, w / 2, h * 0.53, h * 0.78, urgent ? "#ff9d80" : "#fff1d2", 800, "center");
}
export function paintPlate(c: CanvasRenderingContext2D, label: string) {
  const { width: w, height: h } = c.canvas;
  c.fillStyle = "#dcb469";
  c.fillRect(0, 0, w, h);
  writer(c)(label, w / 2, h * 0.53, h * 0.62, "#33200f", 800, "center", w * 0.9);
}

/** The page of the notebook: where the last move went, on a small board and in words, or a few lines about the round. */
export function paintNote(c: CanvasRenderingContext2D, { label, text, board, lines }: DeskState["note"]) {
  const { width: w, height: h } = c.canvas, write = writer(c), beside = w > h;
  c.fillStyle = "#fffaf0";
  c.fillRect(0, 0, w, h);
  if (!board) {
    write(label, w / 2, h * 0.15, h * (beside ? 0.13 : 0.085), SOFT, 700, "center", w * 0.9);
    const step = Math.min(h * (beside ? 0.26 : 0.2), h * 0.72 / Math.max(1, lines.length)), size = step * (beside ? 0.6 : 0.48);
    lines.forEach(([name, value], i) => {
      const y = h * 0.25 + step * (i + 0.5);
      c.strokeStyle = "#d9e2ea"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(w * 0.07, y + step * 0.44); c.lineTo(w * 0.93, y + step * 0.44); c.stroke();
      write(value, w * 0.93, y, size, INK, 800, "right", w * 0.52);
      write(name, w * 0.07, y, size * 0.8, SOFT, 700, "left", w * 0.84 - Math.min(w * 0.52, c.measureText(value).width));
    });
    return;
  }
  const { width, height, squares, tone, at, from } = board, rim = squares ? 0 : 1;
  const room = beside ? h * 0.82 : Math.min(w * 0.8, h * 0.56), cell = room / (Math.max(width, height) + rim), wide = cell * (width + rim), high = cell * (height + rim);
  const x = beside ? h * 0.12 : (w - wide) / 2, y = beside ? (h * 1.02 - high) / 2 : h * 0.25;
  if (!beside) write(label, w / 2, h * 0.17, h * 0.075, SOFT, 700, "center", w * 0.9);
  c.fillStyle = "#e9c88f";
  c.fillRect(x, y, wide, high);
  c.strokeStyle = "#9b7440";
  c.lineWidth = Math.max(1, cell * 0.08);
  c.beginPath();
  const start = squares ? 0 : cell, more = squares ? 1 : 0;
  for (let i = 0; i < height + more; i++) { c.moveTo(x + start, y + start + i * cell); c.lineTo(x + wide - start, y + start + i * cell); }
  for (let i = 0; i < width + more; i++) { c.moveTo(x + start + i * cell, y + start); c.lineTo(x + start + i * cell, y + high - start); }
  c.stroke();
  const spot = ([column, row]: [number, number]) => [x + (column + (squares ? 0.5 : 1)) * cell, y + (row + (squares ? 0.5 : 1)) * cell];
  if (at) {
    const [px, py] = spot(at);
    c.strokeStyle = "#c8431f"; c.lineWidth = Math.max(2, cell * 0.2);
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
    pebble(c, tone, px, py, cell * (squares ? 0.42 : Math.max(width, height) > 12 ? 1.05 : 0.5));
  }
  if (!beside) { write(text, w / 2, h * 0.9, h * 0.11, INK, 800, "center", w * 0.92); return; }
  const middle = (x + wide + w) / 2, free = w - x - wide - h * 0.16;
  write(label, middle, h * 0.33, h * 0.15, SOFT, 700, "center", free);
  write(text, middle, h * 0.6, h * 0.24, INK, 800, "center", free);
}
