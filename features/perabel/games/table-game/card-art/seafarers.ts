import { across, clouds, disc, glowing, gold, inside, rays, rope, sea, seeded, shape } from "@/features/perabel/games/table-game/card-art/ornament";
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
export function parrot(c: Ctx, feathers = ["#7fd48a", "#2c8f4e", "#0f4a2a"]) {
  shape(c, "M-4 12C-9 18-12 24-13 31-8 29-5 26-3 21-3 26-3.6 30-5 34 1 30 3 23 3 14Z", { fill: across(c, 0, 12, -8, 34, "#d63a2c", "#f0b428", "#2465b4"), line: INK, width: 0.8 });
  shape(c, "M2-22C-8-23-13-15-12-5-11 6-8 14 1 18 9 14 13 5 12-6 11-15 9-21 2-22Z", { fill: across(c, -10, -20, 10, 18, ...feathers), line: INK, width: 0.9 });
  shape(c, "M-10-4C-16 3-17 12-13 22-6 19 1 10 1 0-2-6-7-7-10-4Z", { fill: across(c, -14, -4, -2, 20, "#3fa7e0", feathers[1], "#123f86"), line: INK, width: 0.8 });
  for (const y of [2, 7, 12]) shape(c, `M-13 ${y}C-9 ${y + 3}-5 ${y + 2}-1.6 ${y - 2}`, { line: `${INK}66`, width: 0.6 });
  shape(c, "M2-22C-6-22.6-11-17-11.6-10-7-8 0-9 4-12L12.4-9C12-16 9-21.4 2-22Z", { fill: across(c, 0, -22, 0, -8, "#ff7a5c", "#c5271f"), line: INK, width: 0.7 });
  shape(c, "M3-19C6-20.4 10-19 10.4-15.4 9-12.6 5-12.4 3-14Z", { fill: "#fff7e4", line: INK, width: 0.5 });
  disc(c, 6.2, -16.4, 1.7, INK); disc(c, 6.7, -17, 0.5, "#fff");
  shape(c, "M10-18.6C16-18 18-13 15.6-7.4 14.6-10 12-11.4 9.4-11.6Z", { fill: across(c, 10, -18, 16, -8, "#4a4238", "#0f0b08"), line: INK, width: 0.7 });
  shape(c, "M-3 17V20M2 17.6V20.6", { line: "#4a3a26", width: 1.6 });
  shape(c, "M-20 21.4C-8 19 8 19.6 20 22", { line: "#3c200c", width: 3.4 });
  shape(c, "M-20 20.6C-8 18.2 8 18.8 20 21.2", { line: "#93592a", width: 1.2 });
}
export function treasureMap(c: Ctx) {
  shape(c, "M-19-15C-10-19-2-12 8-16 13-18 17-17 20-15L18 14C10 17 2 11-8 15-13 17-17 16-20 14Z", { fill: across(c, -18, -16, 18, 16, "#fff0c4", "#e4c583", "#b98d48"), line: INK, width: 1 });
  shape(c, "M-19-15C-22-17-23-12-20-11M20-15C23-17 24-12 20-10M-20 14C-23 13-23 18-19 17M18 14C22 12 23 18 19 17", { line: INK, width: 1 });
  shape(c, "M-13-8C-8-13-2-9-3-4-1 0-7 3-11 1-15-1-16-5-13-8ZM5 0C9-3 14 0 13 5 12 9 6 10 3 7 1 5 2 2 5 0Z", { fill: "#8fae6a", line: "#4a4a20", width: 0.7 });
  shape(c, "M-9-5-7.4-8-5.8-5M-12-2.6-10.6-5-9-2.6", { line: "#4a3412", width: 0.8 });
  c.save(); c.setLineDash([2.2, 1.8]); shape(c, "M-10 7C-4 11 0 6-1 1-1-5 6-9 11-7", { line: "#8c2a16", width: 1.1 }); c.restore();
  shape(c, "M6 2.4 11 7.4M11 2.4 6 7.4", { line: "#c1200f", width: 2 });
  shape(c, "M12-14 13.2-10.4 16-9.6 13.2-8.8 12-5.2 10.8-8.8 8-9.6 10.8-10.4Z", { fill: "#7a3f98", line: INK, width: 0.4 });
}
export function jollyRoger(c: Ctx) {
  shape(c, "M-21-24V28", { line: INK, width: 3.4 }); shape(c, "M-21-24V28", { line: "#a5713a", width: 1.8 });
  disc(c, -21, -25.4, 2.4, gold(c, -23, -28, -19, -23), INK, 0.6);
  shape(c, "M-20-21C-10-26 0-15 10-19 15-21 19-21 22-18L20-10 23-4 20 2 23 9C14 5 8 12-2 10-9 8-14 7-20 10Z", { fill: across(c, -20, -20, 22, 10, "#4a505a", "#15181d", "#3a4049", "#0d0f12"), line: "#000", width: 0.9 });
  shape(c, "M-9-20C-11-10-8 0-10 8.4M9-18.6C6-8 10 0 7 8.6", { line: "#ffffff1f", width: 1.6 });
  at(c, 1, 0.6, 0.42, () => crossedBones(c, 26), -4);
  at(c, 1, -4.4, 0.52, () => skullHead(c), -4);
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
export { clouds, rays, rope };
export function mermaid(c: Ctx, hair = "#c4452a", scales = ["#8ff0d8", "#1c9c98", "#0b4a62"]) {
  shape(c, "M-20 27C-16 18-6 16 2 17 12 17 20 21 23 27Z", { fill: across(c, 0, 16, 0, 27, "#75685a", "#2a221c"), line: INK, width: 0.9 });
  // The tail curls over the rock and up again.
  shape(c, "M-7 3C-10 12-6 20 4 20 13 20 17 13 15 5 14 1 16-3 19-5L15-6C10-3 9 1 10 6 11 11 8 14 5 13 2 12 4 6 4 2Z", { fill: across(c, -8, 2, 18, 20, ...scales), line: INK, width: 0.9 });
  inside(c, () => { c.beginPath(); c.rect(-10, 4, 30, 17); }, () => { for (let row = 0; row < 6; row++) for (let i = 0; i < 9; i++) shape(c, "M-1.4 0C-1 1.6 1 1.6 1.4 0", { line: "#ffffff55", width: 0.4, x: -6 + i * 2.7 + row % 2 * 1.35, y: 5 + row * 2.5 }); });
  shape(c, "M17-5C12-9 11-15 14-19 16-14 19-12 22-12 26-13 29-17 30-21 32-14 28-6 20-4Z", { fill: across(c, 12, -20, 28, -4, ...scales), line: INK, width: 0.8 });
  shape(c, "M18-6C16-10 15-13 14-17M20-6C24-9 27-13 29-18", { line: "#ffffff66", width: 0.5 });
  shape(c, "M-9-19C-17-14-16-2-18 8-13 10-9 6-8 0L-2-12Z", { fill: across(c, -10, -18, -14, 8, hair, "#4a150a"), line: INK, width: 0.7 });
  shape(c, "M-7 4C-8-1-7-5-6-8L-1-8.6C2-8 4-5 4 3 1 5-4 5.4-7 4Z", { fill: across(c, -7, -8, 4, 4, "#ffe4c8", "#e3a97f"), line: INK, width: 0.8 });
  shape(c, "M3-6C8-4 10 0 9 6L6.6 6C6.4 2 4 0 2-1Z", { fill: "#f0bd94", line: INK, width: 0.7 });
  shape(c, "M-6.6-5C-11-2-12 4-9 9L-7 8C-8.6 4-7 1-4-1Z", { fill: "#f7cba5", line: INK, width: 0.7 });
  for (const x of [-4, 1.6]) shape(c, "M0-2.4C2.4-2.4 3 .6 0 2.4-3 .6-2.4-2.4 0-2.4Z", { fill: "#e38cb0", line: INK, width: 0.5, x, y: -2.6 });
  shape(c, "M-3.4-9.6H.4V-7C-1-5.8-2.6-6-3.4-7Z", { fill: "#e8b48c" });
  shape(c, "M-7-17C-7.4-11-5-8.4-1.6-8.4S4-11.6 3.8-17Z", { fill: "#ffe0c2", line: INK, width: 0.7 });
  shape(c, "M-8.4-13C-10-24 6-27 6-16 6-12 7-8 9-6 5-6 3-10 3-15-1-15-5-16.4-6.4-18-7-15-7.4-14-8.4-13Z", { fill: across(c, -8, -24, 6, -8, hair, "#7a2410"), line: INK, width: 0.7 });
  disc(c, -3.4, -14, 0.7, INK); disc(c, 1, -14, 0.7, INK); shape(c, "M-2.6-10.8C-1.6-10-.6-10 .4-10.8", { line: "#a4283a", width: 0.8 });
  shape(c, "M-4-22.6-2.6-20.4 0-20.8-1.8-19-1.2-16.6-3.4-18-5.6-17-4.8-19.4-6.6-21-4.4-20.8Z", { fill: "#ffd45e", line: INK, width: 0.4 });
}
export function tigerHead(c: Ctx) {
  const fur = across(c, 0, -18, 0, 20, "#ffc05a", "#e57a1c", "#a5440c");
  for (const side of [-1, 1]) { shape(c, "M6-15C9-23 18-22 18-13 17-9 14-7 12-7Z", { fill: fur, line: INK, width: 1, flip: side < 0 }); shape(c, "M10-14C12-18 16-17 15.4-13Z", { fill: "#3a1a0c", flip: side < 0 }); }
  shape(c, "M0-19C-12-19-18-10-17 0-20 4-20 9-16 11-14 17-7 22 0 22S14 17 16 11C20 9 20 4 17 0 18-10 12-19 0-19Z", { fill: fur, line: INK, width: 1 });
  for (const side of [-1, 1]) {
    shape(c, "M2 6C6 3 14 5 15 11 11 17 5 18 1 15Z", { fill: "#fff4dc", flip: side < 0 });
    shape(c, "M2.6-3C5-8 11-8 13-4 11-1 6 0 2.6-3Z", { fill: "#fff4dc", flip: side < 0 });
    shape(c, "M3.6-2.6C5-6 10-6 11.4-3 10-.6 6 0 3.6-2.6Z", { fill: "#ffe14a", line: INK, width: 0.9, flip: side < 0 });
    disc(c, side * 7.4, -3, 1.1, INK, undefined, 1, 2);
    for (const stripe of ["M17-2C13-2 11 0 10 2 13 2 16 1 17.6 2Z", "M18 6C14 5 12 7 11 9 14 8.6 16 9 17.6 10Z", "M10-17C9-13 7-11 5-10 6-13 6-16 6.4-18.4Z", "M15-12C12-11 10.6-9.6 9.6-8 12-8.6 14-8.4 16-7.6Z"]) shape(c, stripe, { fill: "#2a1208", flip: side < 0 });
    shape(c, "M4 12C8 11 14 11 20 9M4 13.6C9 14 14 15 19 15.6", { line: "#fffaf0", width: 0.5, flip: side < 0 });
  }
  shape(c, "M-1.4-19 0-11 1.4-19Z", { fill: "#2a1208" });
  shape(c, "M-3.4 4.6C-1.6 3.6 1.6 3.6 3.4 4.6 3 7.4 1 8.6 0 8.6S-3 7.4-3.4 4.6Z", { fill: "#7a2a22", line: INK, width: 0.7 });
  shape(c, "M0 8.6V11C-2 14-6 13.6-7 11.6M0 11C2 14 6 13.6 7 11.6", { line: INK, width: 1 });
  shape(c, "M-4 13.2-3 17-1.8 13.6ZM4 13.2 3 17 1.8 13.6Z", { fill: "#fff", line: INK, width: 0.4 });
  shape(c, "M-17-9C-17-24 17-24 17-9 8-15-8-15-17-9Z", { fill: across(c, 0, -21, 0, -9, "#e0403a", "#7c1513"), line: INK, width: 1 });
  shape(c, "M15-11C21-12 25-7 25-1 21-3 18-6 15-8ZM15-11C20-16 26-15 28-11 23-10 19-9 15-9Z", { fill: "#b42a26", line: INK, width: 0.8 });
  for (const x of [-10, -5, 0, 5, 10]) disc(c, x, -16.4 + Math.abs(x) * 0.24, 1, "#fff2cf");
  disc(c, -18, 13, 2, undefined, "#ffd45e", 1.1);
}
export function krakenArms(c: Ctx, tones = ["#e08ad0", "#8a2f86", "#3a0f45"]) {
  const arms = ["M-6 30C-22 24-28 8-20-8-16-16-8-14-9-8-10-3-15-5-14-9", "M6 30C24 26 30 8 22-10 17-18 8-15 10-9 11-4 16-6 15-10", "M-14 32C-32 26-36 14-32 4-30-1-24 0-25 4", "M14 32C32 27 37 14 33 3 31-2 25 0 26 4"];
  for (const arm of arms) { shape(c, arm, { line: INK, width: 8 }); shape(c, arm, { line: across(c, 0, -16, 0, 30, ...tones), width: 6.4 }); shape(c, arm, { line: "#ffd9f2aa", width: 1.2 }); }
  for (const side of [-1, 1]) for (const [x, y] of [[21.6, 2], [23, 8], [21, 15], [17, 21]]) disc(c, side * (x - 3), y, 1.2, "#ffe3f5", "#5a1a55", 0.4);
  shape(c, "M0 4C-12 4-16 14-14 24-12 32 12 32 14 24 16 14 12 4 0 4Z", { fill: across(c, 0, 4, 0, 30, ...tones), line: INK, width: 1.1 });
  for (const side of [-1, 1]) { disc(c, side * 6, 17, 3.8, glowing(c, side * 6, 17, 4, "#fffbd0", "#f7c52a"), INK, 0.9); disc(c, side * 6, 17, 1, INK, undefined, 1, 2.8); shape(c, "M2 12.6 10.6 11", { line: INK, width: 1.4, flip: side < 0 }); }
  for (const [x, y, r] of [[-3, 8, 1.2], [2, 7, 0.9], [5, 9.4, 1], [-7, 10, 0.8]]) disc(c, x, y, r, "#ffffff44");
}
export function whale(c: Ctx) {
  shape(c, "M-26 6C-26-8-12-17 4-16 16-15 22-7 25-1 27-5 27-10 24-14 30-14 34-10 34-5 38-8 42-8 45-5 42 0 36 4 30 5 24 14 12 19-2 19-16 19-26 15-26 6Z", { fill: across(c, 0, -16, 0, 19, "#ffffff", "#dfe9ee", "#8fa6b4"), line: INK, width: 1 });
  shape(c, "M-26 6C-20 11-10 11-3 9-1 15-8 19-14 17-22 16-26 12-26 6Z", { fill: "#f6fbfd", line: `${INK}99`, width: 0.7 });
  for (const y of [11, 13, 15]) shape(c, `M-${24 - (y - 11) * 1.6} ${y}C-18 ${y + 2}-11 ${y + 2}-5 ${y}`, { line: "#7f95a366", width: 0.6 });
  disc(c, -11, 3, 1.5, INK); disc(c, -11.4, 2.6, 0.45, "#fff"); shape(c, "M-14 0C-12-1.4-9.4-1.2-8 .4", { line: INK, width: 0.8 });
  shape(c, "M0 9C6 12 8 20 4 26-2 24-6 17-5 10Z", { fill: across(c, 0, 9, 2, 26, "#e9f1f5", "#8299a8"), line: INK, width: 0.8 });
  shape(c, "M4-10 9-7M8-12 12-9M-3-12 0-8", { line: "#6c839166", width: 0.8 });
  shape(c, "M-4-17C-6-24-14-24-15-20M-4-17C-4-26 4-28 7-23M-4-17V-25", { line: "#d9f1fb", width: 1.6 });
}
export function rowingBoat(c: Ctx) {
  shape(c, "M4 6V-26", { line: INK, width: 2.4 }); shape(c, "M4 6V-26", { line: "#a5713a", width: 1.2 });
  shape(c, "M5-25C12-29 17-20 26-24L24-16 26-8C17-5 12-13 5-9Z", { fill: across(c, 5, -25, 26, -8, "#ffffff", "#d7e1e6", "#ffffff", "#b9c7cf"), line: INK, width: 0.9 });
  shape(c, "M12-24C11-19 13-15 12-10.4M19-22.4C17.6-17 20-13 18.8-7.4", { line: "#8a9aa455", width: 0.8 });
  disc(c, -7, -5, 3.4, "#e3b086", INK, 0.7); shape(c, "M-11-6C-11-11-3-11-3-6Z", { fill: "#8c3a2a", line: INK, width: 0.6 });
  shape(c, "M-13 7C-12 0-9-2-7-2S-2 0-1 7Z", { fill: "#3b5c80", line: INK, width: 0.7 });
  shape(c, "M-3 1-18 11", { line: INK, width: 1.9 }); shape(c, "M-3 1-18 11", { line: "#c28a4c", width: 1 });
  shape(c, "M-24 4C-14 8 12 8 24 3L18 15H-17Z", { fill: across(c, 0, 4, 0, 15, "#b87436", "#5b2f10"), line: INK, width: 0.9 });
  shape(c, "M-21 8.6C-10 11 10 11 21 7.6", { line: "#2c150788", width: 0.8 });
}
