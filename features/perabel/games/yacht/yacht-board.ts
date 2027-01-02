import { SANS, write, rounded, type Ctx } from "@/features/perabel/games/table-game/paint";
import { photoOf } from "@/features/perabel/games/table/photos";
import { portrait } from "@/features/perabel/games/table/stage/desk-paint";
import type { Thing } from "@/features/perabel/games/table-game/things";
import { seatColor } from "@/features/perabel/shared/game-catalog";

export type YachtView = {
  dice: number[]; held: number[]; rolled: number; rollsLeft: number; round: number; rounds: number;
  categories: string[]; cards: Record<string, number>[]; bonus: number[]; preview: Record<string, number>;
};
export const LABELS: Record<string, string> = {
  ones: "에이스", twos: "투", threes: "쓰리", fours: "포 (주사위)", fives: "파이브", sixes: "식스", choice: "초이스", fourKind: "포 카인드",
  fullHouse: "풀 하우스", smallStraight: "스몰 스트레이트", largeStraight: "라지 스트레이트", yacht: "야추",
};
export const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
/** The eyes of a die in a square of this size. */
export function pips(c: Ctx, n: number, x: number, y: number, size: number) {
  c.fillStyle = n === 1 ? "#c01208" : "#0a0c0e";
  for (const at of PIPS[n] ?? []) {
    c.beginPath();
    c.arc(x + size * (0.24 + at % 3 * 0.26), y + size * (0.24 + Math.floor(at / 3) * 0.26), size * (n === 1 ? 0.17 : 0.115), 0, 7);
    c.fill();
  }
}

/** The colour of the button around its picture. */
export const buttonTone = ({ lit, off }: ButtonFace) => off ? "#3d2b1b" : lit ? "#8f4f06" : "#123a2b";
/** A button on the table: what it does, a small picture, and whether it can be pressed now. */
export type ButtonFace = { label: string; icon: "die" | "sheet" | "pen"; lit: boolean; off?: boolean };
const SIGNS = { sheet: "M4 3h16v18H4zM4 9h16M4 15h16M10 3v18", pen: "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4" };
export function paintButton(c: Ctx, { label, icon, lit, off }: ButtonFace, h: number) {
  const light = c.createLinearGradient(0, 0, 0, h), ink = off ? "#cdbb9c" : lit ? "#3a2100" : "#fff4dc", size = h * 0.5, mark = h * 0.56;
  (off ? ["#5a4332", "#46321f"] : lit ? ["#ffdc7c", "#eda92e"] : ["#3f7f63", "#245641"]).forEach((color, i) => light.addColorStop(i, color));
  rounded(c, 0, 0, 100, h, h * 0.17);
  c.fillStyle = light;
  c.fill();
  // Light from behind shines on the upper half.
  const shine = c.createLinearGradient(0, 0, 0, h * 0.5);
  shine.addColorStop(0, off ? "#ffffff14" : "#ffffff70");
  shine.addColorStop(1, "#ffffff00");
  rounded(c, 1.2, 1.2, 97.6, h * 0.46, h * 0.14);
  c.fillStyle = shine;
  c.fill();
  c.font = `800 ${size}px ${SANS}`;
  const room = 92 - mark - 3, wide = Math.min(room, c.measureText(label).width), left = (100 - wide - mark - 3) / 2, top = (h - mark) / 2;
  if (icon === "die") {
    rounded(c, left, top, mark, mark, mark * 0.2);
    c.fillStyle = off ? "#cdbb9c" : "#fffaf0";
    c.fill();
    pips(c, 5, left, top, mark);
  } else {
    c.save();
    c.translate(left, top);
    c.scale(mark / 24, mark / 24);
    c.strokeStyle = ink;
    c.lineWidth = 2.2;
    c.lineJoin = c.lineCap = "round";
    c.stroke(new Path2D(SIGNS[icon]));
    c.restore();
  }
  write(c, label, left + mark + 3, h / 2 + 0.3, size, { color: ink, align: "left", weight: 800, max: room });
}

