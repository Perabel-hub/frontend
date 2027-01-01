import { across, disc, glowing, gold, shape } from "@/features/perabel/games/table-game/card-art/ornament";
import type { Ctx } from "@/features/perabel/games/table-game/paint";

/** Animals and things of old tales for playing cards, painted like coloured woodcuts. Each stands around 0, 0 and is about 50 high. */
const INK = "#20120c";

export function peaks(c: Ctx, h: number, tones: string[], from = 0.5) {
  tones.forEach((tone, row) => {
    const y = h * (from + row * 0.1), wide = 30 + row * 9;
    c.beginPath();
    c.moveTo(-5, h);
    for (let x = -14 - row * 11; x < 116; x += wide) { c.lineTo(x, y + 7); c.quadraticCurveTo(x + wide * 0.32, y - 4, x + wide * 0.45, y - 11 - (x * 7 + row * 31) % 9); c.quadraticCurveTo(x + wide * 0.62, y - 4, x + wide, y + 7); }
    c.lineTo(116, h);
    c.closePath();
    c.fillStyle = across(c, 0, y - 16, 0, y + 22, tone, `${tone.slice(0, 7)}00`);
    c.fill();
  });
}
/** Curled clouds as on embroidered silk. */
export function curls(c: Ctx, places: [x: number, y: number, size: number, flip?: boolean][], fill: string, line: string) {
  for (const [x, y, size, flip] of places) {
    shape(c, "M-15 5C-18 1-14-3-10-1-10-7-2-9 0-4 3-8 10-6 9-1 14-3 17 1 15 5Z", { x, y, size, flip, fill, line, width: 0.8 });
    shape(c, "M-10-1C-7 0-6 3-9 3.6M0-4C3-2 3 2 0 2.4-2 2.4-2.6 .4-1 0M9-1C6-1 5 2 7.4 3.2", { x, y, size, flip, line, width: 0.8 });
  }
}
export function jade(c: Ctx) {
  shape(c, "M0-26C-4-20-4-17 0-14 4-17 4-20 0-26Z", { fill: "#c1281e", line: INK, width: 0.7 });
  const ring = new Path2D();
  ring.arc(0, 1, 15, 0, 7); ring.arc(0, 1, 5, 0, 7, true);
  c.fillStyle = glowing(c, -5, -5, 25, "#d9ffe6", "#5fc08a", "#1d7a4d", "#0c4a2c");
  c.fill(ring, "evenodd");
  disc(c, 0, 1, 15, undefined, INK, 1); disc(c, 0, 1, 5, undefined, INK, 0.9); disc(c, 0, 1, 12.8, undefined, "#0c4a2c88", 0.6); disc(c, 0, 1, 7, undefined, "#0c4a2c88", 0.6);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; shape(c, "M-1.6 0C-1.6-2 1.4-2 1.4 0 1.4 1.2-.4 1.2-.4 0", { line: "#e6ffef", width: 0.7, x: Math.cos(a) * 10, y: 1 + Math.sin(a) * 10, turn: i * 30 }); }
  shape(c, "M-11-6C-8-11-2-13 3-12", { line: "#ffffffb0", width: 1.6 });
  shape(c, "M0 16V20M-2.4 20H2.4L3.4 29H-3.4Z", { fill: "#c1281e", line: INK, width: 0.7 });
  shape(c, "M-1.6 21-2.2 28.6M0 21V28.6M1.6 21 2.2 28.6", { line: "#7a120c", width: 0.4 });
}
export function sword(c: Ctx) {
  shape(c, "M-2.6 12-2.2-22 0-29 2.2-22 2.6 12Z", { fill: across(c, -3, 0, 3, 0, "#7d8b99", "#f7fcff", "#ffffff", "#6b7885"), line: INK, width: 0.8 });
  shape(c, "M0-26V11", { line: "#5b6874", width: 0.6 });
  shape(c, "M-9 11C-6 9-3 11 0 11S6 9 9 11C9 15 5 16 0 15-5 16-9 15-9 11Z", { fill: gold(c, -9, 10, 9, 16), line: INK, width: 0.8 });
  shape(c, "M-1.9 15H1.9L1.6 25H-1.6Z", { fill: "#7c1b17", line: INK, width: 0.7 }); shape(c, "M-1.7 17 1.7 18.6M-1.7 20 1.7 21.6M-1.7 23 1.7 24.4", { line: "#f0c96a", width: 0.6 });
  disc(c, 0, 26.6, 2.3, gold(c, -2, 24, 2, 29), INK, 0.7);
  shape(c, "M1.6 27.6C6 27 7 31 5.6 35M1 28.6C3.6 29.6 4 32 2.6 35", { line: "#c1281e", width: 1.1 });
}
export function pagoda(c: Ctx) {
  shape(c, "M0-29V-22", { line: INK, width: 1.6 }); disc(c, 0, -29, 1.6, gold(c, -2, -31, 2, -27), INK, 0.5);
  for (const [y, w] of [[-22, 9], [-11, 12.4], [1, 16]]) {
    shape(c, `M${-w * 0.56} ${y + 4}H${w * 0.56}V${y + 11.4}H${-w * 0.56}Z`, { fill: across(c, 0, y + 4, 0, y + 11, "#7d1c14", "#d9553a"), line: INK, width: 0.8 });
    for (const x of [-0.3, 0, 0.3]) shape(c, `M${x * w - 1} ${y + 6}H${x * w + 1}V${y + 11}H${x * w - 1}Z`, { fill: "#ffe39a", line: INK, width: 0.35 });
    shape(c, `M0 ${y - 1.6}C${w * 0.4} ${y + 1} ${w * 0.7} ${y + 3.6} ${w + 2.6} ${y + 1.6} ${w} ${y + 5.4} ${w * 0.5} ${y + 5.4} 0 ${y + 5}C${-w * 0.5} ${y + 5.4} ${-w} ${y + 5.4} ${-w - 2.6} ${y + 1.6} ${-w * 0.7} ${y + 3.6} ${-w * 0.4} ${y + 1} 0 ${y - 1.6}Z`, { fill: across(c, 0, y - 2, 0, y + 6, "#6fa6e6", "#1f4f98", "#0d2a5c"), line: INK, width: 0.8 });
  }
  shape(c, "M-13 12.6H13V16H16V20H-16V16H-13Z", { fill: across(c, 0, 12, 0, 20, "#e9ddc2", "#9b8a68"), line: INK, width: 0.8 });
  shape(c, "M-3 20 -2.4 12.6H2.4L3 20Z", { fill: "#3d120c", line: INK, width: 0.5 });
}
export function star(c: Ctx) {
  const points = (r: number, inner: number) => Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, far = i % 2 ? inner : r; return `${i ? "L" : "M"}${Math.cos(a) * far} ${Math.sin(a) * far}`; }).join("") + "Z";
  for (let i = 0; i < 5; i++) shape(c, "M0-20 1.2-27 0-31-1.2-27Z", { fill: "#e0a02c", turn: 36 + i * 72, line: INK, width: 0.4 });
  shape(c, points(24, 10), { fill: glowing(c, -4, -6, 28, "#fff3b0", "#ff8a4a", "#c1281e", "#7a100c"), line: INK, width: 1 });
  for (let i = 0; i < 5; i++) { const a = i * 72; shape(c, "M0 0 0-23.4 5.9-8.1Z", { fill: "#ffffff30", turn: a }); }
  disc(c, 0, 0, 5.4, gold(c, -5, -5, 5, 5), INK, 0.7);
  shape(c, "M-2.6 0C-2.6-3.4 2.6-3.4 2.6 0 2.6 2-.6 2-.6 0", { line: "#7a100c", width: 0.9 });
}

