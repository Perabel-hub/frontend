import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/**
 * Letters of solid metal. Red is the distance to the edge inside a letter, green outside of it, and blue the order of the letters.
 * `way` is the finish: 0 gold, 1 glowing iron, 2 two metals in one, 3 electric, 4 a hologram.
 */
export const titleVertex = "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
export const titleFragment = /* glsl */ `
varying vec2 at; uniform sampler2D map; uniform vec2 pixel; uniform vec3 low, mid, high, aura; uniform float time, shown, shine, gone, glow, deep, heat; uniform int way; ${fxNoise}
float inside(vec2 p) { return texture2D(map, p).r; }
vec3 metal(float up) { vec3 c = mix(low, mid, smoothstep(-0.9, 0.05, up)); return mix(c, high, smoothstep(0.25, 0.95, up)); }
void main() {
  vec4 here = texture2D(map, at); float order = here.b, come = smoothstep(order * 0.86, order * 0.86 + 0.14, shown);
  float cover = smoothstep(0.0, 0.05, here.r) * come;
  // The side of the letters, seen below them
  float side = 0.0; for (int i = 1; i <= 9; i++) { float k = float(i) / 9.0; if (inside(at + vec2(0.0, pixel.y * deep * k)) > 0.02) side = max(side, 1.0 - k * 0.75); }
  side *= come * (1.0 - cover);
  float d = here.r; vec2 e = pixel * 1.5; vec2 lean = vec2(inside(at - vec2(e.x, 0.0)) - inside(at + vec2(e.x, 0.0)), inside(at - vec2(0.0, e.y)) - inside(at + vec2(0.0, e.y)));
  float bevel = 1.0 - smoothstep(0.34, 0.46, d); vec3 n = normalize(vec3(lean * 8.5 * bevel, 1.0));
  float brushed = fxNoise(vec2(at.x * 18.0, at.y * 260.0)) - 0.5, flow = at.x * 2.4 + at.y * 1.1 - time * 0.22;
  float up = n.y * 1.15 + (1.0 - bevel) * (0.18 + 0.42 * sin((at.y * 1.4 + 0.1) * 5.0) + 0.3 * sin(flow * 6.0)) + brushed * 0.28;
  vec3 color = metal(up);
  if (way == 2) { float mixed = smoothstep(0.2, 0.8, at.x + (fxFbm(at * vec2(5.0, 2.0) + time * 0.3) - 0.5) * 0.5); color = mix(color * vec3(0.42, 0.74, 1.5), color * vec3(1.5, 0.55, 0.98), mixed); }
  if (way == 4) { float hue = at.x * 1.5 + up * 0.35 + time * 0.35; color = mix(color, color * fxSpectrum(hue) * 1.7, 0.62); }
  if (way == 1) { float fire = fxFbm(at * vec2(16.0, 5.0) + vec2(0.0, -time * 1.4)); color += vec3(1.9, 0.42, 0.05) * pow(fire, 2.0) * heat * (0.35 + bevel); }
  if (way == 3) { float live = step(0.82, fxNoise(vec2(at.x * 46.0, floor(time * 26.0)))); color += vec3(0.4, 1.3, 1.9) * live * (1.0 - smoothstep(0.0, 0.5, shown - order * 0.86 - 0.2)) + vec3(0.05, 0.3, 0.45) * bevel; }
  color += high * pow(max(0.0, dot(n, normalize(vec3(-0.35, 0.62, 0.7)))), 26.0) * 0.9;
  float ray = at.x + at.y * 0.16 * (pixel.x / pixel.y) * 3.0 - mix(-0.25, 1.3, shine); color += (high + 0.6) * (exp(-pow(ray * 34.0, 2.0)) * 1.7 + exp(-pow(ray * 9.0, 2.0)) * 0.35);
  // A letter that has just come is still white with heat.
  color += (aura + 0.8) * pow(1.0 - clamp((shown - order * 0.86) / 0.3, 0.0, 1.0), 2.0) * 1.6;
  vec3 wall = mix(low * 0.35, mid * 0.5, side * side) * side;
  float alpha = max(cover, smoothstep(0.0, 0.2, side)); color = mix(wall, color, cover);
  // Away it goes as grains of light, from the edges inwards
  float grain = fxNoise(at / pixel * 0.085) * 0.75 + order * 0.25, left = smoothstep(gone * 1.12 - 0.1, gone * 1.12, grain + 0.001); color += (aura * 2.0 + 1.0) * (1.0 - smoothstep(0.0, 0.16, grain - gone * 1.12 + 0.05)) * step(0.001, gone); alpha *= left;
  float shadow = exp(-texture2D(map, at + pixel * vec2(-3.0, 9.0)).g * 7.0) * 0.55 * come * (1.0 - gone), halo = exp(-here.g * 5.5) * glow * come * (1.0 - gone);
  float total = max(alpha, shadow * (1.0 - alpha));
  if (total + halo < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.0), color, step(0.001, alpha)), 1.0);${fxOut}
  vec3 light = aura * halo; gl_FragColor = vec4(gl_FragColor.rgb * alpha + light * (1.0 - alpha), total);
}`;