const BRASS = "#d9ae62", CREAM = "#fff4dc";
/** The player whose turn it is, beside the clock on the same piece of wood. */
export type TurnFace = { name: string; seat: number; photo: string; tone: string };
export function paintTurn(c: Ctx, { name, seat, photo, tone }: TurnFace, h: number) {
  const r = h * 0.38, x = r + 2.5, from = x + r + 5;
  portrait(c, { photo, active: false }, seat, x, h / 2, r, photoOf);
  c.strokeStyle = tone;
  c.lineWidth = 2.2;
  c.beginPath(); c.arc(x, h / 2, r + 1, 0, 7); c.stroke();
  write(c, name, from, h / 2 + 0.5, h * 0.36, { color: CREAM, align: "left", weight: 800, max: 99 - from });
}
/** The sign beside the name, bright for the viewer's own turn. */
export type SayFace = { text: string; mine: boolean };
export function paintSay(c: Ctx, { text, mine }: SayFace, h: number) {
  if (!text) return;
  rounded(c, 1, 1, 98, h - 2, h / 2 - 1);
  c.fillStyle = mine ? "#ffc53d" : "#ffffff24";
  c.fill();
  write(c, text, 50, h / 2 + 0.8, h * 0.54, { color: mine ? "#3a2100" : CREAM, weight: 800, max: 86 });
}
/** The title above the medals: how many throws of this turn have been made. */
export function paintRolls(c: Ctx, { label, used, all }: { label: string; used: number; all: number }, h: number) {
  write(c, label, 3, h / 2, h * 0.68, { color: "#f0d9ad", align: "left", weight: 700, max: 62 });
  write(c, `${used} / ${all}`, 97, h / 2, h * 0.84, { color: CREAM, align: "right", weight: 900, max: 32 });
}
/** One side of a medal: polished gold for a throw that has been made, dark enamel for one that is left. */
export function paintMedal(c: Ctx, number: string, won: boolean) {
  const light = c.createRadialGradient(38, 30, 4, 50, 50, 54);
  light.addColorStop(0, won ? "#fff0b0" : "#35506b");
  light.addColorStop(1, won ? "#e2a021" : "#14212f");
  c.fillStyle = light;
  c.fillRect(0, 0, 100, 100);
  c.strokeStyle = won ? "#8a5608" : "#8fa9c0";
  c.lineWidth = 3;
  c.beginPath(); c.arc(50, 50, 41, 0, 7); c.stroke();
  write(c, number, 50, 53, 54, { color: won ? "#4a2a00" : "#dbe8f4", weight: 900 });
}
/** The long piece of wood at the near edge with the clock, the player and the medals. */
export function paintConsole(c: Ctx, h: number, split: number) {
  c.strokeStyle = BRASS;
  c.lineWidth = 0.35;
  rounded(c, 0.9, 0.9, 98.2, h - 1.8, 2);
  c.stroke();
  c.beginPath(); c.moveTo(split, h * 0.16); c.lineTo(split, h * 0.84); c.stroke();
}

/** The size at which the whole text fits, down to about half. */
function fitting(c: Ctx, text: string, size: number, max: number) {
  c.font = `800 ${size}px ${SANS}`;
  return Math.max(size * 0.55, Math.min(size, size * max * 0.96 / c.measureText(text).width));
}

/** One cell of the board: what is written in it and how it looks. */
export type Cell = { text: string; look?: "offer" | "none" | "chosen"; /** Stays on a cell that has been filled: five alike, the bonus, or a line that was given up. */ mark?: "gold" | "bonus" | "zero" };
type Row = { kind: "head" | "row" | "sum" | "total"; label: string; pip?: number; cells: Cell[]; seats: number[]; active: number; last?: boolean };
const labelWidth = (columns: number) => columns < 4 ? 40 : 34;

