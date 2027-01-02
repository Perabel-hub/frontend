import * as THREE from "three";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";

/** What moves and lights the whole sea at once. Every material under water reads it. */
export function createCurrent(time: { value: number }) {
  return {
    time,
    /** A front of pressure: where it began (x, z), how far it has come, and how strong it is */ surge: { value: new THREE.Vector4(0, -4, 0, 0) },
    /** Which way a move of the block pushes the water */ push: { value: 0 },
    /** Living light: how far from the board it has woken in order, how strong it is there, and the share of the corals that glow for a series */ bloom: { value: new THREE.Vector3(0, 0, 0) },
    /** How far the day above has gone: 0 is noon, 1 is the deep sea at night */ dim: { value: 0 },
    /** How much the plankton shines */ plankton: { value: 0 },
  };
}
export type Current = ReturnType<typeof createCurrent>;
export const flowHead = /* glsl */ `uniform vec4 surge; uniform float push;
  /** How strongly the front of pressure stands at a place */ float surgeAt(vec2 p) { float d = (length(p - surge.xy) - surge.z) / (5.0 + surge.z * 0.09); return surge.w * exp(-d * d) * step(0.001, surge.w); }`;

/** Lets blades sway in the water, more the higher they are, and bend away from a front of pressure. No two have the same green, and light shines through their tips. */
export function swaying(material: THREE.Material, strength: number, { time, surge, push }: Current) {
  return patched(material, `sway ${strength}`, {
    uniforms: { time, surge, push }, vertexHead: `uniform float time; ${flowHead} varying vec2 vBlade;`,
    move: /* glsl */ `{ vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float high = position.y, lean = high * high * ${strength.toFixed(4)}, far = surgeAt(root.xz);
      transformed.x += (sin(time * 0.9 + root.x * 0.3 - high * 0.5) + 0.4) * lean; transformed.z += cos(time * 0.7 + root.z * 0.4 - high * 0.6) * lean * 0.6;
      vec2 away = normalize(root.xz - surge.xy + 0.01) * far * 2.6 + vec2(push * smoothstep(60.0, 12.0, length(root.xz)), 0.0); float give = lean * 2.2 / (1.0 + lean * 0.28); vec3 to = vec3(away.x, 0.0, away.y) * give; to.y = -length(away) * give * 0.35;
      transformed += to * mat3(instanceMatrix) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz); vBlade = vec2(high, fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 43758.5453)); }`,
    head: "varying vec2 vBlade;",
    color: /* glsl */ `{ float own = vBlade.y, top = smoothstep(0.0, 9.0, vBlade.x); diffuseColor.rgb *= mix(vec3(0.55, 0.62, 0.60), vec3(1.25, 1.12, 0.86), top) * (0.66 + 0.6 * own); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.5, 0.95, 0.55), smoothstep(0.72, 1.0, own) * 0.6);
      float spot = sin(vBlade.x * 7.0 + own * 40.0) * sin(vBlade.x * 3.1 + own * 17.0); diffuseColor.rgb *= 0.9 + 0.16 * spot; }`,
    light: "totalEmissiveRadiance *= 0.5 + 1.1 * smoothstep(0.0, 9.0, vBlade.x) * (0.5 + vBlade.y);",
  });
}
/** Coral: a chalky skeleton under a thin skin of life, with a small cup for every polyp, pale where it grows and dark in its hollows. `tip` makes it the young end of a branch. */
export const living = (color: number, tip: boolean) => {
  const made = patched(new THREE.MeshStandardMaterial({ color, roughness: .82 }), `coral ${tip}`, {
    head: /* glsl */ `float cHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float cNoise(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(cHash(i), cHash(i + e.yxx), u.x), mix(cHash(i + e.xyx), cHash(i + e.yyx), u.x), u.y), mix(mix(cHash(i + e.xxy), cHash(i + e.yxy), u.x), mix(cHash(i + e.xyy), cHash(i + e.yyy), u.x), u.y), u.z); }
      float cupAt(vec3 p) { vec3 i = floor(p), f = fract(p); float near_ = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(float(x), float(y), float(z)); vec3 d = o + 0.25 + 0.5 * vec3(cHash(i + o), cHash(i + o + 7.0), cHash(i + o + 13.0)) - f; near_ = min(near_, dot(d, d)); } return sqrt(near_); }`,
    color: /* glsl */ `float cupFade = smoothstep(95.0, 30.0, length(cameraPosition - vPlace)), cup = cupFade > 0.0 ? cupAt(vPlace * 3.1) : 0.5; { float broad = cNoise(vPlace * 0.35), small = cNoise(vPlace * 1.4); vec3 skin = diffuseColor.rgb;
      skin = mix(skin, skin.brg * 0.5 + skin * 0.5, smoothstep(0.55, 0.8, broad) * 0.4) * (0.62 + 0.6 * small); skin = mix(skin, vec3(0.86, 0.80, 0.70), ${tip ? "0.5" : "0.12"});
      float rim = smoothstep(0.16, 0.26, cup) * smoothstep(0.44, 0.3, cup), hole = smoothstep(0.17, 0.05, cup); skin = mix(skin, skin * 1.35 + 0.06, rim * cupFade * 0.8); skin *= 1.0 - hole * cupFade * 0.55; diffuseColor.rgb = skin; }`,
  });
  made.userData.alive = 1;
  return made;
};
/** Old stone in whose cracks light wakes at night */
export const ruinOf = <M extends THREE.Material>(stone: M) => { stone.userData.alive = 2; return stone; };
