import * as THREE from "three";
import { box, finish, group, matte, put, rod, shine } from "@/features/perabel/games/table/stage/shapes";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { BLOCK_COLORS, COLUMNS, OPEN, ROWS, type BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import { FLOOR } from "@/features/perabel/solo/blocks/arcade/hall";
import { createLeds } from "@/features/perabel/solo/blocks/arcade/hall/leds";
import { profile } from "@/features/perabel/solo/blocks/arcade/hall/profile";
import { DEPTH, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { caption, display, marquee, panelArt, well } from "@/features/perabel/solo/blocks/arcade/pictures";
import { createCover } from "@/features/perabel/solo/blocks/arcade/cover";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";
import { weld } from "@/features/perabel/games/table/stage/weld";

/** The screen leans back like on a real cabinet. */
export const LEAN = .15;
export type Words = { hold: string; next: string; menu: string };

/** What the board is built into. */
export type Cabinet = {
  body: THREE.Group;
  /** The leaning front; its middle is the middle of the screen. */
  face: THREE.Group;
  score: ReturnType<typeof display>;
  cover: ReturnType<typeof createCover>;
  /** Its lights blaze up for a moment. */
  blaze(): void;
  /** Water has run down to the ground. */
  soak(much: number): void;
  press(action: BlockAction, down: boolean): void;
  /** Something happened in the game. */
  feel?(moment: Moment): void;
  /** Moves the parts that follow the hands of the player. Returns whether they still move. */
  step(passed: number): boolean;
};

/** The machine the player stands at. Its screen is a window into which the blocks fall. */
export function createCabinet(scene: THREE.Scene, layout: Layout, words: Words, skin: Skin): Cabinet {
  const { w, h } = layout, half = w / 2, top = h / 2, dip = Math.sin(LEAN) * top;
  const body = group(scene, [0, 0, 0]), face = group(body, [0, 0, 0]);
  face.rotation.x = -LEAN;
  const shell = finish(0x15142e, .42, { clearcoat: .6, clearcoatRoughness: .3 }), dark = matte(0x070817), chrome = finish(0xaab3c8, .42, { metalness: .95 });
  const leds = createLeds(face, layout, chrome), cyan = leds.side(new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22c8ff).multiplyScalar(1.35) }), .85), pink = leds.side(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3fa8).multiplyScalar(1.9) }), 1);

  // The front, with a hole for every window
  const front = new THREE.Shape([[-half, -top], [half, -top], [half, top], [-half, top]].map(([x, y]) => new THREE.Vector2(x, y)));
  const panes = [layout.board, layout.hold, layout.next, layout.score];
  for (const { x, y, w: wide, h: high } of panes) {
    const a = wide / 2 + .1, b = high / 2 + .1;
    front.holes.push(new THREE.Path([[x - a, y - b], [x - a, y + b], [x + a, y + b], [x + a, y - b]].map(([u, v]) => new THREE.Vector2(u, v))));
  }
  put(face, new THREE.ExtrudeGeometry(front, { depth: .5, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 2 }), shell, [0, 0, -.3]);
  function hollow({ x, y, w: wide, h: high }: Pane, back: THREE.Material, deep = DEPTH) {
    put(face, new THREE.PlaneGeometry(wide + .2, high + .2), back, [x, y, -deep]).castShadow = false;
    for (const side of [-1, 1]) {
      put(face, box(.12, high + .3, deep), dark, [x + side * (wide / 2 + .13), y, -deep / 2]);
      put(face, box(wide + .3, .12, deep), dark, [x, y + side * (high / 2 + .13), -deep / 2]);
    }
  }
  const lit = (map: THREE.Texture, strength = 1) => {
    const made = new THREE.MeshBasicMaterial({ map });
    made.color.setScalar(strength);
    return made;
  };
  const frame = ({ x, y, w: wide, h: high }: Pane, left: THREE.Material, right: THREE.Material, thin: number) => {
    const a = wide / 2 + .1 + thin / 2, b = high / 2 + .1 + thin / 2;
    for (const side of [-1, 1]) {
      put(face, box(thin, high + .2 + thin * 2, thin), side < 0 ? left : right, [x + side * a, y, .3]);
      put(face, box(wide / 2 + .1, thin, thin), left, [x - wide / 4 - .05, y + side * b, .3]);
      put(face, box(wide / 2 + .1, thin, thin), right, [x + wide / 4 + .05, y + side * b, .3]);
    }
  };
  const deepBlue = new THREE.MeshStandardMaterial({ color: 0x0c1236, roughness: .7 });
  hollow(layout.board, new THREE.MeshStandardMaterial({ map: well(COLUMNS, ROWS, skin.well, OPEN), roughness: .55, emissive: 0x0b1a48, emissiveIntensity: .5 }));
  hollow(layout.hold, deepBlue);
  hollow(layout.next, deepBlue);
  const score = display(layout.score.w, layout.score.h, layout.row);
  hollow(layout.score, lit(score.texture, 1.1), .3);
  frame(layout.board, cyan, pink, .16);
  frame(layout.hold, pink, pink, .07);
  frame(layout.next, cyan, cyan, .07);
  frame(layout.score, shine(0xffc83d, 1.5), shine(0xffc83d, 1.5), .07);
  for (const [text, tone, pane] of [[words.hold, "#ff9bd6", layout.hold], [words.next, "#8df3ff", layout.next]] as const) {
    const plate = lit(caption(text, tone), 1.1);
    plate.transparent = true;
    put(face, new THREE.PlaneGeometry(3.4, .85), plate, [pane.x, pane.y + pane.h / 2 - .5, .05]).castShadow = false;
  }
  // Loudspeakers where nothing else is
  for (const { x, y, w: wide, h: high } of layout.spare) for (let i = 0; i <= high / .62; i++) put(face, box(wide - .5, .22, .06), dark, [x, y + high / 2 - .1 - i * .62, .28]);
  for (const x of [-half + .35, half - .35]) for (const y of [-top + .35, top - .35]) put(face, rod(.16, .14, .16, 14), chrome, [x, y, .3], { x: Math.PI / 2 });

  // Sides of printed wood with a strip of light along the edge
  const outline: [number, number][] = [[-25, FLOOR], [4, FLOOR], [4, -top - 7.4], [11.5, -top - 5.6], [11.5, -top - 3.4], [dip + 1.9, -top - .4], [-dip + 1.9, top + .3], [4.6, top + 1], [4.6, top + 5.6], [-25, top + 5.6]];
  const printed = panelArt(512, 512, 91);
  printed.wrapS = printed.wrapT = THREE.RepeatWrapping;
  printed.repeat.set(.028, .028);
  const sides = profile(outline, .9), art = finish(0xffffff, .55, { map: printed, clearcoat: .3, clearcoatRoughness: .6 });
  for (const side of [-1, 1]) {
    put(body, sides, art, [side * (half + .45), 0, 0]);
    for (let i = 1; i < outline.length - 1; i++) {
      const [z, y] = outline[i], [z2, y2] = outline[i + 1], long = Math.hypot(z2 - z, y2 - y);
      put(body, box(.34, long + .1, .22), side < 0 ? cyan : pink, [side * (half + .45), (y + y2) / 2, (z + z2) / 2], { x: Math.atan2(z2 - z, y2 - y) }).castShadow = false;
    }
  }
  put(body, box(w, h + 5, 18), dark, [0, 0, -15.5]);
  // The sign, and the loudspeakers under it
  put(body, box(w, 4.7, 22), dark, [0, top + 3.2, -7.2]);
  put(body, new THREE.PlaneGeometry(w - .5, (w - .5) * .1625), lit(marquee(BLOCK_COLORS), 1.1), [0, top + 3.2, 3.95]).castShadow = false;
  for (const y of [1, 5.4]) put(body, box(w, .3, .5), chrome, [0, top + y, 3.9]);
  put(body, box(w, .4, 6), shell, [0, top + .9, 1]);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) put(body, box(3.8, .1, .12), dark, [side * half * .55, top + .68, -.6 + i * .6]);

  // The desk with the stick and the buttons
  const panel = group(body, [0, -top - 2.6, 6.6]);
  panel.rotation.x = .3;
  put(panel, box(w, .9, 10.4), shell, [0, -.5, 0]);
  const deskArt = panelArt(1024, 420, 44);
  put(panel, new THREE.PlaneGeometry(w - .3, 10), finish(0xffffff, .35, { map: deskArt, clearcoat: .7 }), [0, .01, 0], { x: -Math.PI / 2 });
  put(body, box(w, 3.4, 9), dark, [0, -top - 5, 5.4]);
  put(body, box(w, 3, 5), dark, [0, -top - 1.4, .6]);
  const reach = Math.min(half - 3, 8), stick = group(panel, [-reach + .6, .1, .6]);
  put(panel, rod(1.7, .16, 1.6, 36), chrome, [-reach + .6, .1, .6]);
  stick.userData.moves = true;
  put(stick, rod(.24, 2.8, .24, 16), chrome, [0, 1.4, 0]);
  put(stick, new THREE.SphereGeometry(.95, 28, 20), madeOf(finish(0xf0263c, .16, { clearcoat: 1 }), "glaze", { scatter: 0xff3040 }), [0, 3.1, 0]);
  const buttons = new Map<BlockAction, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>();
  const spots: [BlockAction, number, number, number][] = [["counter", 0, -1.5, 5], ["turn", 1, -1.9, 0], ["hold", 2, -1.5, 6], ["flip", 0, 1.3, 3], ["drop", 1, .9, 1], ["down", 2, 1.3, 4]];
  for (const [action, column, z, tone] of spots) {
    const x = reach - 5.6 + column * 2.8;
    put(panel, rod(1.12, .3, 1.02, 28), chrome, [x, .12, z]);
    const made = put(panel, new THREE.CylinderGeometry(.78, .84, .6, 28), new THREE.MeshStandardMaterial({ color: BLOCK_COLORS[tone], roughness: .2, emissive: BLOCK_COLORS[tone], emissiveIntensity: .35 }), [x, .42, z]);
    made.userData.moves = true;
    buttons.set(action, made as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>);
  }

  // Coin door, lit from inside
  put(body, box(w, 24, 1), shell, [0, FLOOR + 12, 3.4]);
  put(body, box(11, 14, .4), chrome, [0, FLOOR + 13, 4]);
  put(body, box(10.4, 13.4, .4), dark, [0, FLOOR + 13, 4.12]);
  for (const x of [-2.6, 2.6]) {
    put(body, box(3, 4, .4), shine(0xff5330, 1.4), [x, FLOOR + 15.5, 4.3]);
    put(body, box(.35, 2, .2), dark, [x, FLOOR + 15.5, 4.52]);
  }
  shade(body, 0, FLOOR + .2, -10, w * 1.9, 60, .9);

  weld(body);
  const cover = createCover(face, layout);
  const lights = [cyan, pink].map(material => ({ material, usual: material.color.clone() }));
  let flash = 0;

  const held = new Set<BlockAction>(), lean = { x: 0, z: 0 };
  return {
    body, face, score, cover,
    blaze() { flash = 1; },
    soak() {},
    feel: leds.feel,
    press(action: BlockAction, down: boolean) { if (down) held.add(action); else held.delete(action); },
    step(passed: number) {
      const side = Number(held.has("right")) - Number(held.has("left")), pull = Number(held.has("down"));
      const follow = 1 - Math.exp(-passed / 38);
      let moving = leds.step(passed / 1000);
      for (const [axis, goal] of [["z", -side * .34], ["x", pull * .34]] as const) {
        lean[axis] += (goal - lean[axis]) * follow;
        if (Math.abs(goal - lean[axis]) > .004) moving = true;
        stick.rotation[axis] = lean[axis];
      }
      for (const [action, made] of buttons) {
        const goal = held.has(action) ? .16 : .42;
        made.position.y += (goal - made.position.y) * follow;
        // Its light goes out a little later than the finger leaves it.
        const light = held.has(action) ? 1.8 : .35;
        made.material.emissiveIntensity = light > 1 ? light : light + (made.material.emissiveIntensity - light) * Math.exp(-passed / 170);
        if (Math.abs(goal - made.position.y) > .004 || Math.abs(made.material.emissiveIntensity - light) > .02) moving = true;
      }
      if (flash) {
        flash = flash < .02 ? 0 : flash * Math.exp(-passed / 260);
        for (const { material, usual } of lights) material.color.copy(usual).multiplyScalar(1 + flash * 2.6 * (.6 + .4 * Math.cos(flash * 26)));
        moving = true;
      }
      return moving;
    },
  };
}
