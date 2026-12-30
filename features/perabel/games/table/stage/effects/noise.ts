/** Procedural noise for shaders. Everything that ends in `Tile` repeats after `period` cells, so its picture has no seam. */
export const noise = /* glsl */ `
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noiseTile(vec2 p, vec2 period) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  vec2 a = mod(i, period), b = mod(i + 1.0, period);
  return mix(mix(hash12(a), hash12(vec2(b.x, a.y)), u.x), mix(hash12(vec2(a.x, b.y)), hash12(b), u.x), u.y);
}
float fbmTile(vec2 uv, vec2 cells) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 5; i++) { sum += noiseTile(uv * cells + float(i) * 7.0 * cells, cells) * part; cells *= 2.0; part *= 0.5; }
  return sum;
}
/** Distance to the nearest and the second nearest point. */
vec2 cellsTile(vec2 p, vec2 period) {
  vec2 i = floor(p), f = fract(p), best = vec2(8.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), d = o + hash22(mod(i + o, period)) - f;
    float far = dot(d, d);
    if (far < best.x) best = vec2(far, best.x); else if (far < best.y) best.y = far;
  }
  return sqrt(best);
}
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(hash13(i), hash13(i + e.yxx), u.x), mix(hash13(i + e.xyx), hash13(i + e.yyx), u.x), u.y),
    mix(mix(hash13(i + e.xxy), hash13(i + e.yxy), u.x), mix(hash13(i + e.xyy), hash13(i + e.yyy), u.x), u.y), u.z);
}
float fbm3(vec3 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 5; i++) { sum += noise3(p) * part; p = p * 2.03 + 11.7; part *= 0.5; }
  return sum;
}
/** Even noise for each pixel, which hides that only a few samples are taken. */
float grainAt(vec2 pixel) { return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715)))); }
`;
export const screenVertex = "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