/** Paints one line of the board. Its cells are the columns of the players. */
export function paintRow(c: Ctx, face: string, h: number) {
  const { kind, label, pip, cells, seats, active, last } = JSON.parse(face) as Row, LABEL = labelWidth(cells.length), wide = (100 - LABEL) / cells.length, size = Math.min(h * 0.54, 7.2);
  c.fillStyle = kind === "head" ? "#14223a" : kind === "row" ? "#22365a" : "#14223a";
  c.fillRect(0, 0, 100, h);
  if (pip) {
    const s = h * 0.66;
    rounded(c, 2.2, (h - s) / 2, s, s, s * 0.2);
    c.fillStyle = "#fffaf0";
    c.fill();
    pips(c, pip, 2.2, (h - s) / 2, s);
  }
  const from = pip ? 3.8 + h * 0.66 : 2.6;
  write(c, label, kind === "row" ? from : LABEL / 2, h / 2 + 0.2, fitting(c, label, kind === "row" ? Math.min(size, 5.6) : size * 0.92, kind === "row" ? LABEL - from - 1 : LABEL - 3), { color: kind === "row" ? "#f6f2e2" : "#ffe7ab", align: kind === "row" ? "left" : "center", weight: kind === "row" ? 650 : 800, max: kind === "row" ? LABEL - from - 1 : LABEL - 3 });
  cells.forEach(({ text, look, mark }, i) => {
    const x = LABEL + i * wide, mine = i === active;
    if (kind === "head") {
      c.fillStyle = seatColor(seats[i]);
      c.fillRect(x + 0.5, 0.6, wide - 1, h - 0.6);
      if (mine) { c.fillStyle = "#ffe07a"; c.fillRect(x + 0.5, h - 1.8, wide - 1, 1.8); }
      return write(c, text, x + wide / 2, h / 2 - (mine ? 0.5 : 0), Math.min(size * 0.86, wide * 0.38), { color: "#fffdf5", weight: 800, max: wide - 2.4 });
    }
    c.fillStyle = look === "chosen" ? "#f3b53a" : kind === "row" ? mine ? "#ffefbd" : "#fbf8ef" : mine ? "#f6d98c" : "#dbe2ee";
    c.fillRect(x + 0.5, 0, wide - 1, h);
    if (mark === "zero") { c.fillStyle = "#1a203026"; c.fillRect(x + 0.5, 0, wide - 1, h); }
    else if (mark) {
      const light = c.createLinearGradient(x, 0, x + wide, h);
      (mark === "gold" ? ["#fff3c9", "#ffdf8c", "#fff8e0", "#f7cd6a"] : ["#fbeecb", "#f0d79b", "#fff6df", "#e5c481"]).forEach((color, n) => light.addColorStop(n / 3, color));
      c.fillStyle = light;
      c.fillRect(x + 0.5, 0, wide - 1, h);
      if (mark === "gold") {
        // A soft border of gold that stays until the end of the game
        for (const [inset, width, color] of [[1.5, 2.4, "#ffb52e66"], [1.1, 1, "#d08a12"], [1.9, 0.35, "#fffbe8"]] as const) { c.strokeStyle = color; c.lineWidth = width; rounded(c, x + 0.5 + inset * 0.6, inset * 0.6, wide - 1 - inset * 1.2, h - inset * 1.2 - 0.4, 1.4); c.stroke(); }
      }
    }
    write(c, text, x + wide / 2, h / 2 + 0.2, fitting(c, text, Math.min(kind === "total" ? size * 1.12 : size, wide * 0.44), wide - 1.6), { color: look === "chosen" ? "#4a2a00" : look === "offer" ? "#b8640c" : look === "none" ? "#a39c8c" : "#16202f", weight: look === "none" ? 600 : 800, font: SANS, max: wide - 1.6 });
  });
  c.fillStyle = "#0b1424";
  c.fillRect(0, h - (last ? 0.9 : 0.35), 100, last ? 0.9 : 0.35);
}

