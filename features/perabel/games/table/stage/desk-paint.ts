import type { DeskButton, DeskIcon, DeskState } from "@/features/perabel/games/table/desk";

const icons: Record<DeskIcon, string[]> = {
  undo: ["M9 14 4 9l5-5", "M4 9h10.5a5.5 5.5 0 0 1 0 11H11"],
  draw: ["M4 9h16", "M4 15h16"],
  resign: ["M5 22V4", "M5 4c5-3 8 3 14 0v10c-6 3-9-3-14 0"],
  leave: ["M12 19l-7-7 7-7", "M19 12H5"],
  place: ["M20 6 9 17l-5-5"],
};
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

/** The cap of a button. It is painted again when its label changes or it can no longer be pressed. */
export function paintButton(c: CanvasRenderingContext2D, { label, icon, tone, disabled }: DeskButton) {
  const { width: w, height: h } = c.canvas, main = tone === "main";
  c.fillStyle = main ? (disabled ? "#8d6d55" : "#9c4a20") : "#f5ead3";
  c.fillRect(0, 0, w, h);
  c.globalAlpha = disabled ? main ? 0.7 : 0.45 : 1;
  c.strokeStyle = c.fillStyle = main ? "#fff6e6" : tone === "danger" ? RED : INK;
  c.textBaseline = "middle";
  c.textAlign = "left";
  let size = h * 0.4;
  const mark = h * 0.42, gap = h * 0.16;
  c.font = `700 ${size}px ${family()}`;
  const room = w - mark - gap - h * 0.4, long = c.measureText(label).width;
  if (long > room) { size = Math.max(h * 0.2, size * room / long); c.font = `700 ${size}px ${family()}`; }
  const text = shorten(c, label, room), wide = c.measureText(text).width, left = (w - wide - gap - mark) / 2;
  c.save();
  c.translate(left, (h - mark) / 2);
  c.scale(mark / 24, mark / 24);
  c.lineWidth = 2.4;
  c.lineCap = c.lineJoin = "round";
  for (const path of icons[icon]) c.stroke(new Path2D(path));
  c.restore();
  c.fillText(text, left + mark + gap, h / 2 + size * 0.04);
  c.globalAlpha = 1;
}

const writer = (c: CanvasRenderingContext2D) => (text: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left", width = Infinity) => {
  c.font = `${weight} ${size}px ${family()}`;
  c.textBaseline = "middle";
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(shorten(c, text, width), x, y);
};
function pebble(c: CanvasRenderingContext2D, stone: string, x: number, y: number, r: number) {
  const shine = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r), dark = stone === "b";
  shine.addColorStop(0, dark ? "#77706a" : "#ffffff");
  shine.addColorStop(1, dark ? "#15120f" : "#d8d0c0");
  c.beginPath(); c.arc(x, y, r, 0, 7);
  c.fillStyle = shine; c.fill();
  c.strokeStyle = "#5c4a3a"; c.lineWidth = Math.max(1.5, r * 0.07); c.stroke();
}

const skins = ["#dfd5ff", "#ffdbe8"];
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

