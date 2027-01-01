import type { Locale } from "@/features/i18n/locale";
import { translate } from "@/features/i18n/messages";
import { EMBLEMS, type Emblem } from "@/features/perabel/games/skullking/skull-emblems";
import { picture, type Picture } from "@/features/perabel/games/skullking/skull-pictures";
import { skullPlate } from "@/features/perabel/games/skullking/skull-plates";
import { across, corners, disc, glowing, gold, inside, type Paint } from "@/features/perabel/games/table-game/card-art/ornament";
import { felt, rounded, SANS, write, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";

type Suit = { name: string; sign: Emblem; /** From light to dark, for a card without its picture. */ stock: [string, string]; ink: string; /** Around the large number. */ edge: string; table: [string, string] };
const NAVY: [string, string] = ["#16335c", "#050d1d"];
/** Three bright suits and the black trump. The whole card has the colour, so that it is known from across the table. */
const SUITS: Suit[] = [
  { name: "빨강", sign: "parrot", stock: ["#ee3a35", "#b80f18"], ink: "#ffffff", edge: "#5c0208", table: ["#a01e24", "#4f080d"] },
  { name: "파랑", sign: "map", stock: ["#2b7df0", "#0c46ab"], ink: "#ffffff", edge: "#031c50", table: ["#1c55a8", "#08234f"] },
  { name: "노랑", sign: "chest", stock: ["#ffdf3d", "#f5b400"], ink: "#1d1400", edge: "#fff6c4", table: ["#c08f12", "#6e4900"] },
  { name: "검정", sign: "skull", stock: ["#34373f", "#0c0d11"], ink: "#ffe9a8", edge: "#000000", table: ["#2d2f37", "#08090c"] },
];
type Special = { name: string; sign: Emblem; count: number; /** The colour of its corner. */ tone: [string, string]; ink: string; pictures: Picture[] };
const SPECIALS: Special[] = [
  { name: "백기", sign: "flag", count: 5, tone: ["#ffffff", "#cfdde8"], ink: "#12304a", pictures: ["flag"] },
  { name: "해적", sign: "hat", count: 5, tone: ["#8a3fc8", "#3f1070"], ink: "#ffffff", pictures: ["pirate0", "pirate1", "pirate2", "pirate3", "pirate4"] },
  { name: "티그리스", sign: "tiger", count: 1, tone: ["#f5831c", "#a84200"], ink: "#ffffff", pictures: ["tigress"] },
  { name: "인어", sign: "mermaid", count: 2, tone: ["#16a7b4", "#04566b"], ink: "#ffffff", pictures: ["mermaid"] },
  { name: "스컬킹", sign: "crown", count: 1, tone: ["#8c0d18", "#2a0206"], ink: "#ffe08a", pictures: ["king"] },
  { name: "보물", sign: "hoard", count: 2, tone: ["#b9801c", "#65400a"], ink: "#ffffff", pictures: ["loot"] },
  { name: "크라켄", sign: "octopus", count: 1, tone: ["#a33260", "#420c26"], ink: "#ffffff", pictures: ["kraken"] },
  { name: "흰 고래", sign: "tail", count: 1, tone: ["#4d7d9c", "#1c3a50"], ink: "#ffffff", pictures: ["whale"] },
];
/** What the Tigress can be played as. */
const ROLES: Record<string, Special> = { escape: SPECIALS[0], pirate: SPECIALS[1] };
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

/** The painting with its frame, or plain colour while there is none. */
function painting(c: Ctx, h: number, name: Picture, tones: [string, string], sign: Emblem) {
  const made = picture(name);
  rounded(c, 0, 0, 100, h, 6);
  inside(c, () => rounded(c, 0, 0, 100, h, 6), () => {
    if (made) return c.drawImage(made, 0, 0, 100, h);
    c.fillStyle = glowing(c, 50, h / 2, h * 0.7, ...tones);
    c.fillRect(0, 0, 100, h);
    emblem(c, sign, 50, h / 2, 74, "#ffffff40");
    rounded(c, 1.6, 1.6, 96.8, h - 3.2, 5);
    c.strokeStyle = gold(c, 0, 0, 100, h); c.lineWidth = 1.6; c.stroke();
  });
}
/** What stands on the plate at the foot of the frame, like letters of gold. */
function engraved(c: Ctx, h: number, text: string, size = 9.6) {
  c.save();
  c.shadowColor = "#000c"; c.shadowBlur = 3; c.shadowOffsetY = 1;
  write(c, text, 50, h * 0.9237, size, { color: "#ffe2a0", weight: 900, max: 54 });
  c.restore();
}

/** The words of the cards, in the language of the page. */
type Words = (text: string) => string;
const EASTERN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
/** How tall the corner of a card can be. */
const CORNER = 74;

function numbered(c: Ctx, h: number, card: number, t: Words) {
  const suit = Math.floor(card / 14), { name, sign, stock, ink, edge } = SUITS[suit], rank = card % 14 + 1, best = rank === 14, trump = suit === 3, middle = h * 0.49;
  painting(c, h, `suit${suit}` as Picture, stock, sign);
  if (best) disc(c, 50, middle, 44, glowing(c, 50, middle, 44, trump ? "#c79a3ccc" : "#fff6c8cc", "#fff6c800"));
  emblem(c, sign, 50, middle, 72, trump ? "#ffffff1f" : suit === 2 ? "#8a560040" : "#ffffff36");
  digits(c, String(rank), 50, middle, 62, 60, best ? across(c, 0, middle - 24, 0, middle + 24, "#fffbe0", "#ffd75e", "#e8a021") : ink, best ? "#3a1c02" : edge, 7);
  corners(c, h, () => digits(c, String(rank), 17.5, 20, 29, 24, ink, edge, 4.4));
  engraved(c, h, best ? `${t(name)} +${trump ? 20 : 10}` : t(name));
}

/** One large picture, and its name down the edge that is seen in a fan. The Tigress shows what she was played as. */
function character(c: Ctx, h: number, card: number, t: Words, as?: string) {
  const [own, nth] = special(card), role = as ? ROLES[as] : undefined, { sign, tone, ink } = role ?? own, name = t((role ?? own).name);
  painting(c, h, (as === "escape" ? "flag" : undefined) ?? own.pictures[nth] ?? own.pictures[0], NAVY, sign);
  if (role) {
    const pirate = as === "pirate", x = pirate ? 74 : 70, y = pirate ? 30 : 92, r = pirate ? 15 : 21, face = picture("tigress");
    // As a pirate she wears the sign of the crew; the white flag hides her but for a small portrait.
    if (pirate) {
      inside(c, () => rounded(c, 3, 3, 94, h - 6, 4), () => { c.globalCompositeOperation = "soft-light"; c.fillStyle = across(c, 0, 0, 0, h, "#b030ff", "#5a10c0"); c.fillRect(0, 0, 100, h * 0.87); c.globalCompositeOperation = "source-over"; });
      disc(c, x, y, r, glowing(c, x, y, r, tone[0], tone[1]), gold(c, x - r, y - r, x + r, y + r), 1.8);
      emblem(c, sign, x, y, r * 1.45, "#ffffff");
    } else {
      disc(c, x, y, r, "#1c0d06", gold(c, x - r, y - r, x + r, y + r), 2);
      if (face) inside(c, () => { c.beginPath(); c.arc(x, y, r - 1, 0, 7); }, () => c.drawImage(face, 55, 190, 640, 640, x - r, y - r, r * 2, r * 2));
    }
  }
  // Letters of the east stand below each other; a word of the west is turned to run down the edge.
  const upright = EASTERN.test(name), letters = [...name].filter((letter) => letter !== " ");
  c.font = `900 15px ${SANS}`;
  const step = Math.min(15, CORNER / letters.length), wide = c.measureText(name).width, size = upright ? step + 0.5 : Math.min(15, 15 * CORNER / wide);
  const deep = 27 + (upright ? letters.length * step : wide * size / 15 + 5);
  rounded(c, 1, 1, 25, deep, [5, 0, 8, 0]);
  c.fillStyle = across(c, 0, 0, 0, deep, ...tone); c.fill();
  c.strokeStyle = gold(c, 0, 0, 26, deep); c.lineWidth = 1.2; c.stroke();
  emblem(c, sign, 13.5, 13.5, 18, ink);
  // The long sound of Japanese is a line that follows the writing.
  const down = (text: string, x: number, y: number) => { c.save(); c.translate(x, y); c.rotate(Math.PI / 2); write(c, text, 0, 0, size, { color: ink, weight: 900 }); c.restore(); };
  if (upright) letters.forEach((letter, i) => { const y = 25.5 + (i + 0.5) * step; if (letter === "ー") down(letter, 13.5, y); else write(c, letter, 13.5, y, size, { color: ink, weight: 900 }); });
  else down(name, 13.2, 25.5 + wide * size / 30);
  engraved(c, h, role ? `${t(own.name)} · ${name}` : name, role ? 7.6 : 9.6);
}
/** The same from both sides, as the back of a deck has to be. */
function back(c: Ctx, h: number) {
  const middle = h / 2, line = "#e9c46a";
  rounded(c, 0, 0, 100, h, 6);
  c.fillStyle = "#050d1d"; c.fill();
  rounded(c, 5, 5, 90, h - 10, 3.6);
  c.fillStyle = glowing(c, 50, middle, h * 0.6, "#1a4a78", "#071a33"); c.fill();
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

/** The cut edge of the card: a dark line, a wide band of ivory and a thread of gold, which stand out from a cloth of any colour and from other cards. */
function framed(c: Ctx, h: number, draw: () => void) {
  const band = 4.2;
  rounded(c, 0, 0, 100, h, 7); c.fillStyle = "#04080f"; c.fill();
  rounded(c, 0.9, 0.9, 98.2, h - 1.8, 6.3); c.fillStyle = across(c, 0, 0, 100, h, "#ffffff", "#fff6df", "#f2e3bd", "#fffaf0", "#e6d3a4"); c.fill();
  rounded(c, band - 0.9, band - 0.9, 101.8 - band * 2, h + 1.8 - band * 2, 4.9); c.fillStyle = gold(c, 0, 0, 100, h); c.fill();
  rounded(c, band - 0.2, band - 0.2, 100.4 - band * 2, h + 0.4 - band * 2, 4.5); c.fillStyle = "#04080f"; c.fill();
  c.save();
  c.translate(band + 0.3, band + 0.3);
  c.scale((99.4 - band * 2) / 100, (h - 0.6 - band * 2) / h);
  draw();
  c.restore();
}

const paint = (t: Words): Art => ({
  washes: true,
  glow: 0xffd257,
  /** The table takes the colour of the suit that has to be followed. */
  ground: (c, name, height) => {
    const suit = SUITS[Number(name.split("-")[1])];
    if (!suit) {
      felt(c, "#1b3d66", "#071428", "#e2c07a66", height);
      return emblem(c, "skull", 500, height / 2 + 37, 480, "#ffe9a812");
    }
    felt(c, ...suit.table, "#ffffff66", height);
    emblem(c, suit.sign, 500, height / 2 + 37, 560, suit === SUITS[3] ? "#ffe9a818" : "#ffffff1c");
  },
  plate: skullPlate,
  face(c, face, height) {
    const [id, as] = face.split("/"), card = Number(id);
    framed(c, height, () => { if (face === "back") back(c, height); else if (card < 56) numbered(c, height, card, t); else character(c, height, card, t, as); });
  },
});
const arts = new Map<Locale, Art>();
/** The pictures in one language. They stay the same object, because painted cards are kept by it. */
export function skullArt(locale: Locale): Art {
  let made = arts.get(locale);
  if (!made) arts.set(locale, made = paint((text) => translate(locale, text)));
  return made;
}
