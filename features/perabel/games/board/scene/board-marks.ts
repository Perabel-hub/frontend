import * as THREE from "three";
import { createLastMark } from "@/features/perabel/games/board/scene/last-mark";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import type { SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { createTerritoryShow } from "@/features/perabel/games/board/scene/territory-show";
import { createThreatShow } from "@/features/perabel/games/board/scene/threat-show";
import { createMark, createMarks, createTurnMark, flat, glow, plate, ring } from "@/features/perabel/games/table/stage/marks";
import { faded, finishes, model } from "@/features/perabel/games/table/stage/models";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** Everything drawn on the board that is not a piece: the last move, hints and check. */
export function createBoardMarks({ scene, focus, own }: Stage, layout: BoardLayout) {
  const { game, placing, total, cell, across, deep, pieces, point } = layout;
  const mark = (geometry: THREE.BufferGeometry, material: THREE.Material) => createMark(scene, geometry, material);
  const marks = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const lay = createMarks(scene, geometry, material, total);
    return (cells: number[], y: number) => lay(cells.map(i => point(i, y)));
  };
  const band = (inner: number, outer: number) => ring(cell * inner, cell * outer);
  const markLast = createLastMark(scene, layout);
  const selectedMark = game === "chess" ? mark(plate(cell), glow(0xffe27a, 0.62)) : mark(band(0.5, 0.62), glow(0xfff0b0));
  const target = mark(band(0.485, 0.55), glow(0xfff2d6));
  const checkMark = mark(band(0.5, 0.66), glow(0xf0442c));
  const dots = marks(flat(new THREE.CircleGeometry(cell * 0.13, 28)), game === "othello" ? glow(0xf7f7d6, 0.42) : glow(0x1d5a45, 0.85));
  const dotRims = marks(band(0.13, 0.155), glow(0xfff8e0, 0.85));
  const prey = marks(band(0.45, 0.52), glow(0xe2452f, 0.95));
  const threat = game === "chess" || game === "janggi" ? createThreatShow(scene, layout) : null;
  const territory = game === "go" ? createTerritoryShow(scene, own, layout) : null;
  const turnMark = createTurnMark(scene, across, deep);
  const ghosts = placing ? pieces.codes.map(code => {
    const parts = faded(pieces.parts(code), 0.62), ghost = model(parts, false);
    own(finishes(parts));
    ghost.quaternion.copy(pieces.rest(code));
    ghost.visible = false;
    scene.add(ghost);
    return ghost;
  }) : [];

  return {
    /** `hidden` are the places of pieces still in the air. */
    draw(state: SceneState, hidden: Set<number>) {
      const { board, last, from, selected, hints = [], check, canPlace } = state;
      const spot = (i: number | null | undefined, y: number) => (i === null || i === undefined ? null : point(i, y));
      const lastSeen = last !== undefined && !hidden.has(last) && board[last] ? last : null;
      markLast(state.counting ? null : lastSeen, lastSeen === null ? null : from ?? null, board[last ?? 0] ?? "");
      selectedMark.show(spot(placing ? null : selected, 0.009));
      checkMark.show(spot(check, 0.011));
      const free = hints.filter(i => !board[i]);
      dots(free, 0.01);
      dotRims(free, 0.012);
      prey(hints.filter(i => board[i]), 0.012);
      turnMark.visible = canPlace;

      const chosen = canPlace ? (placing ? selected : null) ?? focus.cursor : null;
      const at = canPlace ? chosen ?? focus.hover : null;
      const open = at !== null && !board[at] && (game !== "othello" || hints.includes(at));
      ghosts.forEach((ghost, side) => {
        ghost.visible = open && side === (state.own ?? 0);
        if (ghost.visible) ghost.position.copy(point(at!));
      });
      target.show(spot(chosen, 0.013));
    },
    /** `live` lets it move; a match that is opened again shows the end at once. */
    call(state: SceneState, live: boolean) {
      threat?.show(state.threat, live);
      territory?.show(state, live);
    },
    /** How far a stone or king has jumped off the board. */
    lift: (i: number) => (threat?.lift(i) ?? 0) + (territory?.lift(i) ?? 0),
    step(now: number) {
      const going = [threat, territory].map(show => show?.step(now) ?? false);
      return going.includes(true);
    },
  };
}
