import { across, disc, glowing, gold, sea, seeded, shape } from "@/features/perabel/games/table-game/card-art/ornament";
import { rounded, type Ctx } from "@/features/perabel/games/table-game/paint";

/** Figures and things of the sea for playing cards. Each is painted around 0, 0 and about 50 high. */
export function at(c: Ctx, x: number, y: number, size: number, draw: () => void, turn = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(turn * Math.PI / 180);
  c.scale(size, size);
  draw();
  c.restore();
}
const INK = "#1c120a";

export function skullHead(c: Ctx, { bone = ["#fffbe8", "#e4d5ac", "#a58b57"], eyes }: { bone?: string[]; eyes?: string } = {}) {
  const fill = glowing(c, -4, -9, 26, ...bone);
  // The jaw hangs a little lower than the teeth of the head.
  shape(c, "M-9 7C-9.6 13-8 17.6-5 18.8-2 19.8 2 19.8 5 18.8 8 17.6 9.6 13 9 7Z", { fill: across(c, 0, 6, 0, 20, bone[1], bone[2]), line: INK, width: 0.9 });
  shape(c, "M0-20C-11-20-16.4-13-16.2-4.6-16.1-.4-14.6 2.4-13 4.4-12 5.8-12.4 7.6-11.4 8.8-10.2 10.2-8 9.6-7.6 11.2L-7.2 13.4H7.2L7.6 11.2C8 9.6 10.2 10.2 11.4 8.8 12.4 7.6 12 5.8 13 4.4 14.6 2.4 16.1-.4 16.2-4.6 16.4-13 11-20 0-20Z", { fill, line: INK, width: 1 });
  for (const side of [-1, 1]) {
    shape(c, "M2.6-3.4C4-6.6 10.8-6.8 12.4-2.6 13.4.6 11 4.2 7.4 4.2 4.4 4.2 1.8 .6 2.6-3.4Z", { fill: "#1a0f09", flip: side < 0 });
    if (eyes) { disc(c, side * 7.4, -0.8, 5, glowing(c, side * 7.4, -0.8, 5, "#fff8d0", eyes, `${eyes}00`)); disc(c, side * 7.4, -0.8, 1.2, "#fffbe6"); }
    shape(c, "M3-7.6C6-9.8 11-9.4 13.6-6", { line: `${INK}99`, width: 0.8, flip: side < 0 });
    shape(c, "M12.6 5C10.4 5.4 9.4 7 9.4 9", { line: `${INK}77`, width: 0.7, flip: side < 0 });
  }
  shape(c, "M0 3.2C-1.6 5-2.8 7.6-1.8 8.4-1 9-.4 8.2 0 7.4 .4 8.2 1 9 1.8 8.4 2.8 7.6 1.6 5 0 3.2Z", { fill: "#1a0f09" });
  shape(c, "M-7 11.4V15M-4.4 11.6V16M-1.6 11.8V16.4M1.6 11.8V16.4M4.4 11.6V16M7 11.4V15M-7.4 13.6H7.4", { line: INK, width: 0.7 });
  shape(c, "M4-19.4 2.6-15 4.6-12.6 3.4-9.6", { line: `${INK}88`, width: 0.6 });
}
export function crossedBones(c: Ctx, reach = 24, color = "#efe3c2") {
  for (const side of [-1, 1]) at(c, 0, 0, 1, () => {
    const knob = () => { for (const end of [-1, 1]) for (const by of [-1, 1]) disc(c, end * reach, by * 2.2, 2.9, color, INK, 0.8); };
    knob();
    rounded(c, -reach, -2, reach * 2, 4, 1.6);
    c.fillStyle = color; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.7; c.stroke();
    for (const end of [-1, 1]) for (const by of [-1, 1]) disc(c, end * reach, by * 2.2, 2.4, color);
  }, side * 32);
}
export function cutlass(c: Ctx) {
  shape(c, "M-1.6 8C-3-8-1-22 7-32 8-20 6-6 2.4 8Z", { fill: across(c, -3, 0, 7, 0, "#8a98a5", "#f4fafd", "#aab9c4", "#5d6b77"), line: INK, width: 0.7 });
  shape(c, "M1 6C0-8 1.6-19 6-27", { line: "#ffffff99", width: 0.6 });
  shape(c, "M-6 8.4C-2 7 5 7 8.4 9.4 9.4 14 6 18.6 1.8 19.4 5 16 5.6 13 4.6 11H-5.6Z", { fill: gold(c, -6, 8, 9, 18), line: INK, width: 0.7 });
  shape(c, "M-1.8 11H2.6L2 21.6C1.6 23.4-1.4 23.4-1.6 21.6Z", { fill: "#5a2e18", line: INK, width: 0.7 });
}
export function coins(c: Ctx, places: [number, number, number?][]) {
  for (const [x, y, r = 3] of places) { disc(c, x, y + r * 0.22, r, "#7a5110", INK, 0.4, r * 0.62); disc(c, x, y, r, gold(c, x - r, y - r, x + r, y + r), "#6d4610", 0.45, r * 0.62); disc(c, x, y, r * 0.6, undefined, "#7a511099", 0.35, r * 0.36); }
}
export function chest(c: Ctx, { full = false } = {}) {
  if (full) disc(c, 0, -6, 34, glowing(c, 0, -6, 34, "#ffe89acc", "#ffc84a55", "#ffc84a00"));
  const wood = across(c, 0, -4, 0, 18, "#a2612c", "#6d3a16", "#43210b");
  shape(c, "M-22-5C-22-19-14-22 0-22S22-19 22-5L18-9H-18Z", { fill: across(c, 0, -22, 0, -5, "#b57136", "#54290e"), line: INK, width: 1 });
  shape(c, "M-18-9H18L21-3H-21Z", { fill: "#200f05" });
  coins(c, [[-13, -6], [-6, -8.4, 3.6], [2, -7.4, 3.4], [9, -8.8, 3.6], [14.6, -5.6], [-9.6, -4.4], [-1.6, -4.2, 3.6], [6, -4.6, 3.2], [11, -4], ...(full ? [[-3, -12, 3.6], [4.4, -12.4, 3.2], [0.6, -15.4, 3], [-9, -10.8, 3]] as [number, number, number][] : [])]);
  shape(c, "M-8-10.6-5-14-2-10.6-5-6Z", { fill: across(c, -8, -14, -2, -6, "#ffb0b0", "#c21e3a", "#6e0b1e"), line: INK, width: 0.4 });
  shape(c, "M6.4-11 9-14.4 12-11 9-6.8Z", { fill: across(c, 6, -14, 12, -6, "#c9fff0", "#1ba37b", "#0b4c3a"), line: INK, width: 0.4 });
  shape(c, "M-21-3H21L19 18H-19Z", { fill: wood, line: INK, width: 1 });
  c.strokeStyle = "#2c150799"; c.lineWidth = 0.6; c.beginPath(); for (const y of [2.6, 8, 13.2]) { c.moveTo(-20, y); c.lineTo(20, y); } c.stroke();
  for (const x of [-14, 14]) shape(c, `M${x - 2.4}-3H${x + 2.4}V18H${x - 2.4}Z`, { fill: gold(c, x - 3, -3, x + 3, 18), line: INK, width: 0.6 });
  shape(c, "M-21-3H21V.4H-21Z", { fill: gold(c, -21, -3, 21, 0), line: INK, width: 0.6 });
  shape(c, "M-4.4-1H4.4V5.4C4.4 8 2 9.4 0 9.4S-4.4 8-4.4 5.4Z", { fill: gold(c, -4, -1, 5, 9), line: INK, width: 0.8 });
  disc(c, 0, 3, 1.3, INK); shape(c, "M-.7 3H.7L1 6.6H-1Z", { fill: INK });
}
/** A ship under full sail. */
export function ship(c: Ctx, { hull = "#3a2010", sail = "#f3e6c6" } = {}) {
  shape(c, "M-8 8V-20M6 8V-24M17 8 26-2", { line: INK, width: 1.1 });
  for (const [x, y, w, h] of [[-8, -18, 11, 9], [-8, -8, 13, 11], [6, -22, 13, 10], [6, -11, 15, 14]]) shape(c, `M${x - w / 2} ${y}H${x + w / 2}C${x + w / 2 + 2.4} ${y + h * 0.5} ${x + w / 2 + 1} ${y + h * 0.8} ${x + w / 2} ${y + h}H${x - w / 2}C${x - w / 2 + 2.4} ${y + h * 0.6} ${x - w / 2 + 2} ${y + h * 0.3} ${x - w / 2} ${y}Z`, { fill: across(c, x - w / 2, y, x + w / 2, y + h, sail, "#ffffff", "#c9b487"), line: INK, width: 0.5 });
  shape(c, "M14 6 24-3 13-12Z", { fill: sail, line: INK, width: 0.5 });
  shape(c, "M-8-20-1-22.4-8-24.4ZM6-24 13-26.6 6-29Z", { fill: "#b3261d", line: INK, width: 0.4 });
  shape(c, "M-20 3-17 15H13C18 14 21 9 23 5L15 7H-14L-15 3Z", { fill: across(c, 0, 3, 0, 15, "#8a5327", hull), line: INK, width: 0.8 });
  shape(c, "M-17 9.6H18", { line: "#e2b85c", width: 0.9 });
  for (const x of [-12, -6, 0, 6, 12]) disc(c, x, 11.8, 0.9, "#150a04");
}

