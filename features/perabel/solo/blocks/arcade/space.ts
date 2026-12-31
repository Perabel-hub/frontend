import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { box, group, lathe, put, rod, tube } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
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
  const stone = stuff("stone", 0x827a78, .95, {}, { fine: .5, depth: 2.6 }), rocks = Array.from({ length: 16 }, (_, i) => {
    const size = i < 4 ? 1.6 + random() * 1.8 : 1 + random() * 4, made = new THREE.IcosahedronGeometry(size, 3), at = made.getAttribute("position"), way = new THREE.Vector3();
    for (let k = 0; k < at.count; k++) {
      way.fromBufferAttribute(at, k).normalize();
      const dent = Math.sin(way.x * 4 + i) * Math.sin(way.y * 5 + i * 2) * Math.sin(way.z * 4.4 + i * 3), fine = Math.sin(way.x * 13 + i) * Math.sin(way.y * 12) * Math.sin(way.z * 14);
      way.multiplyScalar(size * (1 + dent * .34 + fine * .07)).multiply(new THREE.Vector3(1.2, .8, 1)).toArray(at.array as Float32Array, k * 3);
    }
    made.computeVertexNormals();
    const side = i % 2 ? 1 : -1, rock = put(space, made, stone, [side * (i < 4 ? 27 + i * 4 : 34 + random() * 90), (random() - .3) * (i < 4 ? 26 : 80), i < 4 ? -14 - i * 4 : -60 - random() * 110]);
    rock.userData.moves = true;
    return rock;
  });
  // An astronaut on a line
  const man = group(space, [-29, 6, -13], .5), suit = stuff("cloth", 0xe9edf2, .8, {}, { fine: 1.2, depth: 1.2 }), orange = stuff("cloth", 0xff7a2c, .7), dark = stuff("metal", 0x3a4352, .5, { metalness: .5 }), visor = new THREE.MeshPhysicalMaterial({ color: 0xc98a24, metalness: .95, roughness: .06, clearcoat: 1 });
  man.userData.moves = true;
  put(man, new THREE.SphereGeometry(1.35, 32, 24), suit, [0, 3.3, 0]);
  put(man, new THREE.SphereGeometry(1.06, 32, 24).scale(1, .84, .8), visor, [0, 3.34, .62]);
  put(man, new THREE.CapsuleGeometry(1.35, 1.7, 8, 24).scale(1, 1, .82), suit, [0, .7, 0]);
  put(man, box(2.6, 3.4, 1.4), suit, [0, 1.1, -1.5]);
  put(man, box(1.4, .9, .5), dark, [0, 1, 1.1]);
  for (const [i, tone] of [0xff4d3d, 0x4dffa6, 0x35e6ff].entries()) put(man, new THREE.SphereGeometry(.12, 10, 8), stuff("glaze", tone, .3, { emissive: tone, emissiveIntensity: 1.6 }), [(i - 1) * .4, 1.1, 1.38]);
  for (const s of [-1, 1]) {
    put(man, tube([[s * 1.1, 1.8, 0], [s * 2.3, 1.3, .3], [s * 2.8, 2.6 + s * .7, 1]], .5), suit);
    put(man, new THREE.SphereGeometry(.56, 16, 12), orange, [s * 2.8, 2.9 + s * .8, 1.05]);
    put(man, tube([[s * .6, -.7, 0], [s * .85, -2.3, .6 + s * .3], [s * .8, -3.9, -.2]], .6), suit);
    put(man, new THREE.SphereGeometry(.74, 16, 12).scale(.85, .6, 1.2), dark, [s * .8, -4.2, 0]);
    put(man, new THREE.TorusGeometry(.56, .1, 8, 24), orange, [s * .84, -2.3, .5 + s * .3], { x: 1.4 });
  }
  const line = put(space, tube([[-29, 6.5, -14.4], [-24, 1, -17], [-19, 5, -13], [-13, 3, -7]], .1), orange);
  line.userData.moves = true;
  // A station far away
  const station = group(space, [96, 34, -150], .5), hull = stuff("metal", 0xdfe5ec, .4, { metalness: .4 }), panel = stuff("glaze", 0x1d3c86, .25, { emissive: 0x0b1f55 });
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
