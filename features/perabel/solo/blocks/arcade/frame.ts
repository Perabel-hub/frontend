import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { solar } from "@/features/perabel/solo/blocks/arcade/hulls";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { LEAN, type Cabinet, type Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { createCover } from "@/features/perabel/solo/blocks/arcade/cover";
import type { Layout, Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { createEngine } from "@/features/perabel/solo/blocks/arcade/orbit/engine";
import { createPanes } from "@/features/perabel/solo/blocks/arcade/panes";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";
import { createStuff, type Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

type Bench = { face: THREE.Group; body: THREE.Group; layout: Layout; stuff: Stuff; ground: number; top: number; half: number };
export type FrameStyle = {
  /** Where its feet stand. Without a ground it floats. */
  ground?: number;
  /** Bars are round, like logs, or have edges. */
  round?: boolean;
  main: (stuff: Stuff) => THREE.Material;
  /** Around the small windows. */
  side?: (stuff: Stuff) => THREE.Material;
  /** A thin line around every opening. It lights up when rows are cleared. */
  trim: { color: number; metal?: number; glow?: number };
  thick?: number;
  /** Adds whatever makes it belong to its place. It may answer to the keys of the player. */
  more?: (bench: Bench) => { [action in BlockAction]?: THREE.Object3D } | void;
  /** Parts of the frame that answer to what happens in the game. */
  lively?: (bench: Bench) => { feel(moment: Moment): void; step(seconds: number): boolean };
};

/** A frame around the board for a place: bars around every opening, posts that carry them, and what the place adds. */
export const createFrame = (style: FrameStyle) => (scene: THREE.Scene, layout: Layout, words: Words, skin: Skin, detailed: boolean): Cabinet => {
  const { w, h, board } = layout, top = h / 2, half = w / 2, body = group(scene, [0, 0, 0]), face = group(body, [0, 0, 0]), stuff = createStuff(detailed);
  face.rotation.x = -LEAN;
  const main = style.main(stuff), side = style.side?.(stuff) ?? main, { color, metal = 0, glow = .12 } = style.trim;
  const trim = new THREE.MeshStandardMaterial({ color, roughness: .4, metalness: metal, emissive: color, emissiveIntensity: glow });
  function bar(from: Place3, to: Place3, thick: number, made: THREE.Material) {
    const upright = from[0] === to[0], long = upright ? to[1] - from[1] : to[0] - from[0], at: Place3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, from[2]];
    if (style.round) put(face, rod(thick * .62, long, thick * .58, 18), made, at, upright ? {} : { z: Math.PI / 2 });
    else put(face, upright ? box(thick, long, 1.7) : box(long, thick, 1.7), made, at);
  }
  function frame({ x, y, w: wide, h: high }: Pane, thick: number, made: THREE.Material) {
    const a = wide / 2 + thick / 2, b = high / 2 + thick / 2, z = style.round ? -.1 : -.6;
    for (const end of [-1, 1]) {
      bar([x + end * a, y - b - thick / 2, z], [x + end * a, y + b + thick / 2, z], thick, made);
      bar([x - a - thick / 2, y + end * b, z], [x + a + thick / 2, y + end * b, z], thick, made);
      put(face, box(.08, high, .08), trim, [x + end * (wide / 2 + .03), y, .27]);
      put(face, box(wide, .08, .08), trim, [x, y + end * (high / 2 + .03), .27]);
    }
  }
  const score = createPanes(face, layout, words, skin, detailed), thick = style.thick ?? .55;
  frame(board, thick, main);
  for (const each of [layout.hold, layout.next, layout.score]) frame(each, thick * .5, side);
  const ground = (style.ground ?? 0) / Math.cos(LEAN);
  if (style.ground !== undefined) for (const end of [-1, 1]) {
    const x = end * (half + .35);
    bar([x, ground, -1.1], [x, top + 1.1, -1.1], thick * 1.3, main);
    shade(body, x, style.ground + .06, 1.6, 6, 9, .6);
  }
  if (style.ground !== undefined) for (const y of [top + .55, -top - .6]) bar([-half - 1, y, -1.1], [half + 1, y, -1.1], thick, main);
  const keys = style.more?.({ face, body, layout, stuff, ground, top, half }) ?? {}, held = new Set<BlockAction>(), rest = new Map<THREE.Object3D, number>();
  for (const key of Object.values(keys)) { key.userData.moves = true; rest.set(key, key.position.z); }
  weld(body);
  const lively = style.lively?.({ face, body, layout, stuff, ground, top, half }), cover = createCover(face, layout);
  let shine = 0;
  return {
    body, face, score, cover,
    blaze() { shine = 1; },
    feel: lively?.feel,
    soak() {},
    press(action, down) { if (down) held.add(action); else held.delete(action); },
    step(passed) {
      let moving = lively?.step(passed / 1000) ?? false;
      for (const [key, z] of rest) {
        const down = Object.entries(keys).some(([action, each]) => each === key && held.has(action as BlockAction)), goal = down ? z - .22 : z, left = goal - key.position.z;
        if (Math.abs(left) < .003) { key.position.z = goal; continue; }
        key.position.z += left * (1 - Math.exp(-passed / 34));
        moving = true;
      }
      if (shine) {
        shine = shine < .02 ? 0 : shine * Math.exp(-passed / 260);
        trim.emissiveIntensity = glow + shine * 2.4;
        moving = true;
      }
      return moving;
    },
  };
};

const BRONZE = { color: 0xd9a55a, metal: .8 };
/** What stands around the board in the places that share this frame. Heights are those of their ground. */
export const styles = {
  space: {
    lively: ({ face, layout, stuff }) => createEngine(face, layout, stuff("metal", 0x263041, .5, { metalness: .6 })),
    main: stuff => stuff("brushed", 0xc9d2de, .42, { metalness: .55 }, { fine: .5, depth: .3 }), side: stuff => stuff("metal", 0x56657d, .45, { metalness: .6 }, { depth: .3 }), trim: { color: 0x49e3ff, glow: 1.5 }, thick: .6,
    more({ face, stuff, top, half }) {
      const white = stuff("brushed", 0xe4e9f0, .4, { metalness: .3 }, { depth: .3 }), dark = stuff("metal", 0x263041, .5, { metalness: .6 }), cell = stuff("glaze", 0xffffff, .16, { map: solar(7, 2), metalness: .3, emissive: 0x04102c }), gold = stuff("metal", 0xe0a53f, .3, { metalness: .9 });
      // A satellite carries the board: a truss behind it, wings that gather the sun, a dish and small engines
      for (const y of [top + .8, -top - .8]) { put(face, box(half * 2 + 1.6, .8, 1.6), white, [0, y, -1.1]); for (let i = -3; i <= 3; i++) put(face, box(.7, .5, .1), dark, [i * half / 3.4, y, -.28]); }
      for (const side of [-1, 1]) {
        put(face, box(1, top * 2 + 2.4, 1.6), white, [side * (half + .7), 0, -1.1]);
        put(face, rod(.25, 3, .25, 12), dark, [side * (half + 2.6), 0, -1.3], { z: Math.PI / 2 });
        for (let k = 0; k < 4; k++) { put(face, box(8.2, 2.4, .1), cell, [side * (half + 8.2), (k - 1.5) * 2.6, -1.4]); put(face, rod(.07, 8.6, .07, 8), gold, [side * (half + 8.2), (k - 1.5) * 2.6 + 1.3, -1.36], { z: Math.PI / 2 }); }
        // Gold behind the cells, a frame with joints, and a drive that turns the wing to the sun
        put(face, box(8.6, 10.6, .06), gold, [side * (half + 8.2), 0, -1.52]);
        for (const x of [3.9, 12.5]) put(face, box(.34, 10.9, .34), white, [side * (half + x), 0, -1.45]);
        for (const y of [-5.35, 5.35]) put(face, box(8.8, .34, .34), white, [side * (half + 8.2), y, -1.45]);
        put(face, rod(.62, .9, .62, 24), white, [side * (half + 3.2), 0, -1.35], { z: Math.PI / 2 }); put(face, new THREE.TorusGeometry(.66, .09, 8, 30).rotateY(Math.PI / 2), gold, [side * (half + 3.2), 0, -1.35]);
        put(face, new THREE.ConeGeometry(.7, 1.3, 20, 1, true), dark, [side * (half + .7), -top - 2, -1.1]);
      }
      put(face, new THREE.SphereGeometry(1.7, 28, 12, 0, Math.PI * 2, 0, .95).rotateX(-2.2), white, [half * .55, top + 3, -1.4]);
      put(face, rod(.1, 2.4, .1, 8), dark, [half * .55, top + 2, -1.4]);
      put(face, rod(.07, 3.4, .07, 8), dark, [-half * .55, top + 2.7, -1.3]);
      put(face, new THREE.SphereGeometry(.2, 12, 10), stuff("glaze", 0xff4d3d, .3, { emissive: 0xff3a2a, emissiveIntensity: 2.4 }), [-half * .55, top + 4.4, -1.3]);
    },
  },
  retro: {
    main: stuff => stuff("plastic", 0x4b4a57, .5, {}, { depth: .4 }), trim: { color: 0x9bd84c, glow: .5 }, thick: .7, ground: -14.4,
    more({ face, body, layout, stuff, ground, top, half }) {
      const shell = stuff("plastic", 0xd8d4c6, .55, {}, { fine: .5, depth: .35 }), grey = stuff("plastic", 0x9d9a8f, .6), black = stuff("plastic", 0x24232c, .45), red = stuff("glaze", 0xb01f56, .32), lamp = stuff("glaze", 0xff3b30, .3, { emissive: 0xff2a20, emissiveIntensity: 2 });
      // The whole board is the screen of a hand-held machine that stands on the desk.
      const shape = new THREE.Shape(), a = half + 1.7, high = top + 1.9, low = ground, r = 1.6;
      shape.moveTo(-a + r, low); shape.lineTo(a - r * 2.4, low); shape.quadraticCurveTo(a, low, a, low + r * 2.4); shape.lineTo(a, high - r); shape.quadraticCurveTo(a, high, a - r, high);
      shape.lineTo(-a + r, high); shape.quadraticCurveTo(-a, high, -a, high - r); shape.lineTo(-a, low + r); shape.quadraticCurveTo(-a, low, -a + r, low);
      put(face, new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelSize: .3, bevelThickness: .3, bevelSegments: 4, curveSegments: 12 }), shell, [0, 0, -4.3]);
      for (const { x, y, w, h } of [layout.board, layout.hold, layout.next, layout.score]) put(face, box(w + .3, h + .3, .1), black, [x, y, -1.5]);
      const y = (ground - top) / 2 - .4, keys: { [action in BlockAction]?: THREE.Object3D } = {};
      const knob = (action: BlockAction, geometry: THREE.BufferGeometry, made: THREE.Material, at: Place3, turn = {}) => { const key = group(face, at); put(key, geometry, made, [0, 0, 0], turn); keys[action] = key; };
      const near = Math.min(half * .62, 7.2);
      put(face, new THREE.CylinderGeometry(1.9, 1.9, .2, 40).rotateX(Math.PI / 2), grey, [-near, y, -1.65]);
      for (const [action, dx, dy] of [["left", -.9, 0], ["right", .9, 0], ["hold", 0, .9], ["down", 0, -.9]] as const) knob(action, box(dx ? 1 : .95, dy ? 1 : .95, .6), black, [-near + dx, y + dy, -1.3]);
      put(face, box(.95, .95, .5), black, [-near, y, -1.3]);
      knob("counter", new THREE.CylinderGeometry(.8, .85, .7, 32), red, [near - 1.1, y - .4, -1.3], { x: Math.PI / 2 });
      knob("turn", new THREE.CylinderGeometry(.8, .85, .7, 32), red, [near + 1.1, y + .4, -1.3], { x: Math.PI / 2 });
      knob("drop", box(1.7, .4, .4), grey, [.9, y - 1, -1.4], { z: .4 });
      knob("flip", box(1.7, .4, .4), grey, [-1.2, y - 1, -1.4], { z: .4 });
      for (let i = 0; i < 5; i++) put(face, box(.16, 1.7, .1), grey, [half - .6 + i * .36, ground + 1.8, -1.54], { z: -.5 });
      put(face, new THREE.SphereGeometry(.16, 14, 10), lamp, [-half - .85, top * .4, -1.5]);
      // The screen itself: rows of fine dots under a pane in which the window is seen.
      const dots = picture(64, 64, c => { c.fillStyle = "#0a140638"; for (let i = 0; i < 8; i++) { c.fillRect(i * 8, 0, 1.6, 64); c.fillRect(0, i * 8, 64, 1.6); } });
      dots.wrapS = dots.wrapT = THREE.RepeatWrapping;
      dots.anisotropy = 8;
      const shine = picture(128, 256, c => { const fade = c.createLinearGradient(0, 0, 128, 170); fade.addColorStop(.05, "#fff0"); fade.addColorStop(.2, "#ffffff1c"); fade.addColorStop(.42, "#ffffff0a"); fade.addColorStop(.43, "#fff0"); c.fillStyle = fade; c.fillRect(0, 0, 128, 256); });
      for (const { x, y, w, h } of [layout.board, layout.hold, layout.next]) {
        const flat = new THREE.PlaneGeometry(w, h), uv = flat.getAttribute("uv");
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
        for (const [shape, map, z] of [[flat, dots, -.26], [new THREE.PlaneGeometry(w, h), shine, -.24]] as const) {
          const pane = put(face, shape, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), [x, y, z]);
          pane.castShadow = pane.receiveShadow = false;
          pane.renderOrder = 1;
          pane.userData.moves = true;
        }
      }
      // A little stand holds it up from behind.
      put(body, box(half * 1.6, 1, 6), black, [0, -13.9, -2.6]);
      shade(body, 0, -14.3, 0, half * 3.2, 14, .75);
      return keys;
    },
  },
  cafe: {
    main: stuff => stuff("wood", 0x8a5a34, .5, {}, { depth: 1.3 }), side: stuff => stuff("wood", 0xb98555, .55, {}, { depth: 1.2 }), trim: BRONZE, ground: -13.8,
    more({ face, body, stuff, top, half }) {
      const board = stuff("wood", 0x6d4427, .55, {}, { depth: 1.2 }), brass = stuff("metal", 0xd4a24e, .3, { metalness: .9 }), cream = stuff("paper", 0xfff1da, .9), red = stuff("cloth", 0xc65a45, .9, { side: THREE.DoubleSide }), white = stuff("cloth", 0xfff4e4, .9, { side: THREE.DoubleSide });
      // A striped awning over it, like the window of a small shop
      const n = 12, wide = half * 2 + 3.4;
      for (let i = 0; i < n; i++) {
        const x = (i + .5 - n / 2) * wide / n, made = i % 2 ? white : red;
        put(face, new THREE.PlaneGeometry(wide / n, 2.6), made, [x, top + 1.8, .2], { x: -.95 });
        put(face, new THREE.CircleGeometry(wide / n / 2, 20, Math.PI, Math.PI), made, [x, top + 1.06, 1.26]);
      }
      for (const side of [-1, 1]) {
        put(face, rod(.12, 2.4, .12, 10), brass, [side * (wide / 2 - .2), top + 1.8, .1], { x: .62 });
        put(face, new THREE.SphereGeometry(.42, 20, 14), brass, [side * (half + .35), top + 1.7, -1.1]);
        put(body, box(1.6, .8, 6), board, [side * (half + .35), -13.4, .4]);
        // Lamps under the awning
        put(face, new THREE.SphereGeometry(.3, 16, 12), stuff("glaze", 0xffe0a8, .4, { emissive: 0xffb45a, emissiveIntensity: 2.2 }), [side * half * .55, top + .75, .7]);
      }
      put(face, box(5.4, 1.5, .2), board, [0, -top - 1.6, -.5]);
      put(face, box(4.8, 1, .1), cream, [0, -top - 1.6, -.36]);
      for (const x of [-1.5, 0, 1.5]) put(face, new THREE.SphereGeometry(.28, 14, 10).scale(1, .72, .5), stuff("wood", 0x4a2a17, .5), [x, -top - 1.6, -.24], { z: .6 });
    },
  },
  deep: {
    main: stuff => stuff("metal", 0xa87b45, .5, { metalness: .75 }, { depth: 1.5 }), side: stuff => stuff("metal", 0x7f9a86, .6, { metalness: .5 }, { depth: 1.6 }), trim: { color: 0x7ff5e4, glow: .8 }, round: true, thick: .8, ground: -13.6,
    more({ face, body, stuff, ground, top, half }) {
      const brass = stuff("metal", 0xd8a85a, .4, { metalness: .85 }), corals = [0xff6f7d, 0xffa552, 0xc06bff, 0xffd86b].map(color => stuff("plaster", color, .7, {}, { depth: 1.6, scatter: color })), weed = stuff("leather", 0x2f9a68, .6, { side: THREE.DoubleSide });
      // Old brass from a sunken ship, on which the reef has begun to grow
      for (const x of [-1, 1]) for (const y of [-1, 1]) {
        put(face, new THREE.TorusGeometry(1, .26, 14, 36), brass, [x * (half + .35), y * (top + .6), -.5]);
        for (let i = 0; i < 6; i++) put(face, new THREE.SphereGeometry(.13, 10, 8), brass, [x * (half + .35) + Math.cos(i * 1.047) * 1, y * (top + .6) + Math.sin(i * 1.047), -.24]);
      }
      const branch = (x: number, y: number, size: number, made: THREE.Material, turn: number) => {
        const coral = group(face, [x, y, -.5], turn);
        for (let i = 0; i < 7; i++) {
          const lean = (i - 3) * .28, high = size * (1 - Math.abs(i - 3) * .13), z = Math.sin(i * 2.1) * .4;
          put(coral, tube([[0, 0, 0], [Math.sin(lean) * high * .4, high * .5, z * .5], [Math.sin(lean) * high, high * Math.cos(lean), z]], size * .07), made);
          put(coral, new THREE.SphereGeometry(size * .1, 10, 8), made, [Math.sin(lean) * high, high * Math.cos(lean), z]);
        }
      };
      branch(-half - .3, ground + 1, 3.2, corals[0], .4); branch(half + .5, ground + .8, 3.7, corals[1], -.5); branch(half * .7, top + .9, 1.7, corals[2], .2); branch(-half * .8, top + .9, 1.3, corals[3], 1); branch(-half * .35, -top - .4, 1.1, corals[3], .3);
      // It stands beside the frame, so that it never hides a block.
      for (const [x, z] of [[-half - 2.6, 1.4], [half + .7, 1.8]]) for (let i = 0; i < 5; i++) put(body, new THREE.PlaneGeometry(.5, 3 + i % 3, 1, 6).translate(0, 1.6, 0), weed, [x + i * .5, -13.6, z], { y: i, z: (i - 2) * .16 });
      const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .4 : 1, a = i * Math.PI / 5; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
      put(face, new THREE.ExtrudeGeometry(star, { depth: .12, bevelSize: .12, bevelThickness: .14, bevelSegments: 3 }), corals[1], [half * .3, top + .7, .1]);
    },
  },
  lodge: {
    main: stuff => stuff("bark", 0x8a5c3c, .9, {}, { fine: 1.3 }), side: stuff => stuff("wood", 0xa06c40, .75, {}, { depth: 1.8 }), trim: { color: 0xffc46b, glow: .5 }, round: true, thick: .85, ground: -13.8,
    more({ face, body, stuff, top, half }) {
      const snow = stuff("snow", 0xf6fbff, .85, {}, { fine: 1.2, scatter: 0x9fc4ff }), green = stuff("cloth", 0x2e6b43, .95, {}, { depth: 2 }), red = stuff("cloth", 0xb7282f, .9, {}, { depth: 1.8 }), wire = stuff("plastic", 0x20302a, .8), gold = stuff("metal", 0xe0b050, .3, { metalness: .9 });
      // Snow on the upper beam, a garland with small lights, and a knitted scarf
      for (let i = 0; i < 15; i++) put(face, new THREE.SphereGeometry(1, 18, 12).scale(1.2 + i % 3 * .3, .34 + (i * 7 % 5) * .05, .75), snow, [(i - 7) * (half + 1) / 7.2, top + 1.08, -1.05]);
      const hang = (t: number) => { const u = t * 4 % 1; return top - .1 - Math.sin(u * Math.PI) * 1.1; }, points: Place3[] = Array.from({ length: 41 }, (_, i) => [(i / 40 - .5) * (half * 2 + 1.4), hang(i / 40 * .9999) + 1, .15]);
      put(face, tube(points, .07), wire);
      for (let i = 1; i < 40; i++) {
        const [x, y, z] = points[i], color = [0xffd98a, 0xff7a5a, 0x8ad7ff, 0x9dff9a][i % 4];
        for (const turn of [-.7, .7]) put(face, new THREE.ConeGeometry(.16, .7, 6), green, [x, y, z], { z: turn + i });
        if (i % 2) put(face, new THREE.SphereGeometry(.15, 12, 10), stuff("glaze", color, .3, { emissive: color, emissiveIntensity: 1.8 }), [x, y - .28, z + .15]);
      }
      for (const [x, y] of [[-half - .3, top + .4], [half + .3, top + .4]]) {
        for (let i = 0; i < 12; i++) put(face, new THREE.ConeGeometry(.34, 1.3, 8), green, [x + Math.cos(i * .524) * .95, y + Math.sin(i * .524) * .95, .1], { z: i * .524 + .4 });
        put(face, new THREE.SphereGeometry(.34, 14, 10).scale(1.5, .8, .7), red, [x - .35, y - 1, .5], { z: .4 }); put(face, new THREE.SphereGeometry(.34, 14, 10).scale(1.5, .8, .7), red, [x + .35, y - 1, .5], { z: -.4 });
        put(face, new THREE.SphereGeometry(.24, 14, 10), gold, [x, y - 1, .75]);
      }
      for (const side of [-1, 1]) put(body, new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(2, .5, 1.6), snow, [side * (half + .35), -13.8, 0]);
    },
  },
} satisfies Record<string, FrameStyle>;
