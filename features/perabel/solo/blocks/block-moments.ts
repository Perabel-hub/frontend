import { COLUMNS, type Piece } from "@/features/perabel/solo/blocks/block-engine";
import type { Impact } from "@/features/perabel/solo/blocks/block-impact";

/** What the place around the board hears about the game. */
export type MomentKind = "count" | "start" | "move" | "turn" | "hold" | "soft" | "drop" | "land" | "clear" | "perfect" | "danger" | "safe" | "goal" | "record" | "over";
export type Moment = {
  kind: MomentKind;
  /** How large the answer may be: 1 for what the hands do, 2 and 3 for cleared rows, 4 for four of them or a series of hard ones, 5 for what hardly ever happens. */
  level: 0 | 1 | 2 | 3 | 4 | 5;
  /** Where it happens or which way it goes: -1 is left, 1 is right. */
  side: number;
  /** How hard a block lands, from 0 to 1. */
  force: number;
  rows: number;
  combo: number;
};
/** The part of a game that the moments are read from. */
type Seen = { board: readonly number[]; piece: Piece | null; held: number | null; landed: number; over: boolean; won?: boolean; /** The best result of the player is beaten. */ record?: boolean };

const moment = (kind: MomentKind, level: Moment["level"], more: Partial<Moment> = {}): Moment => ({ kind, level, side: 0, force: 0, rows: 0, combo: 0, ...more });
const middle = (x: number) => Math.max(-1, Math.min(1, (x + 1.5 - (COLUMNS - 1) / 2) / 4));
/** How high the answer to cleared rows is. A long series, and hard clears one after another, count for more. */
export function levelOfClear({ cleared, combo, chained, spin }: Pick<Impact, "cleared" | "combo" | "chained" | "spin">): Moment["level"] {
  const rows = cleared.length, usual = rows > 3 ? 4 : rows > 2 || spin ? 3 : 2;
  return combo > 6 || chained && usual > 2 ? 4 : combo > 2 ? Math.max(3, usual) as Moment["level"] : usual;
}

/** What has happened between two pictures of the game. The rules are not touched here: everything was decided by the engine before. */
export function momentsOf(before: Seen, next: Seen, impact: Impact | null, tight: { before: boolean; next: boolean }): Moment[] {
  const found: Moment[] = [], same = next.landed === before.landed, { piece } = next, old = before.piece;
  if (next.landed < before.landed) return found;
  if (same && next.held !== before.held) found.push(moment("hold", 1));
  else if (same && piece && old) {
    if (piece.turn !== old.turn) found.push(moment("turn", 1, { side: (piece.turn - old.turn + 4) % 4 === 3 ? -1 : 1 }));
    else if (piece.x !== old.x) found.push(moment("move", 1, { side: Math.sign(piece.x - old.x) }));
  }
  if (next.landed === before.landed + 1 && impact) {
    const side = middle(impact.end.x), at = { side, rows: impact.cleared.length, combo: impact.combo };
    found.push(moment(impact.hard ? "drop" : "land", 1, { side, force: impact.hard ? .35 + .65 * Math.min(1, impact.distance / 16) : .2 }));
    if (impact.perfect) found.push(moment("perfect", 5, at));
    else if (at.rows) found.push(moment("clear", levelOfClear(impact), at));
  }
  if (next.record && !before.record) found.push(moment("record", 5));
  if (next.won && !before.won) found.push(moment("goal", 5));
  else if (next.over && !before.over && !next.won) found.push(moment("over", 0));
  if (!next.over && tight.next !== tight.before) found.push(moment(tight.next ? "danger" : "safe", tight.next ? 1 : 2));
  return found;
}
