import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** Flat pictures of light that lie on the table or face the player. Each is a formula on a square from -1 to 1. */
export const sheetLooks = [
  "glow", "ring", "polygon", "rays", "sun", "core", "orbit", "star", "embers", "spill", "beam", "frame", "fan", "aurora", "flare", "cross", "bloom", "gauge", "lock", "shade", "room",
] as const;
export type SheetLook = (typeof sheetLooks)[number];

export const sheetVertex = /* glsl */ `
attribute vec4 place, turn, tone, more; attribute vec3 kind; varying vec2 at; varying vec4 vTone, vMore; flat varying int look; varying float ratio;
void main() {
  at = position.xy; vTone = tone; vMore = more; look = int(kind.x + 0.5); ratio = place.w / kind.y;
  vec3 p = vec3(position.x * place.w, position.y * kind.y, 0.0);
  p += 2.0 * cross(turn.xyz, cross(turn.xyz, p) + turn.w * p);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p + place.xyz, 1.0);
}`;
/** `more` means something else for each look; `createSheets` names the four numbers. */
export const sheetFragment = /* glsl */ `
varying vec2 at; varying vec4 vTone, vMore; flat varying int look; varying float ratio; uniform float time; ${fxNoise}
const float PI = 3.14159265;
float polygon(vec2 p, float n) { float s = 2.0 * PI / n, t = mod(atan(p.x, p.y) + s * 0.5, s) - s * 0.5; return length(p) * cos(t) / cos(PI / n); }
float lineTo(vec2 p, vec2 a, vec2 b, float upto) { vec2 w = b - a, q = p - a; float h = clamp(dot(q, w) / dot(w, w), 0.0, upto); return length(q - w * h); }
void main() {
  float r = length(at), way = atan(at.y, at.x), a = 0.0; vec3 tint = vTone.rgb; vec4 m = vMore;
  if (look == 0) { float fall = max(0.0, 1.0 - r); a = fall * fall * 0.5 + exp(-r * r * 9.0) * 0.7 + exp(-r * r * 90.0) * 1.2; a *= smoothstep(1.0, 0.7, r); tint = mix(tint, vec3(2.2), exp(-r * r * 40.0)); }
  else if (look == 1) {
    // The front of a wave: a sharp edge outside, dust and light dragged along inside
    float rough = fxFbm(vec2(way * 3.0 + m.z * 20.0, r * 4.0 - time)) , front = m.x + (rough - 0.5) * 0.05, off = r - front;
    a = exp(-fxSquare(max(off, 0.0) / (m.y * 0.22))) * exp(min(off, 0.0) / (m.y * 0.4)) * (0.45 + 0.9 * rough) * smoothstep(1.0, 0.94, r);
    a += 0.16 * exp(-fxSquare((r - front * 0.82) / (m.y * 0.4))) * rough; tint = mix(tint, vec3(2.4), exp(-fxSquare(off / (m.y * 0.08))) * 0.5);
  } else if (look == 2) {
    float d = polygon(at, m.x) - 0.78, turn = fract(way / (2.0 * PI) + 0.25), drawn = smoothstep(m.y, m.y - 0.02, turn), edge = exp(-abs(d) * 42.0) + 0.35 * exp(-abs(d) * 9.0);
    float inside = smoothstep(0.02, -0.02, d); a = edge * drawn * smoothstep(1.0, 0.9, r) + inside * m.z * (0.25 + 0.5 * smoothstep(-0.5, 0.0, d) + 0.35 * fxNoise(at * 6.0 + time * 2.0));
    a += drawn * exp(-fxSquare((turn - m.y) * 40.0)) * exp(-abs(d) * 20.0) * step(m.y, 0.99) * 2.0;
    tint = mix(tint, vec3(2.0), exp(-abs(d) * 90.0) * 0.6);
  } else if (look == 3) {
    float spokes = 0.0; for (int i = 0; i < 3; i++) { float n = float(i); spokes += pow(fxNoise(vec2(way / PI * m.x * (1.0 + n * 0.7) + m.y * (n - 0.8) + 40.0, m.z * 9.0 + n * 5.0)), 5.0 + n); }
    float seam = smoothstep(PI, PI - 0.25, abs(way)); a = spokes * seam * smoothstep(1.0, 0.15, r) * smoothstep(m.w, m.w + 0.12, r) * 1.5; tint *= 0.8 + 0.6 * exp(-r * 4.0);
  } else if (look == 4) {
    // A small sun: boiling inside, with a hot rim and a corona
    vec2 q = at / max(m.x, 0.02); float d = length(q), boil = fxFbm(q * 2.4 + vec2(time * 0.9, -time * 0.6)) , deep = sqrt(max(0.0, 1.0 - d * d));
    float body = smoothstep(1.03, 0.97, d), flame = fxFbm(vec2(way * 2.2, d * 1.6 - time * 2.6)); a = body + (1.0 - body) * exp(-(d - 1.0) * mix(3.2, 1.5, flame)) * (0.35 + 0.8 * flame);
    a *= smoothstep(1.0, 0.75, r); tint = mix(tint * 1.4, vec3(3.4, 3.1, 2.5), body * (0.35 + 0.65 * deep * (0.5 + boil)));
  } else if (look == 5) {
    // So heavy that no light leaves it. Painted over the picture, not added to it
    float d = r / max(m.x, 0.02), swirl = fxFbm(vec2(way * 1.6 + d * 2.5 - time * 7.0, d * 2.0)), rim = exp(-fxSquare((d - 1.0) * 5.0)); a = smoothstep(1.06, 0.9, d) + (rim + 0.5 * exp(-max(d - 1.0, 0.0) * 2.2) * swirl) * step(0.9, d);
    tint = mix(tint * (rim * 2.4 + swirl * 0.8), vec3(0.02, 0.0, 0.0), smoothstep(1.0, 0.8, d)); a = clamp(a, 0.0, 1.0) * smoothstep(1.0, 0.8, r);
  } else if (look == 6) {
    float d = abs(r - 0.9), cut = step(0.25, fract(way / (2.0 * PI) * m.x)), small = exp(-abs(r - 0.82) * 160.0) * step(0.5, fract(way / (2.0 * PI) * m.x * 4.0));
    a = (exp(-d * 120.0) * mix(1.0, cut, m.y) + 0.18 * exp(-d * 16.0) + small * m.y * 0.6) * (0.35 + 0.65 * fxSquare(0.5 + 0.5 * cos(way - m.z))) * smoothstep(1.0, 0.97, r);
  } else if (look == 7) {
    // A star of five lines that are drawn one after the other
    float d = 9.0; for (int i = 0; i < 5; i++) { float n = float(i) * 4.0 * PI / 5.0 + PI / 2.0, o = n + 4.0 * PI / 5.0, upto = clamp(m.y * 5.0 - float(i), 0.0, 1.0); if (upto > 0.0) d = min(d, lineTo(at, vec2(cos(n), sin(n)) * 0.9, vec2(cos(o), sin(o)) * 0.9, upto)); }
    a = exp(-d * 70.0) + 0.3 * exp(-d * 12.0); a *= smoothstep(1.0, 0.95, r); tint = mix(tint, vec3(2.2), exp(-d * 160.0) * 0.7);
  } else if (look == 8) {
    float hot = fxFbm(at * 4.0 + m.z * 30.0), vein = pow(1.0 - abs(fxNoise(at * 7.0 + m.z * 11.0) * 2.0 - 1.0), 7.0); a = smoothstep(1.0, 0.1, r + hot * 0.35) * (vein * 1.2 + hot * hot * 0.5) * (0.75 + 0.25 * sin(time * 6.0 + hot * 20.0));
  } else if (look == 9) {
    float rough = fxFbm(at * 3.0 + vec2(time * 0.5, m.z * 9.0)), fall = max(0.0, 1.0 - r); a = fall * fall * (0.6 + 0.8 * rough * rough);
  } else if (look == 10) {
    // A shaft of light that stands up from the table
    float up = clamp(at.y * 0.5 + 0.5, 0.0, 1.0), thick = mix(0.35, 1.0, up), x = abs(at.x) / thick, dust = fxFbm(vec2(at.x * 5.0 + m.z * 9.0, up * 2.0 - time * 0.5)); a = smoothstep(1.0, 0.0, x) * (0.3 + 1.1 * dust * dust) * pow(1.0 - up, 1.4) * smoothstep(0.0, 0.06, up);
  } else if (look == 11) {
    // The frame around a line of the score sheet, with a light that runs along it
    vec2 half_ = vec2(ratio, 1.0), q = abs(at * half_) - half_ + 0.34; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16, run = fract(way / (2.0 * PI) + 0.5 - m.y), head = pow(1.0 - min(run, 1.0), 5.0);
    a = exp(-abs(d) * 16.0) * (m.x + head * m.w * 2.4) + smoothstep(0.03, -0.05, d) * m.z * (0.7 + 0.3 * at.x * 0.5); tint = mix(tint, vec3(2.0), exp(-abs(d) * 40.0) * 0.5);
  } else if (look == 12) {
    // White light goes in, and its colours come out side by side
    float u = way / PI * 0.5 + 0.5, blade = pow(fxNoise(vec2(u * m.x + 3.0, m.z * 7.0)), 2.5); tint = mix(vec3(1.0), fxSpectrum(u * m.y + r * 0.35 + m.z), 0.55 + 0.25 * r) * (1.0 + 1.4 * exp(-r * 5.0)); a = blade * 1.6 * smoothstep(1.0, 0.1, r) * smoothstep(m.w, m.w + 0.1, r);
  } else if (look == 13) {
    float up = clamp(at.y * 0.5 + 0.5, 0.0, 1.0), bend = (fxFbm(vec2(at.x * 1.5 + m.z * 9.0, time * 0.5)) - 0.5) * 0.7, x = at.x + bend * up, fold = pow(0.5 + 0.5 * sin(x * 21.0 + fxNoise(vec2(x * 4.0, time * 0.7)) * 7.0), 1.6);
    a = smoothstep(1.0, 0.55, abs(at.x)) * (0.25 + 0.75 * fold) * smoothstep(0.0, 0.1, up) * pow(1.0 - up, 1.2); tint = mix(tint, fxSpectrum(x * 0.45 + 0.55 + m.z) * 1.2, m.x) * (0.7 + 0.7 * (1.0 - up));
  } else if (look == 14) { a = exp(-abs(at.y) * 26.0) * pow(max(0.0, 1.0 - abs(at.x)), 2.2) + exp(-r * r * 60.0); tint = mix(tint, vec3(2.4), exp(-abs(at.y) * 70.0) * (1.0 - abs(at.x))); }
  else if (look == 15) {
    // Light with four sharp points: heart, blades and haze each have a brightness of their own
    vec2 q = abs(at); float blade = exp(-q.x * mix(60.0, 20.0, exp(-q.y * 5.0))) * pow(max(0.0, 1.0 - q.y), 2.5) + exp(-q.y * mix(60.0, 20.0, exp(-q.x * 5.0))) * pow(max(0.0, 1.0 - q.x), 2.5);
    a = blade + exp(-r * r * 120.0) * 1.6 + 0.28 * exp(-r * r * 7.0); tint = mix(tint, vec3(2.8), clamp(exp(-r * r * 60.0) + blade * 0.5, 0.0, 1.0)); a *= smoothstep(1.0, 0.8, r);
  } else if (look == 16) {
    // A flower of light with m.x petals, which opens with m.y
    float petal = abs(cos(way * m.x * 0.5)), edge = mix(0.15, 0.92, m.y) * (0.34 + 0.66 * pow(petal, 1.3)), d = r - edge, vein = pow(petal, 14.0);
    a = smoothstep(0.03, -0.12, d) * (0.16 + 0.5 * smoothstep(-0.5, 0.0, d)) + exp(-abs(d) * 30.0) * 0.8 + vein * smoothstep(edge, 0.0, r) * 0.8 + exp(-r * r * 40.0); tint = mix(tint, vec3(2.3, 2.0, 2.3), exp(-r * r * 16.0));
  } else if (look == 17) { float x = at.x * 0.5 + 0.5, head = exp(-fxSquare((x - m.x) * 26.0)) * step(m.x, 0.995); a = smoothstep(m.x + 0.004, m.x - 0.004, x) * (0.45 + 0.3 * fxNoise(vec2(x * 16.0 - time * 5.0, at.y * 2.0))) + head * 1.3; a *= smoothstep(1.0, 0.86, abs(at.y)); tint = mix(tint, vec3(2.0), head); }
  else if (look == 18) {
    // A metal shutter that slides over the line from both sides, with a shine on it
    float closed = step(1.0 - m.x, abs(at.x)), shine = exp(-fxSquare((at.x * 0.7 + at.y * 0.25 - mix(-1.3, 1.3, m.y)) * 7.0)); tint *= 0.55 + 0.25 * fxNoise(vec2(at.x * 3.0, at.y * 40.0)) + shine * 1.4; a = closed * m.z + shine * closed * 0.25;
  } else if (look == 20) { vec2 q = abs(at) - m.xy; a = smoothstep(-m.z, m.z, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
  else { a = exp(-r * r * mix(7.0, 2.2, m.x)) * smoothstep(1.0, 0.7, r); }
  a *= vTone.a;
  if (a < 0.003) discard;
  gl_FragColor = vec4(tint, a);${fxOut}
}`;