/** The card with the room and the players. `tall` is a card higher than it is wide. */
export function paintCard(c: CanvasRenderingContext2D, { title, players }: DeskState, tall: boolean, photo: (url: string) => CanvasImageSource | null) {
  const { width: w, height: h } = c.canvas, write = writer(c), pad = tall ? 54 : 36;
  c.fillStyle = "#fbf3e1";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = LINE;
  c.lineWidth = 4;
  round(c, 16, 16, w - 32, h - 32, 26);
  c.stroke();
  const head = tall ? 170 : 92, foot = tall ? 54 : 36;
  write(title, w / 2, tall ? 100 : 58, tall ? 78 : 48, INK, 800, "center", w - pad * 2);
  const across = tall ? 1 : players.length, down = tall ? players.length : 1, gap = tall ? 28 : 20;
  const wide = (w - pad * 2 - gap * (across - 1)) / across, high = (h - head - foot - gap * (down - 1)) / down;
  players.forEach(({ name, photo: url, stone, side, status, clock, left, active, urgent }, i) => {
    const x = pad + (tall ? 0 : i * (wide + gap)), y = head + (tall ? i * (high + gap) : 0), inner = tall ? 32 : 20, end = x + wide - inner;
    round(c, x, y, wide, high, 26);
    c.fillStyle = active ? "#f7dba6" : "#f3e7cf";
    c.fill();
    c.strokeStyle = active ? "#b8661f" : LINE;
    c.lineWidth = active ? 8 : 3;
    c.stroke();
    const r = tall ? 92 : 50, cx = x + inner + r, cy = y + (tall ? 128 : high * 0.35), picture = url ? photo(url) : null;
    if (picture) {
      c.save();
      c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
      c.drawImage(picture, cx - r, cy - r, r * 2, r * 2);
      c.restore();
    } else paintFace(c, i, cx, cy, r);
    c.beginPath(); c.arc(cx, cy, r, 0, 7);
    c.strokeStyle = active ? "#b8661f" : "#cdb48c"; c.lineWidth = tall ? 7 : 4; c.stroke();
    const text = cx + r + (tall ? 30 : 18), small = tall ? 48 : 34;
    write(name, text, cy - small * 0.78, tall ? 72 : 46, INK, 800, "left", end - text);
    pebble(c, stone, text + small * 0.42, cy + small * 0.8, small * 0.42);
    write(side, text + small * 1.15, cy + small * 0.82, small, SOFT, 600, "left", end - text - small);
    const low = y + high * (tall ? 0.77 : 0.76);
    write(clock, end, low, tall ? 116 : 62, urgent ? RED : active ? WARM : SOFT, 800, "right");
    const taken = c.measureText(clock).width;
    write(status, x + inner, low, tall ? 56 : 36, active ? WARM : SOFT, 700, "left", wide - inner * 2 - taken - 14);
    if (left === null) return;
    const bar = y + high - (tall ? 28 : 18), long = wide - inner * 2, thick = tall ? 12 : 8;
    round(c, x + inner, bar, long, thick, thick / 2);
    c.fillStyle = "#dcc9a6"; c.fill();
    if (active && left > 0) { round(c, x + inner, bar, Math.max(thick, long * left), thick, thick / 2); c.fillStyle = urgent ? RED : "#b8661f"; c.fill(); }
  });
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
export function paintDigit(c: CanvasRenderingContext2D, digit: string) {
  const { width: w, height: h } = c.canvas;
  const shade = c.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of [[0, "#3a3029"], [0.5, "#241c17"], [0.5, "#352b24"], [1, "#2a211b"]] as const) shade.addColorStop(at, color);
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  writer(c)(digit, w / 2, h * 0.53, h * 0.78, "#fff1d2", 800, "center");
}
export function paintPlate(c: CanvasRenderingContext2D, label: string) {
  const { width: w, height: h } = c.canvas;
  c.fillStyle = "#dcb469";
  c.fillRect(0, 0, w, h);
  writer(c)(label, w / 2, h * 0.53, h * 0.62, "#33200f", 800, "center", w * 0.9);
}

/** The page of the notebook: where the last stone was put, on a small board and in words. */
export function paintNote(c: CanvasRenderingContext2D, { label, text, stone, at, size }: DeskState["last"]) {
  const { width: w, height: h } = c.canvas, write = writer(c), beside = w > h;
  c.fillStyle = "#fffaf0";
  c.fillRect(0, 0, w, h);
  const top = h * (beside ? 0.1 : 0.13), side = beside ? h * 0.82 : Math.min(w * 0.8, h * 0.56), x = beside ? h * 0.12 : (w - side) / 2, y = beside ? top : h * 0.25;
  if (!beside) write(label, w / 2, h * 0.17, h * 0.075, SOFT, 700, "center", w * 0.9);
  c.fillStyle = "#e9c88f";
  c.fillRect(x, y, side, side);
  const cell = side / (size + 1), line = (i: number) => (i + 1) * cell;
  c.strokeStyle = "#9b7440";
  c.lineWidth = Math.max(1, cell * 0.08);
  c.beginPath();
  for (let i = 0; i < size; i++) {
    c.moveTo(x + line(0), y + line(i)); c.lineTo(x + line(size - 1), y + line(i));
    c.moveTo(x + line(i), y + line(0)); c.lineTo(x + line(i), y + line(size - 1));
  }
  c.stroke();
  if (at) {
    const px = x + line(at[0]), py = y + line(at[1]);
    // Lines from the edges lead the eye to the place.
    c.strokeStyle = "#c8431f"; c.lineWidth = Math.max(2, cell * 0.2);
    c.beginPath(); c.moveTo(x, py); c.lineTo(x + side, py); c.moveTo(px, y); c.lineTo(px, y + side); c.stroke();
    pebble(c, stone, px, py, cell * 1.05);
  }
  if (!beside) { write(text, w / 2, h * 0.9, h * 0.11, INK, 800, "center", w * 0.92); return; }
  const middle = (x + side + w) / 2, room = w - x - side - h * 0.16;
  write(label, middle, h * 0.33, h * 0.15, SOFT, 700, "center", room);
  write(text, middle, h * 0.6, h * 0.24, INK, 800, "center", room);
}
