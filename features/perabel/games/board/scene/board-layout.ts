import * as THREE from "three";
import { createPieces } from "@/features/perabel/games/board/scene/scene-pieces";
import { nearestPoint } from "@/features/perabel/games/board/scene/scene-state";
import type { BoardFace } from "@/features/perabel/games/board/scene/scene-textures";

/** The longer side of every board, with its margin. */
const BOARD = 10;

/** Sizes and places on one board. A board seen by the second player is turned round. */
export function boardLayout({ game, width, height, flipped }: BoardFace, compact: boolean) {
  // Stones are put down; chess and Janggi pieces are moved.
  const placing = game === "go" || game === "gomoku" || game === "othello";
  const total = width * height, cell = BOARD / (Math.max(width, height) + 1);
  const pieces = createPieces(game, cell, compact);
  const shown = (i: number) => (flipped ? total - 1 - i : i);
  return {
    game, width, height, placing, total, cell, pieces, shown,
    across: cell * (width + 1),
    deep: cell * (height + 1),
    thickness: game === "go" || game === "gomoku" ? 0.85 : 0.5,
    tallest: Math.max(...pieces.codes.map(pieces.height)),
    /** The middle of a square or crossing, at the height where a piece rests unless told otherwise. */
    point: (i: number, y = pieces.lift) =>
      new THREE.Vector3((shown(i) % width - (width - 1) / 2) * cell, y, (Math.floor(shown(i) / width) - (height - 1) / 2) * cell),
    nearest(at: THREE.Vector3) {
      const i = nearestPoint(at.x / cell, at.z / cell, width, height);
      return i === null ? null : shown(i);
    },
  };
}
export type BoardLayout = ReturnType<typeof boardLayout>;