/** A line of the score sheet, on the table and in the drawer of a phone. `pick` is what choosing it hands to the game. */
export type SheetRow = Omit<Row, "seats" | "active"> & { id: string; pick?: string; say?: string };
type Board = {
  view: YachtView;
  scores: number[];
  seats: number[];
  names: string[];
  /** The column of the player whose turn it is, and the line they are about to fill. */
  active: number;
  chosen?: string;
  /** What each line would give now, once the dice lie still. */
  offers: Record<string, number>;
  t: (text: string) => string;
  /** What choosing a line hands to the game; none while the viewer cannot choose. */
  pick: (category: string) => string | undefined;
};
/** The points of everybody, line by line. */
export function sheetRows({ view: v, scores, seats, names, active, chosen, offers, t, pick }: Board): SheetRow[] {
  const upper = v.categories.slice(0, 6), lower = v.categories.slice(6), rows: SheetRow[] = [];
  const line = (category: string, i: number, last: boolean) => {
    const open = pick(category), offer = offers[category];
    rows.push({
      id: category, kind: "row", label: t(LABELS[category] ?? category), pip: i < 6 ? i + 1 : undefined, last, pick: open,
      say: `${t(LABELS[category] ?? category)}${open && offer !== undefined ? ` +${offer}` : ""}`,
      cells: seats.map((seat): Cell => {
        const done = v.cards[seat][category];
        if (done !== undefined) return { text: String(done), mark: !done ? "zero" : category === "yacht" && done === 50 ? "gold" : undefined };
        if (seat !== active || offer === undefined) return { text: "-", look: "none" };
        return { text: String(offer), look: chosen === category ? "chosen" : offer ? "offer" : "none" };
      }),
    });
  };
  rows.push({ id: "head", kind: "head", label: t("항목"), cells: names.map((text) => ({ text })), last: true });
  upper.forEach((category, i) => line(category, i, i === 5));
  const sums = seats.map((seat) => upper.reduce((all, category) => all + (v.cards[seat][category] ?? 0), 0));
  rows.push({ id: "sum", kind: "sum", label: t("합계"), cells: sums.map((sum) => ({ text: `${sum}/63` })) });
  rows.push({ id: "bonus", kind: "sum", label: `+35 ${t("보너스")}`, cells: seats.map((seat) => v.bonus[seat] ? { text: `+${v.bonus[seat]}`, mark: "bonus" as const } : { text: "-", look: "none" }), last: true });
  lower.forEach((category, i) => line(category, i + 6, i === lower.length - 1));
  rows.push({ id: "total", kind: "total", label: t("총합"), cells: seats.map((seat) => ({ text: String(scores[seat]) })) });
  return rows;
}
/** The edge of the board around its lines. */
const EDGE = 0.24;
/** The page for the score sheet beside the table. */
export const PAGE = { w: 7.4, d: 12.1 };
const LINES = ["head", "ones", "twos", "threes", "fours", "fives", "sixes", "sum", "bonus", "choice", "fourKind", "fullHouse", "smallStraight", "largeStraight", "yacht", "total"];
/** Where the cell of a player lies on the page, from its middle. */
export function cellPlace(id: string, column: number, columns: number) {
  const line = LINES.indexOf(id), wide = PAGE.w - EDGE * 2, deep = PAGE.d - EDGE * 2, d = deep / LINES.length, from = labelWidth(columns) / 100 * wide, w = (wide - from) / columns;
  return line < 0 ? null : { x: from + (column + 0.5) * w - wide / 2, z: (line + 0.5) * d - deep / 2, w, d };
}
/** The same lines on a board of its own beside the table. A line is chosen by pressing it. */
export function scoreBoard(rows: SheetRow[], { seats, active, chosen, t }: Pick<Board, "seats" | "active" | "chosen" | "t">): Thing[] {
  const inner = { w: PAGE.w - EDGE * 2, d: PAGE.d - EDGE * 2 }, high = inner.d / rows.length;
  return [
    { id: "board", kind: "board", tone: "#2b1610", page: true, x: 0, z: 0, ...PAGE },
    ...rows.map(({ id, pick: open, say, ...row }, i): Thing => ({
      id: `line-${id}`, kind: "plate", face: JSON.stringify({ ...row, seats, active }), x: 0, z: (i + 0.5) * high - inner.d / 2, w: inner.w, d: high, layer: 1, page: true,
      pick: open, label: say ? `${say}${chosen === id ? `, ${t("선택됨")}` : ""}` : row.label,
    })),
  ];
}
