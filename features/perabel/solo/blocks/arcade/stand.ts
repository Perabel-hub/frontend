import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, matte, put, rod, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import { DEPTH, LEAN, type Cabinet, type Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { createCover } from "@/features/perabel/solo/blocks/arcade/cover";
import type { Layout, Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { caption, display, well } from "@/features/perabel/solo/blocks/arcade/pictures";
import { SAND } from "@/features/perabel/solo/blocks/arcade/sea";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";
import { weld } from "@/features/perabel/solo/blocks/arcade/weld";

/** The plank under the board, from its edges: water runs over it. */
export const LEDGE = { beside: .75, high: .5, front: .75 };

function sign(title: string) {
  return picture(1024, 256, c => {
    ["#d9a766", "#cf9a58", "#dcae70"].forEach((color, i) => {
      c.fillStyle = color; c.fillRect(0, i * 86, 1024, 84);
      c.strokeStyle = "#8a552333"; c.lineWidth = 4;
      for (let k = 0; k < 5; k++) { c.beginPath(); for (let x = 0; x <= 1024; x += 32) c.lineTo(x, i * 86 + 12 + k * 16 + Math.sin(x * .011 + k * 2 + i) * 5); c.stroke(); }
      c.fillStyle = "#6f431d"; c.fillRect(0, i * 86 + 82, 1024, 5);
    });
    c.font = '900 176px Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    c.translate(512, 136);
    const fit = Math.min(1, 860 / c.measureText(title).width);
    c.scale(fit, fit);
    c.lineWidth = 34; c.strokeStyle = "#0b5876"; c.strokeText(title, 0, 5);
    const face = c.createLinearGradient(0, -80, 0, 80);
    face.addColorStop(0, "#ffffff"); face.addColorStop(.5, "#e4fbff"); face.addColorStop(.52, "#7fe3f2"); face.addColorStop(1, "#34bfdc");
    c.fillStyle = face; c.fillText(title, 0, 0);
  });
}

/** A frame of bamboo in the sand with clear panes, through which the sea is seen. It takes the place of the machine. */
export function createStand(scene: THREE.Scene, layout: Layout, words: Words, skin: Skin, detailed: boolean): Cabinet {
  const { w, h, board } = layout, top = h / 2, half = w / 2, body = group(scene, [0, 0, 0]), face = group(body, [0, 0, 0]);
  face.rotation.x = -LEAN;
  const cane = new THREE.MeshStandardMaterial({ color: 0xdcb469, roughness: .5 }), knot = matte(0xa97c3c), cord = matte(0xf3e6c4), wood = matte(0xb98850);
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
  function pane({ x, y, w: wide, h: high }: Pane, map: THREE.Texture, opacity: number, z = -DEPTH) {
    const made = put(face, new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }), [x, y, z]);
    made.castShadow = made.receiveShadow = false;
  }
  // Without the last step of colour grading, clear things come out paler.
  const clear = detailed ? 0 : .13;
  pane(board, well(COLUMNS, ROWS, skin.well), .74 + clear);
  const plain = well(1, 1, skin.well);
  pane(layout.hold, plain, .7 + clear);
  pane(layout.next, plain, .7 + clear);
  const score = display(layout.score.w, layout.score.h, layout.row, "#07405ce0");
  pane(layout.score, score.texture, .95, -.6);
  frame(board, .3);
  for (const each of [layout.hold, layout.next, layout.score]) frame(each, .15);
  for (const [text, at] of [[words.hold, layout.hold], [words.next, layout.next]] as const) pane({ x: at.x, y: at.y + at.h / 2 - .5, w: 3.4, h: .85 }, caption(text, "#fff3cf"), 1, -.3);

  // Legs in the sand, struts behind, and the plank over which the water runs
  const ground = (SAND - 1.5) / Math.cos(LEAN);
  for (const side of [-1, 1]) {
    const x = side * (half + .15);
    pole([x, ground, -.9], [x, top + 5.3, -.9], .34);
    pole([x, top * .45, -1.4], [x * 1.05, ground - 1, -10], .26);
    shade(body, x, SAND + .12, 1.6, 5, 4, .5);
  }
  for (const y of [-top - .5, top + .45]) pole([-half - 1.1, y, -1.35], [half + 1.1, y, -1.35], .28);
  for (const side of [-1, 1]) for (const y of [-top - .5, top + .45]) lash(side * (half + .15), y, -.95, .36);
  put(face, box(board.w + LEDGE.beside * 2, LEDGE.high, 1.9 + LEDGE.front), wood, [board.x, board.y - board.h / 2 - LEDGE.high / 2, (LEDGE.front - 1.9) / 2]);
  // The sign hangs from a pole of its own.
  pole([-half - 1.1, top + 4.9, -.9], [half + 1.1, top + 4.9, -.9], .3);
  const wide = Math.min(13.6, w - 1.6), map = sign(words.title);
  put(face, box(wide, wide / 4, .4), wood, [0, top + 2.55, -.55]);
  put(face, new THREE.PlaneGeometry(wide, wide / 4), new THREE.MeshBasicMaterial({ map }), [0, top + 2.55, -.34]).castShadow = false;
  for (const x of [-wide * .4, wide * .4]) put(face, rod(.09, 1.2, .09, 8), cord, [x, top + 4.6, -.5]);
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
  const cover = createCover(face, layout);
  let drenched = 0;
  return {
    body, face, score, cover,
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
