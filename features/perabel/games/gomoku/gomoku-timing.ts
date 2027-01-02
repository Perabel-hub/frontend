import type { GomokuView } from "@/features/perabel/shared/types";

/** How the shows of Gomoku are timed. All times are milliseconds after the state came from the server; none of them ever holds a move back. */
export const placeTiming = {
  /** The stone hangs over its crossing, falls, touches the wood and has come to rest. */
  hang: 70, land: 150, rest: 260, dust: 440,
  /** Becoming the player's turn answers after the stone of the other has been heard. */
  turn: 420,
};
export const winTiming = {
  /** The last stone stays down for a breath. */
  hold: 50,
  gather: 150, wake: 350, link: 850, flash: 1150, fall: 1450,
  /** The result comes, and the show has ended. */
  result: 1950, end: 2250,
};
export const startTiming = { sweep: 250, seats: 600, end: 1250 };
export const undoTiming = { one: 400, step: 130 };
export const clearTiming = { stones: 420, lift: 320, end: 760 };

export type GomokuEnding = "five" | "draw" | "resign" | "timeout";
/** Why a match is over. The server says it in words. */
export function gomokuEnding(game: Pick<GomokuView, "phase" | "winnerId" | "winningCells" | "result">): GomokuEnding | null {
  if (game.phase !== "finished") return null;
  if (!game.winnerId) return "draw";
  if (game.winningCells.length >= 5) return "five";
  return game.result.includes("시간 초과") ? "timeout" : "resign";
}
/** How long the board is seen before the result covers it. */
export const resultAfter: Record<GomokuEnding, number> = { five: winTiming.result, draw: 1300, resign: 900, timeout: 900 };

const WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
/** All places of the same colour that lie in one straight row with this one. */
function run<T>(board: readonly T[], size: number, at: number, [dx, dy]: readonly [number, number]) {
  const x = at % size, y = Math.floor(at / size), found = [at];
  for (const sign of [-1, 1]) for (let k = 1; ; k++) {
    const a = x + dx * k * sign, b = y + dy * k * sign;
    if (a < 0 || b < 0 || a >= size || b >= size || board[b * size + a] !== board[at]) break;
    if (sign < 0) found.unshift(b * size + a); else found.push(b * size + a);
  }
  return found;
}
/**
 * The rows that won, each from one end to the other. The server names only the first one it finds, so further rows
 * that the same stone completed are looked up here. Without a win of the server there is none.
 */
export function winningLines(board: readonly unknown[], size: number, winning: readonly number[]): number[][] {
  if (winning.length < 5) return [];
  // The server begins with the stone that was played last.
  const last = winning[0], told = [...winning].sort((a, b) => a - b).join();
  const lines = board[last] ? WAYS.map(way => run(board, size, last, way)).filter(line => line.length >= 5) : [];
  const same = (line: number[]) => [...line].sort((a, b) => a - b).join() === told;
  // Should the two ever differ, the server is right.
  if (!lines.some(same)) return [[...winning].sort((a, b) => a - b)];
  return lines.sort((a, b) => Number(same(b)) - Number(same(a)));
}
/** When each stone of a row wakes up, from 0 to 1: towards the last stone from both ends, or away from it when it is an end. */
export function wakeOrder(line: readonly number[], last: number): number[] {
  const at = line.indexOf(last), n = line.length - 1;
  if (at <= 0) return line.map((_, i) => i / n);
  if (at === n) return line.map((_, i) => 1 - i / n);
  const far = Math.max(at, n - at);
  return line.map((_, i) => 1 - Math.abs(i - at) / far);
}

export type GomokuRow = { kind: "three" | "four"; cells: number[] };
/** Every three with two free ends and every four with a free end, of both colours. Only a room whose host chose it for practice shows them. */
export function gomokuRows(board: readonly number[], size: number): GomokuRow[] {
  const rows: GomokuRow[] = [];
  board.forEach((stone, at) => {
    if (!stone) return;
    for (const way of WAYS) {
      const [dx, dy] = way, x = at % size, y = Math.floor(at / size);
      const look = (k: number) => { const a = x + dx * k, b = y + dy * k; return a < 0 || b < 0 || a >= size || b >= size ? null : board[b * size + a]; };
      // Each row is counted once, from its first stone.
      if (look(-1) === stone) continue;
      const cells = run(board, size, at, way), free = Number(look(-1) === 0) + Number(look(cells.length) === 0);
      if (cells.length === 3 && free === 2) rows.push({ kind: "three", cells });
      else if (cells.length === 4 && free) rows.push({ kind: "four", cells });
    }
  });
  return rows;
}

export type Tactic = { kind: "three" | "four" | "block"; cells: number[] };
/** What the last stone made or stopped. Only practice shows it: a real match never gives hints. */
export function gomokuTactic(board: readonly number[], size: number, last: number): Tactic | null {
  const own = board[last], free = (i: number | null) => i !== null && !board[i];
  if (!own) return null;
  const beyond = (i: number, dx: number, dy: number) => {
    const x = i % size + dx, y = Math.floor(i / size) + dy;
    return x < 0 || y < 0 || x >= size || y >= size ? null : y * size + x;
  };
  let found: Tactic | null = null;
  for (const way of WAYS) {
    const line = run(board, size, last, way), [dx, dy] = way, open = [free(beyond(line[0], -dx, -dy)), free(beyond(line.at(-1)!, dx, dy))];
    if (line.length === 4 && open.some(Boolean)) return { kind: "four", cells: line };
    if (line.length === 3 && open.every(Boolean)) found = { kind: "three", cells: line };
  }
  if (found) return found;
  for (const way of WAYS) for (const sign of [-1, 1]) {
    const next = beyond(last, way[0] * sign, way[1] * sign);
    if (next === null || !board[next] || board[next] === own) continue;
    const line = run(board, size, next, way);
    if (line.length >= 3 && line.length < 5) return { kind: "block", cells: line };
  }
  return null;
}
