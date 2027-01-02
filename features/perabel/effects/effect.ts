import type { ComponentType } from "react";
import type { BoardView, GameType, GomokuView, TableGameView } from "@/features/perabel/shared/types";

/** Who plays in a show, and the id that sets one run of it apart from the next. The viewer always has the first seat. */
export type Cast = { id: string; players: string[]; now: number };
export type AnyGame = TableGameView | BoardView | GomokuView;
/** One state of a match, and for how many milliseconds it is seen before the next one. */
export type Shot = { wait: number; game: AnyGame };
/**
 * A show that an administrator can play. It is told as the states which the server would send one after the other,
 * so the game itself shows its own animations and sounds, and a change of those needs no change here.
 */
export type Effect = { group: string; name: string; players: number; /** How long its last state is looked at before the next show may begin. */ rest?: number; shots: (cast: Cast) => Shot[];
  /** For a show in which the viewer may press something: the states that follow, as the server would have answered. */
  answer?: (shown: AnyGame, action: Record<string, unknown>) => Shot[] | null };
/** What a game lets an administrator do beyond choosing a show. All of it is optional. */
export type EffectTools = {
  /** Its shows take their chance from `luck`, so the same seed shows the same again. */
  seeded?: boolean;
  /** Chooses how much flies, whatever the device could do. Null gives the choice back to the device. */
  force?: (level: "low" | "medium" | "high" | "most" | null) => void;
  measure?: (on: boolean) => void;
  read?: () => { particles: number; bodies: number; calls: number; triangles: number; textures: number; geometries: number } | null;
  /** Sounds that can be heard without their show. */
  sounds?: readonly { id: string; name: string }[];
  hear?: (id: string) => void;
  /** More than that: a part of the panel in which a game compares and measures its sounds. */
  bench?: () => Promise<ComponentType>;
};

/** How long the empty table is seen before something happens. */
export const BEFORE = 700;
/** The last state stays until something else is chosen. */
const STAY = 0;

type Change<View, Hand> = { view?: Partial<View>; hand?: Hand | null; turn?: number[] } & Partial<Omit<TableGameView<View, Hand>, "view" | "hand" | "id" | "type" | "turnIds">>;
/** Writes down a match on the shared table. Every `then` changes what it names and keeps everything else. */
export function tableReel<View extends object, Hand = null>(type: GameType, { id, players, now }: Cast, view: View, { turn = [], ...start }: Omit<Change<View, Hand>, "view"> = {}) {
  let game: TableGameView<View, Hand> = {
    id, type, phase: "playing", players, stage: "play", step: 0, turnSeconds: 0, startedAt: now, finishedAt: null, absent: [], scores: players.map(() => 0),
    winnerIds: [], result: "", log: [], options: {}, hand: null, ...start, turnIds: turn.map((seat) => players[seat]), view,
  };
  const shots: Shot[] = [{ wait: BEFORE, game: game as TableGameView }];
  const reel = {
    shots,
    get view() { return game.view; },
    then(wait: number, { view: changed, turn: next, ...more }: Change<View, Hand>) {
      game = { ...game, ...more, step: game.step + 1, view: { ...game.view, ...changed }, turnIds: next ? next.map((seat) => players[seat]) : game.turnIds };
      shots.push({ wait, game: game as TableGameView });
      return reel;
    },
    /** The match ends, and these seats have won it. */
    end(winners: number[], result: string, change: Change<View, Hand> = {}) {
      return reel.then(STAY, { ...change, phase: "finished", turn: [], finishedAt: now + 754_000, winnerIds: winners.map((seat) => players[seat]), result });
    },
  };
  return reel;
}

type Ply = { from?: number; to?: number; pass?: boolean; /** What stands on the board apart from the piece that moves. */ also?: Record<number, string>; becomes?: string };
const SIZES = { chess: [8, 8], janggi: [9, 10], othello: [8, 8], go: [9, 9] } as const;
/** Reads a board from its rows, a dot being an empty place. */
export const boardOf = (rows: string[]) => rows.flatMap((row) => [...row].map((piece) => (piece === "." ? "" : piece)));
/** Writes down a board game. `first` is the seat that moves next. */
export function boardReel(type: BoardView["type"], { id, players, now }: Cast, board: string[], { first = 0, ...start }: { first?: number } & Partial<BoardView> = {}) {
  const [width, height] = SIZES[type];
  let game: BoardView = {
    id, type, phase: "playing", players, width, height, board, moves: [], legalMoves: [], turnId: players[first], winnerId: null, result: "", startedAt: now, finishedAt: null,
    passes: 0, captures: [0, 0], turnSeconds: 0, ...start,
  };
  const shots: Shot[] = [{ wait: BEFORE, game }];
  const reel = {
    shots,
    get game() { return game; },
    move(wait: number, { from, to, pass, also = {}, becomes }: Ply, more: Partial<BoardView> = {}) {
      const next = [...game.board], side = players.indexOf(game.turnId);
      if (to !== undefined) next[to] = becomes ?? (from === undefined ? side ? "w" : "b" : next[from]);
      if (from !== undefined) next[from] = "";
      for (const [at, piece] of Object.entries(also)) next[Number(at)] = piece;
      const move = pass ? { pass } : from === undefined ? { to } : { from, to };
      game = { ...game, board: next, moves: [...game.moves, move], turnId: players[1 - side], ...more };
      shots.push({ wait, game });
      return reel;
    },
    end(winner: number | null, result: string): Partial<BoardView> {
      return { phase: "finished", turnId: "", winnerId: winner === null ? null : players[winner], result, finishedAt: now + 754_000 };
    },
  };
  return reel;
}
