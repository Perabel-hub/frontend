import { SANS, write, rounded, type Ctx } from "@/features/perabel/games/table-game/paint";
import type { Thing } from "@/features/perabel/games/table-game/things";
import { seatColor } from "@/features/perabel/shared/game-catalog";

export type YachtView = {
  dice: number[]; held: number[]; rolled: number; rollsLeft: number; round: number; rounds: number;
  categories: string[]; cards: Record<string, number>[]; bonus: number[]; preview: Record<string, number>;
};
export const LABELS: Record<string, string> = {
  ones: "에이스", twos: "투", threes: "쓰리", fours: "포 (주사위)", fives: "파이브", sixes: "식스", choice: "초이스", threeKind: "쓰리 카인드", fourKind: "포 카인드",
  fullHouse: "풀 하우스", smallStraight: "스몰 스트레이트", largeStraight: "라지 스트레이트", yacht: "야추",
};
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
/** The eyes of a die in a square of this size. */
export function pips(c: Ctx, n: number, x: number, y: number, size: number) {
  c.fillStyle = n === 1 ? "#c0392b" : "#24302b";
  for (const at of PIPS[n] ?? []) {
    c.beginPath();
    c.arc(x + size * (0.24 + at % 3 * 0.26), y + size * (0.24 + Math.floor(at / 3) * 0.26), size * (n === 1 ? 0.14 : 0.095), 0, 7);
    c.fill();
  }
}

/** One cell of the board: what is written in it and how it looks. */
type Cell = { text: string; look?: "offer" | "none" | "chosen" };
type Row = { kind: "head" | "row" | "sum" | "total"; label: string; pip?: number; cells: Cell[]; seats: number[]; active: number; last?: boolean; /** The dice of this turn, shown in the corner of the board. */ dice?: number[] };
const labelWidth = (columns: number) => columns < 5 ? 34 : 30;

