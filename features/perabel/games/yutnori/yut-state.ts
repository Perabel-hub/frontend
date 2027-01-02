import { DONE, HOME, isCorner, isShortcut, moveMs, resultTiming, THROW_MS, type Shows, type Steps } from "@/features/perabel/games/yutnori/yut-config";
import type { TableEvent } from "@/features/perabel/shared/types";

/** What the server tells about a match. */
export type YutView = {
  sides: number[]; pieces: { at: number }[][]; throws: number[]; throwsLeft: number; sticks: boolean[];
  last: number | null; thrown: number; moves: { piece: number; use: number; path: number[] }[];
};
export type Goal = { /** The move of the server this stands for. */ index: number; to: number; path: number[]; steps: number };
/** What the table has to know, as plain data. */
export type YutState = {
  run: string; phase: "playing" | "finished"; stage: string;
  /** Where every piece stands, by side. */
  pieces: number[][];
  throws: number[]; throwsLeft: number; sticks: boolean[]; last: number | null; thrown: number;
  log: TableEvent[];
  sides: number[];
  /** The side of the viewer and the one that acts; null for a spectator and when nobody acts. */
  own: number | null; turn: number | null;
  names: string[];
  canThrow: boolean; canMove: boolean;
  /** The pieces of the viewer that can go somewhere, the chosen one and where it can go. */
  movable: number[]; chosen: number | null; goals: Goal[];
  /** Every way the server allows at this moment, seen by everyone. */
  ways: number[][];
  winner: number | null;
  words: { steps: Record<string, string>; /** The word that is written over the board at the end. */ start: string; begin: string; caught: string; won: string; streak: string; home: string };
  look: { shows: Shows; shake: boolean; fast: boolean; calm: boolean };
};
export type Places = number[][];
/** A throw that was seen. `streak` counts how many of them in a row were a yut or a mo. */
export type Thrown = { kind: "throw"; n: number; seat: number; steps: Steps; sticks: boolean[]; thrown: number; streak: number };
/** A move that was seen, with everything that it did. */
export type Moved = {
  kind: "move"; n: number; seat: number; side: number; /** Who moved together, the chosen piece first. */ group: number[]; from: number; path: number[]; to: number;
  /** Who was sent back, and who already stood at the end of the way on the same side. */
  caught: { side: number; piece: number }[]; joined: number[]; done: boolean; shortcut: boolean; branch: boolean; again: boolean;
  before: Places; after: Places;
};
export type Happened = Thrown | Moved;

const isSteps = (value: unknown): value is Steps => typeof value === "number" && Number.isInteger(value) && value >= -1 && value <= 5;
const places = (pieces: Places) => pieces.map((side) => [...side]);
/** How many throws in a row up to this one were a yut or a mo. A move in between does not end it, another player does. */
export function streakAt(log: readonly TableEvent[], at: number) {
  let count = 0;
  for (let i = at; i >= 0; i--) {
    if (log[i].kind !== "throw") continue;
    if (log[i].seat !== log[at].seat || Number(log[i].steps) < 4) break;
    count++;
  }
  return count;
}

/** Plays one move of the log on these places, as the server did, and tells what came of it. */
export function applyMove(before: Places, event: TableEvent): Moved | null {
  const { side, piece, from, path, seat = 0, n } = event as TableEvent & { side: unknown; piece: unknown; from: unknown; path: unknown };
  if (typeof side !== "number" || typeof piece !== "number" || typeof from !== "number" || !Array.isArray(path) || !path.length || !path.every(Number.isInteger)) return null;
  if (before[side]?.[piece] !== from) return null;
  const way = path as number[], to = way.at(-1)!, after = places(before), done = to === DONE;
  const group = from === HOME ? [piece] : [piece, ...before[side].flatMap((at, i) => (at === from && i !== piece ? [i] : []))];
  const joined = done ? [] : before[side].flatMap((at, i) => (at === to && !group.includes(i) ? [i] : []));
  const caught = done ? [] : before.flatMap((pieces, other) => (other === side ? [] : pieces.flatMap((at, i) => (at === to ? [{ side: other, piece: i }] : []))));
  for (const i of group) after[side][i] = to;
  for (const one of caught) after[one.side][one.piece] = HOME;
  return { kind: "move", n, seat, side, group, from, path: way, to, caught, joined, done, shortcut: isShortcut(way), branch: isCorner(from) && from !== 0 && way[0] > 19 && way[0] < 29, again: false, before: places(before), after };
}

/** More than this happened while nobody looked: then only how things stand now is shown. */
const MISSED = 5;
/**
 * What happened between two states, told from the events of the server that have not been shown yet.
 * Each event has a number of its own, so the same one never counts twice. Null means that the picture has to jump to the new state.
 */
export function whatHappened(before: Pick<YutState, "run" | "pieces" | "log"> | undefined, next: Pick<YutState, "run" | "pieces" | "log" | "sticks" | "thrown">): Happened[] | null {
  if (!before || before.run !== next.run) return null;
  const seen = before.log.at(-1)?.n ?? 0, fresh = next.log.filter(({ n }) => n > seen);
  if ((next.log.at(-1)?.n ?? 0) < seen || fresh.filter(({ kind }) => kind !== "catch").length > MISSED || (fresh.length > 0 && fresh[0].n !== seen + 1)) return null;
  const all: Happened[] = [];
  let stand = places(before.pieces), throwsAfter = fresh.filter(({ kind }) => kind === "throw").length;
  for (const event of fresh) {
    if (event.kind === "throw") {
      if (!isSteps(event.steps)) return null;
      throwsAfter--;
      // Only the last throw is known stick by stick; an earlier one is laid out from its steps.
      all.push({ kind: "throw", n: event.n, seat: event.seat ?? 0, steps: event.steps, sticks: throwsAfter ? sticksOf(event.steps) : next.sticks, thrown: next.thrown - throwsAfter, streak: streakAt(next.log, next.log.indexOf(event)) });
    } else if (event.kind === "move") {
      const moved = applyMove(stand, event);
      if (!moved) return null;
      all.push(moved); stand = places(moved.after);
    } else if (event.kind === "catch") { const last = all.at(-1); if (last?.kind === "move") { const steps = next.log.findLast(({ kind, n }) => kind === "throw" && n < event.n)?.steps; last.again = Number(steps) < 4; } }
  }
  // The server is always right. If its pieces stand elsewhere, something was missed.
  return JSON.stringify(stand) === JSON.stringify(next.pieces) ? all : null;
}
/** Sticks that show this throw, the marked one first. */
export function sticksOf(steps: number): boolean[] {
  return steps === -1 ? [true, false, false, false] : steps === 0 ? [true, false, true, false] : steps === 5 ? [false, false, false, false] : [steps === 4, true, steps >= 2, steps >= 3];
}
/** How long the last thing in this log is the only thing that is looked at, in the usual pace. */
export function shownMs(log: readonly TableEvent[]) {
  const last = log.findLast(({ kind }) => kind === "throw" || kind === "move"); if (!last) return 0;
  if (last.kind === "throw") return isSteps(last.steps) ? THROW_MS + resultTiming[last.steps].hold : 0;
  const path = Array.isArray(last.path) ? last.path : [], caught = log.find(({ kind, n }) => kind === "catch" && n === last.n + 1)?.caught;
  return moveMs(path.length, { caught: Number(caught ?? 0), joined: false, done: path.at(-1) === DONE ? 1 : 0 });
}
