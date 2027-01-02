import { fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** Small things that face the player. Fast ones are drawn out along their way. */
export const particleVertex = /* glsl */ `
attribute vec4 place, way, tone, form; varying vec2 cell, at; varying vec4 vTone; varying float vSoft;
void main() {
  at = position.xy; vTone = tone; vSoft = form.w;
  float look = floor(form.y + 0.5); cell = (vec2(mod(look, 4.0), floor(look / 4.0)) + (position.xy * 0.5 + 0.5)) / 4.0;
  vec4 seen = modelViewMatrix * vec4(place.xyz, 1.0); vec2 fast = (modelViewMatrix * vec4(way.xyz, 0.0)).xy; float speed = length(fast);
  vec2 q = position.xy * place.w, up = vec2(sin(form.x), cos(form.x)); q.x *= form.z;
  if (way.w > 0.0 && speed > 0.02) { up = fast / speed; float long_ = 1.0 + min(way.w * speed / place.w, 14.0); q.y *= long_; q.x /= sqrt(1.0 + (long_ - 1.0) * 0.12); }
  seen.xy += vec2(up.y, -up.x) * q.x + up * q.y;
  gl_Position = projectionMatrix * seen;
}`;
export const particleFragment = /* glsl */ `
varying vec2 cell, at; varying vec4 vTone; varying float vSoft; uniform sampler2D atlas;
void main() {
  // Whatever is out of focus is read from a blurred copy.
  float a = textureLod(atlas, cell, vSoft * 3.0).r;
  #ifdef SOLID
  vec3 tint = vTone.rgb * (0.72 + 0.4 * at.y * a); a *= vTone.a;
  #else
  vec3 tint = mix(vTone.rgb, vec3(max(vTone.r, max(vTone.g, vTone.b)) * 1.5), smoothstep(0.72, 1.0, a) * 0.75); a *= vTone.a;
  #endif
  if (a < 0.004) discard;
  gl_FragColor = vec4(tint, a);${fxOut}
}`;