const COIL = "M20-22C34-14 30 0 14 0-4 0-22-6-27 8-30 22-10 30 6 24 18 19 26 26 34 32";
export function dragon(c: Ctx) {
  c.save();
  c.lineCap = "round";
  const body = new Path2D(COIL), line = (color: string | CanvasGradient, width: number, dash: number[] = [], shift = 0) => { c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash); c.lineDashOffset = shift; c.stroke(body); };
  c.lineCap = "butt";
  line("#e9a42a", 16.5, [1.6, 2.6]);
  c.lineCap = "round";
  line(INK, 13); line(across(c, -28, -20, 30, 30, "#b6f2a2", "#2f9a62", "#0d5038"), 11.4);
  c.lineCap = "butt";
  line("#0a3b2977", 11, [0.6, 2.4]); line("#f3e3a0", 4); line("#a9802c", 4, [0.5, 2]);
  c.restore();
  for (const [x, y, turn] of [[-20, 1, 200], [20, 3, 130], [-6, 26, 100]]) shape(c, "M0 0C5 1 8 4 8 9M8 9 4 12M8 9 8.6 13.4M8 9 12.4 11.4", { x, y, turn, line: INK, width: 3.4 });
  for (const [x, y, turn] of [[-20, 1, 200], [20, 3, 130], [-6, 26, 100]]) shape(c, "M0 0C5 1 8 4 8 9M8 9 4 12M8 9 8.6 13.4M8 9 12.4 11.4", { x, y, turn, line: "#5cc184", width: 1.8 });
  c.save();
  c.translate(9, -25);
  c.scale(1.18, 1.18);
  shape(c, "M6-9C12-14 18-14 23-19 22-13 20-10 17-8 21-8 26-10 30-9 26-5 22-3 19-2 24 0 27 3 29 7 24 5 21 5 18 5 20 9 20 13 22 17 17 14 14 12 10 13Z", { fill: across(c, 8, -8, 22, 16, "#ffd86a", "#e2622a", "#a51f16"), line: INK, width: 0.8 });
  for (const dy of [0, 3]) shape(c, "M4-6C8-14 14-18 20-17M9-12C10-16 9-19 7-21", { line: dy ? "#f3d98a" : INK, width: dy ? 1.5 : 2.9 });
  shape(c, "M10-6C2-10-6-8-9-4-14-5-21-3-22 1-20 4-14 3.6-11 4-15 7-19 8-19 10-14 13-4 13 2 10 9 9 13 2 10-6Z", { fill: across(c, 0, -9, 0, 12, "#bdf5a6", "#3aa669", "#0f5a3b"), line: INK, width: 0.9 });
  shape(c, "M-20 3C-15 5-9 4-6 6-10 8-16 8.4-18.6 9.6Z", { fill: "#a81d1c", line: INK, width: 0.6 });
  shape(c, "M-19 2.6-18 5.8-16.4 3.4-15 5.8-13.4 4-12 5.8-10.6 4.4M-16 8.8-15 6.8-13.4 8.4", { fill: "#fff", line: INK, width: 0.4 });
  shape(c, "M-7-3.4C-4-6.4 .6-5.4 2.4-1.6-1 .2-5-.6-7-3.4Z", { fill: "#ffe35c", line: INK, width: 0.8 }); disc(c, -2.6, -3, 0.9, INK, undefined, 1, 1.7); shape(c, "M-9-4.6C-5-7.6 1-7 4.4-1.6 5-6 1-10-3-9.4-6-9-8-7-9-4.6Z", { fill: "#0f5a3b", line: INK, width: 0.7 });
  disc(c, -18.6, -1.6, 1, INK);
  shape(c, "M-20 0C-28-2-30 6-26 10M-17 1C-24 2-25 10-20 14", { line: "#f0b83a", width: 1 });
  shape(c, "M-4 11C-5 16-9 17-8 21M0 11C0 16-3 18-1 22M4 9.6C6 14 3 17 6 20", { line: "#e2622a", width: 1.5 });
  c.restore();
  disc(c, -21, -22, 5, glowing(c, -21, -22, 12, "#ffffff", "#ffd45e", "#e2622a"), INK, 0.7);
  for (const turn of [0, 70, 140, 220, 290]) shape(c, "M0-6C2-8 0-10 2-12.6-2-11-2.6-8 0-6Z", { x: -21, y: -22, turn, fill: "#ff9a3a", line: "#9a2410", width: 0.4 });
}
export function phoenix(c: Ctx) {
  // Long feathers with an eye at their end
  for (const [i, turn] of [-46, -27, -9, 9, 27, 46].entries()) {
    shape(c, "M0 4C-4 14-3 24 0 34 3 24 4 14 0 4Z", { turn, fill: across(c, 0, 4, 0, 34, "#ffd45e", i % 2 ? "#e2482a" : "#d98a1e", i % 2 ? "#8a1420" : "#1d7a7a"), line: INK, width: 0.7 });
    c.save(); c.rotate(turn * Math.PI / 180); disc(c, 0, 26, 2.5, "#1c6fa0", INK, 0.5, 3.4); disc(c, 0, 26, 1.1, "#ffe48a", undefined, 1, 1.6); c.restore();
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) shape(c, `M3-4C${13 + i} ${-15 + i * 2} ${24 - i * 0.6} ${-27 + i * 4.4} ${34 - i * 1.5} ${-28 + i * 5} ${27 - i} ${-15 + i * 3.8} ${15} ${-1 + i} 3 3Z`, { flip: side < 0, fill: across(c, 3, 0, 32, -26 + i * 5, "#ffb53a", i % 2 ? "#e2482a" : "#c12a26", i % 2 ? "#8a1420" : "#5a1030"), line: INK, width: 0.6 });
    for (let i = 0; i < 4; i++) shape(c, `M3-5C${9 + i} ${-13 + i * 2} ${15} ${-18 + i * 4} ${20 - i} ${-18 + i * 4.6} ${15} ${-8 + i * 3} 9 0 3 1Z`, { flip: side < 0, fill: i % 2 ? "#ffd45e" : "#ff9a3a", line: INK, width: 0.5 });
  }
  shape(c, "M0-20C-7-18-8-2-5 6-2 11 2 11 5 6 8-2 7-18 0-20Z", { fill: across(c, 0, -20, 0, 10, "#ffe48a", "#f0762a", "#b3211c"), line: INK, width: 0.9 });
  for (let row = 0; row < 5; row++) for (let i = -1; i <= 1; i++) shape(c, "M-1.6 0C-1 1.8 1 1.8 1.6 0", { x: i * 3 + row % 2 * 1.4 - 0.6, y: -8 + row * 3, line: "#8a141099", width: 0.5 });
  shape(c, "M0-33C-6-33-7-25-4-20-3-16-3-14 0-12 4-15 4-18 4-21 6-26 5-33 0-33Z", { fill: across(c, 0, -33, 0, -12, "#ffd45e", "#ea5a26"), line: INK, width: 0.8 });
  for (const turn of [-34, -12, 12]) { c.save(); c.translate(0, -32); c.rotate(turn * Math.PI / 180); shape(c, "M0 0C-1.6-4-1-7 0-10 1-7 1.6-4 0 0Z", { fill: "#c12a26", line: INK, width: 0.5 }); disc(c, 0, -10, 1.4, "#ffe48a", INK, 0.4); c.restore(); }
  shape(c, "M-5-28C-9-28-11-26-12-23-9-24-7-24-4.6-24Z", { fill: "#f2c04a", line: INK, width: 0.6 }); disc(c, -2, -28, 1.3, "#fff", INK, 0.5); disc(c, -2.2, -28, 0.6, INK);
}
export function hound(c: Ctx) {
  shape(c, "M14 22C24 20 27 10 21 4 20 1 24-1 26 2", { line: INK, width: 5.4 }); shape(c, "M14 22C24 20 27 10 21 4 20 1 24-1 26 2", { line: "#c89a62", width: 3.4 });
  shape(c, "M-9 28C-10 16-9 6-5-2L6-6C14 0 19 12 18 28Z", { fill: across(c, -8, -4, 16, 28, "#f2d6a4", "#c08a4e", "#7a4a22"), line: INK, width: 1 });
  shape(c, "M8 28C6 20 8 14 14 13 20 14 21 22 19 28Z", { fill: across(c, 6, 14, 20, 28, "#e0b478", "#8a5628"), line: INK, width: 0.8 });
  shape(c, "M-8 8C-9 16-8 22-9 28H-3C-3 20-2 14 1 9ZM-1 10C-1 18 0 22-1 28H5C6 20 6 14 7 8Z", { fill: "#e9c48c", line: INK, width: 0.7 });
  shape(c, "M-11 28H-2.6M-1.6 28H6M9 28H20.6", { line: INK, width: 1.6 });
  shape(c, "M-6-1C-4 5 4 6 8 1L6-7H-4Z", { fill: "#f8e8c6", line: INK, width: 0.5 });
  shape(c, "M8-22C16-24 19-14 15-4 11-6 9-11 7-15Z", { fill: "#6b3c1c", line: INK, width: 0.9 });
  shape(c, "M-3-24C4-28 12-23 11-14 10-6 5-2-1-3-6-3-9-6-14-6-19-6-20-11-16-13-12-14-9-15-8-18-7-21-6-23-3-24Z", { fill: across(c, -10, -24, 8, -2, "#f6dcae", "#cf9a5a"), line: INK, width: 1 });
  shape(c, "M-7-20C-11-27-6-31-1-25Z", { fill: "#6b3c1c", line: INK, width: 0.8 });
  disc(c, -17.6, -12, 2.1, INK); disc(c, -18.2, -12.6, 0.6, "#fff"); disc(c, -5.4, -16.4, 1.4, INK); disc(c, -5.8, -16.8, 0.45, "#fff");
  shape(c, "M-17-8C-13-7-10-8-8-10", { line: INK, width: 0.9 }); shape(c, "M-13-7C-14-3-10-2-9.6-7Z", { fill: "#d9485a", line: INK, width: 0.5 });
  shape(c, "M-4.4-3.4C0 0 6-1 9.6-6L11.4-3C7 3 0 4-5 0Z", { fill: "#b3211c", line: INK, width: 0.8 }); disc(c, 1, 3.6, 2.4, gold(c, -1, 1, 3, 6), INK, 0.6);
}
export function sparrow(c: Ctx) {
  shape(c, "M-30 20C-14 14 4 20 30 12M-12 16.6C-14 8-20 6-22 1M10 17C16 24 22 24 26 28", { line: INK, width: 3.2 }); shape(c, "M-30 20C-14 14 4 20 30 12M-12 16.6C-14 8-20 6-22 1M10 17C16 24 22 24 26 28", { line: "#7c5230", width: 1.7 });
  for (const [x, y, s] of [[-22, 1, 1], [-24, 17, 1.1], [24, 13, 1], [26, 28, 0.9], [-16, 9, 0.7]]) { for (let i = 0; i < 5; i++) shape(c, "M0 0C-3-2-2.6-6 0-6.4 2.6-6 3-2 0 0Z", { x, y, size: s * 0.85, turn: i * 72, fill: "#ffd3de", line: "#a83a5c", width: 0.5 }); disc(c, x, y, 1.1 * s, "#f0c04a", "#8a4a10", 0.3); }
  shape(c, "M10 4C18 6 24 12 30 11 27 15 18 15 9 12Z", { fill: across(c, 8, 4, 30, 14, "#a9672e", "#4a2811"), line: INK, width: 0.8 });
  shape(c, "M-8-16C-16-14-17-2-11 7-6 14 7 15 13 8 16 0 9-7 5-11Z", { fill: across(c, -14, -10, 8, 14, "#fff6df", "#e6c896", "#b0793e"), line: INK, width: 1 });
  shape(c, "M-3-4C5-7 13 0 21 9 10 11 0 9-4 3Z", { fill: across(c, -4, -5, 18, 10, "#c98240", "#7a4319", "#3a1d0b"), line: INK, width: 0.9 });
  shape(c, "M0 0C7 0 12 4 17 8M-1 4C5 5 9 7 13 9", { line: "#f3dcae", width: 0.9 });
  shape(c, "M-1-12C-2-21-15-23-17-14-18-8-13-5-8-6-3-6-1-9-1-12Z", { fill: across(c, 0, -20, 0, -5, "#a35a26", "#f4e2be", "#f8ecd0"), line: INK, width: 0.9 });
  shape(c, "M-13-7C-12-3-8-3-6-6-9-8-11-8-13-7Z", { fill: "#2a170c" }); disc(c, -6.6, -11.4, 1.9, "#3a2114");
  shape(c, "M-16.6-14.6-23-11.4-16.8-10Z", { fill: "#4a4038", line: INK, width: 0.7 }); disc(c, -12, -14, 1.6, INK); disc(c, -12.5, -14.5, 0.5, "#fff");
  shape(c, "M-2 13V18M4 13.6V18", { line: "#a86a3a", width: 1.5 });
}
