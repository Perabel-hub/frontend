import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";

/** Where the moon stands: over the saddle between two mountains, in the left part of the window. */
const MOON = new THREE.Vector3(-.285, .150, -.955).normalize();
export const TRAILS = 5;

/** What the whole night outside shares. */
export function createWinter(time: { value: number }) {
  return {
    time, moonWay: { value: MOON },
    /** How strongly the northern lights shine, and how far their colours are the seldom ones, from 0 to 1 */
    aurora: { value: 0 }, odd: { value: 0 },
    /** The wind: how far the snow was carried by now, and how strongly it blows, to the right when positive */
    carried: { value: 0 }, gust: { value: 0 },
    /** Snow that falls from the trees: how far from the house that has come, and how much of it is gone */
    shed: { value: new THREE.Vector2(0, 0) },
    /** How many of the lamps in the other houses are lit, and of the bulbs, from 0 to 1 */
    homes: { value: .34 }, bulbs: { value: .12 },
    /** Shooting stars: where they begin from the left and over the ground, how far they are, and how bright */
    trails: { value: Array.from({ length: TRAILS }, () => new THREE.Vector4(0, 0, 9, 0)) },
  };
}
export type Winter = ReturnType<typeof createWinter>;

/** Light of the moon, the sky and the windows of the house on whatever stands outside. Everything there has shaders of its own, because the lamps of the room must not reach it. */
export const winterLight = /* glsl */ `
  uniform float time, aurora, odd, carried, gust, homes, bulbs; uniform vec2 shed; uniform vec3 moonWay; ${noise}
  vec3 curtainTone(float high) { vec3 usual = mix(vec3(0.08, 0.95, 0.62), vec3(0.42, 0.20, 0.95), high), seldom = mix(vec3(1.0, 0.55, 0.22), vec3(0.95, 0.14, 0.50), high); return mix(usual, seldom, odd); }
  vec3 litOutside(vec3 tone, vec3 n, vec3 here) {
    float moon = max(0.0, dot(n, normalize(moonWay + vec3(0.0, 0.25, 0.0))) * 0.7 + 0.3), up = 0.5 + 0.5 * n.y; vec3 light = vec3(0.42, 0.53, 0.84) * moon * moon * 1.9 + vec3(0.030, 0.048, 0.125) * (0.25 + up);
    if (aurora > 0.002) light += curtainTone(smoothstep(0.35, 0.7, noise3(vec3(here.xz * 0.022, time * 0.11)))) * aurora * up * up * 0.34;
    // What falls out of the window lies warm on the snow before it.
    float warm = exp(-max(0.0, -here.z - 42.0) / 13.0) * smoothstep(34.0, 8.0, abs(here.x + 7.0)); light += vec3(1.0, 0.52, 0.22) * warm * (0.35 + 0.65 * max(0.0, n.z)) * 0.55;
    return tone * light;
  }
  vec3 throughAir(vec3 color, vec3 here) { float away = length(here - cameraPosition), veil = 1.0 - exp(-pow(away / 480.0, 2.0)); return mix(color, vec3(0.045, 0.070, 0.165) + curtainTone(0.2) * aurora * 0.07, veil * 0.7); }`;
export const shown = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";