/** Paints one line of the board. Its cells are the columns of the players. */
export function paintRow(c: Ctx, face: string, h: number) {
  const { kind, label, pip, cells, seats, active, last, dice } = JSON.parse(face) as Row, LABEL = labelWidth(cells.length), wide = (100 - LABEL) / cells.length, size = Math.min(h * 0.54, 7.2);
  c.fillStyle = kind === "head" ? "#174d2b" : kind === "row" ? "#1f6a3a" : "#185330";
  c.fillRect(0, 0, 100, h);
  if (pip) {
    const s = h * 0.66;
    rounded(c, 2.2, (h - s) / 2, s, s, s * 0.2);
    c.fillStyle = "#fffaf0";
    c.fill();
    pips(c, pip, 2.2, (h - s) / 2, s);
  }
  const from = pip ? 3.8 + h * 0.66 : 2.6;
  if (dice?.length) {
    const s = Math.min(h * 0.68, (LABEL - 3) / 5 - 0.8), step = s + 0.8, left = (LABEL - step * 5 + 0.8) / 2;
    dice.forEach((n, i) => {
      rounded(c, left + i * step, (h - s) / 2, s, s, s * 0.2);
      c.fillStyle = "#fffaf0";
      c.fill();
      pips(c, n, left + i * step, (h - s) / 2, s);
    });
  } else write(c, label, kind === "row" ? from : LABEL / 2, h / 2 + 0.2, kind === "row" ? Math.min(size, 5.9) : size * 0.92, { color: kind === "row" ? "#f6f2e2" : "#ffe7ab", align: kind === "row" ? "left" : "center", weight: kind === "row" ? 650 : 800, max: kind === "row" ? LABEL - from - 1 : LABEL - 3 });
  cells.forEach(({ text, look }, i) => {
    const x = LABEL + i * wide, mine = i === active;
    if (kind === "head") {
      c.fillStyle = seatColor(seats[i]);
      c.fillRect(x + 0.5, 0.6, wide - 1, h - 0.6);
      if (mine) { c.fillStyle = "#ffe07a"; c.fillRect(x + 0.5, h - 1.8, wide - 1, 1.8); }
      return write(c, text, x + wide / 2, h / 2 - (mine ? 0.5 : 0), Math.min(size * 0.86, wide * 0.38), { color: "#fffdf5", weight: 800, max: wide - 2.4 });
    }
    c.fillStyle = look === "chosen" ? "#f3b53a" : kind === "row" ? mine ? "#fff3cf" : "#f3f0e2" : mine ? "#f4dd9c" : "#dfe5cf";
    c.fillRect(x + 0.5, 0, wide - 1, h);
    write(c, text, x + wide / 2, h / 2 + 0.2, Math.min(kind === "total" ? size * 1.12 : size, wide * 0.44), { color: look === "chosen" ? "#4a2a00" : look === "offer" ? "#b8640c" : look === "none" ? "#b3ab97" : "#22302a", weight: look === "none" ? 600 : 800, font: SANS, max: wide - 1.6 });
  });
  c.fillStyle = "#0b2e18";
  c.fillRect(0, h - (last ? 0.9 : 0.35), 100, last ? 0.9 : 0.35);
}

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
  /** The dice as they lie now; none before the first throw and while they roll. */
  dice: number[];
  bonus: boolean;
  t: (text: string) => string;
  /** What choosing a line hands to the game; none while the viewer cannot choose. */
  pick: (category: string) => string | undefined;
  /** The space it takes on the table. */
  place: { x: number; z: number; w: number; d: number };
};
/** The board with the points of everybody, on the other side of the table. A line is chosen by pressing it. */
export function scoreBoard({ view: v, scores, seats, names, active, chosen, offers, dice, bonus, t, pick, place }: Board): Thing[] {
  const upper = v.categories.slice(0, 6), lower = v.categories.slice(6), rows: (Omit<Row, "seats" | "active"> & { id: string; pick?: string; say?: string })[] = [];
  const line = (category: string, i: number, last: boolean) => {
    const open = pick(category), offer = offers[category];
    rows.push({
      id: category, kind: "row", label: t(LABELS[category] ?? category), pip: i < 6 ? i + 1 : undefined, last, pick: open,
      say: `${t(LABELS[category] ?? category)}${open && offer !== undefined ? ` +${offer}` : ""}`,
      cells: seats.map((seat): Cell => {
        const done = v.cards[seat][category];
        if (done !== undefined) return { text: String(done) };
        if (seat !== active || offer === undefined) return { text: "-", look: "none" };
        return { text: String(offer), look: chosen === category ? "chosen" : offer ? "offer" : "none" };
      }),
    });
  };
  rows.push({ id: "head", kind: "head", label: t("항목"), dice, cells: names.map((text) => ({ text })), last: true });
  upper.forEach((category, i) => line(category, i, i === 5));
  if (bonus) {
    const sums = seats.map((seat) => upper.reduce((all, category) => all + (v.cards[seat][category] ?? 0), 0));
    rows.push({ id: "sum", kind: "sum", label: t("합계"), cells: sums.map((sum) => ({ text: `${sum}/63` })) });
    rows.push({ id: "bonus", kind: "sum", label: `+35 ${t("보너스")}`, cells: seats.map((seat) => v.bonus[seat] ? { text: `+${v.bonus[seat]}` } : { text: "-", look: "none" }), last: true });
  }
  lower.forEach((category, i) => line(category, i + 6, i === lower.length - 1));
  rows.push({ id: "total", kind: "total", label: t("총합"), cells: seats.map((seat) => ({ text: String(scores[seat]) })) });

  const edge = 0.14, inner = { w: place.w - edge * 2, d: place.d - edge * 2 }, high = inner.d / rows.length;
  return [
    { id: "board", kind: "slab", face: "slab", tone: "#5b3018", back: true, ...place },
    ...rows.map(({ id, pick: open, say, ...row }, i): Thing => ({
      id: `line-${id}`, kind: "plate", face: JSON.stringify({ ...row, seats, active }), x: place.x, z: place.z - inner.d / 2 + (i + 0.5) * high, w: inner.w, d: high, lift: 0.17, layer: 1, back: true,
      pick: open, label: say ? `${say}${chosen === id ? `, ${t("선택됨")}` : ""}` : row.label,
    })),
  ];
}