export type Crew = { coat: string; skin: string; hair: string; plume: string; patch?: boolean; beard?: boolean; crown?: boolean; lady?: boolean; hat?: boolean };
/** Somebody of the crew from the chest up. */
export function sailor(c: Ctx, { coat, skin, hair, plume, patch, beard, crown, lady, hat = true }: Crew) {
  const face = across(c, -9, -12, 9, 10, `${skin}`, skin, "#00000055");
  if (lady) shape(c, "M-11-8C-17 4-15 18-19 27H19C15 18 17 4 11-8Z", { fill: across(c, 0, -8, 0, 27, hair, "#1b0d06"), line: INK, width: 0.8 });
  else shape(c, "M-10-6C-14 2-13 9-14 13H14C13 9 14 2 10-6Z", { fill: hair, line: INK, width: 0.8 });
  shape(c, "M-25 30C-25 18-17 13-7 11H7C17 13 25 18 25 30Z", { fill: across(c, -20, 11, 20, 30, coat, coat, "#0b0705"), line: INK, width: 1 });
  shape(c, "M-7 11 0 21 7 11 5 6H-5Z", { fill: lady ? skin : "#f5ecd6", line: INK, width: 0.7 });
  shape(c, "M-7 11C-13 14-15 22-13 30H-6L0 21ZM7 11C13 14 15 22 13 30H6L0 21Z", { fill: coat, line: INK, width: 0.8 });
  shape(c, "M-7 11C-13 14-15 22-13 30M7 11C13 14 15 22 13 30", { line: gold(c, -15, 11, 15, 30), width: 1.5 });
  for (const [x, y] of [[-9.6, 19], [-9.6, 24.6], [9.6, 19], [9.6, 24.6]]) disc(c, x, y, 1.1, "#f6d57a", INK, 0.35);
  shape(c, "M-4.6 4H4.6V10C3 13-3 13-4.6 10Z", { fill: skin }); shape(c, "M-4.6 7C-2 10 2 10 4.6 7V10C3 13-3 13-4.6 10Z", { fill: "#0000003d" });
  shape(c, "M-9-10C-10.4 0-8 8 0 10.6 8 8 10.4 0 9-10Z", { fill: skin, line: INK, width: 0.9 });
  shape(c, "M-9-10C-10.4 0-8 8 0 10.6 8 8 10.4 0 9-10Z", { fill: face });
  if (beard) shape(c, "M-9.2-1C-9 9-5 17 0 18 5 17 9 9 9.2-1 7 4 4 4.6 0 3.4-4 4.6-7 4-9.2-1Z", { fill: across(c, 0, -1, 0, 18, hair, "#160c06"), line: INK, width: 0.7 });
  if (beard) for (const x of [-4, 0, 4]) shape(c, `M${x} 6C${x + 1} 10 ${x - 1} 13 ${x * 0.6} 16`, { line: "#ffffff33", width: 0.6 });
  shape(c, "M-1.4-3C-2.4 0-2.4 1.8 0 2 1 2 1.8 1.6 2 1", { line: "#4a240f", width: 0.8 });
  shape(c, lady ? "M-2.8 5.2C-1.4 4.2-.6 4.4 0 4.8 .6 4.4 1.4 4.2 2.8 5.2 1.4 7-1.4 7-2.8 5.2Z" : "M-3 5.4C-1 6.6 1.6 6.4 3.4 4.8", lady ? { fill: "#b3202c", line: "#5a0d12", width: 0.4 } : { line: "#4a1c10", width: 1 });
  for (const side of [-1, 1]) {
    if (patch && side > 0) { shape(c, "M1.4-6.6H8C8.4-2.4 6.6-.2 4.6-.2S1-2.4 1.4-6.6Z", { fill: "#140d08", line: "#000", width: 0.5 }); shape(c, "M-9-8 9-4.6", { line: "#140d08", width: 1 }); continue; }
    shape(c, "M2-3.4C3.4-5.4 6-5.4 7.2-3.4 6-2.2 3.4-2.2 2-3.4Z", { fill: "#fff9ea", line: INK, width: 0.6, flip: side < 0 });
    disc(c, side * 4.5, -3.6, 1.15, lady ? "#1f7a6a" : "#3a2412"); disc(c, side * 4.5 + 0.4, -4, 0.35, "#fff");
    shape(c, lady ? "M1.8-6.6C3.6-8.2 6-8 7.6-6" : "M1.6-6.4C3.6-7.8 6.2-7.6 8-5.6", { line: hair === "#e9e2d2" ? "#b9b09c" : INK, width: lady ? 0.8 : 1.5, flip: side < 0 });
  }
  disc(c, -9.6, 3, 1.4, undefined, "#f6cf5e", 0.8);
  if (crown) {
    shape(c, "M-11-8C-12-16-8-18 0-18S12-16 11-8C5-11-5-11-11-8Z", { fill: hair, line: INK, width: 0.7 });
    shape(c, "M-13-13-15-28-8-21-5-30 0-22 5-30 8-21 15-28 13-13C5-16-5-16-13-13Z", { fill: gold(c, -14, -28, 14, -13), line: INK, width: 0.9 });
    for (const [x, y, tone] of [[-8, -17.4, "#c21e3a"], [0, -18.6, "#1c6fd0"], [8, -17.4, "#c21e3a"]] as const) disc(c, x, y, 1.7, tone, INK, 0.4);
    for (const x of [-15, -5, 5, 15]) disc(c, x, Math.abs(x) === 15 ? -28.6 : -30.6, 1.6, "#fff6da", INK, 0.4);
  } else if (hat) {
    shape(c, "M-10-9C-9-14 9-14 10-9 6-11-6-11-10-9Z", { fill: hair });
    shape(c, "M12-20C18-30 26-28 25-20 24-15 17-14 11-15Z", { fill: across(c, 12, -28, 25, -14, "#ffffff", plume, plume), line: INK, width: 0.7 });
    shape(c, "M13-16C17-21 20-23 24-23", { line: `${INK}88`, width: 0.6 });
    shape(c, "M-19-9C-20-17-12-17-9-24-5-29 5-29 9-24 12-17 20-17 19-9 12-13-12-13-19-9Z", { fill: across(c, 0, -28, 0, -9, "#4a3b30", "#1a120d"), line: INK, width: 1 });
    shape(c, "M-19-9C-12-13 12-13 19-9M-19-10.4C-20-17-12-17-9-24", { line: gold(c, -19, -20, 19, -9), width: 1.3 });
    at(c, 0, -18.4, 0.27, () => { crossedBones(c, 20); skullHead(c); });
  } else {
    // A head scarf with a knot at the side
    shape(c, "M-10-7C-12-19 12-19 10-7 4-10-4-10-10-7Z", { fill: across(c, 0, -17, 0, -7, plume, plume, "#00000066"), line: INK, width: 0.9 });
    shape(c, "M9-9C14-9 17-4 16 2 13-1 11-3 9-5ZM9-9C13-12 18-11 20-7 15-7 12-7 9-6Z", { fill: plume, line: INK, width: 0.7 });
    for (const [x, y] of [[-5, -12], [0, -13.6], [5, -12]]) disc(c, x, y, 0.9, "#fff6da");
  }
}

/** What stands behind the figures of the sea. */
export function seascape(c: Ctx, h: number, sky: string[], water: string[], { moon, stars = 0, level = 0.7 }: { moon?: [x: number, y: number, r: number, color: string]; stars?: number; level?: number } = {}) {
  c.fillStyle = across(c, 0, 0, 0, h * level, ...sky);
  c.fillRect(0, 0, 100, h);
  const random = seeded(29);
  for (let i = 0; i < stars; i++) disc(c, random() * 100, random() * h * 0.5, 0.25 + random() * 0.5, "#fff8dccc");
  if (moon) {
    const [x, y, r, color] = moon;
    disc(c, x, y, r * 2.6, glowing(c, x, y, r * 2.6, `${color}99`, `${color}22`, `${color}00`));
    disc(c, x, y, r, glowing(c, x - r * 0.3, y - r * 0.3, r * 1.4, "#fffdf0", color));
    for (const [dx, dy, s] of [[-0.3, 0.2, 0.18], [0.35, -0.2, 0.14], [0.1, 0.5, 0.1]]) disc(c, x + dx * r, y + dy * r, s * r, "#00000012");
  }
  sea(c, h * level, h, water);
}
