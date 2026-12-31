import * as THREE from "three";
import { paintSky, pane as skyPane } from "@/features/perabel/games/table/stage/effects/sky";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, shine, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { createBanners } from "@/features/perabel/solo/blocks/arcade/banner";
import { attract, carpet, NEON, neonText, panelArt } from "@/features/perabel/solo/blocks/arcade/pictures";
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
  put(hall, new THREE.PlaneGeometry(SIDE * 2, FRONT - BACK).rotateX(-Math.PI / 2), stuff("glaze", 0xffffff, .22, { map: ground }, { fine: .3, depth: .5, mirror: .42 }), [0, 0, (FRONT + BACK) / 2]).userData.moves = true;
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
  const night = detailed ? paintSky(renderer, "night") : null, outside = night ? skyPane(night.texture, 1.5) : shine(0x1b3566);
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
  const coin = shine(0xff5a3a, .9), ball = matte(0xff3d4f), seat = stuff("leather", 0x8d2255, .45, {}, { depth: 1.4 }), chrome = stuff("metal", 0x8e96ad, .3, { metalness: detailed ? .8 : 0 });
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
    put(board, new THREE.SphereGeometry(1, 12, 10), ball, [-6, 3.5, 0]);
    for (let k = 0; k < 6; k++) put(board, rod(.85, .7, .85, 14), buttons[k % 3], [1 + (k % 3) * 2.8, .4, k < 3 ? -1.3 : 1.4]);
    for (const x of [-3, 3]) put(made, box(2.6, 3.6, .4), coin, [x, 15, 8.2]);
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

  const fur = NEON.map((_, at) => stuff("cloth", color(at), .95, {}, { fine: .8, depth: 1.8, scatter: color(at) }));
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
    for (let k = 0; k < 34; k++) {
      const x = (random() - .5) * 21, z = (random() - .5) * 19, y = 24 + random() * 7;
      put(crane, new THREE.SphereGeometry(2.3, 12, 10), fur[k % 5], [x, y, z]);
      for (const dx of [-1.4, 1.4]) put(crane, new THREE.SphereGeometry(.9, 8, 6), fur[k % 5], [x + dx, y + 1.9, z]);
    }
    put(crane, rod(.3, 12), chrome, [-3, 49, 2]);
    for (let k = 0; k < 3; k++) put(crane, box(.5, 5, .5), chrome, [-3 + Math.sin(k * 2.1) * 1.4, 41, 2 + Math.cos(k * 2.1) * 1.4], { x: Math.cos(k * 2.1) * .3, z: -Math.sin(k * 2.1) * .3 });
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
