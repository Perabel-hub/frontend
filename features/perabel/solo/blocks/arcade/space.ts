import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weldApart } from "@/features/perabel/games/table/stage/weld";
import { dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { createFrontier } from "@/features/perabel/solo/blocks/arcade/frontier";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { createOutpost } from "@/features/perabel/solo/blocks/arcade/outpost";
import { globeMap } from "@/features/perabel/solo/blocks/arcade/panorama";
import { createRuin } from "@/features/perabel/solo/blocks/arcade/ruin";
import { createTraffic } from "@/features/perabel/solo/blocks/arcade/traffic";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

const SUN = new THREE.Vector3(-.8, .42, .36).normalize();
/** How far the earth is turned, so that Korea looks at the player. */
const EAST = 2.62;
const vertex = "varying vec3 way, there; varying vec3 up; varying vec2 on; void main() { way = position; on = uv; up = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); there = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }";

/** Craters as heights, in the lengths of the world once they are scaled: each has a floor, a raised edge, and a place of its own in a cell. `bumped` turns heights into the way a surface faces. */
export const craters = /* glsl */ `
float craterAt(vec3 p) {
  vec3 cell = floor(p), f = fract(p); float high = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = vec3(float(x), float(y), float(z)), id = cell + c; float h = hash13(id), wide = 0.18 + 0.34 * h * h;
    float r = length(c + vec3(hash13(id + 3.0), hash13(id + 11.0), hash13(id + 23.0)) * 0.7 + 0.15 - f) / wide;
    if (r < 1.5) high += wide * (r < 1.0 ? mix(-0.55, 0.25, r * r * r) : 0.25 * (1.0 - (r - 1.0) * 2.0));
  }
  return high;
}
vec3 bumped(vec3 n, vec3 at, float high) {
  vec3 a = dFdx(at), b = dFdy(at), r1 = cross(b, n), r2 = cross(n, a); float det = dot(a, r1);
  vec3 slope = sign(det) * (dFdx(high) * r1 + dFdy(high) * r2);
  return normalize(abs(det) * n - slope);
}`;

/** High over the earth: stars, clouds of gas, a planet with rings, and an astronaut who drifts by on a line. */
export function createSpace(scene: THREE.Scene, detailed: boolean, _renderer: THREE.WebGLRenderer, tell: Tell) {
  const stuff = createStuff(detailed), space = group(scene, [0, 0, 0]), time = { value: 0 }, sun = { value: SUN }, random = seeded(19);
  const shader = (fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: { time, sun }, vertexShader: vertex, fragmentShader: `uniform float time; uniform vec3 sun; varying vec3 way, there, up; varying vec2 on; ${noise} ${fragmentShader}`, ...more });
  const include = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
  const earthAt: Place3 = [46, -232, -210], R = 205, maps = { day: { value: globeMap("earth", [30, 60, 110]) }, night: { value: globeMap("earth-night", [0, 0, 0]) }, height: { value: globeMap("earth-height", [0, 0, 0]) }, clouds: { value: globeMap("earth-clouds", [40, 40, 40]) } };
  const far = put(space, new THREE.SphereGeometry(1400, 48, 32), shader(`
    // Few stars are bright and most are faint, and each has the colour of its heat.
    vec3 stars(vec3 w, float size, float many, float strength) {
      vec3 c = floor(w * size), f = fract(w * size) - 0.5; float h = hash13(c), own = hash13(c + 9.0), warm = hash13(c + 21.0);
      vec3 tone = mix(vec3(1.0, 0.72, 0.5), vec3(0.62, 0.76, 1.0), smoothstep(0.15, 0.85, warm));
      return mix(tone, vec3(1.0), 0.35) * step(many, h) * smoothstep(0.3, 0.0, length(f)) * (0.12 + 3.2 * pow(own, 9.0)) * strength * (0.92 + 0.08 * sin(time * 1.3 + h * 900.0));
    }
    void main() {
      vec3 w = normalize(way); float off = dot(w, normalize(vec3(0.42, 0.86, 0.28))), rough = fbm3(w * 5.0);
      // The Milky Way: a wide pale glow, a bright heart, and lanes of dust that lie before it
      float band = exp(-pow(off * 3.1 + (rough - 0.5) * 0.35, 2.0)), heart = exp(-pow(length(w - normalize(vec3(0.5, 0.1, -1.0))) * 1.25, 2.0));
      float lanes = smoothstep(0.42, 0.66, fbm3(w * vec3(4.0, 9.0, 4.0) + fbm3(w * 7.0) * 1.3)) * exp(-pow(off * 6.5, 2.0));
      vec3 glow = mix(vec3(0.016, 0.021, 0.036), vec3(0.055, 0.043, 0.036), heart) * band * (0.1 + 1.5 * rough * rough * 1.6);
      vec3 color = vec3(0.0016, 0.002, 0.0042) + glow * (1.0 - lanes * 0.86);
      // Gas that glows red where stars are born, and dust that throws back blue light
      float gas = smoothstep(0.6, 0.86, fbm3(w * 3.4 + 12.0)) * band;
      color += gas * mix(vec3(0.07, 0.012, 0.024), vec3(0.012, 0.028, 0.075), smoothstep(0.4, 0.6, fbm3(w * 2.6 + 30.0)));
      // Clouds of gas to the right and to the left, each with colours of its own
      float right = exp(-pow(length(w - normalize(vec3(0.95, 0.12, -0.42))) * 1.7, 2.0)), left = exp(-pow(length(w - normalize(vec3(-0.95, 0.16, -0.4))) * 1.7, 2.0));
      float veil = smoothstep(0.4, 0.8, fbm3(w * 3.1 + fbm3(w * 6.0) * 0.8 + 40.0));
      color += veil * (right * mix(vec3(0.01, 0.09, 0.12), vec3(0.09, 0.03, 0.15), rough) + left * mix(vec3(0.16, 0.05, 0.02), vec3(0.11, 0.015, 0.09), rough)) * 1.3;
      color += stars(w, 190.0, 0.975, 1.3) + stars(w, 110.0, 0.992, 2.4) + stars(w, 60.0, 0.997, 3.6) + stars(w, 300.0, 0.9, 0.9) * band * (1.0 - lanes * 0.8);
      gl_FragColor = vec4(color, 1.0); ${include}
    }`, { side: THREE.BackSide, depthWrite: false }));
  // The earth from real pictures: land and sea by day, towns by night, mountains that throw shade, and clouds over them.
  const earth = put(space, new THREE.SphereGeometry(R, 128, 96), shader(`
    uniform sampler2D day, night, height, clouds;
    void main() {
      vec3 n = normalize(up), eye = normalize(cameraPosition - there), east = normalize(cross(vec3(0.0, 1.0, 0.0), n)), north = cross(n, east);
      vec2 e = vec2(1.0 / 2048.0, 1.0 / 1024.0), cloudy = on + vec2(time * 0.00012, 0.0);
      vec3 w = normalize(way); float fine = fbm3(w * 110.0) - 0.5, low = fbm3(w * 34.0) - 0.5;
      vec3 ground = pow(texture2D(day, on).rgb, vec3(2.2));
      float sea = smoothstep(0.012, 0.05, ground.b - ground.r * 1.05) * smoothstep(0.16, 0.06, ground.r);
      vec2 slope = vec2(texture2D(height, on + vec2(e.x, 0.0)).r - texture2D(height, on - vec2(e.x, 0.0)).r, texture2D(height, on + vec2(0.0, e.y)).r - texture2D(height, on - vec2(0.0, e.y)).r);
      vec3 hill = normalize(n - (east * slope.x + north * slope.y) * 2.2 * (1.0 - sea) - (east * fine + north * low) * 0.22 * (1.0 - sea));
      float turn = dot(n, sun), light = smoothstep(-0.08, 0.32, turn) * mix(1.0, clamp(0.35 + 0.85 * dot(hill, sun) / max(turn, 0.25), 0.3, 1.7), 0.75 * (1.0 - sea));
      vec3 color = ground * (1.0 + (fine * 0.9 + low * 0.5) * (1.0 - sea)) * 1.75;
      // The same clouds once more, a little aside, are their shadow.
      vec2 away = vec2(dot(sun, east), dot(sun, north)) * 0.0022; float puffs = texture2D(clouds, cloudy).r, thick = smoothstep(0.1, 0.85, puffs + (fine * 0.34 + low * 0.3) * smoothstep(0.03, 0.4, puffs)), shade = smoothstep(0.12, 0.9, texture2D(clouds, cloudy + away).r);
      color *= light * (1.0 - shade * 0.55);
      float glint = pow(max(dot(reflect(-sun, normalize(n + (vec3(fine, low, -fine)) * 0.03)), eye), 0.0), 38.0);
      color += vec3(1.0, 0.86, 0.66) * glint * sea * (1.0 - thick) * 0.9;
      // Clouds turn red where the sun goes down.
      vec3 sunlight = mix(vec3(1.0, 0.42, 0.2), vec3(1.0, 0.98, 0.95), smoothstep(-0.02, 0.3, turn));
      color = mix(color, sunlight * smoothstep(-0.1, 0.3, turn) * (0.86 + (fine + low) * 0.35), thick * 0.95);
      color += vec3(1.0, 0.68, 0.34) * pow(texture2D(night, on).r, 1.6) * smoothstep(0.06, -0.14, turn) * (1.0 - thick * 0.8) * 2.2;
      float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.4);
      color = mix(color, vec3(0.16, 0.38, 0.85) * smoothstep(-0.16, 0.3, turn), rim * 0.72);
      gl_FragColor = vec4(color, 1.0); ${include}
    }`), earthAt);
  Object.assign((earth.material as THREE.ShaderMaterial).uniforms, maps);
  // East Asia lies under the board, where the evening comes.
  earth.rotation.set(-.3, EAST, 0);
  const air = put(space, new THREE.SphereGeometry(R * 1.022, 128, 64), shader(`void main() {
      vec3 n = normalize(up), eye = normalize(cameraPosition - there); float edge = clamp(-dot(n, eye) * 4.6, 0.0, 1.0), turn = dot(n, sun);
      vec3 tone = mix(vec3(1.0, 0.36, 0.12), vec3(0.2, 0.5, 1.0), smoothstep(-0.05, 0.28, turn));
      gl_FragColor = vec4(tone * pow(edge, 2.6) * 1.9 * smoothstep(-0.2, 0.25, turn), 1.0); ${include}
    }`, { side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), earthAt);
  // A gas giant with rings, and a grey moon full of craters
  const giant = group(space, [215, 112, -430]);
  giant.rotation.set(.16, 0, -.4);
  put(giant, new THREE.SphereGeometry(44, 64, 48), shader(`void main() {
      vec3 n = normalize(up), w = way / 44.0, eye = normalize(cameraPosition - there); float at = w.y;
      // Winds of different pace draw the belts out into whirls.
      vec3 p = vec3(w.xz * 2.2, at * 9.0); p.z += (fbm3(vec3(w.xz * 3.0, at * 16.0)) - 0.5) * 1.1;
      float belt = noise3(vec3(0.3, 7.0, p.z * 0.9)), thin = noise3(vec3(w.x * 1.5, w.z * 1.5, p.z * 4.2));
      vec3 color = mix(vec3(0.52, 0.33, 0.19), vec3(0.95, 0.83, 0.64), smoothstep(0.2, 0.8, belt)); color = mix(color, vec3(0.82, 0.62, 0.42), thin * 0.45) * (0.86 + 0.28 * fbm3(vec3(w.xz * 9.0, at * 60.0)));
      float day = max(dot(n, sun), 0.0), beam = dot(vec3(way.x, 0.0, way.z), vec3(1.0));
      gl_FragColor = vec4(color * (0.006 + 1.25 * pow(day, 0.8)) * (0.55 + 0.45 * max(dot(n, eye), 0.0)), 1.0); ${include}
    }`));
  put(giant, new THREE.RingGeometry(56, 104, 160, 1).rotateX(-Math.PI / 2), shader(`void main() {
      float r = length(way.xz), band = noise3(vec3(r * 1.7, 1.0, 1.0)) * 0.35 + noise3(vec3(r * 0.33, 4.0, 1.0)) * 0.45 + noise3(vec3(r * 5.0, 2.0, 8.0)) * 0.2;
      float gap = (0.08 + 0.92 * smoothstep(0.6, 2.2, abs(r - 87.0))) * smoothstep(56.0, 66.0, r) * smoothstep(104.0, 99.0, r);
      vec3 to = vec3(way.x, 0.0, way.z); float along = dot(to, sun), dark = along < 0.0 ? smoothstep(41.0, 46.0, length(to - sun * along)) : 1.0;
      gl_FragColor = vec4(mix(vec3(0.5, 0.42, 0.34), vec3(0.95, 0.86, 0.72), band) * (0.04 + dark) * 0.95, smoothstep(0.1, 0.75, band) * gap * 0.9); ${include}
    }`, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  const moon = put(space, new THREE.SphereGeometry(17, 72, 48), shader(`${craters} void main() {
      vec3 w = way / 17.0, n = bumped(normalize(up), there, craterAt(w * 3.0) * 1.9 + craterAt(w * 8.0 + 4.0) * 0.7 + fbm3(w * 10.0) * 0.6);
      float seas = smoothstep(0.42, 0.62, fbm3(w * 1.9 + 6.0));
      gl_FragColor = vec4(mix(vec3(0.5, 0.49, 0.47), vec3(0.2, 0.2, 0.21), seas) * (0.75 + 0.5 * fbm3(w * 14.0)) * pow(max(dot(n, sun), 0.0), 0.85) * 1.5, 1.0); ${include}
    }`), [-196, 112, -330]);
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
  const frontier = createFrontier(space, stuff, stone, sun);
  weldApart(space);
  const ruin = createRuin(space, detailed, SUN, craters), outpost = createOutpost(space, stuff, stone, detailed), traffic = createTraffic(space, stuff, tell);
  space.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0x8fa0c6, 0x3f6fb4, .5));
  const day = new THREE.DirectionalLight(0xfff6e6, 2.9);
  day.position.copy(SUN).multiplyScalar(60);
  const back = new THREE.DirectionalLight(0x5fa8ff, .9);
  back.position.set(10, -30, -30);
  scene.add(day, back);
  scene.background = new THREE.Color(0x02040c);
  return {
    cleared(rows: number, perfect: boolean) { ruin.call(rows, perfect); if (rows > 3 || perfect) traffic.call(); },
    move(passed: number) { return ruin.step(passed / 1000); },
    step(seconds: number) {
      time.value = seconds;
      ruin.drift(seconds);
      outpost.step(seconds);
      frontier.step(seconds);
      traffic.step(seconds);
      earth.rotation.y = EAST + seconds * .0012;
      rocks.forEach((rock, i) => rock.rotation.set(seconds * (.05 + i % 5 * .02) + i, seconds * (.04 + i % 3 * .03) + i * 2, 0));
      man.position.y = 6 + Math.sin(seconds * .32) * 1.4;
      man.rotation.set(Math.sin(seconds * .21) * .25, .5 + Math.sin(seconds * .14) * .5, Math.sin(seconds * .17) * .3 + .16);
      giant.rotation.y = seconds * .01;
    },
    air: {
      light: `uniform float time;
        vec3 lightAt(vec3 here) { float gas = fbm3(here * 0.05 + vec3(time * 0.01, 0.0, 3.0)); return mix(vec3(0.12, 0.3, 0.9), vec3(0.7, 0.2, 0.7), smoothstep(-40.0, 40.0, here.x)) * smoothstep(0.45, 0.8, gas) * smoothstep(-10.0, -50.0, here.z) * 0.35; }`,
      uniforms: {},
    },
    dispose() { for (const { value } of Object.values(maps)) value.dispose(); },
  };
}
