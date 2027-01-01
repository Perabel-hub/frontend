import { EMBLEMS, type Emblem } from "@/features/perabel/games/skullking/skull-emblems";
import { figure, type Figure } from "@/features/perabel/games/skullking/skull-pictures";
import { across, corners, disc, glowing, gold, inside, type Paint } from "@/features/perabel/games/table-game/card-art/ornament";
import { felt, icon, rounded, SANS, write, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";

type Suit = { name: string; sign: Emblem; /** From light to dark. */ stock: [string, string]; ink: string; /** Around the large number. */ edge: string; table: [string, string] };
const IVORY: [string, string] = ["#fffdf7", "#f4ecd9"];
/** Three bright suits and the black trump. The whole card has the colour, so that it is known from across the table. */
const SUITS: Suit[] = [
  { name: "빨강", sign: "parrot", stock: ["#ee3a35", "#b80f18"], ink: "#ffffff", edge: "#6d0309", table: ["#a01e24", "#4f080d"] },
  { name: "파랑", sign: "map", stock: ["#2b7df0", "#0c46ab"], ink: "#ffffff", edge: "#04235f", table: ["#1c55a8", "#08234f"] },
  { name: "노랑", sign: "chest", stock: ["#ffdf3d", "#f5b400"], ink: "#1d1400", edge: "#fff6c4", table: ["#c08f12", "#6e4900"] },
  { name: "검정", sign: "skull", stock: ["#34373f", "#0c0d11"], ink: "#ffe9a8", edge: "#000000", table: ["#2d2f37", "#08090c"] },
];
type Special = { name: string; sign: Emblem; count: number; /** The colour of its name. */ tone: [string, string]; ink?: string; figures?: Figure[]; /** The sign on its own ground, for a card without a figure. */ scene?: { ground: [string, string]; paint: [string, string]; line: string } };
const SPECIALS: Special[] = [
  { name: "백기", sign: "flag", count: 5, tone: ["#ffffff", "#dbe4ea"], ink: "#16324a", scene: { ground: ["#9fd0e8", "#4f8fb4"], paint: ["#ffffff", "#e9f1f5"], line: "#16324a" } },
  { name: "해적", sign: "hat", count: 5, tone: ["#7a35b8", "#4a1580"], figures: ["pirate0", "pirate1", "pirate2", "pirate3", "pirate4"] },
  { name: "티그리스", sign: "tiger", count: 1, tone: ["#f07a1a", "#b84a00"], figures: ["tigress"] },
  { name: "인어", sign: "mermaid", count: 2, tone: ["#0fa39c", "#04686c"], figures: ["mermaid0", "mermaid1"] },
  { name: "스컬킹", sign: "crown", count: 1, tone: ["#5a0d14", "#220206"], ink: "#ffdf7e", figures: ["king"] },
  { name: "보물", sign: "hoard", count: 2, tone: ["#a8741c", "#6b430a"], scene: { ground: ["#7c1a22", "#35080f"], paint: ["#ffeaa6", "#eab040"], line: "#3a0a0c" } },
  { name: "크라켄", sign: "octopus", count: 1, tone: ["#2f8f4a", "#0f5527"], scene: { ground: ["#1d5a36", "#06200f"], paint: ["#d6ffc2", "#7fd486"], line: "#06200f" } },
  { name: "흰 고래", sign: "tail", count: 1, tone: ["#4d6a7c", "#253a48"], scene: { ground: ["#3d7f9c", "#0b2c3e"], paint: ["#ffffff", "#cfe6ef"], line: "#0b2c3e" } },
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
/** A number that can be read from afar: heavy, without serifs, and with an edge of another brightness. */
function digits(c: Ctx, text: string, x: number, y: number, size: number, most: number, ink: Paint, edge: string, line: number) {
  c.save();
  c.font = `900 ${size}px ${SANS}`;
  const wide = c.measureText(text).width;
  c.translate(x, y + size * 0.04);
  c.scale(Math.min(1, most / wide), 1);
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.strokeStyle = edge; c.lineWidth = line; c.strokeText(text, 0, 0);
  c.fillStyle = ink;
  c.fillText(text, 0, 0);
  c.restore();
}

function numbered(c: Ctx, h: number, card: number) {
  const { sign, stock: [light, dark], ink, edge } = SUITS[Math.floor(card / 14)], rank = card % 14 + 1, best = rank === 14, trump = card >= 42, middle = h / 2;
  // A light edge keeps it apart from a table of the same colour.
  stock(c, h, IVORY, "#00000066");
  rounded(c, 4, 4, 92, h - 8, 4.4);
  c.fillStyle = across(c, 0, 0, 100, h, light, light, dark); c.fill();
  if (best) disc(c, 50, middle, 47, glowing(c, 50, middle, 47, trump ? "#6a5620" : "#fff3b8", `${light}00`));
  emblem(c, sign, 50, middle, 82, trump ? "#ffffff14" : "#ffffff30");
  if (best || trump) {
    rounded(c, 5, 5, 90, h - 10, 3.8);
    c.strokeStyle = gold(c, 0, 0, 100, h); c.lineWidth = best ? 3 : 1.4; c.stroke();
  }
  digits(c, String(rank), 50, middle, 66, 62, ink, edge, 7);
  corners(c, h, () => {
    digits(c, String(rank), 19, 22, 31, 23, ink, edge, 4);
    if (!best) return emblem(c, sign, 19, 44, 14, ink);
    // What it brings, for both sides of the table.
    rounded(c, 40, 11.5, 34, 15, 7.5);
    c.fillStyle = gold(c, 40, 11, 74, 26); c.fill();
    c.strokeStyle = "#4a2c06"; c.lineWidth = 0.8; c.stroke();
    write(c, trump ? "+20" : "+10", 57, 19.7, 12, { color: "#2c1802", weight: 900 });
  });
}

/** One large picture, its name on a wide band below it, and the name again down the edge that is seen in a fan. */
function character(c: Ctx, h: number, card: number, as?: string) {
  const [{ name, sign, tone, ink = "#ffffff", figures, scene }, nth] = special(card), painted = figures && figure(figures[nth]);
  const x = 4, w = 92, band = h - 35, letters = [...name].filter((letter) => letter !== " ");
  stock(c, h, tone, "#00000066");
  inside(c, () => rounded(c, x, 4, w, h - 8, 4), () => {
    c.fillStyle = scene ? glowing(c, 54, 52, 78, ...scene.ground) : across(c, 0, 0, 0, h, ...IVORY);
    c.fillRect(x, 4, w, h);
    // The upper half of a court card, enlarged, so that its face is known on a small card too.
    if (painted) c.drawImage(painted, 50 - 62, 1, 143 * 0.92, 230.7 * 0.92);
    else if (scene) {
      rosette(c, 58, 54, 46, `${scene.paint[0]}38`, { petals: 14, rings: 8, hole: 0.3 });
      emblem(c, sign, 61, 56, 60, across(c, 0, 0, 0, 512, ...scene.paint), { line: [scene.line, 4] });
    } else emblem(c, sign, 59, 55, 66, tone[1]);
  });
  // The corner
  const deep = 27 + letters.length * 15;
  rounded(c, 1, 1, 25, deep, [6, 0, 8, 0]);
  c.fillStyle = across(c, 0, 0, 0, deep, ...tone); c.fill();
  c.strokeStyle = gold(c, 0, 0, 26, deep); c.lineWidth = 1; c.stroke();
  emblem(c, sign, 13.5, 13.5, 18, ink);
  letters.forEach((letter, i) => write(c, letter, 13.5, 33 + i * 15, 15.5, { color: ink, weight: 900 }));
  // The band
  rounded(c, 1, band, 98, h - band - 1, [0, 0, 6, 6]);
  c.fillStyle = as ? across(c, 0, band, 0, h, ...(as === "pirate" ? SPECIALS[1].tone : SPECIALS[0].tone)) : across(c, 0, band, 0, h, ...tone); c.fill();
  c.fillStyle = gold(c, 0, band, 100, band + 3); c.fillRect(1, band, 98, 1.8);
  // The Tigress says what she was played as.
  const said = as ? as === "pirate" ? "해적" : "백기" : name;
  write(c, said, 50, band + 18.5, 25, { color: as === "escape" ? SPECIALS[0].ink : as ? "#ffffff" : ink, weight: 900, max: 88 });
  rounded(c, 1.2, 1.2, 97.6, h - 2.4, 5.8);
  c.strokeStyle = gold(c, 0, 0, 100, h); c.lineWidth = 1.8; c.stroke();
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
  /** The table takes the colour of the suit that has to be followed. */
  ground: (c, name, height) => {
    const suit = SUITS[Number(name.split("-")[1])];
    if (!suit) {
      felt(c, "#2c6b53", "#123326", "#e2c07a40", height);
      return icon(c, "anchor", 500, height / 2, 250, { stroke: "#ffffff12", width: 1.4 });
    }
    felt(c, ...suit.table, "#ffffff66", height);
    emblem(c, suit.sign, 500, height / 2 + 37, 560, suit === SUITS[3] ? "#ffe9a818" : "#ffffff1c");
  },
  face(c, face, height) {
    if (face === "back") return back(c, height);
    const [id, as] = face.split("/"), card = Number(id);
    if (card < 56) numbered(c, height, card); else character(c, height, card, as);
  },
};
