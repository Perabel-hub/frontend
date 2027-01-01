import * as THREE from "three";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import { createMark, flat, glow, plate, ring } from "@/features/perabel/games/table/stage/marks";

const GOLD = 0xffcf5c, INK = 0x2c170a;
const outline = (points: number[][]) => points.map(([x, y]) => new THREE.Vector2(x, y));

/** A square frame, `inner` and `outer` being half its width. */
function frame(inner: number, outer: number) {
  const square = (r: number) => outline([[-r, -r], [r, -r], [r, r], [-r, r]]), shape = new THREE.Shape(square(outer));
  shape.holes.push(new THREE.Path(square(inner).reverse()));
  return flat(new THREE.ShapeGeometry(shape));
}
/** Four corners that hold a square. */
function corners(edge: number, long: number, wide: number) {
  return flat(new THREE.ShapeGeometry([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => new THREE.Shape(outline(
    [[edge, edge], [edge - long, edge], [edge - long, edge - wide], [edge - wide, edge - wide], [edge - wide, edge - long], [edge, edge - long]].map(([a, b]) => [a * x, b * y]))))));
}
/** A ring with eight sides that stands like a Janggi piece. */
const octagon = (inner: number, outer: number) => flat(new THREE.RingGeometry(inner, outer, 8, 1, Math.PI / 8));

/**
 * The last move, drawn as a part of each board: brass set into the squares of the chessboard, a gold and ink outline
 * in the shape of a Janggi piece, chalk corners on the felt of Reversi, and a ring on the stone in Go.
 */
export function createLastMark(scene: THREE.Scene, { game, cell, pieces, point }: BoardLayout) {
  type Sign = { mark: ReturnType<typeof createMark>; y: number };
  const sign = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number): Sign => ({ mark: createMark(scene, geometry, material), y });
  const brass = () => glow(GOLD), ink = () => glow(INK, 0.85);
  // The first list lies where the move ended, the second where it began.
  const [here, there]: [Sign[], Sign[]] =
    game === "chess" ? [
      [sign(plate(cell), glow(0xf3b63a, 0.34), 0.005), sign(frame(cell * 0.4, cell * 0.485), glow(0x3a1d0a, 0.8), 0.006), sign(frame(cell * 0.415, cell * 0.47), brass(), 0.007)],
      [sign(plate(cell), glow(0xf3b63a, 0.2), 0.005), sign(corners(cell * 0.47, cell * 0.2, cell * 0.045), brass(), 0.007)],
    ] : game === "janggi" ? [
      [sign(octagon(cell * 0.47, cell * 0.625), ink(), 0.006), sign(octagon(cell * 0.49, cell * 0.59), brass(), 0.008)],
      [sign(octagon(cell * 0.27, cell * 0.36), ink(), 0.006), sign(octagon(cell * 0.285, cell * 0.335), brass(), 0.008)],
    ] : game === "othello" ? [
      [sign(plate(cell * 0.96), glow(0xd9f2c0, 0.17), 0.005), sign(corners(cell * 0.45, cell * 0.17, cell * 0.05), glow(0xfff3c4), 0.007)], [],
    ] : game === "go" ? [[sign(ring(cell * 0.14, cell * 0.215), glow(0xff5b35), pieces.lift * 2 + 0.008)], []] : [[], []];
  return (at: number | null, from: number | null, code: string) => {
    // The outline fits the piece: a king is wide, a soldier small.
    const size = game !== "janggi" ? 1 : /k/i.test(code) ? 1.09 : /p/i.test(code) ? 0.84 : 1;
    for (const [signs, i] of [[here, at], [there, from]] as const) for (const { mark, y } of signs) {
      mark.show(i === null ? null : point(i, y));
      if (signs === here) mark.mesh.scale.setScalar(size);
    }
  };
}
