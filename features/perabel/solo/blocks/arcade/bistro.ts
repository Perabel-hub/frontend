import * as THREE from "three";
import { paintSky, paintView, pane } from "@/features/perabel/games/table/stage/effects/sky";
import { chair, cup, plant, roundTable, shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, shine, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, planks, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const COUNTER = -13.8;
const BACK = -58, SIDE = 72, LOW = -40, HIGH = 46;

/** The counter of a café in the morning: a coffee machine, cakes under glass, shelves of cups, and light from tall windows. */
export function createBistro(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer) {
  const stuff = createStuff(detailed), room = group(scene, [0, 0, 0]), random = seeded(8), sky = paintSky(renderer, "morning");
  const oak = stuff("wood", 0xffffff, .42, { map: grain("#b98455", "#74472a", 1, 13, 260) }, { mirror: .34, depth: 1.2 }), walnut = stuff("wood", 0x6a4329, .5, {}, { depth: 1.3 }), china = stuff("glaze", 0xf8f2e6, .25), sage = stuff("glaze", 0x8fae9b, .3), rose = stuff("glaze", 0xd98d7a, .3), brass = stuff("metal", 0xd6a351, .3, { metalness: .9 }), steel = stuff("metal", 0xcfd2d4, .25, { metalness: .92 }), black = stuff("metal", 0x2b2a2c, .45, { metalness: .5 }), leaf = stuff("leather", 0x4f8a50, .55, { side: THREE.DoubleSide }, { scatter: 0x9fd04a }), clay = stuff("stone", 0xc47c55, .85), coffee = stuff("glaze", 0x4a2613, .2), cream = stuff("glaze", 0xf3dfc0, .5);
  const top = put(room, slab(128, 30, 1.8, 1, .3), oak, [0, COUNTER, -4]);
  top.userData.moves = true;
  put(room, box(126, 26, 25), stuff("wood", 0x5f7f72, .6), [0, COUNTER - 14.8, -5]);
  // Walls of brick and plaster with tall windows at the left
  const tall = HIGH - LOW, middle = (HIGH + LOW) / 2, plaster = stuff("paper", 0xe9d8bd, .95, {}, { depth: 1.4 }), brick = stuff("stone", 0xffffff, .9, { map: (() => { const map = planks(["#b5694c", "#a65c42", "#c1775a", "#9c553d"], "#d8c4aa", 16, 8, 4, 6); map.repeat.set(5, 5); return map; })() }, { depth: 1.8 });
  put(room, new THREE.PlaneGeometry(SIDE * 2, tall), brick, [0, middle, BACK]);
  put(room, new THREE.PlaneGeometry(150, tall), plaster, [SIDE, middle, 16], { y: -Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(150, tall), plaster, [-SIDE, middle, 16], { y: Math.PI / 2 });
  put(room, new THREE.PlaneGeometry(SIDE * 2, tall), plaster, [0, middle, 90], { y: Math.PI });
  put(room, new THREE.PlaneGeometry(SIDE * 2, 150), stuff("wood", 0xffffff, .55, { map: planks(["#b58a5e", "#a97e53", "#c0966a", "#9f754c"], "#5e4228", 14, 3, 4) }), [0, LOW, 16], { x: -Math.PI / 2 }).userData.moves = true;
  put(room, new THREE.PlaneGeometry(SIDE * 2, 150), stuff("wood", 0x7b5638, .8), [0, HIGH, 16], { x: Math.PI / 2 });
  for (let i = 0; i < 6; i++) put(room, box(SIDE * 2, 2.4, 2.6), walnut, [0, HIGH - 1.3, BACK + 12 + i * 20]);
  const far = paintView(renderer, "morning", 2048), view = pane(sky.texture, 1.1, far), white = stuff("wood", 0xf4ead8, .5);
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
  const menu = group(room, [4, 15, BACK + .8]);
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
  const machine = group(room, [29, COUNTER, -9.4], -.3);
  shade(machine, 0, .05, 0, 26, 18, .7);
  put(machine, slab(18, 10, 2.2, 1.2, .3), black, [0, 2.4, 0]);
  put(machine, slab(17, 5, 9, 1, .4), steel, [0, 11, -2.4]);
  put(machine, slab(18, 9.6, 3.6, 1.4, .5), steel, [0, 14.4, 0]);
  put(machine, box(16, .3, 8), brass, [0, 14.6, 0]);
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
  for (let i = 0; i < 10; i++) { const a = i * .628; put(stand, new THREE.SphereGeometry(.62, 16, 12), stuff("glaze", 0xb8202e, .25), [Math.cos(a) * 3.6, 8.2, Math.sin(a) * 3.6]); put(stand, new THREE.ConeGeometry(.8, .8, 16), cream, [Math.cos(a + .31) * 3.7, 8, Math.sin(a + .31) * 3.7]); }
  const bell = put(stand, lathe([[6, 0], [6, 4.6], [5, 6.8], [2.6, 7.9], [0, 8.2]], 48), glass, [0, 4.4, 0]);
  bell.userData.moves = true;
  put(stand, new THREE.SphereGeometry(.6, 18, 14), china, [0, 13.1, 0]);
  const plate = group(room, [-17.6, COUNTER, 2.6], .4);
  shade(plate, 0, .04, 0, 9, 8, .6);
  put(plate, lathe([[0, 0], [1.8, 0], [3, .35], [3.1, .5], [0, .2]], 40), sage);
  const crust = stuff("paper", 0xd08a3e, .6, {}, { fine: 1.8, depth: 2 });
  for (const [x, z, turn] of [[-.8, .3, .3], [.9, -.3, 1.4]]) { const roll = group(plate, [x, .9, z], turn); for (let i = -3; i <= 3; i++) put(roll, new THREE.SphereGeometry(1, 18, 12).scale(.36, .72 - Math.abs(i) * .11, .72 - Math.abs(i) * .11), crust, [i * .42, 0, i * i * .075]); }
  const set = group(room, [17.8, COUNTER, 2.4], .3);
  shade(set, 0, .04, 0, 8, 7, .6);
  put(set, lathe([[0, 0], [1.4, 0], [2.5, .35], [2.6, .5], [0, .2]], 40), china);
  cup(set, [0, .25, 0], 1.6, 1.8, china as THREE.MeshStandardMaterial, stuff("glaze", 0xb87a4a, .3)); put(set, new THREE.TorusGeometry(.6, .16, 12, 28), china, [1.85, 1.3, 0]);
  put(set, rod(.08, 3, .08, 8), steel, [.3, .6, 2], { z: Math.PI / 2, y: .3 });
  plant(room, [-38, COUNTER, -9], 3.4, clay, leaf, 4); plant(room, [44, COUNTER, -2], 2.8, china, leaf, 11);
  // Guests' tables by the window, and lamps over everything
  for (const [x, z] of [[-48, -38], [-52, 20]]) { roundTable(room, [x, LOW, z], 9, 16, oak, black); chair(room, [x + 13, LOW, z], -Math.PI / 2, black, clay); chair(room, [x, LOW, z + 13], Math.PI, black, sage); }
  const bulb = shine(0xffd69a, 3), shadeOf = stuff("metal", 0xb5743a, .35, { metalness: .8, side: THREE.DoubleSide });
  for (const [x, y, z] of [[-26, 21, -20], [26, 23, -22], [0, 29, -34], [50, 25, -30], [-56, 24, -16]]) {
    put(room, rod(.1, HIGH - y, .1, 6), black, [x, (HIGH + y) / 2, z]); put(room, lathe([[.4, 3.6], [1, 3.4], [3.8, 0], [3.7, 0], [.8, 3.1]], 36), shadeOf, [x, y, z]); put(room, new THREE.SphereGeometry(1, 18, 14), bulb, [x, y + .7, z]);
  }
  weld(room);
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
    dispose() { sky.dispose(); far.dispose(); },
  };
}
