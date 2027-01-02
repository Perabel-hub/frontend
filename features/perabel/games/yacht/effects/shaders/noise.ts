/** Noise for the shaders of the shows. */
export const fxNoise = /* glsl */ `
// pow() is not defined for numbers below nought
float fxSquare(float x) { return x * x; }
float fxHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fxNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), u.x), mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + 1.0), u.x), u.y);
}
float fxFbm(vec2 p) { return fxNoise(p) * 0.55 + fxNoise(p * 2.1 + 7.0) * 0.28 + fxNoise(p * 4.3 + 3.0) * 0.17; }
vec3 fxSpectrum(float t) { return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
`;
/** The end of every shader of a show. Without a last pass the film curve is applied here. */
export const fxOut = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;
