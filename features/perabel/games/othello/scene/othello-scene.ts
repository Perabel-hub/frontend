import * as THREE from "three";
import { boardLayout } from "@/features/perabel/games/board/scene/board-layout";
import { createBoardMarks } from "@/features/perabel/games/board/scene/board-marks";
import { createSides } from "@/features/perabel/games/board/scene/board-sides";
import type { SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { boardTop } from "@/features/perabel/games/board/scene/scene-textures";
import { othelloMove, type OthelloMove, type OthelloPicture } from "@/features/perabel/games/othello/othello-events";
import { countOf } from "@/features/perabel/games/othello/othello-rules";
import { cornerTiming, flipAt, flipTiming, moveLength, placeTiming } from "@/features/perabel/games/othello/othello-timing";
import { createSigns } from "@/features/perabel/games/othello/scene/othello-signs";
import { createTally } from "@/features/perabel/games/othello/scene/othello-tally";
import type { OthelloSound } from "@/features/perabel/games/othello/sound/othello-sound";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { createPile, finishes, upright, type Pose } from "@/features/perabel/games/table/stage/models";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { woodGrain } from "@/features/perabel/games/table/stage/textures";
import { clock } from "@/features/perabel/shared/effects/clock";

export type OthelloState = SceneState & OthelloPicture & {
  /** Who has won, once the last discs have come down. */
  winner: 0 | 1 | "draw" | null;
};
export type OthelloFace = { width: number; height: number; columns: string };

const SHADE = 0x04120b, LIGHT = 0xfffbe8, TRAIL = 0xd9f2c0, GOLD = 0xffd774;
const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Reversi on the shared 3D table. The board is always the one of the last state. A move only changes how its own discs are drawn
 * for a moment, so whatever arrives next is shown at once and nothing waits for a show.
 */
export function buildOthello(stage: Stage, { width, height, columns }: OthelloFace, sound: OthelloSound): TableScene<OthelloState> {
  const { scene, focus, reducedMotion: still, own, invalidate } = stage;
  const layout = boardLayout({ game: "othello", width, height, flipped: false, columns }, stage.compact);
  const { total, cell, across, deep, thickness, tallest, pieces, point, nearest, shown } = layout;

  const side = madeOf(new THREE.MeshStandardMaterial({ map: woodGrain("#5b3018", "#241006", 11, 60), roughness: 0.55 }), "wood");
  const face = boardTop({ game: "othello", width, height, flipped: false, columns }, stage.wait());
  face.anisotropy = stage.anisotropy;
  const top = madeOf(new THREE.MeshStandardMaterial({ map: face, roughness: 0.9 }), "cloth", { depth: 0.7, engraved: 0.3, mirror: 0 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(across, thickness, deep), [side, side, top, side, side, side]);
  board.position.y = -thickness / 2;
  board.castShadow = board.receiveShadow = true;
  scene.add(board);
  const [lacquer] = finishes(pieces.parts("b")) as THREE.MeshPhysicalMaterial[];
  // Less gloss than usual, so that a black disc beside the lamp is not taken for a white one.
  lacquer.roughness = 0.58; lacquer.clearcoat = 0.12;
  own([top, lacquer]);

  // One kind of disc, white on one face and black on the other: a disc that is turned over really shows its other side.
  const discs = createPile(scene, pieces.parts("b"), total), signs = createSigns(scene, 96);
  const beside = createSides(stage, layout), marks = createBoardMarks(stage, layout), tally = createTally(scene, cell * width, -(height / 2 + 0.25) * cell, stage.anisotropy);
  beside.seat(0);
  const thick = pieces.lift, radius = pieces.reach, overDisc = thick * 2 + 0.006;

  let state: OthelloState | undefined, dirty = true;
  /** The move that is being shown, and when it began. */
  let show: { move: OthelloMove; start: number; end: number } | null = null;
  /** What the last move has changed. It stays beside the count until the next one. */
  let more: [number, number] = [0, 0];
  const poses: Pose[] = [], turned = Array.from({ length: total }, () => new THREE.Quaternion()), axis = new THREE.Vector3(), rest = { b: pieces.rest("b"), w: upright };

  function drawMarks(hidden: number | null) { if (state) marks.draw(state, new Set(hidden === null ? [] : [hidden])); }
  function draw(now: number) {
    if (!state) return;
    const { board } = state, t = show ? now - show.start : Infinity, move = show?.move;
    signs.begin();
    poses.length = 0;
    const flips = new Map(move?.flips.map((flip) => [flip.at, flip]));
    let late = 0;
    board.forEach((code, i) => {
      if (!code) return;
      const at = point(i), flip = flips.get(i);
      let turn: THREE.Quaternion = rest[code as "b" | "w"];
      if (move && i === move.to) {
        const fall = part(t, 0, placeTiming.fall), back = part(t, placeTiming.fall, placeTiming.rest);
        at.y += cell * (0.45 * (1 - fall * fall) + 0.022 * Math.sin(Math.PI * back));
        // The shade closes under the disc as it comes down and is gone with the sound of it.
        signs.draw("shade", at.x, 0.005, at.z, cell * (0.78 - 0.16 * fall), SHADE, 0.62 * fall * (1 - smooth(part(t, placeTiming.fall, placeTiming.shade))));
      } else if (flip) {
        const from = flipAt(flip.ring), u = part(t, from, from + flipTiming.one), [x, z] = flip.way;
        if (u < 0.5) late++;
        if (u < 1) {
          // It tips away from the new disc, standing on its edge half way, and is never in the board.
          const angle = Math.PI * (0.35 * u + 0.65 * smooth(u));
          turn = turned[i].setFromAxisAngle(axis.set(z, 0, -x), angle).multiply(rest[code === "b" ? "w" : "b"]);
          at.y = radius * Math.sin(angle) + thick * Math.abs(Math.cos(angle)) + cell * 0.05 * Math.sin(Math.PI * u);
          signs.draw("shade", at.x, 0.005, at.z, cell * 0.56, SHADE, 0.45 * Math.sin(Math.PI * u));
        }
        const gleam = part(t, from + flipTiming.one, from + flipTiming.one + flipTiming.gleam);
        if (gleam > 0 && gleam < 1) signs.draw("gleam", at.x, overDisc, at.z, cell * 0.36, LIGHT, (code === "b" ? 0.19 : 0.5) * Math.sin(Math.PI * gleam), gleam, flip.way);
        signs.draw("square", at.x, 0.0045, at.z, cell * 0.48, TRAIL, 0.11 * smooth(part(t, from - 30, from + 40)) * (1 - smooth(part(t, from + 90, from + flipTiming.one + flipTiming.gleam))));
      }
      poses.push({ at, turn });
    });
    if (move && isCorner(move.to)) {
      const at = point(move.to), u = part(t, placeTiming.fall, cornerTiming);
      if (u > 0) signs.draw("frame", at.x, 0.0085, at.z, cell * 0.5, GOLD, 1 - smooth(u), 0.87);
    }
    signs.end();
    discs.lay(poses);
    drawMarks(move && t < placeTiming.fall ? move.to : null);
    const count = countOf(board);
    // Discs that still show their old side are still counted for it.
    if (move) { count[move.side] -= late; count[1 - move.side] += late; }
    const change: [number, number] = [...more];
    if (move && late) { change[move.side] -= late; change[1 - move.side] += late; }
    tally.show({ count, more: change, winner: state.winner });
    dirty = false;
  }
  const isCorner = (i: number) => [0, width - 1, total - width, total - 1].includes(i);
  function refresh() { dirty = true; invalidate(); }

  return {
    frame: { across, deep, tall: tallest, thick: thickness },
    aside: beside.aside,
    low: true,
    update(next) {
      const before = state;
      state = next;
      if (!next.canPlace) focus.cursor = null;
      if (!before || before.own !== next.own) beside.seat(next.own ?? 0);
      if (!before || before.run !== next.run || before.link !== next.link || before.moves !== next.moves || String(before.board) !== String(next.board)) {
        if (before?.moves !== next.moves) focus.hover = null;
        const move = before ? othelloMove(before, next, width) : null;
        // Whatever was still turning lies where it belongs now.
        show = null;
        more = [0, 0];
        if (move) {
          more[move.side] = move.flips.length + 1;
          more[1 - move.side] = -move.flips.length;
          sound.move(move, { still, side: (move.to % width - (width - 1) / 2) / ((width - 1) / 2) });
          const start = clock.now();
          if (!still) show = { move, start, end: start + Math.max(moveLength(move.flips.at(-1)?.ring ?? 0), isCorner(move.to) ? cornerTiming : 0) };
        } else sound.hush();
        beside.show(next);
      }
      refresh();
    },
    step(now) {
      if (show && now >= show.end) { show = null; dirty = true; }
      if (show || dirty) draw(now);
      return !!show;
    },
    settle() {},
    refocus: refresh,
    active: () => !!state?.canPlace,
    pick({ at }) {
      // A disc stands above the board, so it is looked for from its top down before the square behind it.
      for (const y of [tallest, tallest / 2, 0]) {
        const hit = at(y), i = hit && nearest(hit);
        if (hit && i !== null && (!y || (state?.board[i] && hit.distanceTo(point(i, y)) <= radius))) return i;
      }
      return null;
    },
    walk(from, x, z) {
      if (from === null) return shown(Math.floor(height / 2) * width + Math.floor(width / 2));
      const inside = (at: number, size: number) => Math.min(size - 1, Math.max(0, at));
      return inside(Math.floor(from / width) + z, height) * width + inside(from % width + x, width);
    },
    dispose() { show = null; tally.dispose(); },
  };
}
