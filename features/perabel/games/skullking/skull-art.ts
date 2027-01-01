import { EMBLEMS, type Emblem } from "@/features/perabel/games/skullking/skull-emblems";
import { figure, type Figure } from "@/features/perabel/games/skullking/skull-pictures";
import { across, corners, disc, glowing, gold, inside, pipPlaces, type Paint } from "@/features/perabel/games/table-game/card-art/ornament";
import { felt, icon, rounded, SERIF, write, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";

type Suit = { name: string; sign: Emblem; ink: string; light: string; stock: [light: string, dark: string]; line: string };
const IVORY: [string, string] = ["#fffdf7", "#f4ecd9"];
/** Three suits on ivory and the trump on black, so that it stands out in every trick. */
const SUITS: Suit[] = [
  { name: "앵무새", sign: "parrot", ink: "#0b5a3c", light: "#1d8a5c", stock: IVORY, line: "#0b5a3c" },
  { name: "보물 지도", sign: "map", ink: "#55217a", light: "#8a46b4", stock: IVORY, line: "#55217a" },
  { name: "보물 상자", sign: "chest", ink: "#a8480c", light: "#dd8420", stock: IVORY, line: "#a8480c" },
  { name: "해골", sign: "skull", ink: "#f3e6c2", light: "#fffaf0", stock: ["#2b2e37", "#101116"], line: "#d9b25c" },
];
type Special = { name: string; sign: Emblem; ink: string; count: number; figures?: Figure[]; scene?: { sign: Emblem; ground: [string, string]; paint: [string, string]; line: string } };
const SPECIALS: Special[] = [
  { name: "도망", sign: "flag", ink: "#1f5f8c", count: 5, scene: { sign: "ship", ground: ["#f2f9fc", "#b9dbea"], paint: ["#2f83b4", "#123f63"], line: "#2f7ba6" } },
  { name: "해적", sign: "hat", ink: "#a3161f", count: 5, figures: ["pirate0", "pirate1", "pirate2", "pirate3", "pirate4"] },
  { name: "티그리스", sign: "tiger", ink: "#b3480d", count: 1, figures: ["tigress"] },
  { name: "인어", sign: "mermaid", ink: "#0c7077", count: 2, figures: ["mermaid0", "mermaid1"] },
  { name: "스컬킹", sign: "crown", ink: "#7c0f17", count: 1, figures: ["king"] },
  { name: "보물", sign: "hoard", ink: "#8c5d0a", count: 2, scene: { sign: "hoard", ground: ["#7c1a22", "#35080f"], paint: ["#ffeaa6", "#d99a2c"], line: "#e9bf62" } },
  { name: "크라켄", sign: "octopus", ink: "#4d1f63", count: 1, scene: { sign: "octopus", ground: ["#4a2568", "#150a26"], paint: ["#e7b8ff", "#9a55c9"], line: "#b98ad8" } },
  { name: "흰 고래", sign: "tail", ink: "#2b5a72", count: 1, scene: { sign: "tail", ground: ["#1f6280", "#08202f"], paint: ["#ffffff", "#b5d8e6"], line: "#8cc3da" } },
];
function special(card: number): [Special, nth: number] {
  let nth = card - 56;
  for (const kind of SPECIALS) { if (nth < kind.count) return [kind, nth]; nth -= kind.count; }
  return [SPECIALS[0], 0];
}
export const skullName = (card: number) => card < 56 ? `${SUITS[Math.floor(card / 14)].name} ${card % 14 + 1}` : special(card)[0].name;

const outlines = new Map<Emblem, Path2D>();
/** One sign around a point, `size` wide. */
function emblem(c: Ctx, sign: Emblem, x: number, y: number, size: number, fill: Paint, { turned = false, line }: { turned?: boolean; line?: [Paint, width: number] } = {}) {
  let outline = outlines.get(sign);
  if (!outline) outlines.set(sign, outline = new Path2D(EMBLEMS[sign]));
  c.save();
  c.translate(x, y);
  if (turned) c.rotate(Math.PI);
  c.scale(size / 512, size / 512);
  c.translate(-256, -256);
  if (line) { c.lineJoin = "round"; c.strokeStyle = line[0]; c.lineWidth = line[1] * 512 / size; c.stroke(outline); }
  c.fillStyle = fill;
  c.fill(outline);
  c.restore();
}
/** Coated card stock with a fine linen weave, and the cut edge around it. */
function stock(c: Ctx, h: number, [light, dark]: [string, string], edge: string) {
  rounded(c, 0.5, 0.5, 99, h - 1, 6.4);
  c.fillStyle = across(c, 0, 0, 100, h, light, light, dark);
  c.fill();
  inside(c, () => rounded(c, 0.5, 0.5, 99, h - 1, 6.4), () => {
    c.lineWidth = 0.22;
    for (const [tone, shift] of [["#ffffff1f", 0], ["#00000009", 0.45]] as const) {
      c.strokeStyle = tone;
      c.beginPath();
      for (let at = shift; at < h; at += 0.95) { c.moveTo(0, at); c.lineTo(100, at); if (at < 100) { c.moveTo(at, 0); c.lineTo(at, h); } }
      c.stroke();
    }
  });
  rounded(c, 0.6, 0.6, 98.8, h - 1.2, 6.3);
  c.strokeStyle = edge; c.lineWidth = 0.8; c.stroke();
}
/** The turned lines of an engraver, as on banknotes: one wave that is led around again and again. */
function rosette(c: Ctx, x: number, y: number, r: number, color: Paint, { petals = 12, rings = 9, deep = 0.2, hole = 0.4, width = 0.3 } = {}) {
  c.strokeStyle = color;
  c.lineWidth = width;
  for (let ring = 0; ring < rings; ring++) {
    const base = r * (hole + (1 - deep - hole) * ring / (rings - 1));
    for (const side of [-1, 1]) {
      c.beginPath();
      for (let i = 0; i <= 240; i++) {
        const a = i * Math.PI / 120, out = base + r * deep * (0.5 + side * 0.5 * Math.cos(petals * a + ring * 0.35));
        c.lineTo(x + Math.cos(a) * out, y + Math.sin(a) * out);
      }
      c.stroke();
    }
  }
}
function index(c: Ctx, text: string, color: string, x: number, most: number) {
  c.save();
  c.font = `900 21px ${SERIF}`;
  const wide = c.measureText(text).width;
  c.translate(x, 14.6);
  c.scale(Math.min(1, most / wide), 1);
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}
/** Where the signs of 11 to 14 stand: three full columns, which no ordinary card has. */
function places(rank: number): [x: number, y: number][] {
  if (rank < 11) return pipPlaces(rank);
  const sides = rank === 14 ? 5 : 4, middle = rank - sides * 2, column = (x: number, count: number, from = 0): [number, number][] =>
    Array.from({ length: count }, (_, i) => [x, from + (1 - from * 2) * i / (count - 1)]);
  return [...column(0, sides), ...column(0.5, middle, middle < sides ? 1 / 6 : 0), ...column(1, sides)];
}

function numbered(c: Ctx, h: number, card: number) {
  const suit = SUITS[Math.floor(card / 14)], rank = card % 14 + 1, best = rank === 14, trump = suit === SUITS[3], middle = h / 2;
  const ink = across(c, 0, 0, 0, h, suit.light, suit.ink);
  stock(c, h, suit.stock, trump ? "#000000" : "#b9ab8c");
  if (best || trump) {
    rounded(c, 2.6, 2.6, 94.8, h - 5.2, 4.8);
    c.strokeStyle = gold(c, 0, 0, 100, h); c.lineWidth = best ? 1.7 : 0.8; c.stroke();
  }
  if (rank === 1 || best) {
    // One large sign, engraved like an ace; the highest card also gets gold.
    const r = best ? 33 : 27;
    if (best) disc(c, 50, middle, r * 0.99, glowing(c, 50, middle, r, trump ? "#4d4220" : "#fff3c6", trump ? "#1b1a1b" : "#fdf6e0"));
    rosette(c, 50, middle, r, best ? gold(c, 20, middle - r, 80, middle + r) : `${suit.line}88`, { petals: best ? 16 : 12, rings: best ? 10 : 7, width: best ? 0.42 : 0.3 });
    disc(c, 50, middle, r * 0.68, suit.stock[0], best ? gold(c, 25, middle - 20, 75, middle + 20) : suit.line, best ? 1.4 : 0.7);
    emblem(c, suit.sign, 50, middle, r * 1.02, ink);
    if (best) for (const side of [-1, 1]) {
      // What it brings is printed above and below the sign, for both sides of the table.
      c.save();
      c.translate(50, middle); if (side < 0) c.rotate(Math.PI);
      rounded(c, -12, 39, 24, 11, 5.5);
      c.fillStyle = gold(c, -12, 39, 12, 50); c.fill();
      c.strokeStyle = "#6a430e"; c.lineWidth = 0.5; c.stroke();
      write(c, trump ? "+20" : "+10", 0, 45, 8, { color: "#3c2306", font: SERIF, weight: 900 });
      c.restore();
    }
  } else {
    const size = rank > 10 ? 15.6 : 18.4, top = rank > 10 ? 20 : 23, from = 33, to = 67;
    for (const [x, y] of places(rank)) emblem(c, suit.sign, from + (to - from) * x, top + (h - top * 2) * y, size, ink, { turned: y > 0.5 });
  }
  corners(c, h, () => {
    const x = best ? 13 : 11.4;
    index(c, String(rank), suit.ink, x, best ? 15.6 : 16.5);
    emblem(c, suit.sign, x, 33.4, 12.6, suit.ink);
  });
}

const FRAME = { x: 18, y: 14, w: 64 };
/** The same picture upright and upside down with a band of waves between them, like the two halves of a court card. */
function halves(c: Ctx, h: number, { sign, ground, paint, line }: NonNullable<Special["scene"]>) {
  const { x, y, w } = FRAME, tall = h - y * 2, middle = h / 2;
  inside(c, () => rounded(c, x, y, w, tall, 2.8), () => {
    c.fillStyle = glowing(c, 50, middle, tall * 0.62, ground[0], ground[1]);
    c.fillRect(x, y, w, tall);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(x + w / 2, middle); if (side > 0) c.rotate(Math.PI);
      rosette(c, 0, -29, 27, `${line}99`, { petals: 14, rings: 8, hole: 0.3 });
      c.fillStyle = glowing(c, 0, -29, 21, `${ground[0]}f2`, `${ground[0]}00`);
      c.fillRect(-32, -56, 64, 54);
      emblem(c, sign, 0, -29.5, 40, across(c, 0, 0, 0, 512, ...paint), { line: [ground[1], 1.6] });
      c.restore();
    }
    c.lineWidth = 0.55;
    for (let row = -3; row <= 3; row++) {
      c.beginPath();
      for (let at = 0; at <= w; at += 1) c.lineTo(x + at, middle + row * 1.35 + Math.sin(at / w * Math.PI * 10 + row * 0.9) * 1.1);
      c.strokeStyle = row % 2 ? line : paint[0]; c.stroke();
    }
  });
  rounded(c, x, y, w, tall, 2.8);
  c.strokeStyle = gold(c, x, y, x + w, h - y); c.lineWidth = 1.3; c.stroke();
}
function character(c: Ctx, h: number, card: number, as?: string) {
  const [{ name, sign, ink, figures, scene }, nth] = special(card), painted = figures && figure(figures[nth]);
  stock(c, h, IVORY, "#b9ab8c");
  // The picture keeps a margin for hats and crowns that reach over the frame.
  if (painted) { const size = FRAME.w / 121.6; c.drawImage(painted, FRAME.x - 11 * size, h / 2 - 115.4 * size, 143 * size, 230.7 * size); }
  else halves(c, h, scene ?? { sign, ground: ["#fff8e6", "#e6d3a4"], paint: [ink, ink], line: ink });
  corners(c, h, () => {
    emblem(c, sign, 10.6, 12.6, 14.4, ink);
    // Down the edge, as jokers carry their name.
    const letters = [...name].filter((letter) => letter !== " "), step = letters.length > 3 ? 10.4 : 11.4;
    letters.forEach((letter, i) => write(c, letter, 10.6, 27.4 + i * step, 10.4, { color: ink, font: SERIF, weight: 900 }));
  });
  if (as) {
    const pirate = as === "pirate";
    rounded(c, 19.5, h / 2 - 9, 61, 18, 4);
    c.fillStyle = pirate ? across(c, 0, h / 2 - 9, 0, h / 2 + 9, "#b3202a", "#6f0f17") : across(c, 0, h / 2 - 9, 0, h / 2 + 9, "#2f83b4", "#123f63"); c.fill();
    c.strokeStyle = gold(c, 20, h / 2 - 9, 80, h / 2 + 9); c.lineWidth = 1.4; c.stroke();
    write(c, pirate ? "해적" : "도망", 50, h / 2 + 0.6, 12.6, { color: "#fff6dc", font: SERIF, weight: 900 });
  }
}
/** The same from both sides, as the back of a deck has to be. */
function back(c: Ctx, h: number) {
  const middle = h / 2, line = "#e8dcc0";
  stock(c, h, IVORY, "#b9ab8c");
  rounded(c, 5, 5, 90, h - 10, 3.6);
  c.fillStyle = glowing(c, 50, middle, h * 0.6, "#1f4f7c", "#0b2340"); c.fill();
  inside(c, () => rounded(c, 5, 5, 90, h - 10, 3.6), () => {
    for (const y of [0, h / 4, h * 0.75, h]) for (const x of [0, 50, 100]) rosette(c, x, y, 26, `${line}59`, { petals: 10, rings: 6, hole: 0.12, deep: 0.3 });
    for (const x of [20, 80]) rosette(c, x, middle, 24, `${line}59`, { petals: 8, rings: 5, hole: 0.15, deep: 0.3 });
    for (const x of [25, 75]) for (const y of [h / 8, h * 0.375, h * 0.625, h * 0.875]) { emblem(c, "skull", x, y, 8.4, `${line}cc`, { turned: y > middle }); }
  });
  for (const [inset, width] of [[7.6, 1.1], [9.8, 0.4]]) { rounded(c, inset, inset, 100 - inset * 2, h - inset * 2, 2.6); c.strokeStyle = line; c.lineWidth = width; c.stroke(); }
  disc(c, 50, middle, 27, glowing(c, 50, middle, 27, "#1d4a75", "#0b2340"), line, 1);
  rosette(c, 50, middle, 26, gold(c, 24, middle - 26, 76, middle + 26), { petals: 18, rings: 7, hole: 0.62, deep: 0.16, width: 0.45 });
  disc(c, 50, middle, 16.4, "#0b2340", gold(c, 34, middle - 16, 66, middle + 16), 1.2);
  emblem(c, "skull", 50, middle, 24, line);
}

export const skullArt: Art = {
  ground: (c, _, height) => {
    felt(c, "#2b4f69", "#132838", "#e2c07a40", height);
    icon(c, "anchor", 500, height / 2, 250, { stroke: "#ffffff12", width: 1.4 });
  },
  face(c, face, height) {
    if (face === "back") return back(c, height);
    const [id, as] = face.split("/"), card = Number(id);
    if (card < 56) numbered(c, height, card); else character(c, height, card, as);
  },
};
