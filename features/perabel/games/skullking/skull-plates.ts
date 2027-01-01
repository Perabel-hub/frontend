import { across, disc, gold } from "@/features/perabel/games/table-game/card-art/ornament";
import { rounded, SANS, write, type Ctx } from "@/features/perabel/games/table-game/paint";
import type { PlateText } from "@/features/perabel/games/table-game/things";
import { photoOf } from "@/features/perabel/games/table/photos";
import { portrait } from "@/features/perabel/games/table/stage/desk-paint";

const INK = "#fff1cf", DIM = "#a9bdd6";
/** A curl of gold that holds a corner of the plate. */
function curl(c: Ctx, x: number, y: number, dx: number, dy: number) {
  c.save();
  c.translate(x, y); c.scale(dx, dy);
  c.beginPath();
  c.moveTo(0, 19); c.quadraticCurveTo(1, 1, 19, 0); c.quadraticCurveTo(10, 4, 8, 8); c.quadraticCurveTo(4, 10, 0, 19);
  c.fillStyle = "#f3cf7c"; c.fill();
  c.restore();
  disc(c, x + dx * 11, y + dy * 11, 2, "#f3cf7c");
}
/** A plate like the one at the foot of the cards: navy in a frame of gold. Above the name with the tricks, below the picture with the points. */
export function skullPlate(c: Ctx, { title, value, foot, flag, tone = "#c9a45c", active, mood }: PlateText & { foot: NonNullable<PlateText["foot"]> }, w: number, h: number) {
  const head = h * 0.45, row = head / 2 + 3, low = head + (h - head) / 2 - 2, size = h * 0.24, end = w - 15, bad = mood === "bad", lit = (active && !bad) || mood === "good";
  // A dark line around the gold keeps the plate apart from a cloth of any colour.
  rounded(c, 1, 1, w - 2, h - 2, 17); c.fillStyle = "#030912"; c.fill();
  rounded(c, 2.5, 2.5, w - 5, h - 5, 15.5); c.fillStyle = lit ? across(c, 0, 0, w, h, "#fff3c0", "#ffc94a", "#fff6d2", "#f0a92c", "#ffe79a") : gold(c, 0, 0, w, h); c.fill();
  const edge = lit ? 7 : 6;
  rounded(c, edge, edge, w - edge * 2, h - edge * 2, 12); c.fillStyle = bad ? across(c, 0, 0, 0, h, "#6d1a22", "#2c070d") : across(c, 0, 0, 0, h, "#1d4269", "#0a1c35", "#061225"); c.fill();
  c.save();
  rounded(c, edge, edge, w - edge * 2, h - edge * 2, 12); c.clip();
  if (lit) { c.fillStyle = across(c, 0, 0, 0, head, "#ffe9a6", "#e9ab38"); c.fillRect(0, 0, w, head + 3); }
  c.fillStyle = lit ? "#7a4a0c" : gold(c, 0, 0, w, 0); c.fillRect(0, head + 2, w, 1.8);
  c.restore();
  if (!lit) for (const [x, dx] of [[9, 1], [w - 9, -1]]) curl(c, x, h - 9, dx, -1);

  // Who it is, with the colour of the seat as a small stone.
  const ink = lit ? "#2b1703" : INK;
  c.save();
  c.translate(20, row); c.rotate(Math.PI / 4);
  c.fillStyle = tone; c.fillRect(-5, -5, 10, 10);
  c.strokeStyle = lit ? "#5a3506" : "#ffe6a6"; c.lineWidth = 1.5; c.strokeRect(-5, -5, 10, 10);
  c.restore();
  c.font = `900 ${size}px ${SANS}`;
  const room = value ? c.measureText(value).width + 6 : 0;
  write(c, title, 31, row, size, { color: ink, align: "left", weight: 800, max: end - 27 - room });
  if (value) write(c, value, end, row, size, { color: lit ? "#8a1d08" : bad ? "#ffd9cc" : "#ffd768", align: "right", weight: 900 });

  const r = h * 0.215, x = 19 + r;
  disc(c, x, low, r + 4, "#030912"); disc(c, x, low, r + 3, gold(c, x - r, low - r, x + r, low + r));
  portrait(c, { photo: foot.photo, active: false }, foot.seat, x, low, r, photoOf);
  c.font = `900 ${size * 1.3}px ${SANS}`;
  const points = c.measureText(foot.value).width, from = x + r + 12, space = end - points - from - 8;
  if (flag) {
    c.font = `900 ${size * 0.74}px ${SANS}`;
    const full = c.measureText(flag).width + 14, wide = Math.min(space, full);
    rounded(c, from, low - size * 0.6, wide, size * 1.2, 7);
    c.fillStyle = across(c, 0, low - 14, 0, low + 14, "#f0472f", "#a80f12"); c.fill();
    c.strokeStyle = "#ffd98a"; c.lineWidth = 1.4; c.stroke();
    write(c, flag, from + wide / 2, low + 1, size * 0.74 * wide / full, { color: "#fff6dc", weight: 900 });
  } else write(c, foot.label, from, low + 1, size * 0.74, { color: bad ? "#eab7ae" : DIM, align: "left", weight: 700, max: space });
  write(c, foot.value, end, low + 1, size * 1.3, { color: "#fff4d2", align: "right", weight: 900 });
}
