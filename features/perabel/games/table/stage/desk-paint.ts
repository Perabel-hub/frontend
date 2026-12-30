import type { DeskButton, DeskIcon, DeskState } from "@/features/perabel/games/table/desk";

const icons: Record<DeskIcon, string[]> = {
  undo: ["M9 14 4 9l5-5", "M4 9h10.5a5.5 5.5 0 0 1 0 11H11"],
  draw: ["M4 9h16", "M4 15h16"],
  resign: ["M5 22V4", "M5 4c5-3 8 3 14 0v10c-6 3-9-3-14 0"],
  numbers: ["M11 5h10", "M11 12h10", "M11 19h10", "M4 4h1v5", "M4 9h2", "M6.5 20H3.4c0-1 2.6-1.9 2.6-3.5a1.5 1.5 0 0 0-2.6-1"],
  watch: ["M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12", "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0"],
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
export function paintButton(c: CanvasRenderingContext2D, { label, icon, tone, disabled, on, half }: DeskButton) {
  const { width: w, height: h } = c.canvas, main = tone === "main";
  c.fillStyle = main ? (disabled ? "#8d6d55" : "#9c4a20") : on ? "#f3cf8e" : "#f5ead3";
  c.fillRect(0, 0, w, h);
  const ink = main ? "#fff6e6" : tone === "danger" ? RED : INK;
  c.globalAlpha = disabled ? main ? 0.7 : 0.45 : 1;
  c.strokeStyle = c.fillStyle = ink;
  c.textBaseline = "middle";
  let size = h * (half ? 0.32 : 0.4);
  const mark = h * (half ? 0.32 : 0.42), gap = h * (half ? 0.08 : 0.16);
  c.font = `700 ${size}px ${family()}`;
  const room = w - mark - gap - h * (half ? 0.16 : 0.4), long = c.measureText(label).width;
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

/** The card with the room, the players and how far the game is. `tall` is a card higher than it is wide. */
export function paintCard(c: CanvasRenderingContext2D, { title, players, facts }: DeskState, tall: boolean, photo: (url: string) => CanvasImageSource | null) {
  const { width: w, height: h } = c.canvas, font = family(), pad = tall ? 54 : 40;
  const write = (text: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left", width = Infinity) => {
    c.font = `${weight} ${size}px ${font}`;
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(shorten(c, text, width), x, y);
  };
  c.textBaseline = "middle";
  c.fillStyle = "#fbf3e1";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = LINE;
  c.lineWidth = 4;
  round(c, 18, 18, w - 36, h - 36, 26);
  c.stroke();

  const head = tall ? 158 : 104;
  write(title, w / 2, tall ? 98 : 68, tall ? 78 : 60, INK, 800, "center", w - pad * 2);
  const foot = tall ? 100 * facts.length + 40 : 140, room = h - head - foot;
  const across = tall ? 1 : players.length, gap = 22;
  const boxWide = (w - pad * 2 - gap * (across - 1)) / across, boxHigh = tall ? (room - gap * (players.length - 1)) / players.length : room;
  players.forEach(({ name, photo: url, stone, side, status, clock, left, active, urgent }, i) => {
    const x = pad + (tall ? 0 : i * (boxWide + gap)), y = head + (tall ? i * (boxHigh + gap) : 0), inner = 30, end = x + boxWide - inner;
    round(c, x, y, boxWide, boxHigh, 26);
    c.fillStyle = active ? "#f7dba6" : "#f3e7cf";
    c.fill();
    c.strokeStyle = active ? "#b8661f" : LINE;
    c.lineWidth = active ? 8 : 3;
    c.stroke();
    // The player's picture with their stone on its edge, or a large stone alone
    const r = tall ? 66 : 54, cx = x + inner + r, cy = y + (tall ? boxHigh * 0.33 : boxHigh * 0.34), picture = url ? photo(url) : null;
    const pebble = (px: number, py: number, pr: number) => {
      const shine = c.createRadialGradient(px - pr * 0.35, py - pr * 0.4, pr * 0.1, px, py, pr);
      const dark = stone === "b";
      shine.addColorStop(0, dark ? "#77706a" : "#ffffff");
      shine.addColorStop(1, dark ? "#15120f" : "#d8d0c0");
      c.beginPath(); c.arc(px, py, pr, 0, 7);
      c.fillStyle = shine; c.fill();
      c.strokeStyle = "#5c4a3a"; c.lineWidth = 2; c.stroke();
    };
    if (picture) {
      c.save();
      c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
      c.drawImage(picture, cx - r, cy - r, r * 2, r * 2);
      c.restore();
      pebble(cx + r * 0.7, cy + r * 0.7, r * 0.38);
    } else pebble(cx, cy, r * 0.82);
    const text = cx + r + 26;
    write(name, text, cy - (tall ? 32 : 26), tall ? 68 : 54, INK, 800, "left", end - text);
    write(side, text, cy + (tall ? 38 : 32), tall ? 46 : 38, SOFT, 600, "left", end - text);
    const low = y + boxHigh * (tall ? 0.72 : 0.74);
    write(clock, end, low, tall ? 104 : 76, urgent ? RED : active ? WARM : SOFT, 800, "right");
    const taken = c.measureText(clock).width;
    write(status, x + inner, low, tall ? 54 : 42, active ? WARM : SOFT, 700, "left", boxWide - inner * 2 - taken - 16);
    if (left !== null) {
      const bar = y + boxHigh - 26, long = boxWide - inner * 2;
      round(c, x + inner, bar, long, 10, 5);
      c.fillStyle = "#dcc9a6"; c.fill();
      if (active && left > 0) { round(c, x + inner, bar, Math.max(10, long * left), 10, 5); c.fillStyle = urgent ? RED : "#b8661f"; c.fill(); }
    }
  });
  if (tall) facts.forEach(({ label, value }, i) => {
    const y = h - foot + 62 + i * 100;
    write(value, w - pad - 10, y, 62, INK, 800, "right", (w - pad * 2) * 0.6);
    write(label, pad + 10, y, 48, SOFT, 600, "left", (w - pad * 2) * 0.4);
    if (i) { c.strokeStyle = LINE; c.lineWidth = 3; c.beginPath(); c.moveTo(pad, y - 50); c.lineTo(w - pad, y - 50); c.stroke(); }
  });
  else facts.forEach(({ label, value }, i) => {
    const wide = (w - pad * 2) / facts.length, x = pad + wide * (i + 0.5), y = h - foot / 2 - 8;
    write(label, x, y - 28, 38, SOFT, 600, "center", wide - 12);
    write(value, x, y + 22, 52, INK, 800, "center", wide - 12);
  });
}
