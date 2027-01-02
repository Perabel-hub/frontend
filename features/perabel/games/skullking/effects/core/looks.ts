/**
 * Flat pictures of the shows, each a formula. `p` is the place in the units of the table with y to the far side, `q` the same from -1 to 1, `r` and `way` its distance and direction from the middle.
 * `K` are four numbers that only the look itself knows, `A` and `B` its colours. It sets `color` and `a`.
 */
export type Look2 = keyof typeof SOLID | keyof typeof LIGHT;

const SKULL = `
float skullAt(vec2 p) {
  float head = length((p - vec2(0.0, 0.12)) * vec2(1.0, 1.06)) - 0.42, jaw = max(abs(p.x) - 0.24, abs(p.y + 0.34) - 0.17), d = min(head, jaw);
  vec2 e = vec2(abs(p.x) - 0.17, p.y - 0.08); d = max(d, 0.125 - length(e * vec2(1.0, 1.15))); d = max(d, 0.05 - length(vec2(p.x, (p.y + 0.13) * 0.7)));
  float teeth = max(abs(abs(p.x) - 0.08) - 0.018, abs(p.y + 0.4) - 0.1); return max(d, -teeth);
}
float bonesAt(vec2 p) { float d = 9.0; for (int i = 0; i < 2; i++) { vec2 b = turned(i == 0 ? 0.72 : -0.72) * p; float bar = max(abs(b.y) - 0.055, abs(b.x) - 0.66), end = min(length(vec2(abs(b.x) - 0.7, b.y - 0.07)), length(vec2(abs(b.x) - 0.7, b.y + 0.07))) - 0.1; d = min(d, min(bar, end)); } return d; }`;
const CELLS = `
/** How far it is to the nearest border between two cells. */
float border(vec2 p) {
  vec2 i = floor(p), f = fract(p), near = vec2(0.0), off = vec2(0.0); float best = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), d = g + hash2(i + g) * 0.9 - f; float l = dot(d, d); if (l < best) { best = l; near = d; off = g; } }
  best = 8.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = off + vec2(x, y), d = g + hash2(i + g) * 0.9 - f; if (dot(near - d, near - d) > 1e-5) best = min(best, dot(0.5 * (near + d), normalize(d - near))); }
  return best;
}`;
const WATER = `
/** Light that the surface gathers into a net of bright lines. */
float caustic(vec2 p, float t) { float sum = 0.0; vec2 q = p; for (int i = 0; i < 3; i++) { q = turned(0.9) * q * 1.18 + vec2(t * 0.23, -t * 0.17); q += 0.32 * vec2(sin(q.y * 2.1 + t), cos(q.x * 1.9 - t * 0.8)); sum += 1.0 - abs(simplex(q * 1.1)); } return pow(clamp(sum / 3.0, 0.0, 1.0), 7.0) * 1.7; }
/** How high the water stands: long waves with sharp crests, rings from the middle, and ripples. */
float swell(vec2 p, float t, float rings, float calm) {
  float h = 0.0; for (int i = 0; i < 4; i++) { float a = float(i) * 1.7 + 0.4, k = 1.6 + float(i) * 1.1; float w = sin(dot(p, vec2(cos(a), sin(a))) * k - t * (1.5 + float(i) * 0.5)); h += (1.0 - abs(w)) * 0.2 / (1.0 + float(i)); }
  float r = length(p); return h * calm + sin(r * 9.0 - t * 9.0) * exp(-r * 0.7) * rings + simplex(p * 2.7 + vec2(t * 0.5, -t * 0.3)) * 0.08 * calm;
}`;

