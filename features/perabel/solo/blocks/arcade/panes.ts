import * as THREE from "three";
import { put } from "@/features/perabel/games/table/stage/shapes";
import { COLUMNS, OPEN, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import type { Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { DEPTH, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { caption, display, well } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";

/** Clear panes for the board, the waiting blocks and the score, through which the place behind them is seen. */
export function createPanes(face: THREE.Object3D, layout: Layout, words: Words, { well: colors, pane: { clear, ground, ink } }: Skin, detailed: boolean) {
  function pane({ x, y, w, h }: Pane, map: THREE.Texture, opacity: number, z = -DEPTH, order = 0) {
    const made = put(face, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: Math.min(1, opacity), depthWrite: true }), [x, y, z]);
    // They keep their depth, so that what is written on them is as sharp as the blocks.
    made.renderOrder = order;
    made.castShadow = made.receiveShadow = false;
  }
  // Without the last step of colour grading, clear things come out paler.
  const cover = 1 - clear + (detailed ? 0 : .13), plain = well(1, 1, colors), score = display(layout.score.w, layout.score.h, layout.row, ground);
  pane(layout.board, well(COLUMNS, ROWS, colors, OPEN), cover);
  pane(layout.hold, plain, cover - .04);
  pane(layout.next, plain, cover - .04);
  pane(layout.score, score.texture, .95, -.6);
  for (const [text, at] of [[words.hold, layout.hold], [words.next, layout.next]] as const) pane({ x: at.x, y: at.y + at.h / 2 - .5, w: 3.4, h: .85 }, caption(text, ink), 1, .03 - DEPTH, .5);
  return score;
}
