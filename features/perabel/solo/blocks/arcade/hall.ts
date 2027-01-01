import * as THREE from "three";
import { pane as skyPane } from "@/features/perabel/games/table/stage/effects/sky";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, shine, slab, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { createBanners } from "@/features/perabel/solo/blocks/arcade/banner";
import { dent, join, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { attract, carpet, NEON, neonText, panelArt } from "@/features/perabel/solo/blocks/arcade/pictures";
import { fuzz } from "@/features/perabel/solo/blocks/arcade/props";
import { openView } from "@/features/perabel/solo/blocks/arcade/panorama";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { weld } from "@/features/perabel/games/table/stage/weld";

/** The floor lies this far below the middle of the screen. One unit is about 3 cm. */
export const FLOOR = -38;
const HIGH = 104, SIDE = 118, BACK = -150, FRONT = 90;
const color = (at: number) => Number(NEON[at % NEON.length].replace("#", "0x"));

/** The outline of a cabinet from the side, from its foot at the back all the way around. `z` points to the player. */
const OUTLINE: [z: number, y: number][] = [[-13, 0], [8, 0], [8, 23], [14, 26], [14, 28], [5, 31], [1, 52], [7, 55], [7, 63], [-13, 63]];
export function profile(points: [z: number, y: number][], thick: number) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  // Drawn in x and y, then turned so that the outline runs to the player.
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateY(-Math.PI / 2);
}

