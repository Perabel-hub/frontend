export type SceneGame = "go" | "gomoku" | "othello" | "chess" | "janggi";

export type SceneState = {
  /** "b" and "w" for stones; upper and lower case letters for the pieces of the first and second player. */
  board: string[];
  moves: number;
  last?: number;
  from?: number;
  /** 0 for the first player, 1 for the second, null for a spectator. */
  own: 0 | 1 | null;
  canPlace: boolean;
  selected: number | null;
  /** Places the server allows next, shown on the board. */
  hints?: number[];
  check?: number;
  captures?: readonly [number, number];
  dead?: number[];
  forbidden?: number[];
  /** The move number of each stone, or absent while the order is hidden. */
  numbers?: number[];
  winning?: number[];
  /** An attacked king while it is called out, who attacks it and the ways out that are closed. */
  threat?: { king: number; attackers: number[]; escapes: { at: number; by: number[] }[] };
  /** The empty points that belong to each player of Go. */
  territory?: [number[], number[]];
  /** The match is over and its points are being counted. */
  counting?: boolean;
  /** The player whose stones celebrate. */
  cheer?: number;
};

type Slide = { from: number; to: number; code: string };
export type BoardChange = { to: number; slides: Slide[]; captured: number[]; flipped: number[] };

/** What a single move did to the board, or null when the board changed in any other way. */
export function boardChange(before: SceneState, next: SceneState): BoardChange | null {
  const { last: to, from } = next, was = before.board, now = next.board;
  if (next.moves !== before.moves + 1 || to === undefined || was.length !== now.length || !now[to]) return null;
  const emptied = was.flatMap((code, i) => (code && !now[i] ? [i] : []));
  if (from === undefined) {
    if (was[to]) return null;
    return { to, slides: [], captured: emptied, flipped: was.flatMap((code, i) => (code && now[i] && now[i] !== code ? [i] : [])) };
  }
  if (!was[from]) return null;
  const slides = [{ from, to, code: was[from] }];
  const captured = was[to] ? [to] : [];
  // Castling also moves a rook; a pawn taken in passing leaves a square nobody moved to.
  for (const i of emptied.filter(i => i !== from)) {
    const landed = now.findIndex((code, k) => k !== to && code === was[i] && !was[k]);
    if (landed >= 0) slides.push({ from: i, to: landed, code: was[i] });
    else captured.push(i);
  }
  return { to, slides, captured, flipped: [] };
}

/** The cell nearest to a position measured in cells from the centre of the board. */
export function nearestPoint(x: number, z: number, width: number, height = width) {
  const column = Math.round(x + (width - 1) / 2), row = Math.round(z + (height - 1) / 2);
  return column < 0 || row < 0 || column >= width || row >= height ? null : row * width + column;
}

const armies = { chess: "qrrbbnnpppppppp", janggi: "rrccnneeaappppp" };

/** The pieces each player has taken. A missing pawn that was promoted is not a captured one. */
export function takenPieces(board: string[], game: keyof typeof armies): [string[], string[]] {
  const missing = (upper: boolean) => {
    const left = board.filter(code => code && (code === code.toUpperCase()) === upper).map(code => code.toLowerCase());
    const lost: string[] = [];
    for (const kind of armies[game]) {
      const i = left.indexOf(kind);
      if (i < 0) lost.push(kind); else left.splice(i, 1);
    }
    for (const kind of left) if (kind !== "k" && lost.includes("p")) lost.splice(lost.indexOf("p"), 1);
    return lost.map(kind => (upper ? kind.toUpperCase() : kind));
  };
  return [missing(false), missing(true)];
}

/** Keeps pieces already beside the board where they are and adds the new ones at the end. */
export function keepOrder(shown: string[], next: string[]) {
  const added = [...next];
  const kept = shown.filter(code => {
    const i = added.indexOf(code);
    if (i >= 0) added.splice(i, 1);
    return i >= 0;
  });
  return [...kept, ...added];
}

/** Loose layers of stones resting inside a round lid. */
export function lidSpots(lid: number, radius: number, height: number, layers = 5) {
  const spots: [number, number, number][] = [];
  for (let layer = 0; layer < layers; layer++) {
    for (let k = 0; ; k++) {
      const r = k ? radius * 1.75 * Math.sqrt(k) : 0;
      if (r + radius > lid) break;
      const angle = k * 2.39996 + layer * 1.1;
      spots.push([Math.cos(angle) * r, height * (1 + layer * 1.7), Math.sin(angle) * r]);
    }
  }
  return spots;
}
