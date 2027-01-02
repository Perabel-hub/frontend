import { fxNoise } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** How many waves can run over the picture at once. */
export const WAVES = 4;
/**
 * Bends the finished picture: waves push it aside where their front is, a heavy place draws it in like a lens, and hot air makes it shimmer.
 * Places are given from 0 to 1, lengths as a part of the height of the picture. `part` is how far the colours part.
 */
export const distortion = /* glsl */ `
uniform vec4 fxWaves[${WAVES}]; uniform vec4 fxPull, fxHaze; uniform float fxTime, fxSplit;
${fxNoise}
vec2 bendAt(vec2 at, out float part) {
  vec2 size = vec2(textureSize(picture, 0)), wide = vec2(size.x / size.y, 1.0), to = at;
  part = fxSplit;
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = fxWaves[i];
    if (w.w <= 0.0) continue;
    vec2 off = (at - w.xy) * wide; float far = length(off), thick = 0.018 + w.z * 0.16;
    float rough = 0.75 + 0.5 * fxNoise(normalize(off + 1e-5) * 5.0 + w.z * 9.0), front = (far - w.z) / thick, push = exp(-front * front) * front * w.w * rough;
    to -= off / max(far, 1e-3) / wide * push;
    part += abs(push) * 14.0;
  }
  if (fxPull.w != 0.0) {
    vec2 off = (at - fxPull.xy) * wide; float u = clamp(1.0 - length(off) / fxPull.z, 0.0, 1.0);
    u *= u; float turn = fxPull.w * u * 1.6;
    vec2 bent = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * off * (1.0 + fxPull.w * u);
    to += (bent - off) / wide;
  }
  if (fxHaze.w > 0.0) {
    vec2 off = (at - fxHaze.xy) * wide; float u = smoothstep(fxHaze.z, 0.0, length(off));
    to += (vec2(fxNoise(at * vec2(70.0, 34.0) + vec2(0.0, -fxTime * 5.0)), fxNoise(at * vec2(50.0, 40.0) + vec2(9.0, -fxTime * 6.0))) - 0.5) * fxHaze.w * u / wide;
  }
  return clamp(to, 0.001, 0.999);
}`;
