import * as THREE from "three";
import { boardLayout } from "@/features/perabel/games/board/scene/board-layout";
import { createBoardMarks } from "@/features/perabel/games/board/scene/board-marks";
import { createSides } from "@/features/perabel/games/board/scene/board-sides";
import { boardChange, type BoardChange, type SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { boardTop, type BoardFace } from "@/features/perabel/games/board/scene/scene-textures";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { createPiles, faded, finishes, model } from "@/features/perabel/games/table/stage/models";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { woodGrain } from "@/features/perabel/games/table/stage/textures";
import { clamp } from "@/features/perabel/games/table/stage/view";

const LIFT_MS = 520;
const DROP_MS = 230;
const FLIP_MS = 420;
const hinge = new THREE.Vector3(0, 0, 1);

/** The five board games: a board, its pieces and what lies beside it. */
export function buildBoard(stage: Stage, face: BoardFace): TableScene<SceneState> {
  const { scene, motion, focus, reducedMotion, own, onLand, invalidate } = stage;
  const layout = boardLayout(face, stage.compact);
  const { game, width, height, placing, total, cell, across, deep, thickness, tallest, pieces, shown, point, nearest } = layout;

  const pale = game === "go" || game === "gomoku" || game === "janggi";
  const side = madeOf(new THREE.MeshStandardMaterial({ map: pale ? woodGrain("#c99350", "#7b4a1c", 11, 60) : woodGrain("#5b3018", "#241006", 11, 60), roughness: 0.55 }), "wood");
  const topTexture = boardTop(face, stage.wait());
  topTexture.anisotropy = stage.anisotropy;
  const top = madeOf(new THREE.MeshStandardMaterial({ map: topTexture, roughness: game === "othello" ? 0.9 : 0.62 }), game === "othello" ? "cloth" : "wood",
    { depth: 0.7, engraved: 0.3, mirror: game === "othello" ? 0 : game === "chess" ? 0.5 : 0.25 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(across, thickness, deep), [side, side, top, side, side, side]);
  board.position.y = -thickness / 2;
  board.castShadow = board.receiveShadow = true;
  scene.add(board);
  own([top, ...pieces.codes.flatMap(code => finishes(pieces.parts(code)))]);

  const { rest } = pieces;
  const placed = createPiles(scene, pieces.codes, pieces.parts, placing ? total : 16, { rest });
  const dead = game === "go" ? createPiles(scene, pieces.codes, code => {
    const parts = faded(pieces.parts(code), 0.38);
    own(finishes(parts));
    return parts;
  }, total, { rest, shadows: false }) : null;
  const beside = createSides(stage, layout), marks = createBoardMarks(stage, layout);
  beside.seat(0);

  let state: SceneState | undefined;
  /** The places of pieces that are still in the air. */
  let hidden = new Set<number>();
  /** Something jumped in the last picture, so it still has to come down. */
  let lifted = false;

  function drawPieces() {
    if (!state) return;
    const { board, selected, dead: taken } = state;
    const items = board.flatMap((code, i) => {
      if (!code || hidden.has(i)) return [];
      // A piece in hand is held a little above its square.
      const lifted = !placing && selected === i ? cell * 0.16 : 0;
      return [{ code, pose: { at: point(i, pieces.lift + lifted + marks.lift(i)) }, off: !!taken?.includes(i) }];
    });
    placed.lay(items.filter(item => !item.off));
    dead?.lay(items.filter(item => item.off));
  }
  function drawMarks() {
    if (state) marks.draw(state, hidden);
    invalidate();
  }
  function settle() {
    hidden = new Set();
    drawPieces();
    if (state) beside.show(state);
    drawMarks();
  }

  type Way = { duration: number; arc?: number; delay?: number; scale?: number; spin?: number; done?: () => void };
  function fly(code: string, from: THREE.Vector3, to: THREE.Vector3, { scale, spin, ...way }: Way) {
    const turn = rest(code);
    motion.fly(model(pieces.parts(code)), { from: { at: from, turn }, to: { at: to, turn, scale }, spin: spin ? { axis: hinge, angle: spin } : undefined, ...way });
  }
  function animate(before: SceneState, next: SceneState, { to, slides, captured, flipped }: BoardChange) {
    const code = next.board[to];
    const player = placing ? (code === "w" ? 1 : 0) : code === code.toUpperCase() ? 0 : 1;
    const land = () => onLand(placing ? player === 1 : player === 0);
    hidden = new Set([to, ...flipped, ...slides.map(slide => slide.to)]);
    drawPieces();
    beside.show(next, captured.length, player);
    let landed = DROP_MS;
    if (!slides.length) {
      const from = point(to).add(new THREE.Vector3(0, 1.5, (player === (next.own ?? 0) ? 1 : -1) * 0.7));
      fly(code, from, point(to), { duration: DROP_MS, done: land });
    }
    slides.forEach((slide, k) => {
      const from = point(slide.from), rest = point(slide.to);
      const duration = 260 + Math.min(260, from.distanceTo(rest) * 40);
      if (!k) landed = duration;
      // Knights, castling rooks and Janggi cannons pass over other pieces.
      const leaps = k > 0 || "nNcC".includes(slide.code);
      fly(slide.code, from, rest, { duration, arc: leaps ? tallest * 0.9 : Math.max(0.18, tallest * 0.22), delay: k * 140, done: k ? undefined : land });
    });
    for (const i of flipped) {
      const delay = DROP_MS + 45 * (point(to).distanceTo(point(i)) / cell);
      fly(next.board[i], point(i), point(i), { duration: FLIP_MS, arc: cell * 0.5, delay, spin: Math.PI });
    }
    captured.forEach((i, k) => {
      const taken = beside.taken(player, k, captured.length);
      if (taken) fly(before.board[i], point(i), taken.to, { duration: LIFT_MS, arc: 1.8, delay: landed * (slides.length ? 0.6 : 1) + 40 + Math.min(k * 45, 500), scale: taken.scale });
    });
  }

  /** Before the points are counted, dead stones go to the prisoners of the player who took them. */
  function clearDead(before: SceneState, next: SceneState) {
    const gone = [0, 0];
    beside.show({ ...next, captures: before.captures });
    before.board.forEach((code, i) => {
      if (!code || next.board[i]) return;
      const player = code === "b" ? 1 : 0, k = gone[player]++, taken = beside.taken(player, k, 0);
      if (taken) fly(code, point(i), taken.to, { duration: LIFT_MS, arc: 1.8, delay: Math.min(k * 45, 380), scale: taken.scale });
    });
  }

  return {
    // Tall pieces are seen from higher up, so that they do not hide the squares behind them.
    frame: { across, deep, tall: tallest, thick: thickness, tilt: game === "chess" ? 0.5 : undefined },
    aside: beside.aside,
    low: placing,
    update(next) {
      const before = state;
      state = next;
      if (!next.canPlace) focus.cursor = null;
      const same = before && before.moves === next.moves && before.board.every((code, i) => code === next.board[i]) &&
        String(before.dead) === String(next.dead) && String(before.captures) === String(next.captures);
      if (!before || before.own !== next.own) beside.seat(next.own ?? 0);
      if (String(before?.winning) !== String(next.winning)) marks.win(next.winning ?? [], !reducedMotion && !!before);
      const called = (state: SceneState) => JSON.stringify([state.threat, state.territory, state.counting, state.cheer]);
      if (!before ? next.threat || next.territory : called(before) !== called(next)) marks.call(next, !reducedMotion && !!before);
      // Becoming able to move, or picking a piece up, never interrupts a stone in the air.
      if (same) {
        drawPieces();
        drawMarks();
        return;
      }
      if (before && before.moves !== next.moves) focus.hover = null;
      motion.clear();
      settle();
      const change = before && boardChange(before, next);
      if (!change) {
        if (before && next.counting && !before.counting && !reducedMotion) clearDead(before, next);
        return;
      }
      if (reducedMotion) {
        const code = next.board[change.to];
        onLand(placing ? code === "w" : code === code.toUpperCase());
      } else {
        animate(before, next, change);
        drawMarks();
      }
    },
    step(now) {
      const moving = marks.step(now);
      // The stones of a won row, an attacked king and the winner's stones after counting jump off the board.
      if ((state?.winning?.length || state?.threat || state?.cheer !== undefined) && (moving || lifted) && (!motion.busy || state?.threat)) drawPieces();
      lifted = moving;
      return moving;
    },
    settle,
    refocus: drawMarks,
    active: () => !!state?.canPlace,
    pick({ ray, at }) {
      const find = (y: number) => { const hit = at(y); return hit && nearest(hit); };
      // Chessmen are slim and tall, so only their real outline counts; the square behind stays within reach.
      if (game === "chess") {
        const [found] = ray.intersectObjects(placed.meshes, false);
        if (!found) return find(0);
        const matrix = new THREE.Matrix4();
        (found.object as THREE.InstancedMesh).getMatrixAt(found.instanceId!, matrix);
        return nearest(new THREE.Vector3().setFromMatrixPosition(matrix));
      }
      // A piece stands above the board, so look for one from its top down before the wood behind it.
      for (let k = 8; k > 0; k--) {
        const y = tallest * k / 8, hit = at(y), i = hit && nearest(hit), code = i !== null && state?.board[i];
        if (hit && code && pieces.height(code) >= y && hit.distanceTo(point(i, y)) <= pieces.reach) return i;
      }
      return find(0);
    },
    walk(from, x, z) {
      if (from === null) return shown(Math.floor(height / 2) * width + Math.floor(width / 2));
      const i = shown(from);
      return shown(clamp(Math.floor(i / width) + z, 0, height - 1) * width + clamp(i % width + x, 0, width - 1));
    },
  };
}
