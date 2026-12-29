export type GoSceneState = {
  board: string[];
  moves: number;
  last?: number;
  captures: readonly [number, number];
  dead: number[];
  /** 0 for Black, 1 for White, null for a spectator. */
  own: 0 | 1 | null;
  canPlace: boolean;
  selected: number | null;
};

/** The stone just played and the stones it took, or null when the board changed in any other way. */
export function landedMove(before: GoSceneState, next: GoSceneState) {
  const to = next.last;
  if (next.moves !== before.moves + 1 || to === undefined || before.board.length !== next.board.length || before.board[to] || !next.board[to]) return null;
  return { to, captured: before.board.flatMap((code, i) => (code && !next.board[i] ? [i] : [])) };
}

/** The intersection nearest to a position measured in cells from the centre of the board. */
export function nearestPoint(x: number, z: number, size: number) {
  const column = Math.round(x + (size - 1) / 2), row = Math.round(z + (size - 1) / 2);
  return column < 0 || row < 0 || column >= size || row >= size ? null : row * size + column;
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
