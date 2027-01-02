import * as THREE from "three";
import { pane } from "@/features/perabel/games/table/stage/effects/sky";
import { chair, cup, roundTable, shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, shine, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, planks, seeded } from "@/features/perabel/games/table/stage/textures";
import { weldApart } from "@/features/perabel/games/table/stage/weld";
import { dent, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { potted } from "@/features/perabel/solo/blocks/arcade/props";
import { openView } from "@/features/perabel/solo/blocks/arcade/panorama";
import { salon } from "@/features/perabel/solo/blocks/arcade/salon";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const COUNTER = -13.8;
const BACK = -58, SIDE = 72, LOW = -40, HIGH = 46;

/** The counter of a café in the morning: a coffee machine, cakes under glass, shelves of cups, and light from tall windows. */
export function createBistro(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer) {
  const stuff = createStuff(detailed), room = group(scene, [0, 0, 0]), random = seeded(8), sky = openView(renderer, "cafe", "morning");
  const oak = stuff("wood", 0xffffff, .42, { map: grain("#b98455", "#74472a", 1, 13, 260) }, { mirror: .34, depth: 1.2 }), walnut = stuff("wood", 0x6a4329, .5, {}, { depth: 1.3 }), china = stuff("glaze", 0xf8f2e6, .25), sage = stuff("glaze", 0x8fae9b, .3), rose = stuff("glaze", 0xd98d7a, .3), brass = stuff("metal", 0xd6a351, .3, { metalness: .9 }), steel = stuff("brushed", 0xd6d9db, .24, { metalness: .92 }, { fine: .8 }), black = stuff("metal", 0x2b2a2c, .45, { metalness: .5 }), leaf = stuff("foliage", 0x4f9a50, .42, { side: THREE.DoubleSide }, { depth: .6, scatter: 0x9fd04a }), soil = stuff("rock", 0x3a2a20, 1, {}, { fine: 3 }), clay = stuff("stone", 0xc47c55, .85), coffee = stuff("glaze", 0x4a2613, .2), cream = stuff("glaze", 0xf3dfc0, .5);
  const top = put(room, slab(128, 30, 1.8, 1, .3), oak, [0, COUNTER, -4]);
  top.userData.moves = true;
  put(room, box(126, 26, 25), stuff("wood", 0x5f7f72, .6), [0, COUNTER - 14.8, -5]);
  // Walls of brick and plaster with tall windows at the left
  const tall = HIGH - LOW, middle = (HIGH + LOW) / 2, plaster = stuff("paper", 0xefdfc6, .95, {}, { depth: 1.4 }), wall = (colors: string[], gap: string) => { const map = planks(colors, gap, 16, 8, 4, 6); map.repeat.set(5, 5); return map; };
  const brick = stuff("rock", 0xffffff, .9, { map: wall(["#b5694c", "#a65c42", "#c1775a", "#9c553d"], "#d8c4aa") }, { fine: 1.4, depth: .7 });
  // The same pattern once more as heights: joints lie deep, and no brick is laid quite like the next.
  if (brick instanceof THREE.MeshStandardMaterial) { brick.bumpMap = wall(["#ffffff", "#d0d0d0", "#e6e6e6", "#bcbcbc"], "#000000"); brick.bumpScale = 5; }
  put(room, new THREE.PlaneGeometry(SIDE * 2, tall), brick, [0, middle, BACK]);
  put(room, new THREE.PlaneGeometry(150, tall), plaster, [SIDE, middle, 16], { y: -Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(150, tall), plaster, [-SIDE, middle, 16], { y: Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(SIDE * 2, tall), plaster, [0, middle, 90], { y: Math.PI });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 150), stuff("wood", 0xffffff, .55, { map: planks(["#b58a5e", "#a97e53", "#c0966a", "#9f754c"], "#5e4228", 14, 3, 4) }), [0, LOW, 16], { x: -Math.PI / 2 }).userData.moves = true;
  put(room, new THREE.PlaneGeometry(SIDE * 2, 150), stuff("wood", 0x7b5638, .8), [0, HIGH, 16], { x: Math.PI / 2 });
  for (let i = 0; i < 6; i++) put(room, box(SIDE * 2, 2.4, 2.6), walnut, [0, HIGH - 1.3, BACK + 12 + i * 20]);
  const view = pane(sky.texture, 2.6), white = stuff("wood", 0xf4ead8, .5);
  view.toneMapped = true;
  const window_ = (parent: THREE.Object3D, w: number, h: number) => {
    put(parent, new THREE.PlaneGeometry(w, h), view);
    for (const x of [-.5, -.17, .17, .5]) put(parent, box(1.1, h + 1.4, 1.4), white, [x * w, 0, .3]);
    for (const y of [-.5, .22, .5]) put(parent, box(w + 1.4, 1.1, 1.4), white, [0, y * h, .3]);
    put(parent, box(w + 4, 1.2, 4), white, [0, -h / 2 - .8, 1.6]);
  };
  window_(group(room, [-45, 7, BACK + .6]), 38, 52);
  for (const z of [-26, 18]) window_(group(room, [-SIDE + .6, 7, z], Math.PI / 2), 34, 52);
  // Shelves of cups, jars and bags on the bricks, and the menu on a black board
  for (const [k, y] of [-1, 9, 19].entries()) {
    put(room, box(46, 1.1, 6), walnut, [44, y, BACK + 3.4]);
    for (const x of [24, 44, 64]) put(room, tube([[x, y - 3, BACK + .4], [x, y - .6, BACK + 5.4]], .22), brass);
    for (let i = 0; i < 9; i++) {
      const x = 24 + i * 5, at: Place3 = [x, y + .55, BACK + 3.6], made = [china, sage, rose][(i + k) % 3];
      if ((i + k) % 4 === 3) { put(room, lathe([[0, 0], [1.9, 0], [2, 4.6], [1.6, 5.2], [0, 5.2]], 24), [clay, coffee, cream][i % 3], at); put(room, rod(1.7, .7, 1.7, 24), walnut, [x, y + 6, BACK + 3.6]); }
      else for (let s = 0; s < 1 + (i + k) % 3; s++) { put(room, lathe([[0, 0], [1, 0], [1.6, .9], [1.75, 2], [1.6, 2], [1.4, .9], [0, .4]], 28), made, [x, y + .55 + s * 1.5, BACK + 3.6]); }
    }
  }
  const menu = group(room, [4, 9.5, BACK + .8]);
  put(menu, box(29, 24, 1), walnut);
  put(menu, new THREE.PlaneGeometry(26.6, 21.6), stuff("paper", 0xffffff, .95, { map: picture(512, 416, c => {
    c.fillStyle = "#26302b"; c.fillRect(0, 0, 512, 416);
    for (let i = 0; i < 400; i++) { c.fillStyle = "#ffffff08"; c.fillRect(random() * 512, random() * 416, 30 + random() * 60, 6); }
    c.fillStyle = "#f8efda"; c.textAlign = "center"; c.font = "italic 700 58px Georgia, serif"; c.fillText("Café Perabel", 256, 78);
    c.strokeStyle = "#e6b566"; c.lineWidth = 3; c.beginPath(); c.moveTo(90, 100); c.quadraticCurveTo(256, 122, 422, 100); c.stroke();
    c.font = "600 29px Georgia, serif";
    [["Espresso", "3.0"], ["Cappuccino", "4.5"], ["Café latte", "4.5"], ["Lemon tart", "5.0"], ["Croissant", "3.5"]].forEach(([name, cost], i) => { c.textAlign = "left"; c.fillText(name, 86, 166 + i * 47); c.textAlign = "right"; c.fillStyle = "#f2c477"; c.fillText(cost, 426, 166 + i * 47); c.fillStyle = "#f8efda"; });
  }) }), [0, 0, .6]);

  // On the counter: the coffee machine at the right
  const dial = picture(128, 128, c => { c.fillStyle = "#fbf6ea"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#2a2422"; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = 2.36 + i * .471; c.beginPath(); c.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); c.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); c.stroke(); } c.strokeStyle = "#c8322a"; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 51, 5.8, 7.05); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(64, 64); c.lineTo(98, 40); c.stroke(); c.fillStyle = "#2a2422"; c.beginPath(); c.arc(64, 64, 7, 0, 7); c.fill(); });
  const machine = group(room, [29, COUNTER, -9.4], -.3);
  shade(machine, 0, .05, 0, 26, 18, .7);
  put(machine, slab(18, 10, 2.2, 1.2, .3), black, [0, 2.4, 0]);
  put(machine, slab(17, 5, 9, 1, .4), steel, [0, 11, -2.4]);
  put(machine, slab(18, 9.6, 3.6, 1.4, .5), steel, [0, 14.4, 0]);
  put(machine, box(16, .3, 8), brass, [0, 14.6, 0]);
  // Two gauges, a name plate, a drip tray with slots, and a rail for the cups
  for (const x of [-5.6, 5.6]) { put(machine, new THREE.TorusGeometry(1.02, .16, 12, 40), brass, [x, 12.7, 4.86]); put(machine, new THREE.CircleGeometry(1, 36), stuff("paper", 0xffffff, .6, { map: dial }), [x, 12.7, 4.84]); }
  for (let i = 0; i < 17; i++) put(machine, box(.34, .1, 5.4), steel, [-6.4 + i * .8, 2.42, 1.9]);
  for (const z of [-3.9, 3.9]) put(machine, tube([[-8, 15.9, z], [0, 15.9, z], [8, 15.9, z]], .13), steel);
  for (const x of [-8, 0, 8]) for (const z of [-3.9, 3.9]) put(machine, rod(.12, 1.4, .12, 10), steel, [x, 15.2, z]);
  for (const x of [-4.6, 4.6]) {
    put(machine, rod(1.5, 1.6, 1.5, 28), black, [x, 10.2, 2]); put(machine, rod(1.7, .7, 1.7, 28), steel, [x, 9.2, 2]);
    put(machine, rod(.34, 4.4, .5, 14), walnut, [x, 9, 5.4], { x: Math.PI / 2 - .1 });
    cup(machine, [x, 2.4, 2.2], 1.25, 1.8, china as THREE.MeshStandardMaterial, coffee);
  }
  for (const x of [-1.5, 0, 1.5]) put(machine, new THREE.CylinderGeometry(.42, .42, .3, 20).rotateX(Math.PI / 2), x ? black : brass, [x, 12.8, 4.9]);
  put(machine, tube([[7.6, 11.6, 3], [8.2, 9, 4.4], [8, 6, 4.6]], .18), steel);
  for (let i = 0; i < 7; i++) put(machine, lathe([[0, 0], [1, 0], [1.4, .8], [1.5, 1.8], [1.35, 1.8], [0, .5]], 22), [china, rose, sage][i % 3], [-6 + i * 2, 14.6 + (i % 2) * 1.3, -1.5 + (i % 2) * 2.5]);
  // Cakes under a glass bell, a tart, a jar of biscuits
  const stand = group(room, [-26, COUNTER, -4]), glass = new THREE.MeshPhysicalMaterial({ color: 0xf4fbfb, roughness: .04, transparent: true, opacity: .18, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  shade(stand, 0, .05, 0, 20, 18, .65);
  put(stand, lathe([[0, 0], [3.4, 0], [3, .5], [.8, 1.2], [.7, 3.4], [6.4, 4], [6.6, 4.4], [0, 4.3]], 48), china);
  put(stand, rod(4.6, 2.8, 4.6, 48), stuff("paper", 0xc98a52, .85, {}, { depth: 1.8 }), [0, 5.8, 0]);
  put(stand, rod(4.75, .8, 4.6, 48), cream, [0, 7.3, 0]); put(stand, rod(4.64, .35, 4.64, 48), cream, [0, 5.8, 0]);
  // Cherries on stems, swirls of cream between them, and chocolate that runs over the edge
  const cherry = stuff("glaze", 0xa81626, .1, {}, { scatter: 0xff3040 }), stalk = stuff("wood", 0x6b7a35, .6), dark = stuff("glaze", 0x3a1c10, .14);
  for (let i = 0; i < 10; i++) {
    const a = i * .628, x = Math.cos(a) * 3.6, z = Math.sin(a) * 3.6;
    put(stand, dent(new THREE.SphereGeometry(.64, 26, 20), at => 1 - .22 * Math.exp(-((at.x ** 2 + at.z ** 2) * 14)) * (at.y > 0 ? 1 : 0)), cherry, [x, 8.45, z]);
    put(stand, stem([[x, 8.85, z], [x * 1.04, 9.3, z * 1.04], [x * 1.2, 9.75, z * 1.1]], () => .045, 10, 6), stalk);
    const b = a + .314; put(stand, stem([[0, 0, 0], [0, .35, 0], [.02, .75, 0], [0, 1.05, 0]], (t, k) => .62 * (1 - t) ** .8 * (1 + .2 * Math.cos(k * 6 + t * 9)), 26, 48), cream, [Math.cos(b) * 3.75, 7.62, Math.sin(b) * 3.75]);
  }
  const glaze = lathe([[4.86, 0], [4.88, .34], [4.7, .46], [4, .5], [0, .5]], 96), run = glaze.getAttribute("position");
  for (let i = 0; i < run.count; i++) if (run.getY(i) < .2) run.setY(i, -.25 - .75 * Math.max(0, Math.sin(Math.atan2(run.getZ(i), run.getX(i)) * 11 + Math.sin(Math.atan2(run.getZ(i), run.getX(i)) * 3) * 2)) ** 2);
  glaze.computeVertexNormals();
  put(stand, glaze, dark, [0, 7.3, 0]);
  const bell = put(stand, lathe([[6, 0], [6, 4.6], [5, 6.8], [2.6, 7.9], [0, 8.2]], 48), glass, [0, 4.4, 0]);
  bell.userData.moves = true;
  put(stand, new THREE.SphereGeometry(.6, 18, 14), china, [0, 13.1, 0]);
  const plate = group(room, [-17.6, COUNTER, 2.6], .4);
  shade(plate, 0, .04, 0, 9, 8, .6);
  put(plate, lathe([[0, 0], [1.8, 0], [3, .35], [3.1, .5], [0, .2]], 40), sage);
  const crust = stuff("paper", 0xc9813a, .42, {}, { fine: 2.2, depth: 1.4, scatter: 0xffc070 });
  // Croissants: dough rolled into a crescent, with a step at every turn
  for (const [x, z, turn] of [[-.9, .3, .3], [1, -.35, 1.5]]) put(plate, stem([[-1.75, -.1, .95], [-1.2, .1, .15], [0, .22, -.22], [1.2, .1, .15], [1.75, -.1, .95]], (t, a) => { const turnOf = Math.abs(t - .5) * 9, step = turnOf % 1; return (.72 * Math.sin(Math.PI * t) ** .75 + .04) * (.86 + .2 * (1 - step)) * (1 + .015 * Math.sin(a * 24 + t * 40)); }, 130, 32).scale(1, .86, 1), crust, [x, .95, z], { y: turn });
  const set = group(room, [17.8, COUNTER, 2.4], .3);
  shade(set, 0, .04, 0, 8, 7, .6);
  put(set, lathe([[0, 0], [1.4, 0], [2.5, .35], [2.6, .5], [0, .2]], 40), china);
  cup(set, [0, .25, 0], 1.6, 1.8, china as THREE.MeshStandardMaterial, stuff("glaze", 0xb87a4a, .3)); put(set, new THREE.TorusGeometry(.6, .16, 12, 28), china, [1.85, 1.3, 0]);
  put(set, rod(.08, 3, .08, 8), steel, [.3, .6, 2], { z: Math.PI / 2, y: .3 });
  potted(room, [-38, COUNTER, -9], 3.6, clay, leaf, soil, 4); potted(room, [44, COUNTER, -2], 3, china, leaf, soil, 11);
  // Guests' tables by the window, and lamps over everything
  for (const [x, z] of [[-48, -38], [-52, 20]]) { roundTable(room, [x, LOW, z], 9, 16, oak, black); chair(room, [x + 13, LOW, z], -Math.PI / 2, black, clay); chair(room, [x, LOW, z + 13], Math.PI, black, sage); }
  const bulb = shine(0xffd69a, 3), shadeOf = stuff("metal", 0xb5743a, .35, { metalness: .8, side: THREE.DoubleSide });
  for (const [x, y, z] of [[-26, 21, -20], [26, 23, -22], [0, 29, -34], [50, 25, -30], [-56, 24, -16]]) {
    put(room, rod(.1, HIGH - y, .1, 6), black, [x, (HIGH + y) / 2, z]); put(room, lathe([[.4, 3.6], [1, 3.4], [3.8, 0], [3.7, 0], [.8, 3.1]], 36), shadeOf, [x, y, z]); put(room, new THREE.SphereGeometry(1, 18, 14), bulb, [x, y + .7, z]);
  }
  salon({ room, stuff, random, low: LOW, side: SIDE, oak, walnut, china, sage, rose, brass, black, steel, clay, coffee, cream, leaf, soil });
  weldApart(room);
  room.traverse(object => { object.castShadow = false; });
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xb58c62, 1.35));
  const day = new THREE.DirectionalLight(0xffe6bd, 1.6);
  day.position.set(-50, 26, 18);
  scene.add(day);
  for (const [x, y, z, power] of [[-24, 18, -18, 380], [28, 20, -20, 380]]) { const light = new THREE.PointLight(0xffc27c, power, 60, 1.7); light.position.set(x, y, z); scene.add(light); }
  scene.background = new THREE.Color(0xe8d3b4);
  // Steam over the cup and the machine
  const time = { value: 0 }, steam = [[17.8, COUNTER + 2, 2.4, 3, 6], [26.5, COUNTER + 4, -6, 4, 8]].map(([x, y, z, w, h], i) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({ uniforms: { time }, transparent: true, depthWrite: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float time; varying vec2 at; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main() { float t = time * 0.35 + ${(i * 3).toFixed(1)}, bend = (n(vec2(at.y * 2.0 - t, 1.0)) - 0.5) * at.y * 0.8, x = at.x - 0.5 + bend; float wisp = n(vec2(x * 7.0, at.y * 3.0 - t * 2.0)) * n(vec2(x * 13.0 + 4.0, at.y * 5.0 - t * 2.6));
          gl_FragColor = vec4(vec3(1.0, 0.97, 0.92), smoothstep(0.26, 0.0, abs(x)) * wisp * smoothstep(0.0, 0.12, at.y) * smoothstep(1.0, 0.35, at.y) * 0.9); }` }));
    mesh.position.set(x, y, z); mesh.userData.unlit = true; scene.add(mesh);
    return mesh;
  });
  steam.forEach(each => { each.renderOrder = 1; });
  return {
    step(seconds: number) { time.value = seconds; },
    air: {
      // Slanting light from the windows at the left
      light: `uniform float time;
        vec3 lightAt(vec3 here) {
          vec3 way = normalize(vec3(-50.0, 26.0, 18.0)); vec3 at = here + way * ((-71.0 - here.x) / way.x);
          float a = 1.0 - smoothstep(15.0, 17.0, abs(at.z + 26.0)), b = 1.0 - smoothstep(15.0, 17.0, abs(at.z - 18.0)), open = max(a, b) * smoothstep(-20.0, -18.0, at.y) * smoothstep(34.0, 32.0, at.y);
          return vec3(1.0, 0.82, 0.55) * open * (0.5 + 0.9 * noise3(here * 0.12 + vec3(time * 0.05, 0.0, time * 0.03))) * smoothstep(6.0, -8.0, here.z) * 0.6;
        }`,
      uniforms: {},
    },
    dispose() { sky.dispose(); },
  };
}
