import * as THREE from "three";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import type { SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { numberSheet } from "@/features/perabel/games/board/scene/scene-textures";
import { createMark, createMarks, createTurnMark, flat, glow, plate, ring } from "@/features/perabel/games/table/stage/marks";
import { faded, finishes, model } from "@/features/perabel/games/table/stage/models";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

const WIN_STEP_MS = 75;

/** Everything drawn on the board that is not a piece: the last move, hints, check, move numbers and the winning line. */
export function createBoardMarks({ scene, focus, own, anisotropy, motion }: Stage, { game, width, placing, total, cell, across, deep, pieces, point }: BoardLayout) {
  const mark = (geometry: THREE.BufferGeometry, material: THREE.Material) => createMark(scene, geometry, material);
  const marks = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const lay = createMarks(scene, geometry, material, total);
    return (cells: number[], y: number) => lay(cells.map(i => point(i, y)));
  };
  const band = (inner: number, outer: number) => ring(cell * inner, cell * outer);
  const lastMark = placing ? mark(band(0.14, 0.215), glow(0xff5b35))
    : game === "chess" ? mark(plate(cell), glow(0xffcf4a, 0.4)) : mark(band(0.52, 0.6), glow(0xe8872e, 0.9));
  const selectedMark = game === "chess" ? mark(plate(cell), glow(0xffe27a, 0.62)) : mark(band(0.5, 0.62), glow(0xfff0b0));
  const target = mark(band(0.485, 0.55), glow(0xfff2d6));
  const checkMark = mark(band(0.5, 0.66), glow(0xf0442c));
  const dots = marks(flat(new THREE.CircleGeometry(cell * 0.13, 28)), game === "othello" ? glow(0xf7f7d6, 0.42) : glow(0x1d5a45, 0.85));
  const dotRims = marks(band(0.13, 0.155), glow(0xfff8e0, 0.85));
  const prey = marks(band(0.45, 0.52), glow(0xe2452f, 0.95));
  const crosses = [Math.PI / 4, -Math.PI / 4].map(angle => marks(flat(new THREE.PlaneGeometry(cell * 0.46, cell * 0.085).rotateZ(angle)), glow(0xc22d1c)));
  const halos = marks(band(0.4, 0.475), glow(0xffd45e));
  const winLine = mark(plate(1, cell * 0.09), glow(0xffd45e, 0.9)).mesh;
  const numbers = game === "gomoku" ? numberSheet(width) : null;
  const numberMark = numbers && mark(plate(across, deep), new THREE.MeshBasicMaterial({ map: numbers.texture, transparent: true, depthWrite: false })).mesh;
  if (numbers) numbers.texture.anisotropy = anisotropy;
  const turnMark = createTurnMark(scene, across, deep);
  const ghosts = placing ? pieces.codes.map(code => {
    const parts = faded(pieces.parts(code), 0.62), ghost = model(parts, false);
    own(finishes(parts));
    ghost.quaternion.copy(pieces.rest(code));
    ghost.visible = false;
    scene.add(ghost);
    return ghost;
  }) : [];

  let winning: number[] = [], winStart = 0, winDone = true;
  /** Rings the winning stones one after another and draws the line through them. */
  function drawWin(now: number) {
    const progress = !winning.length ? 0 : winDone ? 1 : Math.min(1, Math.max(0, now - winStart) / (winning.length * WIN_STEP_MS + 260));
    winDone ||= progress === 1;
    const y = pieces.height("b");
    halos(winning.slice(0, Math.ceil(progress * winning.length)), y * 0.75);
    winLine.visible = progress > 0;
    if (!winLine.visible) return;
    const from = point(winning[0], y + 0.02), to = point(winning.at(-1)!, y + 0.02), span = to.clone().sub(from);
    winLine.scale.x = Math.max(0.001, span.length() * progress);
    winLine.rotation.y = -Math.atan2(span.z, span.x);
    winLine.position.copy(from).addScaledVector(span, progress / 2);
  }

  return {
    /** `hidden` are the places of pieces still in the air. */
    draw(state: SceneState, hidden: Set<number>) {
      const { board, last, selected, hints = [], check, forbidden = [], canPlace } = state;
      const spot = (i: number | null | undefined, y: number) => (i === null || i === undefined ? null : point(i, y));
      const lastSeen = last !== undefined && !hidden.has(last) && board[last] && !state.numbers && !state.winning?.length ? last : null;
      lastMark.show(spot(lastSeen, placing ? pieces.height(board[last ?? 0] || "b") + 0.008 : 0.007));
      selectedMark.show(spot(placing ? null : selected, 0.009));
      checkMark.show(spot(check, 0.011));
      const free = hints.filter(i => !board[i]);
      dots(free, 0.01);
      dotRims(free, 0.012);
      prey(hints.filter(i => board[i]), 0.012);
      for (const cross of crosses) cross(forbidden, 0.01);
      turnMark.visible = canPlace;

      const chosen = canPlace ? (placing ? selected : null) ?? focus.cursor : null;
      const at = canPlace ? chosen ?? focus.hover : null;
      const open = at !== null && !board[at] && !forbidden.includes(at) && (game !== "othello" || hints.includes(at));
      ghosts.forEach((ghost, side) => {
        ghost.visible = open && side === (state.own ?? 0);
        if (ghost.visible) ghost.position.copy(point(at!));
      });
      target.show(spot(chosen, 0.013));
      if (numbers && numberMark) {
        numberMark.visible = !!state.numbers && !motion.busy;
        numberMark.position.y = pieces.height("b") + 0.012;
        if (numberMark.visible) numbers.write(board, state.numbers!);
      }
    },
    /** Shows the winning line at once, or lets it grow after `delay`. */
    win(cells: number[], delay: number | null) {
      winning = [...cells].sort((a, b) => a - b);
      winDone = delay === null;
      winStart = performance.now() + (delay ?? 0);
      drawWin(performance.now());
    },
    step(now: number) {
      if (!winDone) drawWin(now);
      return !winDone;
    },
  };
}
