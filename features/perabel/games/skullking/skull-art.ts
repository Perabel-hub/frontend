import { across, corners, disc, filigree, glowing, gold, hatch, medallion, numeral, parchment, rays, ribbon, rope, sea, shape, wovenBack } from "@/features/perabel/games/table-game/card-art/ornament";
import { at, chest, clouds, coins, crossedBones, cutlass, jollyRoger, krakenArms, mermaid, parrot, rowingBoat, sailor, seascape, ship, skullHead, tigerHead, treasureMap, whale, type Crew } from "@/features/perabel/games/table-game/card-art/seafarers";
import { felt, icon, rounded, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";

type Suit = { name: string; color: string; paper: string; sky: string[]; emblem: (c: Ctx) => void };
const SUITS: Suit[] = [
  { name: "앵무새", color: "#1f6b41", paper: "#eff0cd", sky: ["#d9f3c6", "#6fb77c", "#1d5c3a"], emblem: (c) => parrot(c) },
  { name: "보물 지도", color: "#63307f", paper: "#efe0ec", sky: ["#f0daf6", "#a273bd", "#46215f"], emblem: treasureMap },
  { name: "보물 상자", color: "#96600a", paper: "#f9e9bd", sky: ["#fff3c2", "#e3b045", "#81500c"], emblem: (c) => chest(c) },
  { name: "해골", color: "#1b1e24", paper: "#d6d4cd", sky: ["#8d97a5", "#454d5a", "#14171d"], emblem: jollyRoger },
];
type Special = { name: string; color: string; count: number; badge: (c: Ctx) => void; scene: (c: Ctx, h: number, nth: number) => void };
const CREW: Crew[] = [
  { coat: "#8d2320", skin: "#e8b88c", hair: "#2c1a10", plume: "#d8412f", patch: true, beard: true },
  { coat: "#23508a", skin: "#c98d5f", hair: "#17100c", plume: "#f0c64e", beard: true, hat: false },
  { coat: "#6a2a72", skin: "#f3cba6", hair: "#a83a1c", plume: "#e9a0c8", lady: true },
  { coat: "#1f6650", skin: "#9c6841", hair: "#110c09", plume: "#5fd0a4", patch: true },
  { coat: "#7a4b16", skin: "#efc7a0", hair: "#e9e2d2", plume: "#ffffff", beard: true },
];
const dusk = (c: Ctx, h: number) => seascape(c, h, ["#2b1840", "#a03a3a", "#f3a14e", "#ffdf94"], ["#7c3440", "#4d2136", "#241226"], { moon: [50, h * 0.5, 17, "#ffd27a"], level: 0.64 });
const SPECIALS: Special[] = [
  { name: "도망", color: "#3f6d8d", count: 5, badge: (c) => icon(c, "flag", 0, 0, 14, { stroke: "#25506f", fill: "#fff", width: 2 }), scene(c, h, nth) {
    seascape(c, h, ["#6fa9cb", "#bfe0e6", "#fff0cf"], ["#5fa3b8", "#3a7f9b", "#215d7b", "#123f5c"], { moon: [24 + nth * 13, h * 0.32, 8, "#fff0b8"], level: 0.62 });
    clouds(c, [[24, h * 0.3, 0.9], [76, h * 0.24, 1.1], [58, h * 0.42, 0.6]], "#ffffffb0");
    at(c, 50, h * 0.6, 1.18, () => rowingBoat(c), nth % 2 ? 4 : -4);
    sea(c, h * 0.73, h, ["#2f7894d9", "#174b69"]);
  } },
  { name: "해적", color: "#8e211d", count: 5, badge: (c) => { for (const side of [-1, 1]) at(c, side * 1.4, 1, 0.3, () => cutlass(c), side * 42); }, scene(c, h, nth) {
    dusk(c, h);
    at(c, 19 + nth * 3, h * 0.57, 0.52, () => ship(c));
    rays(c, 50, h * 0.42, 70, "#ffe2a05c", 18);
    for (const side of [-1, 1]) at(c, 50 + side * 25, h * 0.63, 1.05, () => cutlass(c), side * 28);
    at(c, 50, h * 0.55, 1.42, () => sailor(c, CREW[nth % CREW.length]));
  } },
  { name: "티그리스", color: "#b3500f", count: 1, badge: (c) => at(c, 0, 0, 0.32, () => tigerHead(c)), scene(c, h) {
    dusk(c, h);
    rays(c, 50, h * 0.48, 76, "#fff0b066", 20);
    for (const side of [-1, 1]) at(c, 50 + side * 22, h * 0.68, 1.1, () => cutlass(c), side * 36);
    at(c, 50, h * 0.5, 1.5, () => tigerHead(c));
  } },
  { name: "인어", color: "#14757c", count: 2, badge: (c) => shape(c, "M0 6C-1.4 1-6 0-7-6-3.6-6-1-4 0-1 1-4 3.6-6 7-6 6 0 1.4 1 0 6Z", { fill: "#1c9c98", line: "#0b3d4a", width: 0.8 }), scene(c, h, nth) {
    seascape(c, h, nth ? ["#3a1c5a", "#8e4a94", "#f2a5a8"] : ["#0b2447", "#1f6a8a", "#86dcd0"], ["#2a8a96", "#176476", "#0b3f55"], { moon: [62, h * 0.34, 20, nth ? "#ffd9d2" : "#eafff2"], stars: 40, level: 0.66 });
    at(c, 47, h * 0.51, 1.5, () => nth ? mermaid(c, "#e2b23f", ["#ffc7ec", "#b04a9a", "#4b1a5e"]) : mermaid(c));
    sea(c, h * 0.77, h, ["#1d7a89e0", "#0a3a50"]);
  } },
  { name: "스컬킹", color: "#5c0f14", count: 1, badge: (c) => shape(c, "M-7 5-8-5-4-1 0-7 4-1 8-5 7 5Z", { fill: gold(c, -8, -7, 8, 5), line: "#3c2408", width: 0.8 }), scene(c, h) {
    c.fillStyle = glowing(c, 50, h * 0.45, h * 0.62, "#ff9a3c", "#b3211c", "#3b0a18", "#0d0408");
    c.fillRect(0, 0, 100, h);
    rays(c, 50, h * 0.45, 90, "#ffd06a8c", 24, 0.4);
    at(c, 50, h * 0.6, 1.5, () => crossedBones(c, 25));
    shape(c, "M-34 44C-34 22-22 12-12 10H12C22 12 34 22 34 44Z", { fill: across(c, 0, 10, 0, 44, "#a5191e", "#3f0509"), line: "#1c0a06", width: 1.2, x: 50, y: h * 0.55 });
    for (const side of [-1, 1]) shape(c, "M10 10C22 11 32 20 34 34 25 28 17 24 6 25Z", { fill: "#f6efe0", line: "#1c0a06", width: 0.8, x: 50, y: h * 0.55, flip: side < 0 });
    for (const [x, y] of [[-24, 20], [-18, 21], [-28, 26], [24, 20], [18, 21], [28, 26]]) shape(c, "M0-1.8 1 0 0 2-1 0Z", { fill: "#1c0a06", x: 50 + x, y: h * 0.55 + y });
    at(c, 50, h * 0.49, 1.42, () => skullHead(c, { eyes: "#ff3b1f", bone: ["#fffdf0", "#f0dba2", "#9a6c2c"] }));
    at(c, 50, h * 0.49 - 20, 1.5, () => {
      shape(c, "M-15 0-19-17-10-9-6-22 0-11 6-22 10-9 19-17 15 0C6-3.4-6-3.4-15 0Z", { fill: gold(c, -18, -22, 18, 0), line: "#2c1705", width: 0.9 });
      shape(c, "M-15 0C-6-3.4 6-3.4 15 0V3.6C6 .4-6 .4-15 3.6Z", { fill: gold(c, -15, -2, 15, 4), line: "#2c1705", width: 0.8 });
      for (const [x, y, tone] of [[-9, -5.6, "#1c6fd0"], [0, -7, "#d21d38"], [9, -5.6, "#1c6fd0"]] as const) shape(c, "M0-2.6 2 0 0 2.6-2 0Z", { fill: tone, line: "#2c1705", width: 0.4, x, y });
      for (const [x, y] of [[-19, -18], [-6, -23], [6, -23], [19, -18]]) disc(c, x, y, 1.7, "#fff7dc", "#2c1705", 0.4);
    });
  } },
  { name: "보물", color: "#8c5d0a", count: 2, badge: (c) => coins(c, [[-2.4, 2, 4.4], [2.8, 0, 4.4], [0, -3, 4.4]]), scene(c, h, nth) {
    c.fillStyle = glowing(c, 50, h * 0.42, h * 0.66, "#ffeeb0", nth ? "#3d8d86" : "#c98528", nth ? "#0c3338" : "#4a250b", "#170b04");
    c.fillRect(0, 0, 100, h);
    rays(c, 50, h * 0.44, 86, "#fff2b88c", 20);
    coins(c, Array.from({ length: 34 }, (_, i): [number, number, number] => [8 + i * 37 % 86, h * 0.72 + i * 23 % 24, 4.4]).sort((a, b) => a[1] - b[1]));
    at(c, 50, h * 0.56, 1.5, () => chest(c, { full: true }));
    coins(c, [[17, h * 0.79, 5], [83, h * 0.8, 5], [30, h * 0.82, 4.6], [70, h * 0.83, 4.6]]);
  } },
  { name: "크라켄", color: "#54215a", count: 1, badge: (c) => shape(c, "M-5 6C-7 0-4-7 2-6 6-5 6 0 2 0 0 0-.6-2 1-2.6", { line: "#6b2f6f", width: 3 }), scene(c, h) {
    seascape(c, h, ["#10142e", "#34306a", "#7a5a9a"], ["#3b3a72", "#262553", "#131333"], { moon: [74, h * 0.22, 8, "#e9e2ff"], stars: 50, level: 0.5 });
    at(c, 50, h * 0.35, 0.86, () => ship(c), -13);
    at(c, 50, h * 0.56, 1.36, () => krakenArms(c));
    sea(c, h * 0.79, h, ["#2a2960e0", "#0d0e28"], "#cfc6ff77");
  } },
  { name: "흰 고래", color: "#486777", count: 1, badge: (c) => at(c, -1, 0, 0.26, () => whale(c)), scene(c, h) {
    seascape(c, h, ["#1a3d58", "#5f95ad", "#d8eef0"], ["#4f8ba3", "#2f6884", "#1a4a66"], { moon: [26, h * 0.24, 8, "#ffffff"], level: 0.6 });
    clouds(c, [[74, h * 0.24, 1], [44, h * 0.32, 0.6]], "#ffffff70");
    at(c, 47, h * 0.52, 1.3, () => whale(c), -16);
    for (let i = 0; i < 26; i++) disc(c, 14 + i * 41 % 74, h * (0.6 + i * 17 % 13 / 100), 0.5 + i % 4 * 0.4, "#ffffffcc");
    sea(c, h * 0.7, h, ["#3a7d98e6", "#225a77", "#123d57"], "#ffffffaa");
  } },
];
function special(card: number): [Special, nth: number] {
  let nth = card - 56;
  for (const kind of SPECIALS) { if (nth < kind.count) return [kind, nth]; nth -= kind.count; }
  return [SPECIALS[0], 0];
}
export const skullName = (card: number) => card < 56 ? `${SUITS[Math.floor(card / 14)].name} ${card % 14 + 1}` : special(card)[0].name;

function numbered(c: Ctx, h: number, card: number) {
  const suit = SUITS[Math.floor(card / 14)], rank = card % 14 + 1, best = rank === 14, middle = h / 2;
  parchment(c, h, suit.paper, best ? "#7d5210" : "#8a6330");
  rounded(c, 4.5, 4.5, 91, h - 9, 4.6);
  c.strokeStyle = best ? gold(c, 0, 0, 100, h) : suit.color;
  c.lineWidth = best ? 2.6 : 1.3;
  c.stroke();
  filigree(c, h, best ? gold(c, 0, 0, 100, h) : `${suit.color}bb`, { inset: 7.4, size: 0.8, width: 0.95 });
  if (best) rays(c, 50, middle, 62, "#e5ad3c88", 28);
  medallion(c, 50, middle, 27.5, 36, () => {
    c.fillStyle = glowing(c, 50, middle - 10, 50, ...suit.sky);
    c.fillRect(18, middle - 40, 64, 80);
    hatch(c, "#00000024", 2.4, -32, 0.5);
    sea(c, middle + 21, middle + 38, [`${suit.color}aa`, suit.color], "#ffffff55");
    at(c, 50, middle - 1, 1.08, () => suit.emblem(c));
  }, { rim: 3.2, cord: !best });
  // Small studs count the number around the picture.
  for (let i = 0; i < rank; i++) {
    const a = -Math.PI / 2 + (i - (rank - 1) / 2) * 0.235;
    disc(c, 50 + Math.cos(a) * 30.7 * 1.17, middle + Math.sin(a) * 39.2 * 1.13, 1.45, best ? "#fff2bd" : suit.color, "#fff6de", 0.5);
  }
  corners(c, h, () => {
    numeral(c, String(rank), rank > 9 ? 18.6 : 16.4, 20, 27, suit.color, { max: 27 });
    disc(c, 16.4, 41, 7.2, "#fff8e4", suit.color, 1);
    at(c, 16.4, 41, 0.2, () => suit.emblem(c));
  });
  if (best) ribbon(c, h - 20, suit === SUITS[3] ? "+20" : "+10", suit.color, { wide: 34, tall: 11, size: 9 });
}
function character(c: Ctx, h: number, card: number, as?: string) {
  const [kind, nth] = special(card);
  parchment(c, h, "#e9d3a0", "#5e3c12");
  rounded(c, 3.6, 3.6, 92.8, h - 7.2, 5);
  c.fillStyle = gold(c, 0, 0, 100, h); c.fill();
  rounded(c, 7.4, 7.4, 85.2, h - 14.8, 3.4);
  c.save();
  c.clip();
  kind.scene(c, h, nth);
  hatch(c, "#1a0c0414", 2, -38, 0.5);
  c.fillStyle = across(c, 0, h * 0.62, 0, h, "#0a050200", "#0a0502b3");
  c.fillRect(0, h * 0.62, 100, h);
  c.fillStyle = glowing(c, 50, h * 0.46, h * 0.72, "#0000", "#0000", "#0a050299");
  c.fillRect(0, 0, 100, h);
  c.restore();
  rounded(c, 7.4, 7.4, 85.2, h - 14.8, 3.4);
  rope(c, 2.6);
  rounded(c, 3.6, 3.6, 92.8, h - 7.2, 5);
  c.strokeStyle = "#4a2d0c"; c.lineWidth = 0.7; c.stroke();
  disc(c, 18.5, 18.5, 11.4, gold(c, 7, 7, 30, 30), "#3c2408", 0.8);
  disc(c, 18.5, 18.5, 9, glowing(c, 16, 15, 14, "#fffbea", "#efd9a4"), "#6d4a18", 0.7);
  at(c, 18.5, 18.5, 1, () => kind.badge(c));
  ribbon(c, h - 27, as ? as === "pirate" ? "티그리스 · 해적" : "티그리스 · 도망" : kind.name, kind.color, { wide: 78, tall: 15, size: 11.4 });
}

export const skullArt: Art = {
  ground: (c, _, height) => {
    felt(c, "#2b4f69", "#132838", "#e2c07a40", height);
    icon(c, "anchor", 500, height / 2, 250, { stroke: "#ffffff12", width: 1.4 });
  },
  face(c, face, height) {
    if (face === "back") return wovenBack(c, height, { color: "#27506e", dark: "#0c1e2e", line: "#d9b466", sign: () => at(c, 50, height / 2 - 1, 0.86, () => { at(c, 0, 5, 0.86, () => crossedBones(c, 21)); skullHead(c); }) });
    const [id, as] = face.split("/"), card = Number(id);
    if (card < 56) numbered(c, height, card); else character(c, height, card, as);
  },
};
