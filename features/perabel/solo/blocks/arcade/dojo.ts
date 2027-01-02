import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, tube } from "@/features/perabel/games/table/stage/shapes";
import { picture, planks, seeded } from "@/features/perabel/games/table/stage/textures";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createSwings, type Swing, type Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { armory } from "@/features/perabel/solo/blocks/arcade/armory";
import { createBanners } from "@/features/perabel/solo/blocks/arcade/banner";
import { createSamurai } from "@/features/perabel/solo/blocks/arcade/samurai";
import { createGarden, POSTS } from "@/features/perabel/solo/blocks/arcade/garden/garden";
import { stem } from "@/features/perabel/solo/blocks/arcade/models";
import { createWind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { weldApart } from "@/features/perabel/games/table/stage/weld";

/** Height of the floor boards on which the stand and the samurai are. */
export const BOARDS = -14.6;
const SIDE = 84, BACK = -46, FRONT = 70, HIGH = 44, OPEN = 50, LINTEL = 38;
/** The low sun shines through the open doors behind the board. */
const SUN = new THREE.Vector3(-.34, .2, -.92).normalize();

/** Which light of the sun comes through the doors to a place: past the edges of the opening, the posts of the porch and the trees of the garden, and around the samurai. Needs `sunAt`. */
const doorLight = /* glsl */ `
uniform vec4 him;
float throughDoors(vec3 here, int taps) {
  if (here.z < ${BACK.toFixed(1)}) return 0.0;
  vec3 at = here + sunWay * ((${BACK.toFixed(1)} - here.z) / sunWay.z), porch = here + sunWay * ((-58.6 - here.z) / sunWay.z);
  float up = at.y - ${BOARDS.toFixed(1)}, open = smoothstep(${OPEN.toFixed(1)}, ${(OPEN - 1.4).toFixed(1)}, abs(at.x)) * smoothstep(0.0, 1.0, up) * smoothstep(${LINTEL.toFixed(1)}, ${(LINTEL - 1.4).toFixed(1)}, up);
  if (open <= 0.0) return 0.0;
  // Posts of the porch
  open *= 0.16 + 0.84 * smoothstep(0.8, 1.7, min(abs(abs(porch.x) - ${POSTS[0].toFixed(1)}), abs(abs(porch.x) - ${POSTS[1].toFixed(1)})));
  // Leaves and boughs outside, in the picture that the sun has of the garden. Some light always finds its way between them.
  open *= 0.14 + 0.86 * sunAt(vec3(at.xy, ${BACK.toFixed(1)} - 1.0), taps);
  if (here.z > him.z) {
    vec3 pass = here + sunWay * ((him.z - here.z) / sunWay.z);
    open *= 1.0 - smoothstep(5.6, 3.8, abs(pass.x - him.x)) * smoothstep(him.w, him.w - 2.0, pass.y) * 0.85;
  }
  return open;
}`;

/** A fencing hall in the evening sun: polished boards, paper doors, armour and swords, and behind the samurai the garden of the temple with its pond, its maples and the mountains. */
export function createDojo(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer, tell: Tell, rich = detailed, life: Life) {
  const hanging: Swing[] = [];
  let swings: Swings | null = null;
  const stuff = createStuff(detailed), hall = group(scene, [0, BOARDS, 0]), random = seeded(41), wind = createWind(), garden = createGarden(scene, renderer, detailed, rich, wind, SUN, BOARDS, { life, tell, swings: { hit: (force, side) => swings?.hit(force, side), step: seconds => swings?.step(seconds) ?? false } });
  scene.background = new THREE.Color(0xc99a80);
  const long = FRONT - BACK, middle = (FRONT + BACK) / 2;
  const map = planks(["#8a5630", "#7d4c29", "#945f37", "#865230"], "#2c1709", 12, 2, 1);
  map.repeat.set(2.7, 2.2);
  const floor = put(hall, new THREE.PlaneGeometry(SIDE * 2, long, 1, 1).rotateX(-Math.PI / 2), stuff("wood", 0xffffff, .56, { map }, { fine: .55, depth: .7, mirror: .25 }), [0, 0, middle]);
  floor.userData.moves = true;
  const wall = stuff("paper", 0xe6d3ac, .95, {}, { fine: .4, depth: 1.4 }), beam = stuff("wood", 0x4a2b18, .6, {}, { depth: 1.5 }), post = stuff("wood", 0x5a3620, .55, {}, { upright: true, depth: 1.5 });
  // Walls, ceiling and beams
  for (const side of [-1, 1]) {
    put(hall, new THREE.PlaneGeometry(long, HIGH), wall, [side * SIDE, HIGH / 2, middle], { y: -side * Math.PI / 2 });
    put(hall, box(1.2, 12, long), stuff("wood", 0x6b4327, .5, {}, { depth: 1.4 }), [side * (SIDE - .4), 6, middle]);
    for (const y of [12.4, 32]) put(hall, box(1.8, 1.4, long), beam, [side * (SIDE - .6), y, middle]);
    for (let i = 0; i < 6; i++) put(hall, box(2.4, HIGH, 2.4), post, [side * (SIDE - .8), HIGH / 2, BACK + 1.4 + i * 22]);
  }
  put(hall, new THREE.PlaneGeometry(SIDE * 2, long).rotateX(Math.PI / 2), beam, [0, HIGH, middle]);
  for (let i = 0; i < 6; i++) put(hall, box(SIDE * 2, 2.6, 2), beam, [0, HIGH - 1.6, BACK + 8 + i * 18]);
  put(hall, new THREE.PlaneGeometry(SIDE * 2, HIGH), wall, [0, HIGH / 2, FRONT], { y: Math.PI });
  // The open side: a lintel, a row of paper windows over it, and sliding doors pushed aside
  put(hall, box(SIDE * 2, 1.8, 2.6), beam, [0, LINTEL + .9, BACK]);
  put(hall, box(SIDE * 2, 1.4, 2), beam, [0, HIGH - .8, BACK]);
  put(hall, box(SIDE * 2, .5, 3), beam, [0, .25, BACK]);
  const lattice = (across: number, down: number, panel: number) => picture(256, 512, c => {
    c.fillStyle = "#fff2d4"; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? "#ffffff30" : "#d9b98022"; c.fillRect(random() * 256, random() * 512, 2 + random() * 16, 1); }
    c.fillStyle = "#3a2114";
    for (let i = 0; i <= across; i++) c.fillRect(i * 256 / across - 4, 0, 8, 512);
    for (let i = 0; i <= down; i++) c.fillRect(0, i * (512 - panel) / down - 4, 256, 8);
    if (panel) { c.fillStyle = "#6a4024"; c.fillRect(0, 512 - panel, 256, panel); c.strokeStyle = "#3a2114"; c.lineWidth = 10; c.strokeRect(5, 512 - panel, 246, panel - 5); }
    c.strokeStyle = "#3a2114"; c.lineWidth = 16; c.strokeRect(0, 0, 256, 512);
  });
  const shoji = lattice(4, 7, 110), rows = lattice(3, 2, 0);
  const paper = (map: THREE.Texture, lit: number) => stuff("paper", 0xffffff, .9, { map, emissive: 0xffd2a0, emissiveMap: map, emissiveIntensity: lit }, { depth: .7, scatter: 0xffa050 });
  const door = paper(shoji, .42), high = paper(rows, .4), aside = paper(shoji, .16);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) put(hall, box(13, LINTEL, .7), door, [side * (OPEN + 6.5 + i * 7.2), LINTEL / 2, BACK + 1.2 - (i % 2) * 1.2]);
  for (let i = 0; i < 11; i++) put(hall, box(SIDE * 2 / 11 - .6, HIGH - LINTEL - 2.6, .5), high, [(i - 5) * SIDE * 2 / 11, (HIGH + LINTEL) / 2 + .1, BACK]);
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) if (i !== 1) put(hall, box(.6, 18, 18.6), aside, [side * (SIDE - .3), 22.2, BACK + 12.4 + i * 22]);

  // Left: swords on a rack under a scroll. Right: a drum and a suit of tatami bundles.
  const gold = stuff("metal", 0xd9a441, .35, { metalness: .8, emissive: 0x3a2204 }), black = stuff("glaze", 0x1a1216, .3), red = stuff("cloth", 0xa8232a, .85), straw = stuff("fur", 0xc4ab68, .95, {}, { fine: 1.1, upright: true }), iron = stuff("metal", 0x39383f, .5, { metalness: .6 });
  const swords = group(hall, [-52, 0, -27], .8);
  shade(swords, 0, .1, 0, 26, 12, .7);
  put(swords, box(19, 1, 6), black, [0, .5, 0]);
  for (const x of [-6, 6]) put(swords, box(1, 12, 1.4), black, [x, 6.5, 0]);
  for (let i = 0; i < 3; i++) {
    const y = 4.4 + i * 3.2;
    for (const x of [-6, 6]) put(swords, box(.8, .5, 2.4), gold, [x, y - .5, 1.2]);
    put(swords, tube([[-10, y + .5, 1.4], [0, y - .1, 1.4], [6, y + .1, 1.4]], .42), [red, black, iron][i]);
    put(swords, tube([[6.5, y + .12, 1.4], [10.5, y + .5, 1.4]], .36), straw);
    put(swords, rod(.95, .3, .95, 20), gold, [6.3, y + .1, 1.4], { z: Math.PI / 2 });
  }
  const scroll = put(hall, new THREE.PlaneGeometry(8.6, 18), stuff("paper", 0xffffff, .95, { map: picture(256, 536, c => {
    c.fillStyle = "#7a1f22"; c.fillRect(0, 0, 256, 536); c.fillStyle = "#f3e8cd"; c.fillRect(20, 46, 216, 444);
    // One turn of a dry brush
    c.lineCap = "round";
    for (let i = 0; i < 44; i++) { c.strokeStyle = `rgba(24,18,16,${.25 + random() * .6})`; c.lineWidth = 1 + random() * 3; c.beginPath(); c.arc(128, 214, 60 + i * .58 + random() * 3, -.9 + random() * .25, 4.6 + random() * .7); c.stroke(); }
    c.fillStyle = "#b3231f"; c.fillRect(168, 400, 34, 34);
  }) }), [-SIDE + 1.5, 23, -23], { y: Math.PI / 2 });
  scroll.castShadow = false;
  const drum = group(hall, [52, 0, -28], -.75);
  shade(drum, 0, .1, 0, 24, 18, .7);
  for (const x of [-6, 6]) { put(drum, box(1.1, 15, 1.1), black, [x, 7.5, 0], { z: -x * .02 }); put(drum, box(1.5, 1, 11), black, [x, .5, 0]); }
  put(drum, lathe([[5.4, -4.6], [6.3, -2.4], [6.6, 0], [6.3, 2.4], [5.4, 4.6]], 40).rotateX(Math.PI / 2), stuff("wood", 0x8c2a1c, .4, {}, { depth: 1.2 }), [0, 11.4, 0]);
  for (const side of [-1, 1]) {
    put(drum, new THREE.CircleGeometry(5.5, 40), stuff("leather", 0xf0dcb4, .7, {}, { scatter: 0xffb070 }), [0, 11.4, side * 4.62], { y: side < 0 ? Math.PI : 0 });
    for (let i = 0; i < 20; i++) put(drum, new THREE.SphereGeometry(.27, 14, 10), iron, [Math.cos(i * .314) * 5.35, 11.4 + Math.sin(i * .314) * 5.35, side * 4.7]);
  }
  for (const [x, z, tall] of [[-57, -39, 15], [-61, -36.5, 13], [58, -38, 15], [61.6, -35.6, 12]]) {
    shade(hall, x, .1, z, 8, 8, .7);
    put(hall, stem([[0, 0, 0], [.04, tall / 2, 0], [0, tall, 0]], (t, a) => 1.5 * (1 + .035 * Math.sin(a * 22) + .02 * Math.sin(a * 3 + t * 5) - .1 * Math.exp(-(((t * 10 + .5) % 3 - 1.5) ** 2) * 9) * .6), 60, 66), straw, [x, 0, z]);
    for (const y of [.2, .5, .8]) put(hall, new THREE.TorusGeometry(1.52, .16, 6, 24), red, [x, tall * y, z], { x: Math.PI / 2 });
  }
  // Paper lamps on the floor
  const glow = stuff("paper", 0xffe2b0, .9, { emissive: 0xffa75c, emissiveIntensity: .5 }, { scatter: 0xff9a50 });
  for (const [x, z] of [[-46, -33], [46, -33]]) {
    shade(hall, x, .1, z, 9, 9, .6);
    put(hall, box(3.6, 7.4, 3.6), glow, [x, 4.6, z]);
    for (const a of [-1.8, 1.8]) for (const b of [-1.8, 1.8]) put(hall, box(.32, 9, .32), black, [x + a, 4.5, z + b]);
    for (const y of [1, 4.6, 8.3]) for (const s of [-1.8, 1.8]) { put(hall, box(3.6, .22, .22), black, [x, y, z + s]); put(hall, box(.22, .22, 3.6), black, [x + s, y, z]); }
    const light = new THREE.PointLight(0xffa860, 46, 50, 1.7);
    light.position.set(x, 9, z + 5);
    hall.add(light);
  }

  const stone = stuff("rock", 0x97938b, .95, {}, { fine: .8 }), bark = stuff("bark", 0x5a4032, .95, {}, { upright: true, fine: .7 });
  const leaves = [0xc93a1e, 0xe0662a, 0xb52a22].map(color => stuff("leather", color, .6, { side: THREE.DoubleSide, emissive: color, emissiveIntensity: .28 }, { scatter: 0xff7a30 }));
  // Long banners beside the open doors move in the wind from the garden.
  const crest = (ground: string, ink: string) => picture(128, 384, c => {
    c.fillStyle = ground; c.fillRect(0, 0, 128, 384);
    c.fillStyle = ink; c.fillRect(0, 0, 128, 14); c.fillRect(0, 370, 128, 14);
    c.beginPath(); c.arc(64, 92, 40, 0, 7); c.fill();
    c.fillStyle = ground;
    // Three drops that chase each other
    for (let i = 0; i < 3; i++) { c.save(); c.translate(64, 92); c.rotate(i * 2.094); c.beginPath(); c.arc(0, -17, 12, 0, 7); c.fill(); c.beginPath(); c.moveTo(12, -17); c.quadraticCurveTo(14, 12, -10, 22); c.quadraticCurveTo(4, 4, -6, -8); c.fill(); c.restore(); }
    c.fillStyle = ink; for (let y = 170; y < 340; y += 44) c.fillRect(40, y, 48, 20);
  });
  const banners = createBanners(hall, [[-27, "#8f1d25", "#f3e4c4"], [27, "#1f2f56", "#f3e4c4"]].map(([x, ground, ink]) => ({
    at: [x as number, 36.5, -42], w: 6, h: 19, bar: beam, wind: { x: 0, y: 0, z: 15 }, cloth: stuff("cloth", 0xffffff, .9, { map: crest(ground as string, ink as string), side: THREE.DoubleSide }, { fine: .6, scatter: 0xffa060 }),
  })), wind.at);
  armory({ hall, stuff, random, side: SIDE, back: BACK, gold, black, red, straw, iron, post, beam, glow, stone, bark, leaves, hanging });
  swings = createSwings(hanging);
  weldApart(hall);
  hall.traverse(object => { object.castShadow = false; });

  // Light of the sun on the boards
  const him = { value: new THREE.Vector4(0, 0, -12.5, 17) }, lit = { ...garden.outdoors.uniforms, him };
  const patch = put(scene, new THREE.PlaneGeometry(SIDE * 2, long).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: lit, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 here; void main() { vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: /* glsl */ `varying vec3 here; ${garden.outdoors.head} ${doorLight}
      void main() { gl_FragColor = vec4(vec3(1.0, 0.6, 0.3) * throughDoors(here, ${detailed ? 8 : 2}) * (0.42 + 0.2 * flare) * smoothstep(74.0, 4.0, here.z - ${BACK.toFixed(1)}), 1.0); }`,
  }), [0, BOARDS + .05, middle]);
  patch.castShadow = patch.receiveShadow = false;
  const samurai = createSamurai(scene, stuff, [0, BOARDS, -12.5], 1.32, wind);
  samurai.step(0, 0);

  scene.add(new THREE.HemisphereLight(0xfff0dc, 0x6a4a38, 1));
  // The sun draws a bright edge around everything from behind.
  const rim = new THREE.DirectionalLight(0xffc890, 1.7);
  rim.position.copy(SUN).multiplyScalar(60);
  scene.add(rim);
  // A soft light from the front shows his armour, and leaves the board alone.
  const front = new THREE.SpotLight(0xffe9d0, 1500, 60, .62, .8, 1.6);
  front.position.set(-16, 26, 14);
  front.target.position.set(0, 4, -11);
  scene.add(front, front.target);
  let clock = 0;
  return {
    step(seconds: number) { clock = seconds; garden.step(seconds); banners.step(seconds); },
    feel: garden.feel,
    reflect: garden.reflect,
    /** Returns whether the samurai is moving. */
    move: (passed: number) => samurai.step(passed, clock),
    cut: samurai.cut,
    air: {
      light: `${garden.outdoors.light} ${doorLight}
        vec3 lightAt(vec3 here) {
          float open = throughDoors(here, 1);
          if (open <= 0.0) return vec3(0.0);
          // Dust drifts through the rays and is carried along by a gust.
          float dust = noise3(here * 0.16 + vec3(time * 0.05, time * 0.08, time * 0.05) + vec3(surge.x * 0.6, 0.0, surge.x * 0.4)), fine = noise3(here * 0.9 + vec3(time * 0.12, -time * 0.05, 0.0));
          return vec3(1.0, 0.68, 0.38) * open * (1.0 + flare * 1.1) * (0.3 + 0.6 * dust + 0.35 * fine * fine) * smoothstep(78.0, 5.0, here.z - ${BACK.toFixed(1)}) * smoothstep(6.0, -10.0, here.z);
        }`,
      uniforms: lit,
    },
    dispose: garden.dispose,
  };
}