export const SOLID = {
  /** K: radius, thickness, raggedness. Dust or steam that is pushed aside. */
  dustring: `float n = mist(vec2(cos(way), sin(way)) * 2.4 + p * 1.1 + seed - time * 0.25), d = r - K.x - (n - 0.5) * K.z; a = bell(d, K.y * (0.6 + n)) * (0.35 + 0.9 * n * mist(p * 4.0 + seed)); color = mix(A, B, n);`,
  /** K: how far they have run, how wide they gape, how far they reach, how deep. Cracks in wood, never the same to all sides. */
  crack: `vec2 b = p * vec2(1.35, 1.0) + vec2(simplex(p * 2.3 + seed), simplex(p * 2.3 - seed)) * 0.12; float side = 0.5 + 0.75 * mist(vec2(cos(way), sin(way)) * 1.6 + seed), end = K.z * side * K.x, fine = smoothstep(end, end * 0.25, r);
  float cell = border(b * 1.55 + seed), cell2 = border(b * 3.6 - seed), rays = abs(fract(way / 6.2831853 * 7.0 + seed + simplex(vec2(r * 2.4, seed)) * 0.28) - 0.5) * r * 0.9, wide = K.y * (0.012 + 0.05 * fine);
  float cut = max(line(cell / 1.55, wide), line(rays, wide * 0.9)) * step(0.01, fine) * smoothstep(0.0, 0.12, fine), thin = line(cell2 / 3.6, wide * 0.4) * smoothstep(0.35, 0.9, fine), all = max(cut, thin);
  float lip = max(line(border((b + vec2(0.018, -0.022)) * 1.55 + seed) / 1.55, wide), 0.0) * smoothstep(0.0, 0.12, fine) - all; float dust = smoothstep(K.z * 0.75, 0.0, r) * K.x * 0.22 * mist(p * 3.0 + seed);
  color = mix(A, B * (0.7 + 0.6 * mist(vec2(p.x * 1.5, p.y * 14.0))), clamp(lip, 0.0, 1.0)); a = max(all * 0.94, max(lip * 0.6, dust)); color = mix(vec3(0.12, 0.07, 0.04), color, clamp(all * 2.0 + lip * 2.0, 0.0, 1.0));`,
  /** K: how far it is drawn, its length, its width. A groove that a blade has left, along x. */
  scratch: `float u = (p.x / K.y + 1.0) * 0.5, wide = K.z * sin(3.1416 * clamp(u, 0.0, 1.0)) * (0.7 + 0.5 * mist(vec2(p.x * 5.0, seed))), d = p.y - simplex(vec2(p.x * 1.3, seed)) * 0.02 - p.x * p.x * 0.03, on = step(u, K.x) * step(0.0, u) * step(u, 1.0);
  float groove = smoothstep(wide, wide * 0.55, abs(d)), rim = smoothstep(wide * 1.0, wide * 1.5, d + wide * 2.0) * smoothstep(wide * 2.3, wide * 1.2, d), fray = smoothstep(wide * 2.6, 0.0, abs(d)) * smoothstep(0.5, 0.75, mist(vec2(p.x * 22.0, p.y * 4.0 + seed)));
  color = mix(B, A, groove); a = on * max(groove * 0.95, max(rim * 0.5, fray * 0.55));`,
  /** K: strength, longer to one side. Soot. */
  scorch: `vec2 s = p; s.x -= K.y * 0.3; float n = mist(p * 2.2 + seed), rays = mist(vec2(way * 3.5, seed)) * 0.45, d = length(s) / size + (n - 0.5) * 0.5 - rays * 0.45; a = smoothstep(0.75, 0.05, d) * K.x * (0.55 + 0.45 * mist(p * 6.0)); color = mix(A, B, n * n);`,
  /** K: radius, way in which it turns, how high its rings go, how much of it has drained away. Water on the table. */
  pool: `float t = time * 1.15, rag = (fbm(vec2(cos(way), sin(way)) * 1.3 + seed + K.x * 0.25) * 0.42 + fbm(p * 1.9 + seed) * 0.16) * min(1.0, K.x), edge = K.x - r + rag, body = smoothstep(0.0, 0.1, edge), deep = smoothstep(0.0, 1.0, edge); vec2 f = turned(K.y * (0.5 / (0.35 + r)) * time * 0.5) * p;
  float e = 0.05, h = swell(f, t, K.z, 1.0); vec2 n = vec2(swell(f - vec2(e, 0.0), t, K.z, 1.0) - swell(f + vec2(e, 0.0), t, K.z, 1.0), swell(f - vec2(0.0, e), t, K.z, 1.0) - swell(f + vec2(0.0, e), t, K.z, 1.0)) / e; n -= normalize(p + 1e-4) * (1.0 - smoothstep(0.0, 0.16, edge)) * 2.2;
  vec3 side = normalize(vec3(n * 0.42, 1.0)); float rim = 1.0 - side.z, sun = pow(clamp(dot(side, normalize(vec3(-0.34, 0.46, 0.82))), 0.0, 1.0), 70.0), sky = smoothstep(0.05, 0.5, rim), net = caustic(f * 1.25 + n * 0.1, t) * (1.0 - K.w);
  float foam = smoothstep(0.17, 0.02, abs(edge - 0.07 - 0.05 * simplex(p * 7.0))) * smoothstep(0.35, 0.75, mist(p * 5.5 + t * 0.3)) * (1.0 - K.w);
  color = mix(A * 0.95, A * 0.2, deep) * (0.7 + 0.5 * h) + B * net * 0.45 * deep + mix(A, vec3(0.6, 0.85, 1.0), 0.45) * sky * 0.3 + vec3(1.0, 0.98, 0.92) * sun * 1.7; color = mix(color, vec3(0.88, 0.97, 1.0), foam * 0.75);
  a = body * clamp(mix(0.58, 0.12, K.w) + 0.24 * deep * (1.0 - K.w) + sky * 0.25 + sun + foam * 0.5, 0.0, 0.97);`,
  /** K: how wide it is open, how far it is torn apart again, how fast it turns. A hole without a ground: layers of smoke at different depths turn around it. */
  abyss: `float rag = fbm(vec2(cos(way), sin(way)) * 1.7 + vec2(seed, time * 0.35)) * 0.75 + fbm(p * 1.3 - time * 0.2) * 0.35, edge = K.x - r + rag * min(1.0, K.x), body = smoothstep(0.0, 0.5, edge), sum = 0.0, lit = 0.0;
  for (int i = 0; i < 3; i++) { float z = 1.0 + float(i) * 0.75; vec2 l = turned(time * K.z * (0.7 - float(i) * 0.17) + 1.9 / (r + 0.45) + float(i) * 2.0) * p * z; float n = mist(l * 0.85 + float(i) * 9.0 + flowing(l * 0.5 + time * 0.12) * 0.16); float fold = smoothstep(0.44, 0.8, n) / z; sum += fold; lit += fold * smoothstep(0.2, 2.3, r); }
  float hole = smoothstep(0.1, 1.15, r); color = mix(vec3(0.0005, 0.001, 0.0015), mix(vec3(0.004, 0.011, 0.012), A * 0.16, clamp(lit * 0.55, 0.0, 1.0)), hole) + B * 0.07 * lit * smoothstep(1.0, 3.4, r); color += A * 0.5 * bell(edge - 0.2, 0.22) * mist(p * 2.0 + time) * 0.45;
  float torn = smoothstep(-0.25, 0.35, (r - K.y * 8.0) + rag); a = body * 0.97 * mix(1.0, torn, step(0.001, K.y));`,
  /** K: radius, how tightly it is wound, how far it drinks, how much white foam is in it. Ink that turns into a hole. */
  maelstrom: `float rag = fbm(vec2(cos(way), sin(way)) * 1.5 + vec2(seed, time * 0.3)) * 0.55, edge = K.x - r + rag * min(1.0, K.x), wind = way + K.y / (r + 0.32) + time * 2.6, body = smoothstep(0.0, 0.3, edge); vec2 f = vec2(cos(wind), sin(wind)) * (1.0 + r * 0.9);
  float ink = mist(f * 1.5 + flowing(p * 0.9 - time * 0.3) * 0.12), arms = pow(0.5 + 0.5 * sin(wind * 3.0 + ink * 3.0), 2.5), fine = mist(f * 4.2 + vec2(0.0, r * 2.0)), throat = smoothstep(0.08, 0.3 + K.z * 0.8, r);
  color = mix(vec3(0.001, 0.001, 0.004), mix(A * 0.18, A * 0.9, ink * arms), throat) + B * 0.55 * arms * smoothstep(0.55, 0.85, fine) * throat * (0.35 + K.w) + vec3(0.6, 0.72, 0.85) * bell(edge - 0.1, 0.11) * smoothstep(0.4, 0.7, fine) * (0.25 + K.w);
  float wet = pow(clamp(sin(wind * 3.0 + 0.9 + ink * 3.0), 0.0, 1.0), 22.0) * smoothstep(0.3, 1.0, r); color += vec3(0.35, 0.5, 0.65) * wet * 0.4; a = body * (0.9 + 0.08 * throat);`,
  /** K: where its front is along x, how long it is, how much is left of it, what it carries. A wave that runs over the table. */
  surf: `float rag = fbm(vec2(p.y * 0.5, seed + time * 0.2)) * 1.1 + simplex(vec2(p.y * 2.1, time * 0.7)) * 0.14, d = K.x + rag - p.x, body = smoothstep(0.0, 0.1, d) * smoothstep(K.y, K.y * 0.25, d); vec2 f = vec2(p.x - K.x * 0.72, p.y);
  float e = 0.06, h = swell(f * 1.1, time * 1.4, 0.0, 1.2); vec2 n = vec2(swell((f - vec2(e, 0.0)) * 1.1, time * 1.4, 0.0, 1.2) - swell((f + vec2(e, 0.0)) * 1.1, time * 1.4, 0.0, 1.2), swell((f - vec2(0.0, e)) * 1.1, time * 1.4, 0.0, 1.2) - swell((f + vec2(0.0, e)) * 1.1, time * 1.4, 0.0, 1.2)) / e; n.x += bell(d - 0.28, 0.28) * 2.4;
  vec3 side = normalize(vec3(n * 0.42, 1.0)); float sun = pow(clamp(dot(side, normalize(vec3(-0.3, 0.46, 0.83))), 0.0, 1.0), 48.0), crest = bell(d - 0.2, 0.3), lace = 1.0 - smoothstep(0.03, 0.13, border(f * 2.6 + flowing(f) * 0.06)), net = lace * smoothstep(K.y, 0.0, d) * (0.3 + 0.9 * mist(f * 1.4)), froth = crest * smoothstep(0.25, 0.7, mist(f * 6.0 + time)) + net * 0.8;
  color = mix(A * 0.5, A * 1.15, crest + h * 0.35) + B * caustic(f, time * 1.3) * 0.22 + vec3(1.0) * sun * 1.3; color = mix(color, vec3(0.9, 0.97, 1.0), clamp(froth, 0.0, 1.0)); a = body * clamp(0.5 + 0.35 * crest + froth * 0.5 + sun, 0.0, 0.97) * K.z;`,
  /** K: where its front is, how long its back is, how much is left. The same in all directions. */
  tide: `float rag = fbm(vec2(cos(way), sin(way)) * 2.0 + seed + time * 0.2) * 0.9, d = K.x + rag * smoothstep(0.0, 2.0, K.x) - r, body = smoothstep(0.0, 0.1, d) * smoothstep(K.y, K.y * 0.2, d), h = swell(p * 1.2, time * 1.5, 0.3, 1.2), e = 0.06; vec2 out1 = normalize(p + 1e-4), n = vec2(swell((p - vec2(e, 0.0)) * 1.2, time * 1.5, 0.3, 1.2) - h, swell((p - vec2(0.0, e)) * 1.2, time * 1.5, 0.3, 1.2) - h) / e + out1 * bell(d - 0.3, 0.3) * 2.6;
  vec3 side = normalize(vec3(n * 0.45, 1.0)); float sun = pow(clamp(dot(side, normalize(vec3(-0.3, 0.46, 0.83))), 0.0, 1.0), 46.0), crest = bell(d - 0.2, 0.28), lace = 1.0 - smoothstep(0.03, 0.12, border(p * 2.4 - out1 * K.x * 1.2)), froth = crest * smoothstep(0.25, 0.7, mist(p * 6.0 - out1 * K.x * 3.0)) + lace * smoothstep(K.y, 0.0, d) * 0.55 * mist(p * 1.5);
  color = mix(A * 0.4, A * 1.2, crest + h * 0.3) + B * caustic(p, time) * 0.4 + sun * 1.4; color = mix(color, vec3(0.9, 1.0, 1.0), clamp(froth, 0.0, 1.0)); a = body * clamp(0.5 + crest * 0.4 + froth * 0.45 + sun, 0.0, 0.96) * K.z;`,
  /** K: how thick it is, how it drifts to both sides, how wide the clear middle is. Mist in layers that move apart. */
  fog: `float one = mist(p * 0.55 + vec2(K.y, K.z) * time + seed), two = mist(p * 1.15 - vec2(K.y, -K.z) * time * 0.7 + seed * 2.0 + flowing(p * 0.4 + time * 0.05) * 0.15), n = one * 0.65 + two * 0.45; float away = K.w > 0.0 ? smoothstep(K.w, K.w * 1.9, length(p * vec2(0.84, 1.0)) + (one - 0.5) * 1.6) : 1.0 - smoothstep(0.45, 1.0, length(q)); a = smoothstep(0.3, 0.95, n) * K.x * away * (seed > 0.0 ? smoothstep(1.0, 0.55, length(q) + (one - 0.5) * 0.5) : 1.0); color = mix(A, B, two);`,
  /** K: how far it is pressed, how far it is broken, its kind: 0 red, 1 gold, 2 silver. A seal of wax or metal with a skull in it. */
  seal: `vec2 c = p / size * 1.25; float press = K.x, rag = fbm(vec2(cos(way), sin(way)) * 1.5 + seed) * 0.34 + 0.06 * sin(way * 3.0 + seed * 7.0), wide = mix(0.3, 0.92 + rag * (K.z > 0.5 ? 0.16 : 1.0), press); float l = length(c), e = 0.014;
  #define HIGH(c) (smoothstep(0.0, 0.2, wide - length(c)) * 0.5 + 0.16 * smoothstep(0.03, -0.03, abs(length(c) - 0.72) - 0.045) * press - 0.24 * smoothstep(0.02, -0.02, min(skullAt((c) * 1.35), max(bonesAt((c) * 1.35 + vec2(0.0, 0.16)), -skullAt((c) * 1.35) + 0.06))) * smoothstep(0.4, 1.0, press) * step(length(c), 0.66) + 0.03 * simplex((c) * 6.0 + seed) - 0.5 * K.y * smoothstep(0.05, 0.0, border((c) * 1.5 + seed) / 1.5))
  float h = HIGH(c); vec2 n = vec2(HIGH(c - vec2(e, 0.0)) - HIGH(c + vec2(e, 0.0)), HIGH(c - vec2(0.0, e)) - HIGH(c + vec2(0.0, e))) / e * 0.34; vec3 side = normalize(vec3(n, 1.0)); float lit = clamp(dot(side, normalize(vec3(-0.5, 0.65, 0.7))), 0.0, 1.0), shine = pow(clamp(dot(side, normalize(vec3(-0.28, 0.4, 0.87))), 0.0, 1.0), K.z > 0.5 ? 14.0 : 30.0);
  color = A * (0.28 + 1.0 * lit) * (0.8 + 0.4 * h) + B * shine * (K.z > 0.5 ? 1.25 : 0.55); float gap = K.y * smoothstep(0.02 + 0.07 * K.y, 0.0, border(c * 1.5 + seed) / 1.5); a = smoothstep(0.0, 0.03, wide - l) * (1.0 - gap); float under = smoothstep(0.14, 0.0, l - wide) * 0.45 * press; color = mix(vec3(0.02, 0.005, 0.0), color, step(0.02, a)); a = max(a, under * (1.0 - K.y));`,
  /** K: how far they are drawn, how long ago. Three marks of a claw on a card, drawn for a card of 1 by 1.4. */
  claw: `float cut = 0.0, rim = 0.0; for (int i = 0; i < 3; i++) { float n = float(i) - 1.0; vec2 c = turned(-0.52 + n * 0.09) * (p / size * 1.25 - vec2(n * 0.35, n * -0.06)); c.x += c.y * c.y * (0.16 + 0.06 * n); float u = (0.72 - c.y) / 1.44, on = smoothstep(0.0, 0.03, u) * step(u, K.x * 1.15 - abs(n) * 0.08) * step(u, 1.0), wide = 0.062 * sin(3.1416 * pow(clamp(u, 0.0, 1.0), 0.75)) * (0.75 + 0.5 * mist(vec2(c.y * 9.0, float(i)))), d = c.x + simplex(vec2(c.y * 7.0, float(i) + seed)) * 0.013;
  cut = max(cut, smoothstep(wide, wide * 0.55, abs(d)) * on); rim = max(rim, smoothstep(wide * 1.9, wide, abs(d)) * on * step(0.0, d)); } color = mix(B, A, cut); a = max(cut * 0.96, rim * 0.6);`,
  /** K: how soft it is, its height for its width. A shadow. */
  shade: `float d = length(q); a = 1.0 - smoothstep(1.0 - K.x, 1.0, d); color = A;`,
  /** K: where the ship is, how clear it is, how it rocks. A ship of ghosts that passes behind mist. */
  ship: `vec2 c = turned(K.z) * (p / size * 1.3 - vec2(K.x, -0.12)); float hull = max(abs(c.x + c.y * 0.12) - (0.52 + c.y * 0.3), max(c.y + 0.26 - c.x * c.x * 0.28, -c.y - 0.56 + c.x * c.x * 0.12)), d = hull, sails = 9.0;
  for (int i = 0; i < 3; i++) { float x = float(i) * 0.33 - 0.33, high = i == 1 ? 0.62 : 0.46; d = min(d, max(abs(c.x - x) - 0.012, abs(c.y - high * 0.5 + 0.12) - high * 0.5 - 0.16)); for (int j = 0; j < 2; j++) { float y = -0.08 + float(j) * high * 0.48, w = 0.15 - float(j) * 0.035, belly = 0.05 * (1.0 - sq((c.y - y - 0.1) / 0.13)); sails = min(sails, max(abs(c.x - x - belly) - w, abs(c.y - y - 0.1) - 0.1 - 0.02 * sin((c.x - x) * 20.0))); } }
  d = min(d, max(abs((turned(-0.35) * (c - vec2(0.66, -0.16))).y) - 0.012, abs(c.x - 0.64) - 0.19)); float body = smoothstep(0.012, -0.012, d), sail = smoothstep(0.012, -0.012, sails), torn = smoothstep(0.24, 0.34, mist(c * 9.0)), lamps = bell(length(c - vec2(-0.49, -0.1)), 0.05) + bell(length(c - vec2(0.5, -0.2)), 0.04);
  color = mix(A * 0.25, A * (0.7 + 0.5 * mist(c * 4.0)), sail) + B * lamps * 2.0; a = max(max(body, sail * torn * 0.85), lamps) * K.y * (0.7 + 0.3 * mist(p * 1.3 + time * 0.3)) * smoothstep(-0.62, -0.36, c.y + 0.07 * sin(c.x * 9.0 + time * 2.0));`,
  /** K: the direction of its needle, how clear it is, how far its rose has opened. A compass of brass. */
  compass: `float l = length(q), ring = smoothstep(0.03, 0.0, abs(l - 0.9) - 0.055), star = 0.0, lit = 0.0; for (int i = 0; i < 8; i++) { float turn = float(i) * 0.7853982, reach = (mod(float(i), 2.0) < 0.5 ? 0.74 : 0.46) * K.z; vec2 c = turned(-turn) * q; float w = 0.13 * (1.0 - c.y / reach); float on = smoothstep(0.012, -0.006, abs(c.x) - w) * step(0.0, c.y) * step(c.y, reach); star = max(star, on); lit = max(lit, on * (c.x > 0.0 ? 0.55 : 1.15)); }
  float marks = smoothstep(0.1, 0.06, abs(fract(way / 6.2831853 * 32.0) - 0.5)) * step(0.78, l) * step(l, 0.845); vec2 c = turned(-K.x) * q; float nw = 0.085 * (1.0 - abs(c.y) / 0.8), needle = smoothstep(0.012, -0.006, abs(c.x) - nw) * step(abs(c.y), 0.8); float metal = 0.5 + 0.5 * sin(way * 2.0 + 0.8) + 0.25 * sin(way * 5.0);
  color = A * (0.35 + 0.8 * metal) * ring + A * lit * 0.85 * star; color = mix(color, vec3(0.25, 0.14, 0.05), marks); color = mix(color, c.y > 0.0 ? B * (c.x > 0.0 ? 0.75 : 1.2) : vec3(0.82, 0.8, 0.74) * (c.x > 0.0 ? 0.7 : 1.05), needle); float face = smoothstep(0.9, 0.86, l) * 0.55; a = max(max(ring, max(star, marks)), needle); color = mix(vec3(0.05, 0.03, 0.02), color, a); a = max(a, face); color += vec3(1.0, 0.9, 0.6) * smoothstep(0.1, 0.0, length(c)); a *= K.y;`,
  /** K: how far its two branches have opened, how clear it is. Laurel of gold around a place. */
  laurel: `vec2 c = vec2(abs(q.x), q.y); float ang = atan(c.x, -c.y), l = length(c), on = 0.0, lit = 0.0; for (int i = 0; i < 9; i++) { float w = 0.25 + float(i) * 0.29; if (w > K.x * 2.7) break; vec2 at1 = vec2(sin(w), -cos(w)) * 0.76; for (int j = 0; j < 2; j++) { vec2 d = turned(-(w + 1.5708 + (j == 0 ? 0.62 : -0.62))) * (c - at1); d.x = -d.x; float u = d.y / 0.27, lw = 0.058 * sin(3.1416 * clamp(u, 0.0, 1.0)); float leaf = smoothstep(0.01, -0.006, abs(d.x) - lw) * step(0.0, u) * step(u, 1.0); if (leaf > on) { on = leaf; lit = 0.55 + (d.x > 0.0 ? 0.55 : 0.0) + 0.3 * u; } } }
  on = max(on, smoothstep(0.02, 0.0, abs(l - 0.76) - 0.006) * step(0.15, ang) * step(ang, K.x * 2.7)); color = A * max(lit, 0.6) + B * pow(0.5 + 0.5 * sin(way * 3.0 + time * 1.5), 14.0) * 0.7; a = on * K.y;`,
} as const;

