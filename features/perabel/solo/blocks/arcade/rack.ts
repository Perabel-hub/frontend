import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { LEAN, type Cabinet, type Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { createCover } from "@/features/perabel/solo/blocks/arcade/cover";
import { createLimit } from "@/features/perabel/solo/blocks/arcade/limit";
import { BOARDS } from "@/features/perabel/solo/blocks/arcade/dojo";
import type { Layout, Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { createPanes } from "@/features/perabel/solo/blocks/arcade/panes";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { weld } from "@/features/perabel/solo/blocks/arcade/weld";

/** A frame of black lacquer with golden corners, like a stand for swords, on the boards of the dojo. The samurai is seen through it. */
export function createRack(scene: THREE.Scene, layout: Layout, words: Words, skin: Skin, detailed: boolean): Cabinet {
  const { w, h, board } = layout, top = h / 2, half = w / 2, body = group(scene, [0, 0, 0]), face = group(body, [0, 0, 0]), stuff = createStuff(detailed);
  face.rotation.x = -LEAN;
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x1a0f12, roughness: .4, clearcoat: .6, clearcoatRoughness: .3 }), wine = new THREE.MeshPhysicalMaterial({ color: 0x5c1016, roughness: .34, clearcoat: .8, clearcoatRoughness: .15 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc8963c, roughness: .55, metalness: .85, emissive: 0x241502 }), cord = stuff("cloth", 0xb5202a, .85, {}, { depth: 1.4 });
  const bar = (at: Place3, wide: number, high: number, thick: number, made: THREE.Material = lacquer) => put(face, box(wide, high, thick), made, at);
  function frame({ x, y, w: wide, h: high }: Pane, thick: number, made: THREE.Material) {
    const a = wide / 2 + thick / 2, b = high / 2 + thick / 2;
    for (const side of [-1, 1]) {
      bar([x + side * a, y, -.6], thick, high + thick * 2, 1.7, made);
      bar([x, y + side * b, -.6], wide + thick * 2, thick, 1.7, made);
      // A thin golden line around the opening, and metal on the corners
      bar([x + side * (wide / 2 + .04), y, .27], .07, high, .06, gold);
      bar([x, y + side * (high / 2 + .04), .27], wide, .07, .06, gold);
      for (const end of [-1, 1]) {
        bar([x + side * (a - thick * .1), y + end * b, .28], thick * 1.9, thick * 1.04, .08, gold);
        bar([x + side * a, y + end * (b - thick * .1), .28], thick * 1.04, thick * 1.9, .08, gold);
      }
    }
  }
  const score = createPanes(face, layout, words, skin, detailed);
  frame(board, .5, lacquer);
  for (const each of [layout.hold, layout.next, layout.score]) frame(each, .22, wine);

  // Posts on feet that turn up at their ends, and beams that hold the frames
  const ground = (BOARDS + .5) / Math.cos(LEAN);
  for (const side of [-1, 1]) {
    const x = side * (half + .25);
    bar([x, (top + ground) / 2 + .3, -1.1], .7, top - ground + 1.4, .7);
    put(face, rod(.5, .5, .3, 20), gold, [x, top + 1.2, -1.1]);
    bar([x, ground + 1.2, -1.1], .8, .5, .8, gold);
    put(body, box(1.2, 1, 9), lacquer, [x, BOARDS + .5, 2.6]);
    for (const end of [-1, 1]) put(body, box(1.26, .5, 1.4), gold, [x, BOARDS + .8, 2.6 + end * 4]);
    shade(body, x, BOARDS + .06, 2.6, 5, 14, .7);
    // Red cords with tassels
    put(face, tube([[x, top + .6, -.6], [x + side * .5, top - .6, .1], [x + side * .35, top - 3.4, .1]], .13), cord);
    put(face, new THREE.SphereGeometry(.34, 14, 10), cord, [x + side * .35, top - 3.4, .1]);
    put(face, new THREE.CylinderGeometry(.16, .42, 1.6, 14), cord, [x + side * .35, top - 4.4, .1]);
  }
  bar([0, top + .45, -1.1], w + 2.6, .5, .5);
  bar([0, -top - .55, -1.1], w + 1, .5, .5);
  weld(body);
  const cover = createCover(face, layout), limit = createLimit(face, layout);
  let shine = 0;
  return {
    body, face, score, cover, limit,
    blaze() { shine = 1; },
    soak() {},
    press() {},
    step(passed) {
      if (!shine) return false;
      shine = shine < .02 ? 0 : shine * Math.exp(-passed / 240);
      gold.emissive.setHex(0x241502).multiplyScalar(1 + shine * 14);
      return true;
    },
  };
}
