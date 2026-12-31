import { curls, dragon, hound, jade, pagoda, peaks, phoenix, sparrow, star, sword } from "@/features/perabel/games/table-game/card-art/legends";
import { across, corners, disc, glowing, gold, inside, medallion, numeral, parchment, pipPlaces, rays, ribbon, shape, wovenBack } from "@/features/perabel/games/table-game/card-art/ornament";
import { at } from "@/features/perabel/games/table-game/card-art/seafarers";
import { felt, RANKS, rounded, SERIF, write, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";

export const ONE = 52;
export const SUITS = [
  { name: "옥", sign: "玉", color: "#17683f", light: "#dff0d2", sky: ["#e9f8d8", "#8ecb9a", "#2f7f57"], emblem: jade }, { name: "검", sign: "劍", color: "#23272e", light: "#e3e1da", sky: ["#e6e8ea", "#9aa3ad", "#414b57"], emblem: sword },
  { name: "탑", sign: "塔", color: "#1d4c93", light: "#dbe6f2", sky: ["#e5f1fb", "#8db4df", "#2d5c9f"], emblem: pagoda }, { name: "별", sign: "星", color: "#ad261d", light: "#f7dfcf", sky: ["#fff0d0", "#f0a070", "#a3332a"], emblem: star },
];
export const SPECIALS = [{ name: "참새", color: "#8a5a0c", sign: "1" }, { name: "개", color: "#34527c", sign: "狗" }, { name: "봉황", color: "#a8301c", sign: "鳳" }, { name: "용", color: "#145c40", sign: "龍" }];
export const rankOf = (card: number) => card % 13 + 2;
export const rankName = (rank: number) => RANKS[rank] ?? String(rank);
/** The four court cards carry the seal of their office. */
const OFFICES: Record<number, string> = { 11: "士", 12: "后", 13: "王", 14: "帝" };

/** A border of silk with stepped corners, as around a hanging scroll. */
function silk(c: Ctx, h: number, color: string, light: string, rich: boolean) {
  parchment(c, h, light, "#77501f");
  const step = 5, frame = (inset: number) => {
    const [l, r, t, b] = [inset, 100 - inset, inset, h - inset];
    c.beginPath();
    c.moveTo(l + step, t); c.lineTo(r - step, t); c.lineTo(r - step, t + step); c.lineTo(r, t + step); c.lineTo(r, b - step); c.lineTo(r - step, b - step); c.lineTo(r - step, b);
    c.lineTo(l + step, b); c.lineTo(l + step, b - step); c.lineTo(l, b - step); c.lineTo(l, t + step); c.lineTo(l + step, t + step);
    c.closePath();
  };
  frame(4); c.strokeStyle = rich ? gold(c, 0, 0, 100, h) : color; c.lineWidth = rich ? 2.4 : 1.5; c.stroke();
  frame(6.6); c.strokeStyle = rich ? color : `${color}88`; c.lineWidth = 0.7; c.stroke();
  // Meanders along the middle of each side
  c.strokeStyle = rich ? "#a5772a" : `${color}aa`; c.lineWidth = 0.75;
  for (const side of [0, 1]) {
    c.save();
    if (side) { c.translate(100, h); c.rotate(Math.PI); }
    c.beginPath();
    for (let i = 0; i < 5; i++) { const x = 33 + i * 7; c.moveTo(x, 11.4); c.lineTo(x, 8.4); c.lineTo(x + 5, 8.4); c.lineTo(x + 5, 11.4); c.lineTo(x + 2, 11.4); c.lineTo(x + 2, 9.8); c.lineTo(x + 3.6, 9.8); }
    c.stroke();
    c.restore();
  }
}
function numbered(c: Ctx, h: number, card: number) {
  const suit = SUITS[Math.floor(card / 13)], rank = rankOf(card), court = rank > 10, middle = h / 2;
  silk(c, h, suit.color, suit.light, court);
  if (court) {
    if (rank === 14) rays(c, 50, middle, 66, "#e5ad3c99", 32);
    medallion(c, 50, middle + 1, 29.5, 38, () => {
      c.fillStyle = across(c, 0, middle - 38, 0, middle + 40, ...suit.sky);
      c.fillRect(18, middle - 40, 66, 82);
      disc(c, 63, middle - 17, 11, glowing(c, 60, middle - 20, 14, "#fffdf0", "#ffe9a8"));
      peaks(c, h, [`${suit.color}66`, `${suit.color}99`, `${suit.color}dd`], 0.56);
      curls(c, [[30, middle + 25, 0.8], [70, middle + 29, 0.9, true]], "#fffdf2", suit.color);
      at(c, 50, middle - 2, 1.16, () => suit.emblem(c));
      curls(c, [[50, middle + 35, 1]], "#fffdf2", suit.color);
    }, { rim: 3 });
    rounded(c, 75, 21, 15, 15, 2);
    c.fillStyle = "#b3241b"; c.fill();
    write(c, OFFICES[rank], 82.5, 29, 12, { color: "#fff3dc", font: SERIF, weight: 900 });
  } else {
    inside(c, () => rounded(c, 8, 14, 84, h - 28, 3), () => {
      disc(c, 50, middle, 34, `${suit.color}12`);
      peaks(c, h, [`${suit.color}2e`, `${suit.color}3a`], 0.6);
      curls(c, [[28, h * 0.32, 0.7], [76, h * 0.44, 0.6, true]], "#ffffff55", `${suit.color}33`);
    });
    const size = rank > 8 ? 0.36 : rank > 5 ? 0.41 : rank > 3 ? 0.46 : 0.62, places = pipPlaces(rank), wide = rank > 3 ? 29 : 0;
    for (const [x, y] of places) at(c, 51.5 + (x - 0.5) * wide - (y > 0.5 ? 3 : y < 0.5 ? 0 : 1.5), h * 0.215 + y * h * 0.57, size, () => suit.emblem(c), y > 0.5 ? 180 : 0);
  }
  corners(c, h, () => {
    numeral(c, rankName(rank), rank === 10 ? 18 : 16.6, 22, 25, suit.color, { edge: suit.light, max: 23 });
    write(c, suit.sign, 16.6, 41, 13.5, { color: suit.color, font: SERIF, weight: 900 });
  });
}
function legend(c: Ctx, h: number, at0: number) {
  const { name, color, sign } = SPECIALS[at0], middle = h * 0.46;
  parchment(c, h, "#ead6a6", "#5e3c12");
  rounded(c, 3.6, 3.6, 92.8, h - 7.2, 5); c.fillStyle = gold(c, 0, 0, 100, h); c.fill();
  const picture = () => rounded(c, 7, 7, 86, h - 14, 3.4);
  inside(c, picture, () => {
    if (at0 === 0) {
      c.fillStyle = across(c, 0, 0, 0, h, "#bfe3ea", "#f6f3d8", "#f2c98a"); c.fillRect(0, 0, 100, h);
      disc(c, 70, 36, 15, glowing(c, 70, 36, 15, "#fffdf0", "#ffd884"));
      peaks(c, h, ["#7fb0a066", "#4f8f7a99"], 0.62);
      at(c, 49, middle + 3, 1.4, () => sparrow(c));
    } else if (at0 === 1) {
      c.fillStyle = across(c, 0, 0, 0, h, "#101d3d", "#38578f", "#a9bfd9"); c.fillRect(0, 0, 100, h);
      disc(c, 60, 44, 26, glowing(c, 54, 38, 30, "#fffdf0", "#f4dfa0"));
      peaks(c, h, ["#22406f99", "#16294dcc"], 0.62);
      at(c, 47, middle + 6, 1.36, () => hound(c));
    } else if (at0 === 2) {
      c.fillStyle = glowing(c, 50, middle, h * 0.7, "#fff0a8", "#f28a35", "#a11f22", "#3a0a20"); c.fillRect(0, 0, 100, h);
      rays(c, 50, middle - 6, 90, "#fff3b88c", 26);
      at(c, 50, middle + 1, 1.28, () => phoenix(c));
    } else {
      c.fillStyle = glowing(c, 46, middle, h * 0.72, "#d9ffd8", "#3f9f86", "#0f4a55", "#07202c"); c.fillRect(0, 0, 100, h);
      rays(c, 46, middle, 90, "#e9ffd05c", 24);
      curls(c, [[20, 34, 1.1], [82, 60, 1, true], [18, 92, 1]], "#e9fff2aa", "#0d4a4a");
      at(c, 47, middle + 5, 1.2, () => dragon(c));
    }
    const near = ["#fff8e2", "#dfe9f6", "#ffe2a8", "#e2fff0"][at0];
    curls(c, [[16, h - 31, 1.1], [84, h - 32, 1.2, true], [50, h - 27, 1.3]], near, color);
    c.fillStyle = across(c, 0, h * 0.72, 0, h, "#0000", "#0a050290"); c.fillRect(0, h * 0.72, 100, h);
  });
  picture(); c.strokeStyle = "#4a2d0c"; c.lineWidth = 1; c.stroke();
  rounded(c, 9.4, 9.4, 81.2, h - 18.8, 2.4); c.strokeStyle = "#ffe9ae99"; c.lineWidth = 0.7; c.stroke();
  // A seal in the corner names the card even when others cover it.
  shape(c, "M0 0H19V23C19 26 14 25 9.5 29 5 25 0 26 0 23Z", { x: 8, y: 7, fill: across(c, 0, 0, 0, 28, "#d23a2a", "#8a1712"), line: "#ffe2a0", width: 1 });
  numeral(c, sign, 17.5, 20, sign === "1" ? 20 : 16, "#fff6dc", { edge: "#7a120c" });
  ribbon(c, h - 27, name, color, { wide: 62, tall: 15, size: 12 });
}

export const tichuArt: Art = {
  ground: (c, _, height) => {
    felt(c, "#7c3430", "#3a1312", "#e9c27a4d", height);
    write(c, "龍", 380, height / 2, 190, { color: "#ffe6b012", font: SERIF });
    write(c, "鳳", 620, height / 2, 190, { color: "#ffe6b012", font: SERIF });
  },
  face(c, face, height) {
    if (face === "back") return wovenBack(c, height, { color: "#a1362c", dark: "#431110", line: "#e8c178", sign: () => at(c, 50, height / 2 + 1, 0.54, () => dragon(c)) });
    const card = Number(face);
    if (card < ONE) numbered(c, height, card); else legend(c, height, card - ONE);
  },
};
