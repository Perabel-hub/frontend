import * as THREE from "three";
import { pane } from "@/features/perabel/games/table/stage/effects/sky";
import { books, shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, shine, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld, weldApart } from "@/features/perabel/games/table/stage/weld";
import { createGuests } from "@/features/perabel/solo/blocks/arcade/den/guests";
import { createOutside } from "@/features/perabel/solo/blocks/arcade/den/outside";
import { createScreens } from "@/features/perabel/solo/blocks/arcade/den/screens";
import { createDenShow } from "@/features/perabel/solo/blocks/arcade/den/show";
import { furnish } from "@/features/perabel/solo/blocks/arcade/den/things";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createSwings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { dent, join, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { fuzz, potted } from "@/features/perabel/solo/blocks/arcade/props";
import { playroom } from "@/features/perabel/solo/blocks/arcade/playroom";
import { openView } from "@/features/perabel/solo/blocks/arcade/panorama";
import { bedroom } from "@/features/perabel/solo/blocks/arcade/bedroom";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const DESK = -14.4;
/** Everything in the room is this much larger, so that the console on the desk is a small toy among them. */
export const LARGE = 1.8;
const BACK = -44, SIDE = 62, TONES = [0xe8504f, 0x3f8fd6, 0xf2b53c, 0x58b368, 0x9a68c8];

/** The desk of a small child: a teddy, wooden blocks, crayons and a drawing under the little console. Behind it stands an old television;
 *  a desk in a child's room one evening long ago: an old television with a game on it, cassettes, a gamepad and a lava lamp. */
export function createRetro(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer, _tell: Tell, _rich: boolean, life: Life) {
  const stuff = createStuff(detailed), room = group(scene, [0, DESK * (1 - LARGE), 0]), random = seeded(33), screens = createScreens(), time = { value: 0 }, loose: THREE.Object3D[] = [];
  screens.step(1.4, 0); screens.draw();
  room.scale.setScalar(LARGE);
  const wood = stuff("wood", 0xffffff, .5, { map: grain("#a8713f", "#5d3516", 1, 21, 260) }, { mirror: .3, depth: 1.2 }), cream = stuff("plastic", 0xd9d2bd, .5, {}, { depth: .5 }), black = stuff("plastic", 0x1c1b22, .4), grey = stuff("plastic", 0x8d8a84, .5), chrome = stuff("metal", 0xb8bcc4, .3, { metalness: .9 });
  const top = put(room, slab(118, 46, 1.6, 1, .25), wood, [0, DESK, -9]);
  top.userData.moves = true;
  const things = furnish({ room, stuff, random, desk: DESK, back: BACK, floor: -34, tones: TONES, chrome, black, screen: screens.texture });
  // Wallpaper with a pattern of its time, a shelf, posters and the evening in the window
  const paper = picture(512, 512, c => {
    c.fillStyle = "#4b5f86"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) { const x = random() * 512, y = random() * 512; c.save(); c.translate(x, y); c.rotate(random() * 6); c.strokeStyle = c.fillStyle = ["#e58f62", "#e8c46a", "#7fb8b0", "#d4708c"][i % 4]; c.lineWidth = 7; if (i % 3 === 0) { c.beginPath(); c.moveTo(0, -20); c.lineTo(18, 14); c.lineTo(-18, 14); c.closePath(); c.stroke(); } else if (i % 3 === 1) { c.beginPath(); for (let k = 0; k < 5; k++) c.lineTo(k * 13 - 26, k % 2 ? 10 : -10); c.stroke(); } else { c.beginPath(); c.arc(0, 0, 12, 0, 7); c.stroke(); } c.restore(); }
  });
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping;
  paper.repeat.set(5, 4);
  put(room, new THREE.PlaneGeometry(SIDE * 2, 90), stuff("paper", 0xffffff, .95, { map: paper }), [0, 12, BACK]);
  for (const side of [-1, 1]) put(room, new THREE.PlaneGeometry(130, 90), stuff("paper", 0xffffff, .95, { map: paper }), [side * SIDE, 12, 14], { y: -side * Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 130), stuff("cloth", 0x5a4a4a, 1, {}, { fine: .4 }), [0, -34, 14], { x: -Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 90), stuff("paper", 0x3b4560, .95), [0, 12, 76], { y: Math.PI });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 130), stuff("paper", 0xb9ae9d, 1), [0, 50, 14], { x: Math.PI / 2 });
  const sky = openView(renderer, "retro", "dusk"), view = pane(sky.texture, .42), white = stuff("wood", 0xe8dfcc, .6);
  view.toneMapped = true;
  put(room, new THREE.PlaneGeometry(30, 26), view, [31, 17, BACK + .5]);
  for (const x of [-15.5, 0, 15.5]) put(room, box(1.4, 28, 1.6), white, [31 + x, 17, BACK + .9]);
  for (const y of [-13.6, 0, 13.6]) put(room, box(32, 1.4, 1.6), white, [31, 17 + y, BACK + .9]);
  const curtain = stuff("cloth", 0xc4574c, .9, { side: THREE.DoubleSide }, { fine: .6, scatter: 0xff9a70 });
  for (const s of [-1, 1]) { const fold = new THREE.PlaneGeometry(10, 34, 40, 1), p = fold.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3.4) * .8); fold.computeVertexNormals(); put(room, fold, curtain, [31 + s * 19, 17, BACK + 2.6]); }
  const poster = (x: number, y: number, turn: number, draw: (c: CanvasRenderingContext2D) => void) => put(room, new THREE.PlaneGeometry(13, 18), stuff("paper", 0xffffff, .6, { map: picture(256, 354, draw) }), [x, y, BACK + .4], { z: turn });
  const pixels = (c: CanvasRenderingContext2D, rows: string[], x: number, y: number, s: number, tones: Record<string, string>) => rows.forEach((row, j) => [...row].forEach((key, i) => { if (tones[key]) { c.fillStyle = tones[key]; c.fillRect(x + i * s, y + j * s, s + .5, s + .5); } }));
  const ghost = ["..aaaa..", ".aaaaaa.", "awwaawwa", "awkaawka", "aaaaaaaa", "aaaaaaaa", "aaaaaaaa", "a.aa.aa."], rocket = ["...rr...", "..rwwr..", "..wbbw..", "..wbbw..", ".rwwwwr.", "rrwwwwrr", "r.oyyo.r", "...yy..."];
  poster(-30, 26, .03, c => { c.fillStyle = "#1b1440"; c.fillRect(0, 0, 256, 354); for (let i = 0; i < 70; i++) { c.fillStyle = "#fff8"; c.fillRect(random() * 256, random() * 250, 3, 3); } pixels(c, rocket, 56, 70, 18, { r: "#ff5a4f", w: "#fff4dc", b: "#5ac8ff", o: "#ff9a3c", y: "#ffe45c" }); c.fillStyle = "#ffd85c"; c.font = "900 40px monospace"; c.textAlign = "center"; c.fillText("STAR RAID", 128, 318); });
  poster(-47, 23, -.05, c => { c.fillStyle = "#ffcf5a"; c.fillRect(0, 0, 256, 354); pixels(c, ghost, 48, 80, 20, { a: "#e8504f", w: "#fff", k: "#1c1b3a" }); c.fillStyle = "#1c1b3a"; c.font = "900 44px monospace"; c.textAlign = "center"; c.fillText("DOT MAZE", 128, 310); });
  const shelf = group(room, [-34, 7, BACK + 3]);
  put(shelf, box(40, 1.1, 7), wood, [0, 0, 0]);
  books(group(shelf, [-8, .6, 0]), 20, 1, 9, TONES, 5);
  potted(shelf, [18, .6, 0], 1.5, cream, stuff("foliage", 0x4d9a4f, .5, { side: THREE.DoubleSide }, { depth: .6, scatter: 0x9fd04a }), stuff("rock", 0x3a2a20, 1, {}, { fine: 3 }), 8);

  // The television: a wooden box, a bulging glass, knobs and a pair of ears
  const tv = group(room, [-19.6, DESK, -21], .24); tv.scale.setScalar(.73);
  shade(tv, 0, .06, 0, 30, 24, .8);
  put(tv, box(20, 15, 12), stuff("wood", 0x7a4a26, .45, {}, { depth: 1.2 }), [0, 8.5, 0]);
  put(tv, box(19, 14, .4), black, [0, 8.5, 6.05]);
  things.glass.put(tv, 0, 13, 10.6, [-2.4, 8.7, 5.9]);
  for (const y of [12.6, 9.4]) { put(tv, new THREE.CylinderGeometry(1.1, 1.25, .8, 28).rotateX(Math.PI / 2), chrome, [7, y, 6.5]); put(tv, box(.25, 1.8, .3), black, [7, y, 7], { z: y }); }
  for (let i = 0; i < 6; i++) put(tv, box(3.6, .22, .2), grey, [7, 3.2 + i * .6, 6.3]);
  // A smaller one stands on it, with a handle and an aerial.
  const small = group(room, [-19.6, DESK + 11.7, -21.6], .12), orange = stuff("plastic", 0xe0703a, .42, {}, { fine: .5, depth: .4 });
  put(small, slab(10.4, 7.4, 7.6, 1, .35), orange, [0, 8.1, 0]); put(small, box(7.4, 6, .3), black, [-1, 4.3, 3.62]); things.glass.put(small, 1, 6.6, 5.2, [-1, 4.3, 3.6]);
  for (const y of [5.8, 3.9]) put(small, rod(.55, .5, .45, 22).rotateX(Math.PI / 2), chrome, [3.9, y, 3.8]); for (let i = 0; i < 4; i++) put(small, box(1.4, .14, .14), black, [3.9, 2.5 - i * .32, 3.72]);
  put(small, tube([[-3.6, 8, 0], [-3.4, 9.4, 0], [3.4, 9.4, 0], [3.6, 8, 0]], .28), black); for (const s of [-1, 1]) { put(small, tube([[s * .4, 8, -1.6], [s * 4.6, 13.6, -2.4]], .09), chrome); put(small, new THREE.SphereGeometry(.24, 12, 10), chrome, [s * 4.6, 13.6, -2.4]); }
  const flicker = new THREE.PointLight(0x7fa8ff, 420, 90, 1.6);
  flicker.position.set(-20, 0, -5);
  room.add(flicker);
  // A console before it, with a cassette in its slot, and a gamepad on a cable
  const machine = group(room, [-18.5, DESK, -7.5], .3);
  shade(machine, 0, .05, 0, 15, 11, .75);
  put(machine, slab(10.5, 7, 2, .8, .2), cream, [0, 2.1, 0]);
  put(machine, box(9.4, .5, 2.6), grey, [0, 2.2, -1.2]);
  put(machine, box(5, 2.4, .9), black, [0, 3.1, -1.4]); put(machine, box(4, 1.7, .1), stuff("paper", TONES[1], .6), [0, 3.3, -.92]);
  for (const x of [-3.4, 3.4]) put(machine, box(1.6, .35, .9), stuff("plastic", TONES[0], .4), [x, 2.3, 2]);
  put(machine, box(.5, .2, .2), shine(0xff4030, 2.6), [0, 1.2, 3.55]);
  const pad = group(room, [18.5, DESK, 2.2], -.42);
  shade(pad, 0, .05, 0, 12, 8, .75);
  put(pad, slab(8.4, 4, 1, 1.2, .22), cream, [0, 1.05, 0]);
  put(pad, slab(7.6, 3.2, .1, .8, .03), black, [0, 1.12, 0]);
  put(pad, box(2, .3, .66), grey, [-2.4, 1.25, 0]); put(pad, box(.66, .3, 2), grey, [-2.4, 1.25, 0]);
  for (const x of [1.5, 3]) put(pad, rod(.55, .35, .5, 24), stuff("glaze", TONES[0], .3), [x, 1.28, .2]);
  for (const x of [-.6, .4]) put(pad, box(.7, .16, .28), grey, [x, 1.2, .5]);
  put(room, tube([[17.6, DESK + .4, .4], [12, DESK + .2, -7], [22, DESK + .2, -11], [8, DESK + .2, -14], [-8, DESK + .2, -12], [-15, DESK + .8, -9]], .16), black);
  // Cassettes in a heap, a lava lamp, and an alarm clock with red numbers
  const cassette = (at: Place3, turn: number, tone: number, tilt = 0) => { const c = group(room, at, turn); loose.push(c); c.rotation.z = tilt; put(c, slab(4.4, 4, .8, .25, .08), grey, [0, .8, 0]); put(c, box(3.4, .04, 2.6), stuff("paper", TONES[tone], .6), [0, .82, -.3]); put(c, box(2.4, .05, .5), stuff("paper", 0xfff4dc, .7), [0, .84, -.7]);
    // The window with its two reels, and the screws
    put(c, box(1.7, .05, .7), black, [0, .845, .25]);
    for (const x of [-.52, .52]) { put(c, rod(.27, .06, .27, 20), cream, [x, .86, .25]); put(c, rod(.13, .07, .13, 6), black, [x, .87, .25]); }
    for (const x of [-1.95, 1.95]) for (const z of [-1.7, 1.7]) put(c, rod(.13, .05, .13, 12), chrome, [x, .81, z]);
    put(c, slab(2.8, .7, .12, .1, .03), grey, [0, .92, 1.6]); };
  shade(room, -14, DESK + .05, .4, 12, 10, .7);
  cassette([-15.4, DESK, .2], .3, 0); cassette([-15.1, DESK + .84, 0], -.25, 2); cassette([-15.6, DESK + 1.68, .3], .6, 3); cassette([-9.6, DESK, 4.4], .5, 1);
  const lava = group(room, [35.5, DESK, -20]), goo = new THREE.ShaderMaterial({ uniforms: { time }, transparent: true,
    vertexShader: "varying vec3 here, up; void main() { here = position; up = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; varying vec3 here, up; void main() {
      float sum = 0.0; for (int i = 0; i < 6; i++) { float k = float(i); vec3 c = vec3(sin(k * 2.3 + time * 0.11) * 0.7, 5.6 + sin(time * (0.16 + k * 0.03) + k * 1.7) * 4.4, cos(k * 1.9) * 0.4); sum += (0.34 + 0.1 * sin(k * 5.0)) / dot(here - c, here - c); }
      float wax = smoothstep(0.36, 0.46, sum + smoothstep(2.0, 0.6, here.y)); float rim = pow(1.0 - abs(up.z), 2.0);
      vec3 color = mix(vec3(0.42, 0.09, 0.6) * (0.5 + 0.5 * smoothstep(11.0, 0.0, here.y)), mix(vec3(1.6, 0.36, 0.12), vec3(2.2, 1.0, 0.3), smoothstep(6.0, 0.0, here.y)), wax) + rim * vec3(0.5, 0.35, 0.7);
      gl_FragColor = vec4(color * 1.2, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  shade(lava, 0, .05, 0, 10, 10, .7);
  put(lava, lathe([[0, 0], [2.2, 0], [1.3, 2.6], [1.6, 3.4], [0, 3.4]], 32), chrome);
  put(lava, lathe([[1.5, 0], [2, 3], [1.7, 7], [1.1, 11]], 32), goo, [0, 3.4, 0]).userData.moves = true;
  put(lava, lathe([[1.2, 0], [.7, 2], [0, 2.1]], 32), chrome, [0, 14.3, 0]);
  const glow = new THREE.PointLight(0xff7a3c, 420, 80, 1.7);
  glow.position.set(33, DESK + 8, -14);
  room.add(glow);
  const clock = group(room, [43, DESK, -5], -.7);
  put(clock, slab(9, 4.4, 3.6, .5, .3), stuff("wood", 0x4a2a18, .4), [0, 3.6, 0]);
  put(clock, new THREE.PlaneGeometry(7.4, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.8, 1.8), map: picture(256, 84, c => { c.fillStyle = "#180404"; c.fillRect(0, 0, 256, 84); c.fillStyle = "#ff3a24"; c.font = "900 78px monospace"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("19:85", 128, 46); }) }), [0, 1.9, 2.3]);
  // A teddy that watches from the top of the computer, blocks with letters, crayons on a drawing, and stars that turn over the desk
  const bear = group(room, [17.9, DESK + 11.75, -14.2], -.3), brown: THREE.BufferGeometry[] = [], pale: THREE.BufferGeometry[] = [], fine = detailed ? 1 : .7;
  bear.scale.setScalar(.4);
  const place = new THREE.Object3D(), ball = (parts: THREE.BufferGeometry[], r: number, at: Place3, [x, y, z]: Place3 = [1, 1, 1], turn: { x?: number; y?: number; z?: number } = {}) => {
    place.position.set(...at);
    place.rotation.set(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0);
    place.updateMatrix();
    parts.push(new THREE.SphereGeometry(r, Math.round(30 * fine), Math.round(22 * fine)).scale(x, y, z).applyMatrix4(place.matrix));
  };
  shade(bear, 0, .06, 1, 15, 13, .7);
  ball(brown, 4.1, [0, 4.1, 0], [1, 1.08, .92]); ball(pale, 2.8, [0, 3.9, 1.65], [1, 1.1, .82]); ball(brown, 3.4, [0, 10.4, .4], [1.1, .96, .96]); ball(pale, 1.55, [0, 9.55, 3.15], [1.18, .86, .82]);
  for (const x of [-1, 1]) {
    ball(brown, 1.35, [x * 2.8, 13, 0], [1, 1, .55]); ball(pale, .85, [x * 2.78, 12.95, .5], [1, 1, .4]);
    ball(brown, 1.35, [x * 4.1, 5.4, 1.4], [.92, 1.95, .95], { z: x * .7, x: -.5 }); ball(brown, 1.7, [x * 3, 1.7, 4], [.95, .95, 1.7], { y: x * .3 }); ball(pale, 1.05, [x * 3.62, 1.9, 6.55], [1, 1, .3], { y: x * .3 });
    const eye = stuff("glaze", 0x120c0a, .06);
    put(bear, new THREE.SphereGeometry(.42, 24, 18), eye, [x * 1.3, 11, 3.5]);
    put(bear, new THREE.SphereGeometry(.1, 10, 8), shine(0xffffff, 1), [x * 1.3 + .14, 11.18, 3.86]);
  }
  fuzz(bear, join(brown), 0xc07f42, { long: .42, layers: detailed ? 16 : 8, dense: 7.5 });
  fuzz(bear, join(pale), 0xf0d2a0, { long: .24, layers: detailed ? 10 : 6, dense: 8.5 });
  // A leather nose, a stitched mouth and a bow of satin
  const thread = stuff("cloth", 0x2a1a14, .8), satin = stuff("cloth", 0xe0403f, .45, { side: THREE.DoubleSide }, { fine: 2, depth: .5, scatter: 0xff8060 });
  put(bear, dent(lump(.58, 5), at => 1 + .04 * Math.sin(at.x * 9)).scale(1.3, .85, .8), stuff("leather", 0x1c1310, .35, {}, { fine: 3, depth: .7 }), [0, 10.25, 4.42]);
  put(bear, stem([[0, 9.9, 4.62], [0, 9.4, 4.68], [0, 9.2, 4.62]], () => .07, 8, 6), thread);
  for (const x of [-1, 1]) {
    put(bear, stem([[0, 9.2, 4.62], [x * .45, 8.95, 4.5], [x * .85, 9.08, 4.2]], () => .07, 10, 6), thread);
    const loop = new THREE.SphereGeometry(1, 40, 24), p = loop.getAttribute("position");
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1) / 2, y = p.getY(i), z = p.getZ(i); p.setXYZ(i, u * 2.1, y * (.3 + u * .95) * (1 + .1 * Math.sin(y * 9 + u * 3)), z * (.35 + .35 * u) + .1 * Math.sin(y * 8) * u); }
    loop.computeVertexNormals();
    put(bear, loop, satin, [x * .25, 7.3, 3.75], { y: x < 0 ? Math.PI : 0, x: x * .1 });
    put(bear, stem([[0, 7.1, 3.8], [x * .7, 6.2, 4.3], [x * 1, 5.2, 4.45]], (t, a) => .08 + (.25 + t * .3) * Math.abs(Math.cos(a)), 18, 12), satin);
  }
  put(bear, dent(lump(.52, 5), at => 1 + .07 * Math.sin(at.y * 12)).scale(1, 1.1, .8), satin, [0, 7.3, 4]);
  const letter = (at: Place3, turn: number, text: string, tone: number) => {
    const face = stuff("wood", 0xffffff, .5, { map: picture(160, 160, c => { c.fillStyle = "#f0d3a2"; c.fillRect(0, 0, 160, 160); c.strokeStyle = c.fillStyle = `#${TONES[tone].toString(16).padStart(6, "0")}`; c.lineWidth = 13; c.strokeRect(14, 14, 132, 132); c.font = "900 104px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 80, 87); }) }, { depth: .6 });
    const cube = group(room, at, turn), soft = new THREE.BoxGeometry(4.2, 4.2, 4.2, 12, 12, 12), p = soft.getAttribute("position");
    // Corners that many hands have worn
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)].map(v => THREE.MathUtils.clamp(v, -1.86, 1.86)), d = [p.getX(i) - c[0], p.getY(i) - c[1], p.getZ(i) - c[2]], far = Math.hypot(...d) || 1; if (Math.hypot(...d) > .24) p.setXYZ(i, c[0] + d[0] / far * .24, c[1] + d[1] / far * .24, c[2] + d[2] / far * .24); }
    soft.computeVertexNormals();
    put(cube, soft, face, [0, 2.1, 0]);
  };
  shade(room, -43, DESK + .05, -2, 13, 11, .7);
  letter([-45, DESK, -2], .35, "A", 0); letter([-40.9, DESK, -3.4], -.25, "B", 1); letter([-43, DESK + 4.2, -2.6], .12, "C", 3);
  const drawing = picture(512, 384, c => {
    c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 512, 384); c.lineCap = c.lineJoin = "round"; c.lineWidth = 8;
    const line = (color: string, points: number[][]) => { c.strokeStyle = color; c.beginPath(); points.forEach(([x, y]) => c.lineTo(x + random() * 5, y + random() * 5)); c.stroke(); };
    line("#e8504f", [[60, 330], [60, 210], [120, 150], [180, 210], [180, 330], [60, 330]]); line("#8a5a34", [[105, 330], [105, 270], [140, 270], [140, 330]]);
    c.strokeStyle = "#f2b53c"; c.beginPath(); c.arc(430, 80, 38, 0, 7); c.stroke(); for (let i = 0; i < 9; i++) line("#f2b53c", [[430 + Math.cos(i * .7) * 52, 80 + Math.sin(i * .7) * 52], [430 + Math.cos(i * .7) * 78, 80 + Math.sin(i * .7) * 78]]);
    line("#58b368", Array.from({ length: 40 }, (_, i) => [10 + i * 13, 345 + (i % 2) * 18]));
    for (const [x, tone, h] of [[270, "#3f8fd6", 90], [340, "#9a68c8", 62]] as const) { c.strokeStyle = tone; c.beginPath(); c.arc(x, 330 - h, 20, 0, 7); c.stroke(); line(tone, [[x, 350 - h], [x, 312], [x - 16, 340]]); line(tone, [[x, 312], [x + 16, 340]]); line(tone, [[x - 26, 372 - h], [x + 26, 372 - h]]); }
  });
  put(room, new THREE.PlaneGeometry(27, 20).rotateX(-Math.PI / 2), stuff("paper", 0xffffff, .9, { map: drawing }), [1.5, DESK + .05, 2], { y: .1 });
  for (const [x, z, turn, tone] of [[11.4, 5, .9, 0], [13.6, 6.2, .35, 2], [-7.6, 7.2, -.7, 4], [9.4, 7, 1.5, 1]]) {
    const crayon = group(room, [x, DESK + .5, z], turn); loose.push(crayon); const wax = stuff("plastic", TONES[tone], .6);
    put(crayon, rod(.46, 5.4, .46, 18), wax, [0, 0, 0], { x: Math.PI / 2 }); put(crayon, rod(.49, 3.6, .49, 18), stuff("paper", 0xfff4dc, .8), [0, 0, -.4], { x: Math.PI / 2 }); put(crayon, rod(.16, .9, .46, 18), wax, [0, 0, 3.1], { x: Math.PI / 2 });
  }
  const mobile = group(room, [2, 12, -13]);
  mobile.userData.moves = true;
  put(mobile, rod(.1, 13, .1, 8), white, [0, 0, 0], { z: Math.PI / 2 }); put(mobile, rod(.1, 13, .1, 8), white, [0, 0, 0], { x: Math.PI / 2 }); put(mobile, rod(.05, 30, .05, 6), white, [0, 15, 0]);
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .75 : 1.6, a = i * Math.PI / 5 + Math.PI / 2; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
  const moon = new THREE.Shape(); moon.absarc(0, 0, 1.7, .9, 5.38, false); moon.absarc(1.1, 0, 1.36, 4.9, 1.38, true);
  for (const [x, z, long, shape, tone] of [[-6.3, 0, 7, star, 2], [6.3, 0, 6, moon, 2], [0, -6.3, 5, star, 1], [0, 6.3, 5.4, star, 0]] as const) { put(mobile, rod(.03, long, .03, 5), white, [x, -long / 2, z]); put(mobile, new THREE.ExtrudeGeometry(shape, { depth: .5, bevelSize: .2, bevelThickness: .2, bevelSegments: 3 }), stuff("cloth", TONES[tone], .85, {}, { depth: 1.4 }), [x, -long - 1.2, z]); }
  const { wake, cube, tin } = playroom({ room, stuff, random, desk: DESK, back: BACK, tones: TONES, chrome, black, cream, grey });
  bedroom(room, stuff, SIDE, BACK, TONES);
  const outside = createOutside(room, [31, 17, BACK + .62], 30, 26), guests = createGuests(room);
  for (const it of loose) { weld(it); it.userData.moves = true; }
  const swings = createSwings([
    // What lies on top flies highest and lands last.
    ...loose.map((object, i) => ({ object, axis: "y" as const, jumps: true, often: 2.2 + i % 3 * .3, rub: 3, give: .32 + .3 * (i % 3), most: 2.2, late: .02 * (i % 4) })),
    { object: cube, axis: "y", jumps: true, often: 2, rub: 3.4, give: .4, most: 1.2, late: .03 }, { object: tin, axis: "z", often: 1.5, rub: 1.6, give: .07, late: .05 }, { object: mobile, axis: "z", often: .5, rub: .7, give: .06, late: .1 },
  ]);
  weldApart(room);
  room.traverse(object => { object.castShadow = false; });
  scene.add(new THREE.HemisphereLight(0xffe2c4, 0x5a4a6a, .95));
  const desk = new THREE.PointLight(0xffc88a, 2100, 190, 1.7);
  desk.position.set(-8, 40, -10);
  scene.add(desk);
  scene.background = new THREE.Color(0x1a1626);
  const dots = { value: new THREE.Vector4(0, 0, 112, 0) };
  const show = createDenShow({ scene, life, screens, outside, guests, swings, cones: createSwings(things.swings), dots, desk: DESK, large: LARGE });
  let last = 0;
  return {
    dots, feel: show.feel,
    move(passed: number) { return show.step(passed / 1000); },
    step(seconds: number) {
      time.value = seconds;
      const passed = Math.min(.2, Math.max(0, seconds - last)), { beat, blaze } = show.room();
      last = seconds;
      wake(seconds, beat); things.step(passed, seconds, beat * .9, life.still); show.draw(passed);
      things.glass.uniforms.power.value = 1 + .3 * blaze;
      mobile.rotation.y = Math.sin(seconds * .17) * 1.4;
      flicker.intensity = 400 + Math.sin(seconds * 11) * 40 + Math.sin(seconds * 5.3) * 50 + 700 * blaze;
      desk.intensity = 2100 * (1 + .22 * beat); glow.intensity = 420 * (1 + .6 * beat);
    },
    air: {
      // The television and the lava lamp glow in the dust.
      light: `uniform float time;
        vec3 lightAt(vec3 here) {
          vec3 a = here - vec3(-38.0, 2.0, -22.0), b = here - vec3(47.0, 0.0, -30.0); float dust = 0.6 + 0.8 * noise3(here * 0.16 + vec3(0.0, time * 0.06, 0.0));
          return (vec3(0.35, 0.5, 1.0) * 48.0 / (120.0 + dot(a, a)) + vec3(1.0, 0.4, 0.16) * 44.0 / (110.0 + dot(b, b))) * dust * smoothstep(3.0, -6.0, here.z);
        }`,
      uniforms: {},
    },
    dispose() { sky.dispose(); guests.dispose(); },
  };
}
