/** Noise in space and the curl of it, shared by the skies, the clouds, the particles and the materials of the large pictures. */
export const noise3 = /* glsl */ `
float cxHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 cxHash3(float n) { vec3 p = fract(vec3(n) * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.xxy + p.yzz) * p.zyx); }
float cxNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cxHash(i), cxHash(i + vec3(1, 0, 0)), f.x), mix(cxHash(i + vec3(0, 1, 0)), cxHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(cxHash(i + vec3(0, 0, 1)), cxHash(i + vec3(1, 0, 1)), f.x), mix(cxHash(i + vec3(0, 1, 1)), cxHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float cxFbm(vec3 p) { float s = 0.0, m = 0.5; for (int i = 0; i < 5; i++) { s += cxNoise(p) * m; p = p * 2.03 + vec3(7.3, 1.7, 3.1); m *= 0.5; } return s; }
float cxRidged(vec3 p) { float s = 0.0, m = 0.5; for (int i = 0; i < 5; i++) { s += (1.0 - abs(cxNoise(p) * 2.0 - 1.0)) * m; p = p * 2.07 + vec3(3.1, 5.3, 1.9); m *= 0.5; } return s; }
/** A flow that neither gathers nor spreads, made of turning waves. It costs little enough for every particle. */
vec3 cxCurl(vec3 p) {
  vec3 a = vec3(cos(p.y * 1.3 + p.z * 0.7), cos(p.z * 1.1 + p.x * 0.9), cos(p.x * 1.2 + p.y * 0.8)), q = p * 2.1 + a * 1.3;
  return a + 0.5 * vec3(sin(q.z + 1.7) - cos(q.y), sin(q.x + 4.1) - cos(q.z), sin(q.y + 2.9) - cos(q.x));
}
float cxSquare(float x) { return x * x; }
mat2 cxTurn(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
`;
