/** Noise for the shaders of the shows: simplex noise, layers of it, and a flow without sources that is made from it. */
export const FX_NOISE = /* glsl */ `
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float corner(vec2 cell, vec2 off) { float near = max(0.0, 0.5 - dot(off, off)), a = hash1(cell) * 6.2831853; near *= near; return near * near * dot(vec2(cos(a), sin(a)), off); }
/** From about -1 to 1. */
float simplex(vec2 p) {
  vec2 cell = floor(p + (p.x + p.y) * 0.3660254), off = p - cell + (cell.x + cell.y) * 0.2113249, next = off.x > off.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  return 99.0 * (corner(cell, off) + corner(cell + next, off - next + 0.2113249) + corner(cell + 1.0, off - 0.5773503));
}
float fbm(vec2 p) { return simplex(p) * 0.5 + simplex(p * 2.03 + 17.1) * 0.27 + simplex(p * 4.1 + 5.3) * 0.15; }
/** From 0 to 1. */
float mist(vec2 p) { return clamp(0.5 + 0.62 * fbm(p), 0.0, 1.0); }
/** Goes around the hills of the noise, so that nothing gathers and nothing thins out. */
vec2 flowing(vec2 p) { float e = 0.07, n = simplex(p); return vec2(simplex(p + vec2(0.0, e)) - n, n - simplex(p + vec2(e, 0.0))) / e; }
mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
float sq(float x) { return x * x; }
/** A soft line at the value 0. */
float line(float d, float wide) { return 1.0 - smoothstep(wide * 0.5, wide, abs(d)); }
float bell(float d, float wide) { return exp(-d * d / (wide * wide)); }
`;
/** Three layers of it in space, for the card that moves what flies. */
export const FX_CURL = /* glsl */ `
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float hill(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y), mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z); }
vec3 hills(vec3 p) { return vec3(hill(p), hill(p + 31.7), hill(p + 67.3)); }
vec3 curl(vec3 p) {
  float e = 0.18; vec3 n = hills(p), x = (hills(p + vec3(e, 0.0, 0.0)) - n) / e, y = (hills(p + vec3(0.0, e, 0.0)) - n) / e, z = (hills(p + vec3(0.0, 0.0, e)) - n) / e;
  return vec3(y.z - z.y, z.x - x.z, x.y - y.x);
}
`;
export const FINISH = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
