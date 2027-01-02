import * as THREE from "three";
import { pane as skyPane } from "@/features/perabel/games/table/stage/effects/sky";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, shine, slab, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { createFeast } from "@/features/perabel/solo/blocks/arcade/hall/feast";
import { fitHall } from "@/features/perabel/solo/blocks/arcade/hall/fittings";
import { createMachines } from "@/features/perabel/solo/blocks/arcade/hall/machines";
import { BACK, createNeon, SIDE } from "@/features/perabel/solo/blocks/arcade/hall/neon";
import { createHallShow } from "@/features/perabel/solo/blocks/arcade/hall/show";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createSwings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { createBanners } from "@/features/perabel/solo/blocks/arcade/banner";
import { dent, join, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { attract, carpet, NEON, neonText } from "@/features/perabel/solo/blocks/arcade/pictures";
import { fuzz } from "@/features/perabel/solo/blocks/arcade/props";
import { openView } from "@/features/perabel/solo/blocks/arcade/panorama";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { weld } from "@/features/perabel/games/table/stage/weld";

/** The floor lies this far below the middle of the screen. One unit is about 3 cm. */
export const FLOOR = -38;
const HIGH = 104, FRONT = 90;
/** Here cold drinks are sold instead of a game. */
const VENDING = 10;
const color = (at: number) => Number(NEON[at % NEON.length].replace("#", "0x"));

/** The room around the cabinet: rows of other games, neon signs, carpet and coloured light. */
export function createHall(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer, _tell: unknown, _rich: boolean, life: Life) {
  const stuff = createStuff(detailed), matte = (color: number, extra: Parameters<typeof stuff>[3] = {}) => stuff("plain", color, .55, extra, { fine: .4 });
  const lamps: THREE.PointLight[] = [], hall = group(scene, [0, FLOOR, 0]), screens = attract(), blinking: THREE.MeshBasicMaterial[] = [];
  screens.draw(1.4);
  const feast = createFeast(), neon = createNeon(life, feast.texture);
  feast.draw(0, false);
  const ground = carpet();
  ground.repeat.set(4, 4);
  put(hall, new THREE.PlaneGeometry(SIDE * 2, FRONT - BACK).rotateX(-Math.PI / 2), neon.floor(stuff("cloth", 0xffffff, .5, { map: ground }, { fine: .55, depth: .9, mirror: .3 })), [0, 0, (FRONT + BACK) / 2]).userData.moves = true;
  const wall = stuff("stone", 0x241b52, .7, {}, { fine: .25, depth: 1.4 }), low = matte(0x120e30);
  put(hall, new THREE.PlaneGeometry(SIDE * 2, HIGH), wall, [0, HIGH / 2, BACK]);
  put(hall, new THREE.PlaneGeometry(SIDE * 2, HIGH), wall, [0, HIGH / 2, FRONT], { y: Math.PI });
  for (const side of [-1, 1]) put(hall, new THREE.PlaneGeometry(FRONT - BACK, HIGH), wall, [side * SIDE, HIGH / 2, (FRONT + BACK) / 2], { y: -side * Math.PI / 2 });
  put(hall, new THREE.PlaneGeometry(SIDE * 2, FRONT - BACK), matte(0x0b0920), [0, HIGH, (FRONT + BACK) / 2], { x: Math.PI / 2 });

  // Bands of light where the walls meet the ceiling, and beams of light across it
  const cyan = neon.tube(0x22c8ff, 1.5), pink = neon.tube(0xff4fb4, 2.2), violet = neon.tube(0x8d6bff, 1.7);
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

  const chrome = stuff("brushed", 0xa6aec4, .3, { metalness: detailed ? .8 : 0 }), ball = stuff("glaze", 0xff3d4f, .12), start = neon.tube(0xffd23f, 1.1), random = seeded(12);
  const machines = createMachines(hall, stuff, neon, screens.texture, detailed, low, [VENDING]), names = ["LUCKY CLAW", "TOY PLANET"].map((name, at) => {
    const lit = new THREE.MeshBasicMaterial({ map: picture(512, 140, c => { const back = c.createLinearGradient(0, 0, 512, 140); back.addColorStop(0, NEON[at ? 0 : 1]); back.addColorStop(1, "#2a0f5e"); c.fillStyle = back; c.fillRect(0, 0, 512, 140); c.font = "italic 900 72px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 15; c.lineJoin = "round"; c.strokeStyle = "#16062f"; c.strokeText(name, 256, 74, 470); c.fillStyle = "#fff6c9"; c.fillText(name, 256, 74, 470); }) });
    lit.color.setScalar(1.35);
    return lit;
  });
  const swinging = fitHall(hall, stuff, neon, detailed, { high: HIGH, front: FRONT, low, vending: VENDING });

  const NEONS = [0xff4fb4, 0x22c8ff, 0xffc83d].map(tone => neon.tube(tone, .9));
  // Two cranes full of soft toys in the back corners of the aisle
  const pane = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: .13, roughness: .1, depthWrite: false });
  for (const side of [-1, 1]) {
    const crane = group(hall, [side * 58, 0, -88], -side * .55), tone = side < 0 ? pink : cyan, shell = stuff("plastic", side < 0 ? 0xb8276f : 0x17699f, .3, {}, { fine: .35, depth: .4 }), edge = stuff("brushed", 0xa6aec4, .3, { metalness: detailed ? .8 : 0 });
    shade(crane, 0, .15, 0, 46, 42, .85);
    put(crane, slab(26, 24, 20.4, 1.4, .5), shell, [0, 22, 0]);
    put(crane, slab(26.6, 24.6, 9, 1.4, .5), shell, [0, 64.6, 0]);
    put(crane, box(25, 1.8, 23), low, [0, .9, 0]);
    for (const y of [22.1, 55.4, 64.4]) put(crane, slab(27, 25, .7, 1.5, .16), edge, [0, y, 0]);
    // A panel with printed stripes, the coin slot, and the flap under which a prize falls
    put(crane, box(9.6, 11, .3), edge, [-6.6, 11.6, 12]); put(crane, box(9, 10.4, .3), low, [-6.6, 11.6, 12.12]);
    for (let k = 0; k < 4; k++) put(crane, box(1.1, 8.6, .2), NEONS[(k + (side < 0 ? 0 : 2)) % 3], [-9.6 + k * 2, 11.6, 12.3], { z: -.18 });
    put(crane, slab(3, 4.2, .4, .3, .1).rotateX(Math.PI / 2), edge, [.1, 15, 12.1]); put(crane, box(.3, 1.6, .2), low, [.1, 15.6, 12.6]); put(crane, box(1, .5, .2), tone, [.1, 13.8, 12.6]);
    put(crane, box(25, 34, 23), pane, [0, 39, 0]).castShadow = false;
    for (const x of [-12.6, 12.6]) for (const z of [-11.6, 11.6]) put(crane, box(.9, 34, .9), tone, [x, 39, z]);
    put(crane, new THREE.PlaneGeometry(22, 6), names[side < 0 ? 0 : 1], [0, 60, 12.5]);
    put(crane, slab(10.4, 9.4, .5, .8, .16).rotateX(Math.PI / 2), edge, [7, 9, 12.1]); put(crane, box(9, 8, .4), low, [7, 9, 12.5]); put(crane, box(8.4, 7, .25), stuff("glaze", 0x2a2f48, .12), [7, 8.9, 12.9], { x: .1 }); put(crane, box(6, .5, .3), edge, [7, 6.4, 13.3]);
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
    const claw = group(crane, [-3, 54, 2]);
    claw.userData.moves = true;
    put(claw, rod(.3, 12), chrome, [0, -5, 0]);
    swinging.push({ object: claw, axis: "x", often: 1.15, rub: 1.1, give: .1, late: .12 }, { object: claw, axis: "z", often: 1.3, rub: 1.3, give: .07, late: .15 });
    // The claw: a motor in its housing and three bent fingers
    put(claw, new THREE.CapsuleGeometry(1.5, 1.6, 8, 24), chrome, [0, -9.6, 0]);
    put(claw, rod(1.1, 1, 1.9, 24), low, [0, -11.4, 0]);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + .4, [x, z] = [Math.cos(a), Math.sin(a)]; put(claw, stem([[x * .8, -11.6, z * .8], [x * 2.9, -12.8, z * 2.9], [x * 3, -15.2, z * 3], [x * 1.3, -17, z * 1.3]], (t, b) => .26 * (1 - t * .35) * (1 + .4 * Math.abs(Math.cos(b))), 24, 10), chrome); }
    for (const z of [-7, 7]) put(crane, rod(.35, 24.6, .35, 12).rotateZ(Math.PI / 2), chrome, [0, 54, z]);
    put(crane, slab(24, 3, 1.2, .5, .2), low, [0, 22.6, 13.2]);
    put(crane, rod(.3, 2.6, .3, 12), chrome, [-7, 23.6, 13.2]); put(crane, dent(lump(.9, 5), () => 1), ball, [-7, 25.4, 13.2]); put(crane, rod(1.1, .7, 1, 28), start, [-3.4, 22.9, 13.2]);
    glow(0xfff0e0, 260, [side * 58, 50, -84]);
  }
  function glow(tone: number, strength: number, at: Place3) {
    const light = new THREE.PointLight(tone, strength, 0, 1.5);
    light.position.set(...at);
    hall.add(light);
    lamps.push(light);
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
  const show = createHallShow(hall, { life, neon, feast, machines, swings: createSwings(swinging), lamps, floor: FLOOR });
  let played = -1;
  return {
    /** The other games go on, and a sign is a little loose. */
    step(seconds: number) {
      banners.step(seconds);
      if (seconds - played < .08) return;
      played = seconds;
      screens.draw(seconds);
      const loose = Math.sin(seconds * 13) + Math.sin(seconds * 31) > 1.55 && seconds % 7 < 1.2;
      for (const each of blinking) each.color.setScalar(loose ? .9 : 1.7);
    },
    feel: show.feel,
    move: (passed: number) => show.step(passed / 1000, life.resting),
    air: {
      // Four coloured lamps swing under the ceiling, and haze shows their light.
      light: `uniform float time, turned, gold;
        vec3 cone(vec3 here, vec3 lamp, vec3 color, float turn) {
          vec3 d = here - lamp; float down = -d.y;
          if (down < 0.0) return vec3(0.0);
          vec2 swing = vec2(sin(turned + turn), cos(turned * 0.74 + turn * 1.7)) * 0.42;
          float off = length(d.xz - swing * down);
          return color * smoothstep(1.2 + down * 0.15, down * 0.03, off) / (1.0 + down * 0.035);
        }
        vec3 lightAt(vec3 here) {
          float haze = smoothstep(0.0, -16.0, here.z) * (0.45 + 0.9 * noise3(here * 0.07 + vec3(time * 0.09, 0.0, time * 0.05)));
          vec3 sum = haze * (cone(here, vec3(-62.0, 58.0, -78.0), vec3(1.0, 0.24, 0.62), 0.0) + cone(here, vec3(62.0, 58.0, -78.0), vec3(0.16, 0.7, 1.0), 2.0)
            + cone(here, vec3(-30.0, 58.0, -118.0), vec3(0.45, 0.35, 1.0), 4.0) + cone(here, vec3(30.0, 58.0, -118.0), vec3(1.0, 0.7, 0.25), 5.5));
          return mix(sum, dot(sum, vec3(0.8)) * vec3(1.0, 0.72, 0.28), gold * 0.75) * (1.0 + gold * 0.8);
        }`,
      uniforms: { turned: show.air.turn, gold: show.air.gold },
    },
    dispose() { night?.dispose(); },
  };
}
