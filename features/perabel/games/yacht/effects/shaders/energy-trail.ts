import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** Ribbons, flashes of lightning, thin lines and the tails of comets. `way.x` runs across from -1 to 1 and `way.y` along, 1 being the head. */
export const trailVertex = /* glsl */ `
attribute vec4 way, tone; varying vec4 vWay, vTone;
void main() { vWay = way; vTone = tone; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const trailFragment = /* glsl */ `
varying vec4 vWay, vTone; uniform float time; ${fxNoise}
void main() {
  float side = abs(vWay.x), along = vWay.y, style = vWay.z, seed = vWay.w, a; vec3 tint = vTone.rgb;
  if (style < 0.5) {
    // A ribbon of silk: folds run along it, and its edges are brighter than its middle.
    float fold = fxFbm(vec2(along * 5.0 - time * 1.6 + seed * 17.0, vWay.x * 1.4 + seed * 9.0)), edge = exp(-pow((side - 0.72) * 5.0, 2.0));
    a = smoothstep(1.0, 0.78, side) * (0.14 + 0.72 * fold * fold + 0.5 * edge) * smoothstep(0.0, 0.5, along);
    tint *= 0.75 + 0.8 * fold; tint += vec3(1.0) * edge * along * 0.3;
  } else if (style < 1.5) {
    float core = smoothstep(0.24, 0.06, side), glow = exp(-side * side * 7.0) * (1.0 - side);
    a = core + glow * 0.55; tint = mix(tint, vec3(2.6, 2.9, 3.0), core);
  } else if (style < 2.5) {
    a = exp(-side * side * 16.0) + 0.3 * exp(-side * 4.0) * (1.0 - side); tint = mix(tint, vec3(2.0), exp(-side * side * 50.0) * 0.6);
  } else {
    float rough = fxNoise(vec2(along * 13.0 - time * 7.0, vWay.x * 2.0 + seed * 31.0)), body = exp(-side * side * mix(3.2, 9.0, along));
    a = body * along * along * (0.55 + 0.75 * rough) * (1.0 - side * side); tint = mix(tint * (0.7 + 0.5 * rough), vec3(2.6), exp(-side * side * 30.0) * pow(along, 5.0));
  }
  a *= vTone.a;
  if (a < 0.003) discard;
  gl_FragColor = vec4(tint, a);${fxOut}
}`;