/** The room around the cabinet: rows of other games, neon signs, carpet and coloured light. */
export function createHall(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer) {
  const stuff = createStuff(detailed), matte = (color: number, extra: Parameters<typeof stuff>[3] = {}) => stuff("plain", color, .55, extra, { fine: .4 });
  const hall = group(scene, [0, FLOOR, 0]), screens = attract(), blinking: THREE.MeshBasicMaterial[] = [];
  screens.draw(1.4);
  const ground = carpet();
  ground.repeat.set(4, 4);
  put(hall, new THREE.PlaneGeometry(SIDE * 2, FRONT - BACK).rotateX(-Math.PI / 2), stuff("cloth", 0xffffff, .5, { map: ground }, { fine: .55, depth: .9, mirror: .3 }), [0, 0, (FRONT + BACK) / 2]).userData.moves = true;
  const wall = stuff("stone", 0x241b52, .7, {}, { fine: .25, depth: 1.4 }), low = matte(0x120e30);
  put(hall, new THREE.PlaneGeometry(SIDE * 2, HIGH), wall, [0, HIGH / 2, BACK]);
  put(hall, new THREE.PlaneGeometry(SIDE * 2, HIGH), wall, [0, HIGH / 2, FRONT], { y: Math.PI });
  for (const side of [-1, 1]) put(hall, new THREE.PlaneGeometry(FRONT - BACK, HIGH), wall, [side * SIDE, HIGH / 2, (FRONT + BACK) / 2], { y: -side * Math.PI / 2 });
  put(hall, new THREE.PlaneGeometry(SIDE * 2, FRONT - BACK), matte(0x0b0920), [0, HIGH, (FRONT + BACK) / 2], { x: Math.PI / 2 });

  // Bands of light where the walls meet the ceiling, and beams of light across it
  const cyan = shine(0x22c8ff, 1.5), pink = shine(0xff4fb4, 2.2), violet = shine(0x8d6bff, 1.7);
  put(hall, box(SIDE * 2, 1.1, 1), cyan, [0, HIGH - 7, BACK + 1]);
  put(hall, box(SIDE * 2, 1.1, 1), pink, [0, HIGH - 11, BACK + 1]);
  put(hall, box(SIDE * 2, 8, 2), low, [0, 4, BACK + 1]);
  for (const side of [-1, 1]) {
    put(hall, box(1, 1.1, FRONT - BACK), side < 0 ? pink : cyan, [side * (SIDE - 1), HIGH - 7, (FRONT + BACK) / 2]);
    put(hall, box(1, .8, FRONT - BACK), violet, [side * (SIDE - 1), 9, (FRONT + BACK) / 2]);
  }
  for (let i = 0; i < 5; i++) {
    const z = BACK + 24 + i * 40;
    put(hall, box(150, 3, 5), low, [0, HIGH - 2, z]);
    put(hall, box(146, .6, 1.4), [violet, cyan, pink][i % 3], [0, HIGH - 3.7, z]);
  }

  // Tall windows onto the night outside, beside the sign
  const night = detailed ? openView(renderer, "arcade", "night") : null, outside = night ? skyPane(night.texture, 1.2) : shine(0x1b3566);
  outside.toneMapped = true;
  for (const side of [-1, 1]) {
    put(hall, new THREE.PlaneGeometry(40, 30), outside, [side * 91, 79, BACK + .6]).castShadow = false;
    for (const x of [-20, -6.7, 6.7, 20]) put(hall, box(1.2, 31, 1.6), low, [side * 91 + x, 79, BACK + 1]);
    for (const y of [64, 79, 94]) put(hall, box(41, 1.2, 1.6), low, [side * 91, y, BACK + 1]);
  }

  // Neon signs. Their pictures carry their own glow.
  const sign = (text: string, tone: string, at: Place3, w: number, h: number, turn = 0) => {
    const glass = new THREE.MeshBasicMaterial({ map: neonText(text, tone, 1024, Math.round(1024 * h / w), Math.round(620 * h / w)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    glass.color.setScalar(1.7);
    put(hall, new THREE.PlaneGeometry(w, h), glass, at, { y: turn }).castShadow = false;
    return glass;
  };
  sign("PERABEL ARCADE", NEON[1], [0, 86, BACK + 2.5], 112, 22);
  blinking.push(sign("GAME ON", NEON[0], [-SIDE + 2, 80, -58], 58, 17, Math.PI / 2));
  sign("INSERT COIN", NEON[2], [SIDE - 2, 80, -58], 62, 16, -Math.PI / 2);

  // Every other cabinet has the same shape in other colours. Their pictures come from one sheet.
  const body = profile(OUTLINE, 21), flank = profile(OUTLINE, 1.2), glass = [0, 1, 2, 3].map(at => {
    const made = new THREE.PlaneGeometry(18.4, 18.2), uv = made.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + at % 2) / 2, (uv.getY(i) + (at < 2 ? 1 : 0)) / 2);
    return made;
  });
  const picturesOn = new THREE.MeshBasicMaterial({ map: screens.texture });
  picturesOn.color.setScalar(1.25);
  const names = ["STAR RAID", "TURBO RUN", "DOT MAZE", "HOP HERO"].map((name, at) => {
    const lit = new THREE.MeshBasicMaterial({ map: picture(512, 180, c => {
      const back = c.createLinearGradient(0, 0, 512, 180);
      back.addColorStop(0, NEON[at]); back.addColorStop(1, "#2a0f5e"); c.fillStyle = back; c.fillRect(0, 0, 512, 180);
      c.font = "italic 900 84px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 16; c.lineJoin = "round";
      c.strokeStyle = "#16062f"; c.strokeText(name, 256, 94, 470); c.fillStyle = "#fff6c9"; c.fillText(name, 256, 94, 470);
    }) });
    lit.color.setScalar(1.35);
    return lit;
  });
  const inside = matte(0x14122b), trims = NEON.map((_, at) => shine(color(at), 1.7)), art = [31, 57].map(seed => {
    const map = panelArt(256, 256, seed);
    map.repeat.set(.03, .03);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return matte(0xffffff, { map });
  });
  const coin = shine(0xff5a3a, .9), ball = stuff("glaze", 0xff3d4f, .12), seat = stuff("leather", 0x8d2255, .45, {}, { depth: 1.4 }), chrome = stuff("brushed", 0xa6aec4, .3, { metalness: detailed ? .8 : 0 });
  const door = stuff("brushed", 0x6a7086, .4, { metalness: detailed ? .7 : 0 });
  const buttons = [2, 0, 4].map(at => shine(color(at), 1.1)), random = seeded(12);
  function cabinet(at: Place3, turn: number, game: number) {
    const made = group(hall, at, turn);
    shade(made, 0, .15, 0, 40, 46, .85);
    put(made, body, inside);
    for (const side of [-1, 1]) {
      put(made, flank, art[game % 2], [side * 11, 0, 0]);
      put(made, box(.5, 23, .5), trims[game % 5], [side * 11.6, 11.5, 8.2]);
      put(made, box(.5, 8, .5), trims[game % 5], [side * 11.6, 59, 7.2]);
    }
    put(made, glass[game % 4], picturesOn, [0, 41.4, 3.6], { x: -.19 });
    put(made, new THREE.PlaneGeometry(20.4, 7), names[game % 4], [0, 59, 7.1]);
    const board = group(made, [0, 29.3, 10.2]);
    board.rotation.x = .3;
    put(board, rod(.3, 3.4), chrome, [-6, 1.6, 0]);
    put(board, new THREE.SphereGeometry(1, 28, 20), ball, [-6, 3.5, 0]);
    put(board, rod(1.3, .3, .9, 24), low, [-6, .2, 0]);
    for (let k = 0; k < 6; k++) { const at: Place3 = [1 + (k % 3) * 2.8, .4, k < 3 ? -1.3 : 1.4]; put(board, rod(.85, .7, .72, 26), buttons[k % 3], at); put(board, new THREE.TorusGeometry(.98, .16, 8, 28).rotateX(Math.PI / 2), low, [at[0], .12, at[2]]); }
    // Coin doors with a frame, a slot and a lit button; a grille for the loudspeaker over the screen
    for (const x of [-3, 3]) { put(made, slab(4.6, 6.6, .5, .4, .12).rotateX(Math.PI / 2), door, [x, 15, 8.05]); put(made, slab(2.2, 2.6, .4, .3, .1).rotateX(Math.PI / 2), coin, [x, 16, 8.5]); put(made, box(.3, 1.6, .2), low, [x, 16, 8.62]); put(made, slab(2.4, 1.5, .3, .2, .08).rotateX(Math.PI / 2), low, [x, 13.2, 8.45]); }
    for (let k = 0; k < 7; k++) put(made, box(15 - Math.abs(k - 3) * 1.2, .28, .3), low, [0, 53 + k * .5, 7.1]);
    if (detailed && random() > .3) {
      const stool = group(made, [0, 0, 25]);
      shade(stool, 0, .16, 0, 15, 15, .7);
      put(stool, rod(4.6, 2, 4.6), seat, [0, 18, 0]);
      put(stool, rod(4.8, .5, 4.8), chrome, [0, 16.8, 0]);
      put(stool, rod(.7, 17), chrome, [0, 8.5, 0]);
      put(stool, rod(4.4, .8, 3.6), chrome, [0, .4, 0]);
    }
  }
  let game = 0;
  for (let i = -3; i <= 3; i++) cabinet([i * 28, 0, BACK + 16], 0, game++);
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) cabinet([side * (SIDE - 16), 0, -104 + i * 32], -side * Math.PI / 2, game++);

  // Two cranes full of soft toys in the back corners of the aisle
  const pane = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: .13, roughness: .1, depthWrite: false });
  for (const side of [-1, 1]) {
    const crane = group(hall, [side * 58, 0, -88], -side * .55), tone = side < 0 ? pink : cyan, shell = matte(side < 0 ? 0xc9317f : 0x1d79b8);
    shade(crane, 0, .15, 0, 46, 42, .85);
    put(crane, box(26, 22, 24), shell, [0, 11, 0]);
    put(crane, box(26, 9, 24), shell, [0, 60, 0]);
    put(crane, box(25, 34, 23), pane, [0, 39, 0]).castShadow = false;
    for (const x of [-12.6, 12.6]) for (const z of [-11.6, 11.6]) put(crane, box(.9, 34, .9), tone, [x, 39, z]);
    put(crane, new THREE.PlaneGeometry(22, 6), names[side < 0 ? 1 : 3], [0, 60, 12.1]);
    put(crane, box(9, 8, .4), low, [6, 9, 12.1]);
    // Soft toys in a heap: bears, rabbits and cats with real fur, buttons for eyes and pale snouts
    const heaps: THREE.BufferGeometry[][] = NEON.map(() => []), snouts: THREE.BufferGeometry[] = [], eyes: THREE.BufferGeometry[] = [], lie = new THREE.Object3D();
    for (let k = 0; k < 24; k++) {
      const kind = k % 3, add = (into: THREE.BufferGeometry[], r: number, x: number, y: number, z: number, wide = 1, tall = 1, deep = 1) => into.push(new THREE.SphereGeometry(r, 10, 6).scale(wide, tall, deep).translate(x, y, z).applyMatrix4(lie.matrix)), into = heaps[k % 5];
      lie.position.set((random() - .5) * 20, 24 + random() * 5, (random() - .5) * 18);
      lie.rotation.set((random() - .4) * 1.1, (random() - .5) * 1.8, (random() - .5) * 1.2);
      lie.updateMatrix();
      add(into, 2.2, 0, 0, 0, 1, 1.05, .9); add(into, 1.9, 0, 2.9, .3, 1.12, .95, .95);
      for (const s of [-1, 1]) {
        if (kind === 0) add(into, .78, s * 1.45, 4.35, .1, 1, 1, .6); else if (kind === 1) add(into, .55, s * .8, 5.7, 0, 1, 3, .7); else add(into, .75, s * 1.2, 4.6, .1, .7, 1.25, .5);
        add(into, .8, s * 2, .4, .9, .8, 1.5, .8); add(into, .95, s * 1.2, -1.7, 1.5, .85, .85, 1.4);
        add(eyes, .24, s * .75, 3.2, 1.98);
      }
      add(snouts, .82, 0, 2.55, 1.75, 1.2, .85, .8); add(eyes, .26, 0, 2.85, 2.42, 1.3, .8, .7);
    }
    heaps.forEach((heap, at) => fuzz(crane, join(heap), color(at), { long: .3, layers: 4, dense: 7 }));
    fuzz(crane, join(snouts), 0xfff0d8, { long: .18, layers: 3, dense: 8 });
    put(crane, join(eyes), stuff("glaze", 0x0c0a12, .08));
    put(crane, rod(.3, 12), chrome, [-3, 49, 2]);
    // The claw: a motor in its housing and three bent fingers
    put(crane, new THREE.CapsuleGeometry(1.5, 1.6, 8, 24), chrome, [-3, 44.4, 2]);
    put(crane, rod(1.1, 1, 1.9, 24), low, [-3, 42.6, 2]);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + .4, [x, z] = [Math.cos(a), Math.sin(a)]; put(crane, stem([[-3 + x * .8, 42.4, 2 + z * .8], [-3 + x * 2.9, 41.2, 2 + z * 2.9], [-3 + x * 3, 38.8, 2 + z * 3], [-3 + x * 1.3, 37, 2 + z * 1.3]], (t, b) => .26 * (1 - t * .35) * (1 + .4 * Math.abs(Math.cos(b))), 24, 10), chrome); }
    for (const z of [-7, 7]) put(crane, rod(.35, 24.6, .35, 12).rotateZ(Math.PI / 2), chrome, [0, 54, z]);
    put(crane, slab(24, 3, 1.2, .5, .2), low, [0, 22.6, 13.2]);
    put(crane, rod(.3, 2.6, .3, 12), chrome, [-7, 23.6, 13.2]); put(crane, dent(lump(.9, 5), () => 1), ball, [-7, 25.4, 13.2]); put(crane, rod(1.1, .7, 1, 28), buttons[0], [-3.4, 22.9, 13.2]);
    glow(0xffffff, 260, [side * 58, 50, -84]);
  }
  function glow(tone: number, strength: number, at: Place3) {
    const light = new THREE.PointLight(tone, strength, 0, 1.5);
    light.position.set(...at);
    hall.add(light);
  }
  glow(0xff4fb4, 900, [-70, 72, -70]);
  glow(0x35c8ff, 900, [70, 72, -70]);
  glow(0x9a7bff, 800, [0, 82, -100]);
  // Cloth flags hang from the beams and stir in the air of the room.
  const flag = (tone: string, name: string) => picture(256, 512, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 512); c.fillStyle = "#120a34"; c.fillRect(18, 18, 220, 476);
    c.fillStyle = tone; for (const [x, y] of [[0, 0], [1, 0], [2, 0], [1, 1]]) c.fillRect(50 + x * 54, 70 + y * 54, 48, 48);
    c.save(); c.translate(128, 340); c.rotate(-Math.PI / 2); c.font = "900 78px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff4d0"; c.fillText(name, 0, 0, 270); c.restore();
  });
  const banners = createBanners(hall, [-46, 46].map((x, i) => ({
    at: [x, 98, -86], w: 15, h: 31, bar: chrome, wind: { x: 0, y: 0, z: 9 }, cloth: stuff("cloth", 0xffffff, .9, { map: flag(NEON[i * 2], i ? "PLAY" : "HERO"), side: THREE.DoubleSide }, { scatter: color(i * 2) }),
  })));
  weld(hall);
  // Only the cabinet of the player stands in the light that throws shadows.
  hall.traverse(object => { object.castShadow = false; });
  scene.add(new THREE.HemisphereLight(0xa9a4ff, 0x4a2a6a, 1.35));
  scene.fog = new THREE.Fog(0x140c33, 150, 700);
  scene.background = new THREE.Color(0x0b0820);
  let played = -1;
  return {
    /** The other games go on, and a sign is a little loose. */
    step(seconds: number) {
      banners.step(seconds);
      if (seconds - played < .08) return;
      played = seconds;
      screens.draw(seconds);
      const loose = Math.sin(seconds * 13) + Math.sin(seconds * 31) > 1.55 && seconds % 7 < 1.2;
      for (const each of blinking) each.color.setScalar(loose ? .5 : 1.7);
    },
    air: {
      // Four coloured lamps swing under the ceiling, and haze shows their light.
      light: `uniform float time;
        vec3 cone(vec3 here, vec3 lamp, vec3 color, float turn) {
          vec3 d = here - lamp; float down = -d.y;
          if (down < 0.0) return vec3(0.0);
          vec2 swing = vec2(sin(time * 0.31 + turn), cos(time * 0.23 + turn * 1.7)) * 0.42;
          float off = length(d.xz - swing * down);
          return color * smoothstep(1.2 + down * 0.15, down * 0.03, off) / (1.0 + down * 0.035);
        }
        vec3 lightAt(vec3 here) {
          float haze = smoothstep(0.0, -16.0, here.z) * (0.45 + 0.9 * noise3(here * 0.07 + vec3(time * 0.09, 0.0, time * 0.05)));
          return haze * (cone(here, vec3(-62.0, 58.0, -78.0), vec3(1.0, 0.24, 0.62), 0.0) + cone(here, vec3(62.0, 58.0, -78.0), vec3(0.16, 0.7, 1.0), 2.0)
            + cone(here, vec3(-30.0, 58.0, -118.0), vec3(0.45, 0.35, 1.0), 4.0) + cone(here, vec3(30.0, 58.0, -118.0), vec3(1.0, 0.7, 0.25), 5.5));
        }`,
      uniforms: {},
    },
    dispose() { night?.dispose(); },
  };
}
