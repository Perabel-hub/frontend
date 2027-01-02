import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** Splinters of metal, glass and crystal. `own.x` is what they are made of: 0 metal, 1 glass, 2 crystal, 3 a prism. `own.y` is how hot they still are. */
export const shardVertex = /* glsl */ `
attribute vec4 tone; attribute vec3 own; varying vec3 n, eye, place; varying vec4 vTone; varying vec3 vOwn;
void main() {
  vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0); place = world.xyz; vTone = tone; vOwn = own;
  n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); eye = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
export const shardFragment = /* glsl */ `
varying vec3 n, eye, place; varying vec4 vTone; varying vec3 vOwn; uniform vec3 lightAt, lightTone; uniform float lit; ${fxNoise}
/** A dark studio with a few long lamps, which is what makes metal look like metal. */
vec3 studio(vec3 d) { float lamp = smoothstep(0.55, 0.95, d.y) + 0.8 * smoothstep(0.08, 0.0, abs(d.x + d.y * 0.4 - 0.5)) + 0.5 * smoothstep(0.1, 0.0, abs(d.z - 0.45 + d.x * 0.3)); return vec3(0.1, 0.095, 0.1) + vec3(1.25, 1.2, 1.1) * lamp + vec3(0.16, 0.13, 0.12) * max(0.0, d.y); }
void main() {
  vec3 m = normalize(n); if (dot(m, eye) < 0.0) m = -m;
  float rim = pow(1.0 - max(0.0, dot(m, eye)), 3.0); vec3 back = reflect(-eye, m), toLight = lightAt - place; float far = length(toLight), near = lit / (1.0 + far * far * 0.25);
  vec3 energy = lightTone * (max(0.0, dot(m, toLight / far)) * 0.55 + pow(max(0.0, dot(back, toLight / far)), 12.0) * 2.0) * near, color; float a = 1.0;
  if (vOwn.x < 0.5) color = vTone.rgb * (studio(back) * 1.15 + 0.06) + energy * vTone.rgb + vTone.rgb * rim * 0.4;
  else {
    // What is seen through it is bent, so its inside is uneven, and light gathers at its edges.
    float through = fxNoise(place.xz * 5.0 + m.xz * 3.0), glint = pow(max(0.0, dot(back, normalize(vec3(-0.4, 0.85, 0.3)))), 40.0);
    vec3 tint = vOwn.x > 2.5 ? mix(vTone.rgb, fxSpectrum(dot(m, eye) * 1.4 + place.x * 0.12), 0.7) : vTone.rgb; float body = vOwn.x < 1.5 ? 0.14 : 0.3;
    color = tint * (0.35 + 0.65 * through) + studio(back) * (0.35 + rim) * mix(vec3(1.0), tint, 0.35) + energy * 0.8 + vec3(3.0) * glint; a = clamp(body + rim * 0.75 + glint + through * 0.16, 0.0, 1.0);
  }
  color += mix(vec3(1.0, 0.1, 0.01), vec3(3.2, 1.7, 0.6), vOwn.y) * vOwn.y * 1.7;
  gl_FragColor = vec4(color, a * vTone.a);${fxOut}
}`;

/** The light around a die: at its edges, as a band that glides over it, and as a crystal that grows around it. */
export const auraVertex = "varying vec3 n, eye, spot; void main() { vec4 world = modelMatrix * vec4(position, 1.0); spot = position; n = normalize(mat3(modelMatrix) * normal); eye = normalize(cameraPosition - world.xyz); gl_Position = projectionMatrix * viewMatrix * world; }";
export const auraFragment = /* glsl */ `
varying vec3 n, eye, spot; uniform vec3 tone; uniform float rim, sweep, fill, half_, time; ${fxNoise}
void main() {
  float turned = 1.0 - max(0.0, dot(normalize(n), eye)), edge = pow(turned, 2.4); vec3 q = abs(spot) / half_; float line = max(min(q.x, q.y), max(min(q.y, q.z), min(q.x, q.z)));
  float border = smoothstep(0.8, 1.0, line), band = exp(-fxSquare((spot.x + spot.y * 0.6 - spot.z * 0.8) / half_ - mix(-3.0, 3.0, sweep)) * 5.0) * step(0.001, sweep) * step(sweep, 0.999);
  float a = (edge * 0.4 + border * 0.7) * rim + band * 0.75 + fill * (0.13 + border * 0.9 + edge * 0.5 + 0.22 * fxNoise(spot.xy * 5.0 + spot.z * 4.0));
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(tone, vec3(1.8), clamp(band * 0.6 + border * 0.12, 0.0, 1.0)), a);${fxOut}
}`;
/** The eyes of a die, which light up one after the other. */
export const pipsFragment = /* glsl */ `
varying vec3 spot; uniform vec3 tone; uniform float power, upto, size; uniform vec3 pips[6]; uniform int count;
void main() {
  vec2 p = spot.xz / size; float a = 0.0, core = 0.0;
  for (int i = 0; i < 6; i++) { if (i >= count) break; float on = clamp(upto * float(count) - float(i), 0.0, 1.0), d = length(p - pips[i].xy) / pips[i].z; core += on * smoothstep(1.0, 0.7, d); a += on * (exp(-d * d * 1.1) * 0.5 + smoothstep(1.0, 0.7, d)); }
  a *= power; if (a < 0.003) discard;
  gl_FragColor = vec4(mix(tone * 1.15, vec3(2.4), clamp(core * max(power - 0.9, 0.0) * 0.5, 0.0, 1.0)), min(a, 1.6));${fxOut}
}`;