export const LIGHT = {
  /** K: radius, thickness, raggedness. */
  ring: `float n = simplex(vec2(cos(way), sin(way)) * 2.2 + seed), d = r - K.x - n * K.z; a = bell(d, K.y * (0.75 + 0.35 * n)) + 0.3 * bell(d + K.y * 1.6, K.y * 2.2) * step(d, 0.0); a *= 0.3 + 1.1 * mist(p * 2.6 + seed * 3.0 - time * 0.3); color = mix(B, A, bell(d, K.y * 0.6));`,
  /** K: how wide its core is. Light that falls on the table. */
  glow: `float l = length(q); a = pow(max(0.0, 1.0 - l), 2.0) * (0.92 + 0.08 * mist(p * 3.0)); color = mix(B, A, smoothstep(K.x + 0.4, K.x, l));`,
  /** K: how many, how far they are turned, how wide the dark middle is, how uneven they are. Shafts of light with dust in them. */
  rays: `float l = length(q), w = way + K.y, n = mist(vec2(cos(w), sin(w)) * K.x * 0.34 + seed) * 0.6 + mist(vec2(cos(w * 1.0 + K.y * 0.7), sin(w + K.y * 0.7)) * K.x * 0.8 - seed) * 0.5, shaft = smoothstep(0.42, 0.86, n); a = shaft * smoothstep(1.0, 0.25, l) * smoothstep(K.z * 0.6, K.z + 0.1, l) * (0.7 + 0.5 * mist(p * 2.6 + vec2(0.0, time * 0.4))); color = mix(B, A, shaft);`,
  /** K: how far it is drawn, its kind (0 sea, 1 curse, 2 gold), how far it is turned, how it flares up. A figure of circles and signs. */
  sigil: `vec2 c = turned(K.z) * q; float l = length(c), w = atan(c.y, c.x), on = smoothstep(0.0, 0.04, K.x * 6.5 - (w + 3.1416)), wide = 0.011, d = 9.0; int kind = int(K.y + 0.5);
  d = min(abs(l - 0.94), abs(l - 0.88)); if (kind == 0) { float scallop = abs(l - 0.66 - 0.035 * abs(sin(w * 6.0))); d = min(d, scallop); for (int i = 0; i < 3; i++) { vec2 t = turned(float(i) * 2.0943951) * c; d = min(d, abs(length(t - vec2(0.0, 0.3)) - 0.34)); } float s = fract(w / 6.2831853 * 18.0) - 0.5, u = (l - 0.77) / 0.09; d = min(d, abs(s * l * 0.35 - sin(u * 3.0 + floor(w / 6.2831853 * 18.0) * 2.4) * 0.035) + step(1.0, abs(u)) * 9.0); d = min(d, abs(l - 0.16)); }
  else if (kind == 1) { float s = w / 6.2831853 * 13.0, k = floor(s); vec2 g = vec2((fract(s) - 0.5) * l * 0.48, l - 0.77); float a1 = abs(g.x - (hash1(vec2(k, 1.0)) - 0.5) * 0.07) + step(0.07, abs(g.y)) * 9.0, a2 = abs(g.y - (hash1(vec2(k, 2.0)) - 0.5) * 0.1 - g.x * (hash1(vec2(k, 3.0)) - 0.5) * 2.5) + step(0.055, abs(g.x)) * 9.0; d = min(d, min(a1, a2)); d = min(d, abs(l - 0.66)); for (int i = 0; i < 7; i++) { float t = float(i) * 0.8975979, n = t + 2.6927937; vec2 x = vec2(cos(t), sin(t)) * 0.66, y = vec2(cos(n), sin(n)) * 0.66, pa = c - x, ba = y - x; d = min(d, length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0))); } }
  else { float s = abs(skullAt(turned(-K.z) * c * 1.5)) / 1.5; d = min(d, s); d = min(d, max(abs(bonesAt(turned(-K.z) * c * 1.12 + vec2(0.0, 0.1))) / 1.12, 0.02 - skullAt(turned(-K.z) * c * 1.5) / 1.5)); float ticks = abs(fract(w / 6.2831853 * 32.0) - 0.5) * l * 0.2 + step(0.045, abs(l - 0.8)) * 9.0; d = min(d, ticks); }
  float worn = 0.55 + 0.6 * mist(p * 2.4 + seed + time * 0.25); a = (line(d, wide * 1.7) + 0.38 * exp(-d * 24.0)) * on * worn + K.w * exp(-d * 9.0) * 0.5; a *= smoothstep(1.0, 0.97, l); color = mix(B, A, line(d, wide * 2.5) * worn);`,
  /** K: how far the light has come, half the width, half the height, its way: 0 from four corners, 1 once around, 2 all of it at once. Light on the rim of a card. */
  edge: `vec2 h = vec2(K.y, K.z), c = abs(p) - h + 0.09; float d = length(max(c, 0.0)) + min(max(c.x, c.y), 0.0) - 0.09, round1 = 2.0 * (h.x + h.y), at1; vec2 u = p / h; if (abs(u.y) > abs(u.x)) at1 = p.y > 0.0 ? h.x + p.x : 2.0 * h.x + 2.0 * h.y + h.x - p.x; else at1 = p.x > 0.0 ? 2.0 * h.x + h.y - p.y : 4.0 * h.x + 2.0 * h.y + h.y + p.y; at1 /= 2.0 * round1;
  float lit, head1 = 0.0; if (K.w < 0.5) { vec2 m = abs(p); float away = abs(u.y) > abs(u.x) ? h.x - m.x : h.y - m.y, far1 = abs(u.y) > abs(u.x) ? h.x : h.y, f = away / far1; lit = smoothstep(K.x + 0.02, K.x - 0.1, f); head1 = bell(f - K.x, 0.09) * step(K.x, 1.05); } else if (K.w < 1.5) { float gone = fract(K.x - at1); lit = exp(-gone * 5.0) * step(gone, 0.98); head1 = exp(-gone * 40.0); } else lit = 0.7 + 0.3 * sin(at1 * 25.0 - time * 2.2 + simplex(p * 2.0 + time * 0.3) * 2.0);
  float l = bell(d, 0.022) + (K.w > 1.5 ? 0.3 * exp(-abs(d) * (d < 0.0 ? 30.0 : 13.0)) : 0.42 * exp(-abs(d) * 13.0)) * step(-0.16, d); a = l * (lit + head1 * 1.5) * smoothstep(-0.2, -0.04, d + 0.0001); color = mix(B, A, clamp(bell(d, 0.03) + head1, 0.0, 1.0)) * (1.0 + head1);`,
  /** K: where the light is, half the width and half the height of the card. It runs over a smooth surface. */
  sweep: `vec2 h = vec2(K.y, K.z), c = abs(p) - h + 0.08; float in1 = smoothstep(0.01, -0.01, length(max(c, 0.0)) + min(max(c.x, c.y), 0.0) - 0.08), s = (p.x + p.y * 0.55) / (h.x + h.y * 0.55) - (K.x * 2.8 - 1.4); a = in1 * (bell(s, 0.13) * 0.6 + bell(s - 0.3, 0.05) * 0.35); color = mix(B, A, bell(s, 0.1));`,
  /** K: how far it has burnt, how long it reaches along x. Fire from a muzzle: white, orange, and dark red. */
  muzzle: `vec2 c = p / size; float u = (c.x + 0.75) / 1.6, w = (0.1 + 0.34 * sin(3.1416 * pow(clamp(u, 0.0, 1.0), 0.6))) * (1.0 - u * 0.35), n = mist(vec2(c.x * 2.6 - K.x * 4.0, c.y * 4.5) + seed), d = 1.0 - abs(c.y) / max(w, 0.01) + (n - 0.55) * 1.5, star = 0.0; for (int i = 0; i < 5; i++) { vec2 s = turned(float(i) * 1.13 + seed) * (c + vec2(0.68, 0.0)); star = max(star, smoothstep(0.045, 0.0, abs(s.y)) * smoothstep(0.62, 0.0, abs(s.x))); } float heat = clamp(d * step(0.0, u) * step(u, 1.0), 0.0, 1.6) * (1.0 - K.x * 0.8) + star * (1.0 - K.x) + bell(length(c + vec2(0.66, 0.0)), 0.17) * 1.4 * (1.0 - K.x);
  a = smoothstep(0.0, 0.5, heat); color = mix(B * 0.7, A, smoothstep(0.15, 0.7, heat)) + vec3(1.0, 0.95, 0.85) * smoothstep(0.75, 1.5, heat) * 1.8;`,
  /** K: how far they are open, how hot. Two eyes that look out of the dark. */
  eyes: `vec2 c = vec2(abs(p.x) / size, p.y / size); vec2 e = c - vec2(0.3, 0.0 + abs(c.x) * 0.18); e.y /= max(0.05, K.x); float n = mist(vec2(c.x * 5.0, c.y * 3.0 - time * 1.4)), d = length(e * vec2(1.0, 1.55)), flame = bell(length((e - vec2(0.04, 0.16)) * vec2(1.3, 0.62)), 0.17) * n; a = (bell(d, 0.075) * 1.7 + 0.55 * bell(d, 0.19) + flame * 0.8) * K.y; color = mix(B, A, bell(d, 0.1)) + vec3(0.9, 1.0, 0.9) * bell(d, 0.04);`,
  /** K: radius, strength. Light that water throws on the table. */
  caustics: `a = caustic(p * 1.3, time * 1.2) * smoothstep(K.x, K.x * 0.3, r + fbm(p) * 0.4) * K.y; color = mix(B, A, a);`,
  /** K: how wide the hole is, how deep it glows, how far the rim reaches. The cursed light around the abyss. */
  rim: `float rag = fbm(vec2(cos(way), sin(way)) * 1.7 + vec2(seed, time * 0.35)) * 0.75 + fbm(p * 1.3 - time * 0.2) * 0.35, edge = K.x - r + rag * min(1.0, K.x), tongue = mist(vec2(way * 3.2 + time * 0.5, r * 1.3 - time * 1.5)), d = edge + tongue * 0.35 - 0.2; float body = bell(d, 0.16) * (0.35 + tongue) + 0.28 * bell(d, 0.5) * tongue; a = body * K.y; color = mix(B, A, smoothstep(0.35, 0.75, mist(vec2(cos(way), sin(way)) * 1.4 + time * 0.3)));`,
  /** K: how far they are drawn, how hot. The glow in the marks of the claw. */
  clawheat: `float sum = 0.0, core = 0.0; for (int i = 0; i < 3; i++) { float n = float(i) - 1.0; vec2 c = turned(-0.52 + n * 0.09) * (p / size * 1.25 - vec2(n * 0.35, n * -0.06)); c.x += c.y * c.y * (0.16 + 0.06 * n); float u = (0.72 - c.y) / 1.44, on = smoothstep(0.0, 0.08, u) * smoothstep(K.x * 1.15 - abs(n) * 0.08, K.x * 1.15 - abs(n) * 0.08 - 0.06, u) * smoothstep(1.02, 0.9, u), d = abs(c.x); sum += bell(d, 0.085) * on; core += bell(d, 0.022) * on; } a = (sum * 0.45 + core) * K.y; color = mix(B, A, clamp(core, 0.0, 1.0)) + core * 0.5 * K.y;`,
} as const;
export const LOOK_TOOLS = SKULL + CELLS + WATER;
