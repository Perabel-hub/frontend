import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { LEAN, type Cabinet, type Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { createCover } from "@/features/perabel/solo/blocks/arcade/cover";
import { createLimit } from "@/features/perabel/solo/blocks/arcade/limit";
import type { Layout, Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { SAND } from "@/features/perabel/solo/blocks/arcade/ocean";
import { createPanes } from "@/features/perabel/solo/blocks/arcade/panes";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { weld } from "@/features/perabel/solo/blocks/arcade/weld";

/** The plank under the board, from its edges: water runs over it. */
export const LEDGE = { beside: .75, high: .5, front: .75 };

/** A frame of bamboo in the sand with clear panes, through which the sea is seen. It takes the place of the machine. */
export function createStand(scene: THREE.Scene, layout: Layout, words: Words, skin: Skin, detailed: boolean): Cabinet {
  const { w, h, board } = layout, top = h / 2, half = w / 2, body = group(scene, [0, 0, 0]), face = group(body, [0, 0, 0]);
  face.rotation.x = -LEAN;
  const stuff = createStuff(detailed);
  const cane = detailed ? stuff("wood", 0xdcb469, .42, {}, { upright: true, depth: .7, scatter: 0xffc860 }) : new THREE.MeshStandardMaterial({ color: 0xdcb469, roughness: .5 });
  const knot = stuff("wood", 0xa97c3c, .7), cord = stuff("cloth", 0xf3e6c4, .95, {}, { depth: 1.6 }), wood = stuff("wood", 0xb98850, .55, {}, { depth: 1.5 });
  const up = new THREE.Vector3(0, 1, 0);
  function pole(from: Place3, to: Place3, thick: number) {
    const a = new THREE.Vector3(...from), along = new THREE.Vector3(...to).sub(a), long = along.length(), made = group(face, from);
    made.quaternion.setFromUnitVectors(up, along.normalize());
    put(made, rod(thick, long, thick, 14), cane, [0, long / 2, 0]);
    const parts = Math.max(1, Math.round(long / 2.6));
    for (let i = 0; i <= parts; i++) put(made, rod(thick * 1.13, thick * .4, thick * 1.13, 14), knot, [0, i / parts * long, 0]);
  }
  const lash = (x: number, y: number, z: number, thick: number) => { for (const turn of [-.7, .7]) put(face, new THREE.TorusGeometry(thick * 1.32, thick * .3, 6, 16), cord, [x, y, z], { x: Math.PI / 2, y: turn }); };
  function frame({ x, y, w: wide, h: high }: Pane, thick: number) {
    const a = wide / 2 + thick, b = high / 2 + thick, over = thick * 2.2;
    for (const side of [-1, 1]) {
      pole([x + side * a, y - b - over, -.35], [x + side * a, y + b + over, -.35], thick);
      pole([x - a - over, y + side * b, -.35 - thick * .7], [x + a + over, y + side * b, -.35 - thick * .7], thick);
      for (const end of [-1, 1]) lash(x + side * a, y + end * b, -.35, thick);
    }
  }
  const score = createPanes(face, layout, words, skin, detailed);
  frame(board, .3);
  for (const each of [layout.hold, layout.next, layout.score]) frame(each, .15);

  // Legs in the sand, struts behind, and the plank over which the water runs
  const ground = (SAND - 1.5) / Math.cos(LEAN);
  for (const side of [-1, 1]) {
    const x = side * (half + .15);
    pole([x, ground, -.9], [x, top + 1.5, -.9], .34);
    pole([x, top * .45, -1.4], [x * 1.05, ground - 1, -10], .26);
    shade(body, x, SAND + .12, 1.6, 5, 4, .5);
  }
  for (const y of [-top - .5, top + .45]) pole([-half - 1.1, y, -1.35], [half + 1.1, y, -1.35], .28);
  for (const side of [-1, 1]) for (const y of [-top - .5, top + .45]) lash(side * (half + .15), y, -.95, .36);
  put(face, box(board.w + LEDGE.beside * 2, LEDGE.high, 1.9 + LEDGE.front), wood, [board.x, board.y - board.h / 2 - LEDGE.high / 2, (LEDGE.front - 1.9) / 2]);
  weld(body);

  // Sand that has drunk the water stays dark for a while.
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(26, 17), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, map: picture(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 8, 64, 64, 64);
    fade.addColorStop(0, "#6b4a22e6"); fade.addColorStop(.6, "#6b4a22a8"); fade.addColorStop(1, "#6b4a2200");
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128);
  }) }));
  wet.rotation.x = -Math.PI / 2;
  wet.position.set(board.x, SAND + .14, 5);
  wet.renderOrder = 1;
  wet.visible = false;
  body.add(wet);
  const cover = createCover(face, layout), limit = createLimit(face, layout);
  let drenched = 0;
  return {
    body, face, score, cover, limit,
    blaze() {},
    soak(much) { drenched = Math.min(1.6, drenched + much); },
    press() {},
    step(passed) {
      if (!drenched) return false;
      drenched = Math.max(0, drenched - passed / 3200);
      const goal = Math.min(.62, drenched);
      wet.material.opacity += (goal - wet.material.opacity) * (1 - Math.exp(-passed / 260));
      wet.visible = drenched > 0;
      return true;
    },
  };
}
