import * as THREE from "three";
import { lathe, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import type { Batch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";
import type { Town } from "@/features/perabel/solo/blocks/arcade/street/town";

/** Where a fountain stands, by how much it is larger than one of 15 units */
export type Spring = { at: Place3; size: number };
/** The lamps below the water: gold, rose and the blue of evening, never harsh */
const TONES = "vec3 lampTone(float k) { return vec3(0.74, 0.50, 0.44) + vec3(0.32, 0.24, 0.40) * cos(vec3(0.0, 2.2, 3.5) + k); }";

/** Fountains of stone with a bowl on a foot. By day they murmur; for a show their jets dance: a wave runs around the ring, the arcs rise and sink, and the middle shoots up twice. */
export function createFountains(batch: Batch, parent: THREE.Object3D, outdoors: Outdoors, f: Town, springs: readonly Spring[], detailed: boolean) {
  const play = { value: new THREE.Vector2(0, 0) }, feet: number[] = [], ways: number[] = [], stone = { tint: 0xcabfa9 }, rim = 15;
  for (const [n, { at: [x, y, z], size: s }] of springs.entries()) {
    batch.at([x, y, z], 0, s);
    batch.add(f.stone, lathe([[0, 1.4], [rim - 1.8, 1.4], [rim - 1.6, 4.4], [rim - 1.9, 5], [rim + .9, 5.1], [rim + 1, 4.2], [rim + .2, 3.6], [rim + .4, 1], [rim + 1.6, .8], [rim + 1.6, 0]].reverse() as [number, number][], 48), [0, 0, 0], stone);
    batch.add(f.stone, lathe([[0, 12.2], [4.6, 12.4], [5.6, 13.4], [5.9, 13.3], [5.2, 11.9], [2, 10.4], [1.2, 8.6], [1.6, 6.6], [2.6, 4.4], [2.8, 1.4]].reverse() as [number, number][], 32), [0, 0, 0], stone);
    const add = (foot: Place3, way: [number, number], kind: number, own: number) => { feet.push(x + foot[0] * s, y + foot[1] * s, z + foot[2] * s, s); ways.push(way[0] * s, way[1] * s, kind, own + n * 2.1); };
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add([Math.cos(a) * 12.6, 4.2, Math.sin(a) * 12.6], [-Math.cos(a) * 7.4, -Math.sin(a) * 7.4], 0, a); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .26; add([Math.cos(a) * 8.6, 4.2, Math.sin(a) * 8.6], [Math.cos(a) * 1.2, Math.sin(a) * 1.2], 1, a); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; add([0, 13, 0], [Math.cos(a) * 2.6, Math.sin(a) * 2.6], 2, a); }
    // What runs over the edge of the bowl
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; add([Math.cos(a) * 5.7, 13.2, Math.sin(a) * 5.7], [Math.cos(a) * 1.8, Math.sin(a) * 1.8], 3, a); }
  }
  batch.at();
  const water = outdoors.paint("fountain water", { clear: true, uniforms: { play }, head: `uniform vec2 play; ${TONES}`, look: /* glsl */ `float a = noise3(vec3(p.xz * 0.9, time * 1.7)), b = noise3(vec3(p.xz * 2.1 + 9.0, time * 2.6)); tone = vec3(0.10, 0.19, 0.20); rough = 0.1; n = normalize(vec3((a - 0.5) * 0.5 + (b - 0.5) * 0.4, 1.0, (b - 0.5) * 0.5)); glow = lampTone(time * 0.5 + p.x * 0.06) * night * (0.25 + 1.1 * smoothstep(0.5, 0.75, a * 0.6 + b * 0.5)) + vec3(0.5, 0.56, 0.6) * smoothstep(0.62, 0.8, b) * 0.5 * (1.0 - night);` });
  for (const { at: [x, y, z], size: s } of springs) for (const [r, up] of [[13.3, 4.1], [4.7, 12.9]]) { const disc = new THREE.Mesh(new THREE.CircleGeometry(r * s, 40).rotateX(-Math.PI / 2), water); disc.position.set(x, y + up * s, z); disc.userData.moves = true; disc.userData.mirrored = 0; disc.userData.clear = true; parent.add(disc); }

  const strip = new THREE.PlaneGeometry(1, 1, 1, detailed ? 26 : 12).translate(0, .5, 0), shape = new THREE.InstancedBufferGeometry(); shape.index = strip.index; shape.setAttribute("position", strip.getAttribute("position"));
  shape.setAttribute("foot", new THREE.InstancedBufferAttribute(new Float32Array(feet), 4)); shape.setAttribute("way", new THREE.InstancedBufferAttribute(new Float32Array(ways), 4)); shape.instanceCount = feet.length / 4;
  const jets = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    uniforms: { ...outdoors.uniforms, play }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `attribute vec4 foot, way; varying vec3 here; varying vec4 own; uniform vec2 play; uniform float time;
      /** How high a jet reaches. What is further along it has left the nozzle earlier. */
      float highOf(float t) {
        if (way.z > 2.5) return 0.0;
        if (way.z > 1.5) return 7.0 + 0.5 * sin(time * 3.0 + way.w) + play.x * (9.0 + 20.0 * exp(-pow(t - 3.0, 2.0) * 2.4) + 30.0 * exp(-pow(t - 5.2, 2.0) * 1.9));
        if (way.z > 0.5) return 0.9 + play.x * (11.0 + 9.0 * sin(t * 3.4 - way.w * 2.0));
        return 3.4 + play.x * (5.0 + 5.0 * sin(t * 1.9 + cos(way.w * 3.0) * 1.2));
      }
      void main() {
        float u = position.y, s = foot.w, high = highOf(play.y - u * 0.5), near = way.z < 0.5 ? 1.0 + 0.25 * play.x * sin(play.y * 1.9) : 1.0; vec3 run = vec3(way.x * near, 0.0, way.y * near);
        here = foot.xyz + run * (way.z > 2.5 ? sqrt(u) : u) + vec3(0.0, way.z > 2.5 ? -8.8 * s * u * u : high * s * 4.0 * u * (1.0 - u), 0.0);
        vec3 along = run + vec3(0.0, way.z > 2.5 ? -17.0 * s * u - 1.0 : high * s * 4.0 * (1.0 - 2.0 * u), 0.0), side = normalize(cross(along, cameraPosition - here) + vec3(1e-4, 0.0, 0.0));
        here += side * position.x * s * (way.z > 2.5 ? 2.3 : 0.55 + 1.9 * u + 0.5 * step(1.5, way.z)); own = vec4(position.x * 2.0, u, way.w, max(high, 3.0)); gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0);
      }`,
    fragmentShader: /* glsl */ `varying vec3 here; varying vec4 own; uniform vec2 play; ${outdoors.head} ${TONES}
      void main() {
        float u = own.y, thread = noise3(vec3(own.x * 2.2 + own.z * 5.0, u * own.w * 0.55 - time * 4.2, own.z * 3.0)), fine = noise3(vec3(own.x * 5.0, u * own.w * 1.7 - time * 9.0, own.z * 7.0)), core = exp(-own.x * own.x * mix(5.0, 1.8, u));
        float much = core * smoothstep(mix(0.05, 0.42, u), mix(0.4, 0.72, u), thread * 0.65 + fine * 0.35) * smoothstep(1.0, 0.86, u) * 0.85;
        vec3 day = skyAbove * 0.75 + vec3(0.25) + sunTone * 0.3 * sunAt(here, 1), dark = lampTone(time * 0.55 + own.z * 0.5) * (0.28 + 1.35 * exp(-u * 2.4) + 0.5 * fine); gl_FragColor = vec4(hazed(mix(day, dark, night), here) * much, much * mix(0.75, 0.35, night));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  jets.frustumCulled = false; jets.renderOrder = -2; jets.userData.moves = jets.userData.unlit = jets.userData.clear = true; jets.userData.mirrored = 0; (jets.material as THREE.Material).userData.own = (jets.material as THREE.Material).userData.clear = true; jets.raycast = () => undefined; parent.add(jets);
  return {
    /** How much of the show runs, from 0 to 1, and for how many seconds it has. */
    dance(much: number, seconds: number) { play.value.set(much, seconds); },
  };
}
export type Fountains = ReturnType<typeof createFountains>;
