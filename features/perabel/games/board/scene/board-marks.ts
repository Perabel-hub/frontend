import * as THREE from "three";
import { createLastMark } from "@/features/perabel/games/board/scene/last-mark";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import type { SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { numberSheet } from "@/features/perabel/games/board/scene/scene-textures";
import { createTerritoryShow } from "@/features/perabel/games/board/scene/territory-show";
import { createThreatShow } from "@/features/perabel/games/board/scene/threat-show";
import { createWinShow } from "@/features/perabel/games/board/scene/win-show";
import { createMark, createMarks, createTurnMark, flat, glow, plate, ring } from "@/features/perabel/games/table/stage/marks";
import { faded, finishes, model } from "@/features/perabel/games/table/stage/models";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

const RIPPLE_MS = 750;

/** Everything drawn on the board that is not a piece: the last move, hints, check, move numbers and the winning line. */
export function createBoardMarks({ scene, focus, own, anisotropy, motion, reducedMotion }: Stage, layout: BoardLayout) {
  const { game, width, placing, total, cell, across, deep, pieces, point } = layout;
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
  const crosses = [Math.PI / 4, -Math.PI / 4].map(angle => marks(flat(new THREE.PlaneGeometry(cell * 0.46, cell * 0.085).rotateZ(angle)), glow(0xc22d1c)));
  const win = createWinShow(scene, layout), threat = game === "chess" || game === "janggi" ? createThreatShow(scene, layout) : null;
  const territory = game === "go" ? createTerritoryShow(scene, own, layout) : null;
  // In Gomoku the last stone itself turns golden and sends out one ripple when it lands.
  const gilded = game === "gomoku" ? {
    ...mark(new THREE.SphereGeometry(1, 40, 20).scale(cell * 0.48, pieces.lift * 1.02, cell * 0.48), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6 })),
    rim: mark(band(0.462, 0.525), glow(0xe9b03c)), ripple: mark(band(0.5, 0.545), glow(0xe9b03c, 0.99)),
  } : null;
  if (gilded) gilded.mesh.renderOrder = 1;
  let gildedAt: number | null | undefined, rippleStart = -Infinity;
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

  return {
    /** `hidden` are the places of pieces still in the air. */
    draw(state: SceneState, hidden: Set<number>) {
      const { board, last, from, selected, hints = [], check, forbidden = [], canPlace } = state;
      const spot = (i: number | null | undefined, y: number) => (i === null || i === undefined ? null : point(i, y));
      const lastSeen = last !== undefined && !hidden.has(last) && board[last] && !state.numbers && !state.winning?.length ? last : null;
      markLast(state.counting ? null : lastSeen, lastSeen === null ? null : from ?? null, board[last ?? 0] ?? "");
      if (gilded) {
        gilded.show(spot(lastSeen, pieces.lift));
        // Dark stones turn to bronze and light ones to honey, so that nobody takes one for the other.
        const tint = gilded.mesh.material as THREE.MeshStandardMaterial, dark = board[last ?? 0] === "b";
        tint.color.set(dark ? 0x6e3808 : 0xf0a72c);
        tint.opacity = dark ? 0.55 : 0.5;
        gilded.rim.show(spot(lastSeen, 0.014));
        // A match that is opened again shows its last stone without the ripple.
        if (lastSeen !== null && gildedAt !== undefined && lastSeen !== gildedAt && !reducedMotion) rippleStart = performance.now();
        if (lastSeen === null) gilded.ripple.show(null);
        gildedAt = lastSeen ?? (gildedAt === undefined ? null : gildedAt);
      }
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
    win: win.show,
    /** `live` lets it move; a match that is opened again shows the end at once. */
    call(state: SceneState, live: boolean) {
      threat?.show(state.threat, live);
      territory?.show(state, live);
    },
    /** How far a stone or king has jumped off the board. */
    lift: (i: number) => win.lift(i) + (threat?.lift(i) ?? 0) + (territory?.lift(i) ?? 0),
    step(now: number) {
      const t = (now - rippleStart) / RIPPLE_MS, rippling = !!gilded && t < 1;
      if (gilded) {
        gilded.ripple.show(rippling && gildedAt !== null && gildedAt !== undefined ? point(gildedAt, 0.018) : null);
        gilded.ripple.mesh.scale.setScalar(1 + 0.85 * (1 - (1 - Math.max(0, t)) ** 2));
        (gilded.ripple.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0.01, 0.9 * (1 - t));
      }
      const going = [win, threat, territory].map(show => show?.step(now) ?? false);
      return going.includes(true) || rippling;
    },
  };
}
