import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { createRuin } from "@/features/perabel/solo/blocks/arcade/ruin";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

const SUN = new THREE.Vector3(-.62, .42, .66).normalize();
const vertex = "varying vec3 way, there; varying vec3 up; void main() { way = position; up = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); there = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }";

/** High over the earth: stars, clouds of gas, a planet with rings, and an astronaut who drifts by on a line. */
export function createSpace(scene: THREE.Scene, detailed: boolean) {
  const stuff = createStuff(detailed), space = group(scene, [0, 0, 0]), time = { value: 0 }, sun = { value: SUN }, random = seeded(19);
  const shader = (fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: { time, sun }, vertexShader: vertex, fragmentShader: `uniform float time; uniform vec3 sun; varying vec3 way, there, up; ${noise} ${fragmentShader}`, ...more });
  const include = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
  const far = put(space, new THREE.SphereGeometry(1400, 48, 32), shader(`
    float stars(vec3 w, float size, float many) { vec3 c = floor(w * size), f = fract(w * size) - 0.5; float h = hash13(c); return step(many, h) * smoothstep(0.42, 0.0, length(f)) * (0.4 + 3.0 * pow(hash13(c + 9.0), 6.0)) * (0.8 + 0.2 * sin(time * 2.0 + h * 900.0)); }
    void main() {
      vec3 w = normalize(way), bend = w * 2.2 + fbm3(w * 1.6) * 0.9;
      float band = exp(-pow(dot(w, normalize(vec3(0.35, 0.9, 0.2))) * 2.3, 2.0)), gas = smoothstep(0.38, 0.82, fbm3(bend + 3.0)), dust = smoothstep(0.45, 0.75, fbm3(bend * 2.4 + 8.0));
      vec3 color = vec3(0.004, 0.008, 0.024) + band * gas * mix(vec3(0.09, 0.05, 0.34), vec3(0.42, 0.1, 0.3), smoothstep(0.35, 0.65, fbm3(bend * 1.3 + 20.0)));
      color += vec3(0.02, 0.22, 0.34) * smoothstep(0.55, 0.85, fbm3(bend * 1.1 + 31.0));
      color *= 1.0 - dust * band * 0.7;
      color += vec3(0.85, 0.93, 1.0) * stars(w, 150.0, 0.994) + vec3(1.0, 0.86, 0.7) * stars(w, 70.0, 0.9975) * 1.6 + vec3(0.6, 0.7, 1.0) * stars(w, 320.0, 0.992) * band;
      gl_FragColor = vec4(color, 1.0); ${include}
    }`, { side: THREE.BackSide, depthWrite: false }));
  // The earth fills the lower half: seas that shine, land, clouds that throw shadows, lights at night and a blue edge of air.
  const earth = put(space, new THREE.SphereGeometry(300, 96, 64), shader(`
    void main() {
      vec3 n = normalize(up), w = normalize(way), eye = normalize(cameraPosition - there);
      float day = dot(n, sun), light = smoothstep(-0.12, 0.35, day);
      float fine = fbm3(w * 70.0) - 0.5, high = fbm3(w * 5.0 + 4.0) + 0.35 * fbm3(w * 17.0) + fine * 0.09, land = smoothstep(0.64, 0.647, high);
      vec3 sea = mix(vec3(0.004, 0.035, 0.12), vec3(0.01, 0.14, 0.22), smoothstep(0.52, 0.64, high));
      vec3 ground = mix(vec3(0.05, 0.13, 0.03), vec3(0.32, 0.22, 0.1), smoothstep(0.68, 0.85, fbm3(w * 9.0) + high * 0.35));
      ground *= 1.0 + fine * 1.1;
      ground = mix(ground, vec3(0.8), smoothstep(0.8, 0.9, abs(w.x) + fbm3(w * 12.0) * 0.2));
      vec3 drift = w + vec3(time * 0.0006, 0.0, 0.0);
      float wisps = fbm3(drift * 48.0 + fbm3(drift * 20.0) * 2.0) - 0.5, cloud = smoothstep(0.55, 0.82, fbm3(drift * 6.0 + fbm3(drift * 11.0) * 1.2) + wisps * 0.42), shade = smoothstep(0.55, 0.86, fbm3((drift + sun * 0.012) * 6.0 + fbm3(drift * 11.0) * 1.2));
      vec3 color = mix(sea, ground, land) * (1.0 - shade * 0.5) * light * 1.05;
      color += vec3(1.0, 0.85, 0.6) * pow(max(dot(reflect(-sun, n), eye), 0.0), 60.0) * (1.0 - land) * light * 1.2;
      color = mix(color, vec3(0.62, 0.66, 0.74) * light * (0.9 + wisps * 0.9), cloud * 0.85);
      color += vec3(1.0, 0.65, 0.25) * land * smoothstep(0.62, 0.8, noise3(w * 90.0)) * smoothstep(0.1, -0.1, day) * (1.0 - cloud) * 0.9;
      float rim = pow(1.0 - max(dot(n, eye), 0.0), 2.6);
      color += vec3(0.16, 0.45, 1.0) * rim * (0.15 + light) * 1.1;
      gl_FragColor = vec4(color, 1.0); ${include}
    }`), [40, -318, -170], { z: .4 });
  const air = put(space, new THREE.SphereGeometry(309, 96, 48), shader(`void main() {
      vec3 n = normalize(up), eye = normalize(cameraPosition - there); float edge = max(-dot(n, eye), 0.0);
      gl_FragColor = vec4(vec3(0.2, 0.52, 1.0) * pow(edge, 1.4) * 5.0 * smoothstep(-0.25, 0.4, dot(n, sun)), 1.0); ${include}
    }`, { side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), [40, -318, -170]);
  // A gas giant with rings, and a small grey moon
  const giant = group(space, [205, 98, -430]);
  giant.rotation.z = -.38;
  put(giant, new THREE.SphereGeometry(48, 64, 40), shader(`void main() {
      vec3 n = normalize(up); float at = way.y / 48.0, bend = fbm3(vec3(way.xz * 0.05, at * 6.0)) * 0.22, band = noise3(vec3(0.0, (at + bend) * 11.0, 2.0));
      vec3 color = mix(vec3(0.62, 0.36, 0.2), vec3(0.98, 0.8, 0.56), band) * mix(1.0, 0.75, noise3(vec3(way.x * 0.05, at * 40.0, 1.0)));
      gl_FragColor = vec4(color * (0.03 + smoothstep(-0.1, 0.9, dot(n, sun))) * 1.1, 1.0); ${include}
    }`));
  put(giant, new THREE.RingGeometry(62, 104, 128, 1).rotateX(-Math.PI / 2), shader(`void main() {
      float r = length(way.xz), band = noise3(vec3(r * 0.9, 1.0, 1.0)) * 0.6 + noise3(vec3(r * 0.28, 4.0, 1.0)) * 0.5;
      float gap = smoothstep(0.0, 1.5, abs(r - 88.0)) * smoothstep(62.0, 66.0, r) * smoothstep(104.0, 98.0, r);
      vec3 to = vec3(way.x, 0.0, way.z); float along = dot(to, sun), dark = along < 0.0 ? smoothstep(44.0, 50.0, length(to - sun * along)) : 1.0;
      gl_FragColor = vec4(vec3(0.9, 0.74, 0.55) * (0.15 + dark), band * gap * 0.85); ${include}
    }`, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  const moon = put(space, new THREE.IcosahedronGeometry(16, 5), shader(`void main() {
      vec3 n = normalize(up + (vec3(noise3(way * 0.5), noise3(way * 0.5 + 9.0), noise3(way * 0.5 + 17.0)) - 0.5) * 0.5);
      gl_FragColor = vec4(vec3(0.55, 0.55, 0.58) * (0.4 + 0.8 * fbm3(way * 0.18)) * max(dot(n, sun), 0.015) * 1.5, 1.0); ${include}
    }`), [-190, 104, -330]);
  for (const each of [far, earth, air, moon]) { each.frustumCulled = false; each.userData.moves = true; }
  giant.userData.moves = true;

  // Rocks that tumble, some near and many far
  const stone = stuff("rock", 0x9a908a, .95, {}, { fine: 1.1, depth: 1.3 }), rocks = Array.from({ length: 16 }, (_, i) => {
    const size = i < 4 ? 1.6 + random() * 1.8 : 1 + random() * 4, holes = Array.from({ length: 9 }, () => ({ at: new THREE.Vector3(random() - .5, random() - .5, random() - .5).normalize(), wide: .16 + random() ** 2 * .4 })), way = new THREE.Vector3();
    // A lump that has been hit many times: every crater has a floor and a raised edge.
    const made = dent(lump(size, i < 10 ? 18 : 10), at => {
      way.copy(at).normalize();
      let k = 1 + .26 * Math.sin(way.x * 3.4 + i) * Math.sin(way.y * 4 + i * 2) * Math.sin(way.z * 3.6 + i * 3) + .1 * Math.sin(way.x * 6 + i) * Math.sin(way.z * 7) + .025 * Math.sin(way.x * 21 + i) * Math.sin(way.y * 19) * Math.sin(way.z * 23);
      for (const { at: hole, wide } of holes) { const far = way.distanceTo(hole) / wide; if (far < 1.5) k += wide * (far < 1 ? -.3 * (1 - far ** 3) + .07 : .07 * (1 - (far - 1) * 2)); }
      return k;
    }).scale(1.2, .8, 1);
    const side = i % 2 ? 1 : -1, rock = put(space, made, stone, [side * (i < 4 ? 28 + i * 5 : 34 + random() * 90), i < 4 ? [-9, 17, -13, 6][i] : (random() - .3) * 80, i < 4 ? -14 - i * 4 : -60 - random() * 110]);
    rock.userData.moves = true;
    return rock;
  });
  // An astronaut on a line
  const man = group(space, [-29, 6, -13], .5), suit = stuff("cloth", 0xe9edf2, .8, {}, { fine: 1.2, depth: 1.2 }), orange = stuff("cloth", 0xff7a2c, .7), dark = stuff("plastic", 0x3a4352, .5), visor = new THREE.MeshPhysicalMaterial({ color: 0xc98a24, metalness: .95, roughness: .06, clearcoat: 1 });
  man.userData.moves = true;
  const white = stuff("plastic", 0xf4f6f8, .3), flat = stuff("glaze", 0x20304c, .2);
  // Helmet with a rim and lamps, the ring at the neck, and a suit that bulges between its seams
  put(man, new THREE.SphereGeometry(1.36, 40, 28), white, [0, 3.3, 0]);
  put(man, new THREE.SphereGeometry(1.1, 40, 28).scale(1, .84, .78), visor, [0, 3.34, .6]);
  put(man, new THREE.TorusGeometry(.98, .13, 12, 40).scale(1.05, .9, 1), white, [0, 3.34, .92]);
  for (const s of [-1, 1]) { put(man, new THREE.CapsuleGeometry(.22, .5, 6, 14).rotateX(Math.PI / 2), white, [s * 1.36, 3.7, .3]); put(man, new THREE.CircleGeometry(.17, 18), stuff("glaze", 0xeaf6ff, .2, { emissive: 0xdff2ff, emissiveIntensity: 2 }), [s * 1.36, 3.7, .78]); put(man, rod(.42, .3, .42, 20).rotateZ(Math.PI / 2), dark, [s * 1.34, 3.25, 0]); }
  put(man, new THREE.TorusGeometry(.92, .16, 12, 36).rotateX(Math.PI / 2), dark, [0, 2.12, 0]);
  put(man, stem([[0, -1.1, 0], [0, -.2, 0], [0, .9, 0], [0, 1.7, 0], [0, 2.15, 0]], (t, a) => (1.02 + .42 * Math.sin(Math.min(1, t * 1.2) * 2.6) - t * .32) * (1 + .018 * Math.sin(t * 42) + .02 * Math.sin(a * 6 + t * 8)), 60, 36).scale(1.08, 1, .82), suit);
  put(man, slab(2.7, 1.3, 3.6, .4, .2), white, [0, 3, -1.55]);
  for (const x of [-.75, .75]) put(man, new THREE.CapsuleGeometry(.42, 2, 6, 18), stuff("brushed", 0xc9d2de, .35, { metalness: .8 }), [x, 1.2, -2.25]);
  put(man, slab(1.7, .55, 1.15, .16, .08), white, [0, 1.62, 1.2]);
  put(man, box(.7, .42, .06), flat, [-.35, 1.2, 1.5]);
  for (const [i, tone] of [0xff4d3d, 0x4dffa6, 0x35e6ff].entries()) put(man, new THREE.SphereGeometry(.09, 12, 10), stuff("glaze", tone, .3, { emissive: tone, emissiveIntensity: 1.6 }), [.25 + i * .24, 1.32, 1.5]);
  put(man, rod(.13, .16, .13, 6).rotateX(Math.PI / 2), orange, [.5, .85, 1.5]);
  for (const s of [-1, 1]) {
    const bellows = (r: number, folds: number) => (t: number, a: number) => r * (1.12 - t * .24) * (1 + .045 * Math.abs(Math.sin(t * folds)) + .015 * Math.sin(a * 4 + t * 11)), hand: Place3 = [s * 2.85, 2.95 + s * .75, 1.05];
    put(man, stem([[s * .95, 1.75, 0], [s * 1.75, 1.35, .15], [s * 2.4, 1.6 + s * .1, .55], [s * 2.8, 2.6 + s * .7, 1]], bellows(.55, 26), 70, 20), suit);
    put(man, tube([[s * .9, 1.95, .55], [s * 1.0, .8, 1.02], [s * .5, -.5, .95]], .09), orange);
    put(man, new THREE.TorusGeometry(.46, .1, 10, 28), dark, [hand[0], hand[1] - .32, hand[2] - .05], { x: Math.PI / 2 });
    // A glove with a thumb and four fingers
    put(man, dent(lump(.46, 6), at => 1 + .03 * Math.sin(at.y * 20)).scale(1, .95, .62), orange, hand);
    for (let k = 0; k < 4; k++) put(man, stem([[hand[0] + (k - 1.5) * .2, hand[1] + .25, hand[2]], [hand[0] + (k - 1.5) * .25, hand[1] + .62, hand[2] + .06], [hand[0] + (k - 1.5) * .27, hand[1] + .9 - Math.abs(k - 1.5) * .08, hand[2] + .2]], t => .125 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .8) / .2) ** 2)), 18, 10), orange);
    put(man, stem([[hand[0] - s * .3, hand[1] - .1, hand[2] + .1], [hand[0] - s * .62, hand[1] + .14, hand[2] + .22], [hand[0] - s * .72, hand[1] + .42, hand[2] + .3]], t => .14 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .8) / .2) ** 2)), 16, 10), orange);
    put(man, stem([[s * .58, -.7, 0], [s * .74, -1.6, .35 + s * .15], [s * .85, -2.4, .55 + s * .3], [s * .84, -3.2, .15 + s * .1], [s * .8, -3.95, -.2]], bellows(.7, 30), 80, 22), suit);
    put(man, new THREE.TorusGeometry(.62, .09, 10, 30), orange, [s * .82, -2, .45 + s * .24], { x: 1.4 });
    put(man, dent(lump(.8, 7), at => 1 + (at.y < -.2 ? .04 : .012) * Math.sin(at.z * 16)).scale(.82, .66, 1.3), white, [s * .8, -4.2, .15]);
    put(man, slab(1.25, 2.1, .22, .5, .06), dark, [s * .8, -4.5, .18]);
  }
  const line = put(space, tube([[-29, 6.5, -14.4], [-24, 1, -17], [-19, 5, -13], [-13, 3, -7]], .1), orange);
  line.userData.moves = true;
  // A station far away
  const station = group(space, [96, 34, -150], .5), hull = stuff("brushed", 0xdfe5ec, .4, { metalness: .4 }, { fine: .5 }), panel = stuff("glaze", 0xffffff, .22, { map: picture(256, 128, c => {
    c.fillStyle = "#c9d2de"; c.fillRect(0, 0, 256, 128);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) { const shine = c.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32); shine.addColorStop(0, "#2b56b4"); shine.addColorStop(.5, "#15307c"); shine.addColorStop(1, "#0d2058"); c.fillStyle = shine; c.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29); c.strokeStyle = "#8fb0ff55"; for (let k = 6; k < 30; k += 6) { c.beginPath(); c.moveTo(x * 32 + k, y * 32 + 2); c.lineTo(x * 32 + k, y * 32 + 30); c.stroke(); } }
  }), metalness: .3 });
  put(station, rod(3, 26, 3, 24), hull, [0, 0, 0], { z: Math.PI / 2 });
  put(station, rod(2.4, 18, 2.4, 24), hull, [0, 0, 0], { x: Math.PI / 2 });
  put(station, new THREE.TorusGeometry(12, 1.3, 14, 64), hull, [0, 0, 0], { x: .1 });
  for (const s of [-1, 1]) { put(station, box(17, 7, .3), panel, [s * 23, 5, 0]); put(station, box(17, 7, .3), panel, [s * 23, -5, 0]); put(station, lathe([[0, 0], [3, 0], [2, 3], [0, 3]], 20), hull, [s * 13, 0, 0], { z: -s * Math.PI / 2 }); }
  weld(space);
  const ruin = createRuin(space, detailed, SUN);
  space.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0x8fa9e6, 0x2f6fc4, .7));
  const day = new THREE.DirectionalLight(0xfff6e6, 2.2);
  day.position.copy(SUN).multiplyScalar(60);
  const back = new THREE.DirectionalLight(0x5fa8ff, 1.4);
  back.position.set(10, -30, -30);
  scene.add(day, back);
  scene.background = new THREE.Color(0x02040c);
  return {
    cleared(rows: number) { ruin.call(rows); },
    move(passed: number) { return ruin.step(passed / 1000); },
    step(seconds: number) {
      time.value = seconds;
      rocks.forEach((rock, i) => rock.rotation.set(seconds * (.05 + i % 5 * .02) + i, seconds * (.04 + i % 3 * .03) + i * 2, 0));
      man.position.y = 6 + Math.sin(seconds * .32) * 1.4;
      man.rotation.set(Math.sin(seconds * .21) * .25, .5 + Math.sin(seconds * .14) * .5, Math.sin(seconds * .17) * .3 + .16);
      giant.rotation.y = seconds * .01;
    },
    air: {
      light: `uniform float time;
        vec3 lightAt(vec3 here) { float gas = fbm3(here * 0.05 + vec3(time * 0.01, 0.0, 3.0)); return mix(vec3(0.12, 0.3, 0.9), vec3(0.7, 0.2, 0.7), smoothstep(-40.0, 40.0, here.x)) * smoothstep(0.45, 0.8, gas) * smoothstep(-10.0, -50.0, here.z); }`,
      uniforms: {},
    },
  };
}