/** The sky over the mountains: stars, a moon with a ring of mist, and northern lights that hang like curtains. */
export function createNight(parent: THREE.Object3D, winter: Winter, detailed: boolean) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({
    uniforms: winter, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `varying vec3 way; uniform vec4 trails[${TRAILS}]; ${winterLight}
      /** One curtain. Its foot is a line that winds over the sky; where it folds back on itself it is brighter, and rays stand up from it. */
      vec3 curtain(float a, float e, float own, float foot, float tall) {
        float t = time * 0.045 + own * 9.0, bend = (noise3(vec3(a * 2.6 + own * 5.0, t, own)) - 0.5) * 1.1 + (noise3(vec3(a * 8.0 - t, t * 1.7, own + 4.0)) - 0.5) * 0.3, line = foot + bend * 0.11;
        float high = (e - line) / tall; if (high < -0.12 || high > 1.6) return vec3(0.0);
        float along = a + bend * 0.42, rays = noise3(vec3(along * 46.0, t * 3.0, own + 8.0)) * 0.6 + noise3(vec3(along * 130.0, t * 5.0, own + 2.0)) * 0.4, folds = noise3(vec3(along * 9.0 + t * 1.6, t, own + 12.0));
        float body = smoothstep(-0.05, 0.05, high) * exp(-max(0.0, high) * mix(4.4, 1.7, rays)) * (1.0 - smoothstep(0.9, 1.6, high));
        return curtainTone(smoothstep(0.02, 0.75, high + (rays - 0.5) * 0.3)) * body * (0.25 + 1.25 * rays * rays) * smoothstep(0.22, 0.72, folds) * 2.0 + vec3(0.55, 1.0, 0.8) * (1.0 - odd) * exp(-pow(high * 14.0, 2.0)) * rays * smoothstep(0.35, 0.75, folds) * 0.45;
      }
      void main() {
        vec3 w = normalize(way); float e = asin(clamp(w.y, -1.0, 1.0)), a = atan(w.x, -w.z), up = max(0.0, w.y);
        vec3 color = mix(vec3(0.036, 0.060, 0.150), vec3(0.012, 0.024, 0.078), smoothstep(0.0, 0.3, up)); color = mix(color, vec3(0.006, 0.011, 0.045), smoothstep(0.2, 0.9, up));
        // Stars of several sizes that hardly twinkle in the frost
        for (int i = 0; i < 2; i++) { float fine = i == 0 ? 130.0 : 260.0; vec3 p = w * fine, cell = floor(p); float own = hash13(cell + float(i) * 17.0); if (own > (i == 0 ? 0.988 : 0.978)) { vec3 to = fract(p) - 0.5; float d = length(to - dot(to, w) * w); color += mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.87, 0.7), fract(own * 771.0)) * smoothstep(0.3, 0.0, d) * (i == 0 ? 1.5 : 0.55) * smoothstep(0.03, 0.2, up) * (0.8 + 0.2 * sin(time * 1.3 + own * 4000.0)) * (1.0 - 0.5 * aurora); } }
        // The moon: seas of darker stone, and mist that shines around it
        float near = acos(clamp(dot(w, moonWay), -1.0, 1.0)), disc = smoothstep(0.0275, 0.0262, near); vec3 flat_ = w - moonWay; float seas = smoothstep(0.42, 0.62, fbm3(flat_ * 62.0 + 3.0));
        float mist = 0.72 + 0.5 * fbm3(vec3(a * 7.0 + time * 0.01, e * 16.0, 2.0)); color += vec3(0.42, 0.54, 0.88) * (exp(-near * 17.0) * 0.16 + exp(-near * 5.0) * 0.05) * mist;
        color = mix(color, vec3(0.98, 0.97, 0.90) * (0.95 - 0.42 * seas), disc);
        // Thin clouds, lit from behind
        float veil = smoothstep(0.52, 0.8, fbm3(vec3(a * 3.2 + time * 0.004, e * 15.0, 7.0))) * smoothstep(0.5, 0.1, e); color = mix(color, vec3(0.13, 0.17, 0.33) + vec3(0.5, 0.58, 0.8) * exp(-near * 9.0) * 0.5, veil * 0.5);
        if (aurora > 0.002 && e > -0.05) {
          vec3 glow = curtain(a, e, 0.13, 0.095, 0.15) + curtain(a, e, 0.57, 0.14, 0.22) * 0.85; ${detailed ? "glow += curtain(a, e, 0.91, 0.24, 0.34) * 0.8 + curtain(a, e, 0.37, 0.05, 0.11) * 0.55;" : ""}
          // The air between the curtains shines along with them.
          glow += curtainTone(0.35) * smoothstep(0.5, 0.0, abs(e - 0.15)) * 0.1 * (0.6 + 0.8 * noise3(vec3(a * 3.0, e * 5.0, time * 0.08))); color += glow * aurora * 1.6 * (1.0 - disc * 0.8);
        }
        for (int i = 0; i < ${TRAILS}; i++) { vec4 one = trails[i]; if (one.w <= 0.0 || one.z > 1.0) continue;
          vec2 down = normalize(vec2(0.86, -0.34)), to = vec2(a, e) - one.xy - down * one.z * 0.34; float back = -dot(to, down), off = abs(to.x * down.y - to.y * down.x), long_ = 0.13 * smoothstep(0.0, 0.25, one.z);
          float tail = smoothstep(long_, 0.0, back) * step(0.0, back) * exp(-pow(off / (0.0011 * (1.3 - back / 0.13)), 2.0)), head = exp(-dot(to, to) / 0.0000075); color += (vec3(0.72, 0.88, 1.0) * tail * tail * 1.7 + vec3(1.0, 0.97, 0.9) * head * 2.6) * one.w * smoothstep(0.0, 0.08, one.z) * smoothstep(1.0, 0.62, one.z); }
        color += (grainAt(gl_FragCoord.xy) - 0.5) * 0.005;
        gl_FragColor = vec4(color, 1.0);
        ${shown}
      }` }));
  dome.renderOrder = -6; dome.frustumCulled = false; dome.userData.moves = true; dome.userData.mirrored = 0; parent.add(dome);
  return dome;
}
