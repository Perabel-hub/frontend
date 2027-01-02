import type { BoardView } from "@/features/perabel/shared/types";

/** What decides whether a move has just been played, or the board is only to be shown as it is. */
export type OthelloPicture = {
  /** One match, also after a move was taken back. */
  run: string;
  /** Grows whenever the connection has come back. What was missed meanwhile is not played. */
  link: number;
  board: string[]; moves: number; last?: number;
};
export type Flip = { at: number; /** How many squares it lies from the new disc. */ ring: number; /** Away from the new disc. */ way: [x: number, z: number] };
export type OthelloMove = { to: number; side: 0 | 1; flips: Flip[] };

/** The move that leads from one picture to the next, with the discs that really changed, or null if nothing is to be played. */
export function othelloMove(before: OthelloPicture, next: OthelloPicture, width = 8): OthelloMove | null {
  const to = next.last;
  if (before.run !== next.run || before.link !== next.link || next.moves !== before.moves + 1 || to === undefined) return null;
  const code = next.board[to];
  if (before.board.length !== next.board.length || before.board[to] || !code) return null;
  const flips: Flip[] = [];
  for (let i = 0; i < next.board.length; i++) {
    if (i === to || before.board[i] === next.board[i]) continue;
    // Something else has happened to the board, so it is not told as this move.
    if (!before.board[i] || next.board[i] !== code) return null;
    const x = i % width - to % width, z = Math.floor(i / width) - Math.floor(to / width), far = Math.hypot(x, z);
    flips.push({ at: i, ring: Math.max(Math.abs(x), Math.abs(z)), way: [x / far, z / far] });
  }
  return { to, side: code === "w" ? 1 : 0, flips: flips.sort((a, b) => a.ring - b.ring || a.at - b.at) };
}

/** The player who was passed over after the last move (0 or 1), or null. The server gives the turn back to whoever has just played. */
export function passedOver({ phase, moves, board, players, turnId }: Pick<BoardView, "phase" | "moves" | "board" | "players" | "turnId">): 0 | 1 | null {
  const to = moves.at(-1)?.to;
  if (phase !== "playing" || to === undefined || !board[to]) return null;
  const side = board[to] === "w" ? 1 : 0;
  return players[side] === turnId ? side ? 0 : 1 : null;
}
