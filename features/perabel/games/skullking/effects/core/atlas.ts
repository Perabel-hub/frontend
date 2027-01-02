import * as THREE from "three";
import { FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";

/** Pictures that run through sixteen frames, and single ones. Every cell tells how much is covered, how hot it is, and which way its surface leans. */
export const films = ["smoke", "fire", "blast", "soul"] as const;
export const stills = ["ember", "streak", "glint", "drop", "bubble", "pearl", "feather", "paper", "fibre", "foam", "ripple", "dust", "flake", "wood", "mote", "ink"] as const;
export type Look = (typeof films)[number] | (typeof stills)[number];
const ACROSS = 8, DOWN = 10;
/** The first cell of a picture. Those up to `FILMS` have frames. */
export const FILMS = films.length * 16;
export const cellOf = (look: Look) => { const film = films.indexOf(look as (typeof films)[number]); return film >= 0 ? film * 16 : FILMS + stills.indexOf(look as (typeof stills)[number]); };
export const GRID = `vec2(${ACROSS}.0, ${DOWN}.0)`;

const PAINT = /* glsl */ `
varying vec2 at; ${FX_NOISE}
float puff(vec2 p, float t, float seed) {
  vec2 bent = p + flowing(p * 1.1 + seed + t * 0.5) * 0.10; float r = length(bent);
  float d = 0.98 - r * mix(1.45, 1.05, t) + (mist(bent * 1.9 + vec2(seed, t * 0.9)) - 0.5) * 1.25 + (mist(bent * 5.0 - vec2(t, seed)) - 0.5) * 0.45 - t * 0.28;
  return d;
}
vec4 smokeAt(vec2 p, float t) {
  float d = puff(p, t, 3.0), e = 0.06, far = 1.0 - smoothstep(0.72, 0.98, length(p));
  vec2 n = vec2(puff(p - vec2(e, 0.0), t, 3.0) - puff(p + vec2(e, 0.0), t, 3.0), puff(p - vec2(0.0, e), t, 3.0) - puff(p + vec2(0.0, e), t, 3.0)) / e * 0.3;
  return vec4(smoothstep(0.0, 0.75, d) * far * mix(0.95, 0.6, t), clamp(d, 0.0, 1.0), n);
}
vec4 fireAt(vec2 p, float t) {
  vec2 q = p; q.x += (simplex(vec2(p.y * 1.3 - t * 3.0, 4.0)) * 0.24 + simplex(vec2(p.y * 3.1 - t * 5.0, 9.0)) * 0.1) * smoothstep(-1.0, 0.6, p.y);
  float up = (q.y + 0.92) / 1.8, wide = 0.56 * sqrt(clamp(up * 3.4, 0.0, 1.0)) * (1.0 - smoothstep(0.1, 1.0, up)) + 0.02;
  float d = 1.0 - abs(q.x) / wide + (mist(vec2(q.x * 2.6, q.y * 1.7 - t * 4.0)) - 0.5) * 1.5 - t * t * 0.7;
  float a = smoothstep(0.0, 0.6, d) * step(0.0, up) * (1.0 - smoothstep(0.82, 0.98, length(p)));
  return vec4(a, clamp(d * (1.15 - up) * 1.3 - t * 0.35, 0.0, 1.0), 0.0, 0.0);
}
vec4 blastAt(vec2 p, float t) {
  float r = length(p), a = atan(p.y, p.x), grown = 0.35 + 0.6 * sqrt(t);
  float d = grown - r + (mist(p * 2.1 + vec2(t * 1.2, 8.0)) - 0.5) * 0.62 + (mist(p * 5.4 - t) - 0.5) * 0.25, hole = smoothstep(0.25, 0.95, t) * (0.25 + 1.0 * mist(p * 2.6 + vec2(5.0, t * 2.0)));
  float e = clamp(d * 1.9 - hole, 0.0, 1.0);
  return vec4(smoothstep(0.02, 0.4, e) * (1.0 - smoothstep(0.86, 0.99, r)), clamp(e * (1.5 - t * 1.5), 0.0, 1.0), cos(a) * r, sin(a) * r);
}
/** A flame that is a spirit: a slow head with a tail that curls. */
vec4 soulAt(vec2 p, float t) {
  float w = t * 6.2831853; vec2 q = p; q.x += sin(p.y * 2.6 + w) * 0.2 * smoothstep(-0.55, 0.9, p.y) + sin(p.y * 5.5 - w) * 0.07 * smoothstep(-0.4, 0.9, p.y);
  float up = (q.y + 0.9) / 1.75, wide = 0.42 * sqrt(clamp(up * 4.0, 0.0, 1.0)) * pow(clamp(1.0 - up, 0.0, 1.0), 0.75) + 0.01;
  float d = 1.0 - abs(q.x) / wide + (mist(q * vec2(3.0, 1.6) + vec2(sin(w), cos(w)) * 0.4) - 0.5) * 0.8;
  float hole = bell(length((p - vec2(0.0, -0.42)) * vec2(1.0, 0.8)), 0.17);
  return vec4(smoothstep(0.0, 0.8, d) * step(0.0, up) * (1.0 - smoothstep(0.85, 0.98, length(p))), clamp(d * 0.9 - hole * 0.75, 0.0, 1.0), 0.0, 0.0);
}
vec4 ball(vec2 p, float size) { float r = length(p) / size; return vec4(1.0 - smoothstep(0.93, 1.0, r), sqrt(max(0.0, 1.0 - r * r)), p / size); }
vec4 stillAt(int kind, vec2 p) {
  float r = length(p), a = atan(p.y, p.x);
  if (kind == 0) return vec4(exp(-r * r * 6.0) * (1.0 - smoothstep(0.8, 1.0, r)), exp(-r * r * 26.0), 0.0, 0.0);
  if (kind == 1) { float w = smoothstep(1.0, 0.1, abs(p.y)); return vec4(smoothstep(0.34, 0.0, abs(p.x) / (0.25 + 0.75 * w)) * w, smoothstep(0.12, 0.0, abs(p.x)) * w * w, 0.0, 0.0); }
  if (kind == 2) { vec2 q = abs(p); float s = 0.03 / (q.x * q.y * 11.0 + 0.02 + r * 0.24) * smoothstep(1.0, 0.25, r); return vec4(clamp(s + exp(-r * r * 40.0), 0.0, 1.0), exp(-r * r * 60.0), 0.0, 0.0); }
  if (kind == 3) { vec2 q = p; q.x *= 1.0 + 0.35 * smoothstep(-0.2, 0.9, p.y); vec4 b = ball(q, 0.86); return vec4(b.x * (0.28 + 0.72 * smoothstep(0.35, 1.0, length(q) / 0.86)), b.y, b.zw); }
  if (kind == 4) { vec4 b = ball(p, 0.9); return vec4(b.x * (0.07 + 0.75 * smoothstep(0.62, 0.98, r / 0.9)), b.y, b.zw); }
  if (kind == 5) return ball(p, 0.9);
  if (kind == 6) {
    // A rib that is bent, and barbs that part near the end.
    float rib = p.x - 0.16 * sin(p.y * 1.7 + 0.4), up = (p.y + 0.92) / 1.84, side = abs(rib), wide = 0.4 * pow(clamp(up * 2.2, 0.0, 1.0), 0.6) * pow(clamp(1.0 - up, 0.0, 1.0), 0.42) * (0.93 + 0.07 * sin(p.y * 31.0));
    float gap = smoothstep(0.3, 0.5, simplex(vec2(p.y * 2.3 - side * 1.6, sign(rib) * 3.0))) * smoothstep(0.05, 0.3, side), barb = 0.5 + 0.5 * sin((p.y - side * 0.9) * 62.0);
    return vec4(max((1.0 - smoothstep(wide * 0.86, wide, side)) * (1.0 - gap) * (0.84 + 0.16 * barb), line(rib, 0.035) * step(-0.97, p.y) * step(p.y, 0.8)), 0.55 + 0.25 * barb - line(rib, 0.05) * 0.3, rib * 1.8, 0.0);
  }
  if (kind == 7) { float ragged = max(abs(p.x) * 1.15, abs(p.y + p.x * 0.22)) + simplex(p * 3.0) * 0.12; return vec4(1.0 - smoothstep(0.68, 0.72, ragged), 0.75 + 0.2 * simplex(p * 7.0) - 0.3 * smoothstep(0.5, 0.7, ragged), simplex(p * 1.3) * 0.5, 0.0); }
  if (kind == 8) { float d = p.x - sin(p.y * 2.7) * 0.28; return vec4(line(d, 0.11) * step(abs(p.y), 0.9), 0.6 + 0.4 * sin(p.y * 40.0 + d * 30.0), d * 6.0, 0.0); }
  if (kind == 9) {
    // Many small bubbles side by side.
    float most = 0.0, lit = 0.0;
    for (int i = 0; i < 13; i++) { vec2 o = hash2(vec2(float(i), 7.0)) * 1.3 - 0.65; float s = 0.14 + 0.2 * hash1(vec2(float(i), 2.0)), d = length(p - o) / s; most = max(most, (1.0 - smoothstep(0.9, 1.0, d)) * (0.45 + 0.55 * smoothstep(0.5, 0.95, d))); lit = max(lit, bell(length(p - o - vec2(-0.3, 0.35) * s), s * 0.25)); }
    return vec4(max(most, lit), 0.6 + 0.4 * lit, 0.0, 0.0);
  }
  if (kind == 10) { float d = r - 0.8 - simplex(vec2(a * 1.2, 3.0)) * 0.02; return vec4(max(bell(d, 0.07), bell(d + 0.24, 0.05) * 0.4), 0.5, cos(a) * sign(d), sin(a) * sign(d)); }
  if (kind == 11) { float d = 1.0 - r * 1.3 + simplex(p * 1.7 + 2.0) * 0.4; return vec4(smoothstep(0.0, 1.0, d) * (1.0 - smoothstep(0.8, 1.0, r)), 0.5, 0.0, 0.0); }
  if (kind == 12) { vec2 q = turned(0.5) * p; float d = max(abs(q.x) * 1.3 + q.y * 0.25, abs(q.y) + q.x * 0.3); return vec4(1.0 - smoothstep(0.7, 0.74, d), 0.5 + 0.5 * step(q.x * 0.6, q.y), vec2(0.4, 0.6) * (step(q.x * 0.6, q.y) * 2.0 - 1.0)); }
  if (kind == 13) { float d = abs(p.x + simplex(vec2(p.y * 2.2, 1.0)) * 0.09) / (0.22 * (1.0 - abs(p.y) * 0.75)); return vec4((1.0 - smoothstep(0.85, 1.0, d)) * step(abs(p.y), 0.96), 0.55 + 0.35 * simplex(vec2(p.x * 16.0, p.y * 1.6)), p.x * 3.0, 0.0); }
  if (kind == 14) return vec4(exp(-r * r * 3.2) * (1.0 - smoothstep(0.75, 1.0, r)), exp(-r * r * 15.0), 0.0, 0.0);
  float d = 0.95 - r * 1.5 + fbm(p * 1.5 + 9.0) * 0.9 - 0.25 * smoothstep(0.0, 1.0, r); return vec4(smoothstep(0.0, 0.3, d) * (1.0 - smoothstep(0.85, 1.0, r)), clamp(d, 0.0, 1.0), 0.0, 0.0);
}
void main() {
  vec2 cell = at * ${GRID}, p = (fract(cell) - 0.5) * 2.12; cell = floor(cell); int n = int(cell.x + cell.y * ${ACROSS}.0 + 0.5), film = n / 16; float t = float(n - film * 16) / 15.0;
  vec4 c = film == 0 ? smokeAt(p, t) : film == 1 ? fireAt(p, t) : film == 2 ? blastAt(p, t) : film == 3 ? soulAt(p, float(n - 48) / 16.0) : stillAt(n - ${FILMS}, p);
  // Nothing reaches the edge of its cell, or a neighbour would be seen there.
  c.x *= 1.0 - smoothstep(0.97, 1.03, max(abs(p.x), abs(p.y)));
  gl_FragColor = vec4(c.xy, c.zw * 0.5 + 0.5);
}`;

/** Paints all of them once on the graphics card. */
export function paintAtlas(renderer: THREE.WebGLRenderer, small: boolean) {
  const size = small ? 96 : 192, target = new THREE.WebGLRenderTarget(ACROSS * size, DOWN * size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 1 });
  const material = new THREE.ShaderMaterial({ vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: PAINT, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), before = renderer.getRenderTarget();
  sheet.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(sheet, new THREE.Camera());
  renderer.setRenderTarget(before);
  sheet.geometry.dispose();
  material.dispose();
  return target;
}
