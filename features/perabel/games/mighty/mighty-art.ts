import { across, corners, disc, filigree, glowing, gold, hatch, inside, medallion, numeral, parchment, pipPlaces, rays, ribbon, rope, sea, shape, wovenBack } from "@/features/perabel/games/table-game/card-art/ornament";
import { at, crossedBones, cutlass, sailor, seascape, ship, skullHead, type Crew } from "@/features/perabel/games/table-game/card-art/seafarers";
import { felt, icon, RANKS, rounded, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";
import type { Icon } from "@/features/perabel/games/table-game/icons";

export const JOKER = 52;
const BLACK = "#1b1f26", RED = "#a81f1c";
export const SUITS: { name: string; sign: string; color: string; icon: Icon; path: string; crew: Crew[]; sky: string[] }[] = [
  { name: "스페이드", sign: "♠", color: BLACK, icon: "spade", path: "M0-20C4-13 19-5 19 5 19 13 10 16 3.4 10.6 3.6 15 5 18 8 20H-8C-5 18-3.6 15-3.4 10.6-10 16-19 13-19 5-19-5-4-13 0-20Z", sky: ["#5d6b80", "#2c3646", "#10151d"],
    crew: [{ coat: "#33405a", skin: "#d9a577", hair: "#1c120c", plume: "#4d6a9a", hat: false }, { coat: "#2a2f52", skin: "#f3cfae", hair: "#231610", plume: "#8aa0d0", lady: true, crown: true }, { coat: "#1d2a40", skin: "#e0b088", hair: "#d9d2c2", plume: "#fff", beard: true, crown: true }] },
  { name: "다이아몬드", sign: "♦", color: RED, icon: "diamond", path: "M0-21C4-13 10-6 16 0 10 6 4 13 0 21-4 13-10 6-16 0-10-6-4-13 0-21Z", sky: ["#ffd98a", "#d9782e", "#6d1f12"],
    crew: [{ coat: "#b5641a", skin: "#a8713f", hair: "#120c08", plume: "#e0a02c", hat: false, patch: true }, { coat: "#c27a1a", skin: "#e9b88e", hair: "#a83a1c", plume: "#ffd45e", lady: true, crown: true }, { coat: "#8f3d12", skin: "#c98d5f", hair: "#2a160c", plume: "#fff", beard: true, crown: true }] },
  { name: "하트", sign: "♥", color: RED, icon: "heart", path: "M0 20C-5 13-19 4-19-7-19-19-4-21 0-10 4-21 19-19 19-7 19 4 5 13 0 20Z", sky: ["#ffcfc0", "#cf4a48", "#5a0f1c"],
    crew: [{ coat: "#9c1f2a", skin: "#f0c8a2", hair: "#b9782c", plume: "#d8412f", hat: false }, { coat: "#a81d3c", skin: "#ffdcc0", hair: "#e2b23f", plume: "#ffb0c4", lady: true, crown: true }, { coat: "#7c1420", skin: "#e8b88c", hair: "#8a3a1a", plume: "#fff", beard: true, crown: true }] },
  { name: "클로버", sign: "♣", color: BLACK, icon: "club", path: "M0-20C8-20 11-11 6.6-5.4 12-8 20-4 20 4 20 13 9 16 3.2 9.4 3.4 14 5 18 8 20H-8C-5 18-3.4 14-3.2 9.4-9 16-20 13-20 4-20-4-12-8-6.6-5.4-11-11-8-20 0-20Z", sky: ["#a5d0b0", "#3d7a5c", "#10291f"],
    crew: [{ coat: "#2f6a4a", skin: "#8a5a36", hair: "#0f0a07", plume: "#5fae7c", hat: false }, { coat: "#1f5a48", skin: "#c98d5f", hair: "#17100c", plume: "#9fe0b8", lady: true, crown: true }, { coat: "#174534", skin: "#efc7a0", hair: "#5a3a20", plume: "#fff", beard: true, crown: true }] },
];
export const rankOf = (card: number) => card % 13 + 2, suitOf = (card: number) => Math.floor(card / 13);
/** The cards that count: ace, king, queen, jack and ten. */
export const isPoint = (card: number) => card !== JOKER && rankOf(card) >= 10;

/** The sign of a suit, cut and polished like a stone. */
function gem(c: Ctx, suit: number, x: number, y: number, size: number, turn = 0) {
  const { path, color } = SUITS[suit], red = color === RED;
  at(c, x, y, size, () => {
    shape(c, path, { fill: glowing(c, -5, -9, 34, red ? "#f0604a" : "#5a6473", color, red ? "#5e0a0c" : "#07090d"), line: "#f4dfa8", width: 2.2 });
    shape(c, path, { line: red ? "#5e0a0c" : "#07090d", width: 0.9 });
    inside(c, () => c.clip(new Path2D(path)), () => { shape(c, "M-20-4C-8-16 6-18 20-12V-24H-20Z", { fill: "#ffffff26" }); });
  }, turn);
}
function frame(c: Ctx, h: number, suit: number, rich: boolean) {
  const { color } = SUITS[suit];
  parchment(c, h, "#f4e6c4", rich ? "#7d5210" : "#8a6330");
  rounded(c, 4.8, 4.8, 90.4, h - 9.6, 4.6);
  if (rich) { c.strokeStyle = gold(c, 0, 0, 100, h); c.lineWidth = 2.6; c.stroke(); } else rope(c, 2);
  filigree(c, h, rich ? "#a5772a" : `${color}99`, { inset: 8, size: 0.74, width: 0.95 });
}
function numbered(c: Ctx, h: number, card: number) {
  const suit = suitOf(card), rank = rankOf(card), { color, sky } = SUITS[suit], middle = h / 2;
  frame(c, h, suit, rank >= 10);
  if (rank === 14) {
    rays(c, 50, middle, 64, "#d99a2c99", 32);
    medallion(c, 50, middle, 29, 37, () => {
      c.save();
      c.translate(0, middle - 60);
      seascape(c, 120, sky, [`${color}cc`, color, "#0a0705"], { moon: [50, 52, 21, "#ffedb8"], level: 0.68 });
      for (const x of [27, 73]) at(c, x, 78, 0.36, () => ship(c));
      c.restore();
    }, { rim: 3.2, cord: true });
    gem(c, suit, 50, middle - 3, 1.12);
  } else if (rank > 10) {
    // Two halves, so that the card can be read from both sides
    const crew = SUITS[suit].crew[rank - 11], left = 18, top = 15, wide = 64;
    corners(c, h, () => inside(c, () => { c.beginPath(); c.rect(left, top, wide, middle - top); }, () => {
      c.fillStyle = across(c, 0, top, 0, middle, ...sky.slice(0, 2)); c.fillRect(left, top, wide, middle);
      rays(c, 50, middle - 24, 60, "#fff0b855", 18);
      hatch(c, "#00000022", 2.2, -30, 0.5);
      if (rank === 11) at(c, 32, middle - 10, 1, () => cutlass(c), -24);
      if (rank === 13) for (const side of [-1, 1]) at(c, 50 + side * 21, middle - 10, 0.94, () => cutlass(c), side * 14);
      at(c, 50, middle - 17, rank === 11 ? 1.2 : 1.04, () => sailor(c, crew));
      sea(c, middle - 2.6, middle + 4, [color], "#ffe9ae");
    }));
    c.strokeStyle = gold(c, left, top, left + wide, h - top); c.lineWidth = 1.7; c.strokeRect(left, top, wide, h - top * 2);
    c.beginPath(); c.moveTo(left, middle); c.lineTo(left + wide, middle); rope(c, 2.4);
    corners(c, h, () => gem(c, suit, 73.5, 25, 0.28));
  } else {
    disc(c, 50, middle, 30, `${color}0d`); disc(c, 50, middle, 30, undefined, `${color}30`, 0.7); disc(c, 50, middle, 27.6, undefined, `${color}26`, 0.5);
    for (let i = 0; i < 16; i++) shape(c, i % 4 ? "M0-13 1.6-3 0 0-1.6-3Z" : "M0-26 3-5 0 0-3-5Z", { x: 50, y: middle, turn: i * 22.5, fill: `${color}14`, line: `${color}2c`, width: 0.4 });
    const size = rank > 8 ? 0.35 : rank > 3 ? 0.42 : 0.56;
    for (const [x, y] of pipPlaces(rank)) gem(c, suit, 50 + (rank > 3 ? (x - 0.5) * 34 : 0), h * 0.21 + y * h * 0.58, size, y > 0.5 ? 180 : 0);
  }
  const text = RANKS[rank] ?? String(rank);
  corners(c, h, () => {
    if (rank > 10 && rank < 14) { rounded(c, 7.4, 8.4, 19, 38, 3); c.fillStyle = "#f8ecd0"; c.fill(); c.strokeStyle = "#a5772a"; c.lineWidth = 0.8; c.stroke(); }
    numeral(c, text, 16.8, 21, 24, color, { max: 20 });
    gem(c, suit, 16.8, 38, 0.29);
  });
}
function joker(c: Ctx, h: number) {
  parchment(c, h, "#e9d3a0", "#5e3c12");
  rounded(c, 3.6, 3.6, 92.8, h - 7.2, 5); c.fillStyle = gold(c, 0, 0, 100, h); c.fill();
  const picture = () => rounded(c, 7.4, 7.4, 85.2, h - 14.8, 3.4), y = h * 0.5;
  inside(c, picture, () => {
    c.fillStyle = glowing(c, 50, y, h * 0.66, "#f2b0ff", "#8a3aa5", "#35114e", "#10051c"); c.fillRect(0, 0, 100, h);
    rays(c, 50, y - 4, 92, "#ffe6a080", 22, 0.5);
    [[20, 34, 0], [80, 36, 1], [19, 92, 2], [81, 92, 3]].forEach(([px, py, suit]) => gem(c, suit, px, py, 0.34, px < 50 ? -14 : 14));
    at(c, 50, y + 16, 1.4, () => crossedBones(c, 25));
    for (const side of [-1, 1]) {
      shape(c, "M0-9C4-30 20-34 29-22 33-16 32-9 30-6 26-14 20-15 15-7Z", { x: 50, y: y - 9, size: 1.18, flip: side < 0, fill: side < 0 ? across(c, 0, -30, 0, -6, "#ff6a55", "#8f1518") : across(c, 0, -30, 0, -6, "#58c6e0", "#155a86"), line: "#1c0a18", width: 1.1 });
      disc(c, 50 + side * 35.6, y - 14, 4, gold(c, 45, y - 18, 55, y - 10), "#3a2408", 0.8); disc(c, 50 + side * 35.6, y - 12.6, 0.9, "#3a2408");
      shape(c, "M0 14C8 13 18 17 24 27L16 25 13 33 6 26 0 31Z", { x: 50, y: y + 9, size: 1.1, flip: side < 0, fill: side < 0 ? "#2a8fb0" : "#c1302a", line: "#1c0a18", width: 1 });
    }
    at(c, 50, y + 3, 1.42, () => skullHead(c, { eyes: "#ffb52e" }));
    shape(c, "M-15 0C-14-22-6-36 0-40 6-36 14-22 15 0 6-5-6-5-15 0Z", { x: 50, y: y - 9, fill: across(c, 0, -40, 0, 0, "#ffe07a", "#d08a1a"), line: "#1c0a18", width: 1.2 });
    disc(c, 50, y - 50, 4.2, gold(c, 45, y - 54, 55, y - 46), "#3a2408", 0.8);
    shape(c, "M-19 0C-6-6 6-6 19 0L18 5C6-1-6-1-18 5Z", { x: 50, y: y - 10, fill: gold(c, -19, -5, 19, 5), line: "#1c0a18", width: 0.9 });
    hatch(c, "#1a0c0414", 2, -38, 0.5);
    c.fillStyle = across(c, 0, h * 0.7, 0, h, "#0000", "#0a0502a0"); c.fillRect(0, h * 0.7, 100, h);
  });
  picture(); rope(c, 2.6);
  ribbon(c, h - 27, "JOKER", "#6a2a86", { wide: 72, tall: 15, size: 12 });
  disc(c, 18.5, 18.5, 11, gold(c, 7, 7, 30, 30), "#3c2408", 0.8); disc(c, 18.5, 18.5, 8.8, "#fbf0d2", "#6d4a18", 0.7);
  icon(c, "star", 18.5, 18.3, 12.5, { fill: "#6a2a86" });
}

export const mightyArt: Art = {
  ground: (c, _, height) => {
    felt(c, "#2b5a5f", "#102a33", "#e2c07a40", height);
    icon(c, "compass", 500, height / 2, 270, { stroke: "#ffffff10", width: 1 });
    SUITS.forEach((suit, i) => icon(c, suit.icon, 350 + i * 100, height / 2, 62, { fill: "#ffffff0f" }));
  },
  face(c, face, height) {
    if (face === "back") return wovenBack(c, height, { color: "#7c2a24", dark: "#2b0c10", line: "#e0bd74", sign: () => at(c, 50, height / 2 + 1, 0.72, () => ship(c)) });
    const card = Number(face);
    if (card === JOKER) joker(c, height); else numbered(c, height, card);
  },
};
