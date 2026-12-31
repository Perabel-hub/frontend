import * as THREE from "three";
import { paintSky, pane } from "@/features/perabel/games/table/stage/effects/sky";
import { books, plant, shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, shine, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { attract } from "@/features/perabel/solo/blocks/arcade/pictures";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const DESK = -14.4;
const BACK = -44, SIDE = 62, TONES = [0xe8504f, 0x3f8fd6, 0xf2b53c, 0x58b368, 0x9a68c8];

/** A desk in a child's room one evening long ago: an old television with a game on it, cassettes, a gamepad and a lava lamp. */
export function createRetro(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer) {
  const stuff = createStuff(detailed), room = group(scene, [0, 0, 0]), random = seeded(33), screens = attract(), time = { value: 0 };
  screens.draw(1.4);
  const wood = stuff("wood", 0xffffff, .5, { map: grain("#a8713f", "#5d3516", 1, 21, 260) }, { mirror: .3, depth: 1.2 }), cream = stuff("plain", 0xd9d2bd, .5, {}, { depth: .5 }), black = stuff("plain", 0x1c1b22, .4), grey = stuff("plain", 0x8d8a84, .5), chrome = stuff("metal", 0xb8bcc4, .3, { metalness: .9 });
  const top = put(room, slab(118, 46, 1.6, 1, .25), wood, [0, DESK, -9]);
  top.userData.moves = true;
  // Wallpaper with a pattern of its time, a shelf, posters and the evening in the window
  const paper = picture(512, 512, c => {
    c.fillStyle = "#4b5f86"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) { const x = random() * 512, y = random() * 512; c.save(); c.translate(x, y); c.rotate(random() * 6); c.strokeStyle = c.fillStyle = ["#e58f62", "#e8c46a", "#7fb8b0", "#d4708c"][i % 4]; c.lineWidth = 7; if (i % 3 === 0) { c.beginPath(); c.moveTo(0, -20); c.lineTo(18, 14); c.lineTo(-18, 14); c.closePath(); c.stroke(); } else if (i % 3 === 1) { c.beginPath(); for (let k = 0; k < 5; k++) c.lineTo(k * 13 - 26, k % 2 ? 10 : -10); c.stroke(); } else { c.beginPath(); c.arc(0, 0, 12, 0, 7); c.stroke(); } c.restore(); }
  });
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping;
  paper.repeat.set(5, 4);
  put(room, new THREE.PlaneGeometry(SIDE * 2, 90), stuff("paper", 0xffffff, .95, { map: paper }), [0, 12, BACK]);
  for (const side of [-1, 1]) put(room, new THREE.PlaneGeometry(130, 90), stuff("paper", 0x46597f, .95), [side * SIDE, 12, 14], { y: -side * Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 130), stuff("cloth", 0x5a4a4a, 1, {}, { fine: .4 }), [0, -34, 14], { x: -Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 90), stuff("paper", 0x3b4560, .95), [0, 12, 76], { y: Math.PI });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 130), stuff("paper", 0xb9ae9d, 1), [0, 50, 14], { x: Math.PI / 2 });
  const sky = paintSky(renderer, "dusk"), view = pane(sky.texture, 1.4), white = stuff("wood", 0xe8dfcc, .6);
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
  put(shelf, slab(5, 5, 5, .4, .2), stuff("plain", 0xe8504f, .4), [8, 5.6, .5], { y: .4 });
  plant(shelf, [15, .6, 0], 2.2, cream as THREE.Material, stuff("leather", 0x4d8a4f, .6), 8);

  // The television: a wooden box, a bulging glass, knobs and a pair of ears
  const tv = group(room, [-27.5, DESK, -17], .42);
  shade(tv, 0, .06, 0, 30, 24, .8);
  put(tv, box(20, 15, 12), stuff("wood", 0x7a4a26, .45, {}, { depth: 1.2 }), [0, 8.5, 0]);
  put(tv, box(19, 14, .4), black, [0, 8.5, 6.05]);
  const bulge = new THREE.PlaneGeometry(13, 10.6, 20, 16), p = bulge.getAttribute("position"), uv = bulge.getAttribute("uv");
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 6.5, v = p.getY(i) / 5.3; p.setZ(i, 1.1 * (1 - u * u * .6 - v * v * .4)); uv.setXY(i, (uv.getX(i) * 1) / 2, (uv.getY(i) + 1) / 2); }
  bulge.computeVertexNormals();
  const lit = new THREE.MeshPhysicalMaterial({ color: 0x050507, roughness: .08, clearcoat: 1, emissive: 0xffffff, emissiveMap: screens.texture, emissiveIntensity: 1.5 });
  lit.userData.own = true;
  lit.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.72 + 0.28 * sin(vEmissiveMapUv.y * 900.0); { vec2 e = abs(fract(vEmissiveMapUv * 2.0) - 0.5) * 2.0; totalEmissiveRadiance *= smoothstep(1.0, 0.86, max(e.x, e.y)); }"); };
  put(tv, bulge, lit, [-2.4, 8.7, 5.9]).castShadow = false;
  for (const y of [12.6, 9.4]) { put(tv, new THREE.CylinderGeometry(1.1, 1.25, .8, 28).rotateX(Math.PI / 2), chrome, [7, y, 6.5]); put(tv, box(.25, 1.8, .3), black, [7, y, 7], { z: y }); }
  for (let i = 0; i < 6; i++) put(tv, box(3.6, .22, .2), grey, [7, 3.2 + i * .6, 6.3]);
  for (const s of [-1, 1]) { put(tv, tube([[0, 16, -1], [s * 5, 23, -2]], .12), chrome); put(tv, new THREE.SphereGeometry(.3, 12, 10), chrome, [s * 5, 23, -2]); }
  put(tv, new THREE.SphereGeometry(1.4, 24, 10, 0, 6.3, 0, 1.57), black, [0, 16, -1]);
  const flicker = new THREE.PointLight(0x7fa8ff, 160, 46, 1.6);
  flicker.position.set(-20, 0, -5);
  room.add(flicker);
  // A console before it, with a cassette in its slot, and a gamepad on a cable
  const machine = group(room, [-24, DESK, -2.6], .3);
  shade(machine, 0, .05, 0, 15, 11, .75);
  put(machine, slab(10.5, 7, 2, .8, .2), cream, [0, 2.1, 0]);
  put(machine, box(9.4, .5, 2.6), grey, [0, 2.2, -1.2]);
  put(machine, box(5, 2.4, .9), black, [0, 3.1, -1.4]); put(machine, box(4, 1.7, .1), stuff("paper", TONES[1], .6), [0, 3.3, -.92]);
  for (const x of [-3.4, 3.4]) put(machine, box(1.6, .35, .9), stuff("plain", TONES[0], .4), [x, 2.3, 2]);
  put(machine, box(.5, .2, .2), shine(0xff4030, 2.6), [0, 1.2, 3.55]);
  const pad = group(room, [18.6, DESK, .6], -.42);
  shade(pad, 0, .05, 0, 12, 8, .75);
  put(pad, slab(8.4, 4, 1, 1.2, .22), cream, [0, 1.05, 0]);
  put(pad, slab(7.6, 3.2, .1, .8, .03), black, [0, 1.12, 0]);
  put(pad, box(2, .3, .66), grey, [-2.4, 1.25, 0]); put(pad, box(.66, .3, 2), grey, [-2.4, 1.25, 0]);
  for (const x of [1.5, 3]) put(pad, rod(.55, .35, .5, 24), stuff("glaze", TONES[0], .3), [x, 1.28, .2]);
  for (const x of [-.6, .4]) put(pad, box(.7, .16, .28), grey, [x, 1.2, .5]);
  put(room, tube([[17.6, DESK + .4, -1.4], [15, DESK + .2, -7], [22, DESK + .2, -11], [8, DESK + .2, -14], [-12, DESK + .2, -12], [-20, DESK + .8, -5.6]], .16), black);
  // Cassettes in a heap, a lava lamp, and an alarm clock with red numbers
  const cassette = (at: Place3, turn: number, tone: number, tilt = 0) => { const c = group(room, at, turn); c.rotation.z = tilt; put(c, slab(4.4, 4, .8, .25, .08), grey, [0, .8, 0]); put(c, box(3.4, .04, 2.6), stuff("paper", TONES[tone], .6), [0, .82, -.3]); put(c, box(2.4, .05, .5), stuff("paper", 0xfff4dc, .7), [0, .84, -.7]); };
  shade(room, 24, DESK + .05, -5, 14, 12, .7);
  cassette([24, DESK, -5], .3, 0); cassette([24.3, DESK + .84, -5.2], -.25, 2); cassette([23.8, DESK + 1.68, -4.9], .8, 3); cassette([28, DESK, 1], -.7, 4); cassette([-17, DESK, 4.6], .5, 1);
  const lava = group(room, [27.5, DESK, -13]), goo = new THREE.ShaderMaterial({ uniforms: { time }, transparent: true,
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
  const glow = new THREE.PointLight(0xff7a3c, 150, 40, 1.7);
  glow.position.set(26, DESK + 8, -9);
  room.add(glow);
  const clock = group(room, [40, DESK, -8], -.6);
  put(clock, slab(9, 4.4, 3.6, .5, .3), stuff("wood", 0x4a2a18, .4), [0, 3.6, 0]);
  put(clock, new THREE.PlaneGeometry(7.4, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.8, 1.8), map: picture(256, 84, c => { c.fillStyle = "#180404"; c.fillRect(0, 0, 256, 84); c.fillStyle = "#ff3a24"; c.font = "900 78px monospace"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("19:85", 128, 46); }) }), [0, 1.9, 2.3]);
  weld(room);
  room.traverse(object => { object.castShadow = false; });
  scene.add(new THREE.HemisphereLight(0xffe2c4, 0x5a4a6a, .95));
  const desk = new THREE.PointLight(0xffc88a, 700, 90, 1.7);
  desk.position.set(-6, 32, -14);
  scene.add(desk);
  scene.background = new THREE.Color(0x1a1626);
  let drawn = -1;
  return {
    step(seconds: number) {
      time.value = seconds;
      if (seconds - drawn < .08) return;
      drawn = seconds;
      screens.draw(seconds);
      flicker.intensity = 150 + Math.sin(seconds * 11) * 14 + Math.sin(seconds * 5.3) * 18;
    },
    air: {
      // The television and the lava lamp glow in the dust.
      light: `uniform float time;
        vec3 lightAt(vec3 here) {
          vec3 a = here - vec3(-21.0, -5.0, -9.0), b = here - vec3(27.0, -5.0, -12.0); float dust = 0.6 + 0.8 * noise3(here * 0.16 + vec3(0.0, time * 0.06, 0.0));
          return (vec3(0.35, 0.5, 1.0) * 26.0 / (60.0 + dot(a, a)) + vec3(1.0, 0.4, 0.16) * 24.0 / (50.0 + dot(b, b))) * dust * smoothstep(3.0, -6.0, here.z);
        }`,
      uniforms: {},
    },
    dispose() { sky.dispose(); },
  };
}
