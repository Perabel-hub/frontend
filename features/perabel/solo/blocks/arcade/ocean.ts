import * as THREE from "three";
import { paintCube } from "@/features/perabel/solo/blocks/arcade/cube";
import type { Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { waveCode, type Waves } from "@/features/perabel/solo/blocks/arcade/life/waves";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";

/** Height of the dry beach on which the board stands, and of the sea. */
export const SAND = -13.2;
export const WATER = SAND - 1.5;
/** The beach: level around the board, then down under the water in a wide bay. The shader of the water knows the same shape. */
export function beach(x: number, z: number) {
  const t = Math.min(1, Math.max(0, (-20 - x * x * .003 + Math.sin(x * .06) * 2 - z) / 74)), down = t * t * (3 - 2 * t);
  return SAND - 9 * down + Math.sin(x * .19 + z * .1) * Math.sin(z * .16 - x * .05) * .32 * Math.min(1, Math.hypot(x, z - 3) / 22) * (1 - down);
}
/** How the sea answers to the game. `flood`: how much further a great wave carries the water up the sand, and how high the sand is still wet from it. `breaker`: a wave on its way in, with its way to the shore, its height, how far it has broken, and a number of its own. */
export const createSwell = () => ({ flood: { value: new THREE.Vector2() }, breaker: { value: new THREE.Vector4() }, push: { value: 0 }, sparkle: { value: 0 }, bow: { value: 0 } });
export type Swell = ReturnType<typeof createSwell>;
/** Where the edge of the calm water runs: the sand at `x` ends there. */
export const edgeAt = (x: number) => -20 - x * x * .003 + Math.sin(x * .06) * 2;
/** How the sea runs up the sand and back again. `swash` tells how high the edge of the water stands at `x` (from the height of the calm sea), how far up it will come, and where it is between 0 and 1: it rushes up in the first quarter and runs off in the rest.
 *  The water, its foam and the wet sand all ask this one piece, so they always agree. */
export const shoreline = /* glsl */ `
float along1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash12(vec2(i, 7.0)), hash12(vec2(i + 1.0, 7.0)), f); }
float beach(vec2 p) { float down = smoothstep(0.0, 74.0, -20.0 - p.x * p.x * 0.003 + sin(p.x * 0.06) * 2.0 - p.y); return ${SAND.toFixed(1)} - 9.0 * down + sin(p.x * 0.19 + p.y * 0.1) * sin(p.y * 0.16 - p.x * 0.05) * 0.32 * min(1.0, length(p - vec2(0.0, 3.0)) / 22.0) * (1.0 - down); }
uniform vec2 flood;
/** How far out at sea a place is */
float outAt(vec2 p) { return -20.0 - p.x * p.x * 0.003 + sin(p.x * 0.06) * 2.0 - p.y; }
/** What a great wave adds, which runs out before it reaches the things on the beach. */
float floodAt(vec2 p) { return smoothstep(-7.0, 2.0, outAt(p)) * (0.75 + 0.4 * along1(p.x * 0.09 + 2.0)); }
const float ROLL = 8.5;
float turnOf(float x, float time) { return time / ROLL + along1(x * 0.021 + 3.0) * 1.3; }
vec3 swash(float x, float time) {
  float phase = fract(turnOf(x, time)), lobes = along1(x * 0.085 + 7.0) * 0.6 + along1(x * 0.3) * 0.28 + along1(x * 1.1) * 0.12, peak = 0.16 + 0.62 * lobes;
  float up = phase < 0.24 ? sin(phase / 0.24 * 1.5708) : 1.0 - smoothstep(0.24, 1.0, phase);
  return vec3(mix(-0.3, peak, up), peak, phase);
}
/** Nets of light and of foam: 1 on the lines between cells. */
float netOf(vec2 p) { vec2 i = floor(p), f = fract(p), best = vec2(8.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), d = o + hash22(i + o) - f; float far = dot(d, d); if (far < best.x) best = vec2(far, best.x); else if (far < best.y) best.y = far; } best = sqrt(best); return 1.0 - smoothstep(0.0, 0.34, best.y - best.x); }`;
/** Where the sun stands in the sky; it glitters on the water below. */
export const SUN = new THREE.Vector3(.42, .5, -.76).normalize();
export const skyColors = /* glsl */ `
vec3 skyAt(vec3 way, vec3 sun) {
  float up = clamp(way.y, 0.0, 1.0);
  vec3 color = mix(vec3(0.56, 0.82, 0.94), vec3(0.025, 0.21, 0.66), pow(up, 0.44));
  float near = max(dot(way, sun), 0.0);
  return color + vec3(1.0, 0.86, 0.6) * (pow(near, 14.0) * 0.16 + pow(near, 60.0) * 0.3 + pow(near, 900.0) * 1.6);
}`;

/** Waves of many lengths, each with a sharp crest and a wide trough: slope in x and z, and height from 0 to 1. Whatever is
 *  finer than a pixel is left out, or it would flicker in dark lines far away; `lost` tells how much that was. */
const chop = /* glsl */ `
vec3 chop(vec2 p, float far, out float lost) {
  vec2 across = dFdx(p), along = dFdy(p); lost = 0.0;
  float length1 = 0.075, high = 1.0, pace = 0.9, turn = 0.4, total = 0.0; vec3 sum = vec3(0.0);
  for (int i = 0; i < WAVES; i++) {
    vec2 way = vec2(sin(turn), cos(turn));
    float at = dot(way, p) * length1 + time * pace, wave = exp(sin(at) - 1.0), steep = wave * cos(at), fine = smoothstep(0.7, 2.6, length(vec2(dot(way, across), dot(way, along))) * length1), seen = high * (1.0 - fine) / (1.0 + far * length1 * 0.006);
    lost += high * fine;
    sum += vec3(way * steep * length1 * seen * 9.0, wave * seen);
    // Every wave pushes the shorter ones along.
    p -= way * steep * high * 0.9 / length1 * 0.12;
    total += high; high *= 0.8; length1 *= 1.27; pace *= 1.13; turn += 2.17;
  }
  lost /= total;
  return sum / total;
}`;

/** A summer sky with heaps of cloud that have a body: light falls through them from the sun, they are bright at their rims and grey below, and thin veils float above. It is worked out once. */
const paintSkyOnce = (renderer: THREE.WebGLRenderer, detailed: boolean) => paintCube(renderer, detailed ? 1280 : 512, `uniform vec3 sun; ${noise} ${skyColors}
  /** How much cloud there is at a place between the floor (0) and the top (1) of their layer. */
  float heapAt(vec3 p, float high, bool rough) {
    float wide = fbm3(vec3(p.xz * 0.34, 2.0)), cover = smoothstep(0.42, 0.66, wide), top = 0.28 + 0.72 * cover, body = cover * smoothstep(0.0, 0.07, high) * (1.0 - smoothstep(top * 0.5, top, high));
    if (body <= 0.0) return 0.0;
    float worn = 1.0 - abs(noise3(p * 1.9) * 2.0 - 1.0); worn = worn * 0.55 + (1.0 - abs(noise3(p * 4.3 + 3.0) * 2.0 - 1.0)) * 0.3; if (rough) worn += noise3(p * 10.0) * 0.14 + noise3(p * 23.0) * 0.07;
    return smoothstep(0.0, 0.2, body - (1.0 - worn) * (0.5 + 0.35 * high));
  }`, /* glsl */ `
  color = skyAt(w, sun);
  if (w.y > -0.02) {
    float up = max(w.y, 0.0), toward = max(dot(w, sun), 0.0);
    // Veils of ice, high up and combed by the wind
    vec2 q = w.xz / (up + 0.22); float veil = smoothstep(0.46, 0.8, fbm3(vec3(q.x * 0.9 + fbm3(vec3(q * 1.3, 5.0)) * 1.4, q.y * 3.1, 9.0))) * smoothstep(0.08, 0.4, up); color = mix(color, vec3(0.9, 0.95, 1.0), veil * 0.34);
    // The ground is round, so that the layer comes down to the horizon.
    float lift = up + 0.055, from = 1.15 / lift, to = 2.0 / lift, clear = 1.0, grain = hash12(gl_FragCoord.xy); vec3 sum = vec3(0.0); const int STEPS = ${detailed ? 44 : 18};
    for (int i = 0; i < STEPS; i++) {
      float k = (float(i) + grain) / float(STEPS), far = mix(from, to, k); vec3 p = w * far + vec3(4.3, 0.0, 1.7); float much = heapAt(p, k, true);
      if (much < 0.01) continue;
      float hidden = 0.0; for (int j = 1; j <= ${detailed ? 4 : 2}; j++) { float s = float(j) * ${detailed ? "0.075" : "0.15"}; hidden += heapAt(p + sun * s, k + sun.y * s / 0.85, false) * s; }
      float lit = exp(-hidden * 5.5), soft = 0.32 + 0.68 * exp(-hidden * 1.5), rim = 1.0 - exp(-much * 2.4);
      vec3 light = vec3(1.0, 0.95, 0.86) * (lit * (0.95 + 1.5 * pow(toward, 9.0)) * (0.55 + 0.45 * rim) + soft * 0.42) + vec3(0.50, 0.64, 0.82) * (0.48 + 0.3 * k);
      float stop = 1.0 - exp(-much * ${detailed ? "0.34" : "0.8"}); sum += clear * stop * light; clear *= 1.0 - stop;
      if (clear < 0.02) break;
    }
    // Far clouds sink into the haze over the sea.
    float seen = (1.0 - clear) * smoothstep(0.0, 0.16, up); color = mix(color, sum / max(1.0 - clear, 0.001), seen * mix(0.62, 1.0, smoothstep(0.08, 0.35, up)));
  }
  color = mix(color, vec3(0.66, 0.85, 0.92), exp(-max(w.y, 0.0) * 16.0) * 0.6);`, { sun: { value: SUN } }, detailed ? 10 : 4);

/** The open sea and the sky over it. Calm water mirrors what stands on the beach, where `mirrors` are given. */
export function createOcean(renderer: THREE.WebGLRenderer, detailed: boolean, waves: Waves) {
  const swell = createSwell(), time = { value: 0 }, sun = { value: SUN };
  const water = new THREE.ShaderMaterial({
    uniforms: { ...waves.uniforms, ...swell, time, sun, mirrorMap: { value: null }, mirrorMatrix: { value: new THREE.Matrix4() }, mirrorOn: { value: 0 }, land: { value: null as THREE.Texture | null } }, transparent: true, defines: { WAVES: detailed ? 13 : 7 },
    vertexShader: /* glsl */ `
      uniform float time; uniform mat4 mirrorMatrix; varying vec3 spot, lean; varying vec4 mirrored; uniform vec4 breaker; varying vec2 roller; ${noise} ${shoreline} ${waveCode}
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
        mirrored = mirrorMatrix * vec4(p, 1.0);
        float away = length(p.xz), calm = (1.0 - smoothstep(200.0, 700.0, away)) * mix(0.09, 0.95, smoothstep(40.0, 260.0, away)); vec2 slope = vec2(0.0); float high = 0.0;
        vec4 waves[4]; waves[0] = vec4(0.9, 0.45, 0.055, 1.5); waves[1] = vec4(-0.5, 0.86, 0.085, 0.9); waves[2] = vec4(0.2, 0.98, 0.15, 0.5); waves[3] = vec4(0.95, -0.3, 0.23, 0.28);
        for (int i = 0; i < 4; i++) {
          vec4 w = waves[i]; float turn = dot(p.xz, w.xy) * w.z + time * (0.75 + float(i) * 0.4);
          high += sin(turn) * w.w; slope += w.xy * w.z * w.w * cos(turn);
        }
        // Near the beach the sea follows the swash, and each roller rises before it breaks.
        float below = ${WATER.toFixed(1)} - beach(p.xz), shallow = (1.0 - smoothstep(0.6, 3.4, below)) * (1.0 - smoothstep(150.0, 210.0, abs(p.x)));
        float phase = fract(below * 0.17 + turnOf(p.x, time)), swell = exp(-pow((phase - 0.05) * 9.0, 2.0)) * smoothstep(0.3, 1.8, below) * (1.0 - smoothstep(3.0, 7.5, below)) * (1.0 - smoothstep(150.0, 210.0, abs(p.x)));
        p.y += high * calm * (1.0 - shallow) + (swash(p.x, time).x + flood.x * floodAt(p.xz)) * shallow + swell * 0.85 + sin(time * 0.33) * 0.08 * (1.0 - smoothstep(200.0, 700.0, away)); 
        slope *= calm;
        // A great wave: long at its back, steep in front, and never the same height along its crest
        float off = outAt(p.xz) - breaker.x - 9.0 * (along1(p.x * 0.021 + breaker.w) - 0.5), wide = off > 0.0 ? 15.0 : mix(7.0, 3.4, breaker.z), lift = breaker.y * exp(-off * off / (wide * wide)) * (0.55 + 0.6 * along1(p.x * 0.04 + breaker.w * 3.0)) * (1.0 - smoothstep(150.0, 210.0, abs(p.x))) * smoothstep(-6.0, 3.0, outAt(p.xz));
        p.y += lift; slope += lift * 2.0 * off / (wide * wide) * vec2(p.x * 0.006, 1.0); roller = vec2(lift, off);
        // Rings run out from where something has struck the water.
        p.y += waveSum(p) * 0.4 * smoothstep(0.0, 2.0, below);
        spot = p; lean = vec3(slope, high * calm);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, mirrorOn; uniform vec3 sun; uniform sampler2D land; uniform sampler2D mirrorMap; varying vec3 spot, lean; varying vec4 mirrored; uniform float push, sparkle; uniform vec4 breaker; varying vec2 roller; ${noise} ${skyColors} ${shoreline} ${waveCode} ${chop}
      void main() {
        vec3 to = cameraPosition - spot; float far = length(to); to /= far;
        float depth = max(0.0, spot.y - max(beach(spot.xz), texture2D(land, clamp((spot.xz + vec2(700.0, 560.0)) / vec2(1400.0, 700.0), 0.002, 0.998)).r)), out1 = smoothstep(0.0, 5.0, depth);
        float lost; vec3 wave = chop(spot.xz - vec2(push * smoothstep(70.0, 8.0, length(spot.xz - vec2(0.0, -28.0))), 0.0), far, lost);
        vec2 bend = wave.xy * mix(0.55, 1.25, out1) + lean.xy + wavePush(spot).xz * 0.7;
        vec3 up = normalize(vec3(-bend.x, 1.0, -bend.y));
        float glance = 0.02 + 0.98 * pow(1.0 - max(dot(up, to), 0.0), 5.0);
        // Waves too small to be seen still turn towards the eye: far water is deeper in colour than the sky over it.
        glance = min(glance, mix(0.56, 0.3, lost));
        vec3 back = reflect(-to, up); back.y = abs(back.y);
        vec3 above = skyAt(back, sun);
        if (mirrorOn > 0.0) {
          vec4 there = textureLod(mirrorMap, mirrored.xy / mirrored.w + bend * vec2(0.05, 0.11), 1.0);
          above = mix(above, there.rgb + (above - skyAt(reflect(-to, vec3(0.0, 1.0, 0.0)), sun)) * 0.6, there.a * mirrorOn);
          above = max(above, 0.0);
        }
        // Red light is lost first, so the sand shines through green and then blue.
        vec3 passed = exp(-depth * vec3(0.62, 0.17, 0.13));
        float clear = dot(passed, vec3(0.34, 0.33, 0.33));
        vec3 body = mix(vec3(0.0, 0.17, 0.36), vec3(0.01, 0.58, 0.48), max(exp(-depth * 0.14), 0.5 * exp(-max(0.0, far - 60.0) * 0.006))) * (0.82 + 0.36 * noise3(vec3(spot.xz * 0.012, 4.0)));
        // Crests are thin: the sun shines through them.
        float crest = smoothstep(0.35, 0.95, wave.z) * 0.5 + max(lean.z, 0.0) * 0.16;
        body += vec3(0.03, 0.34, 0.28) * crest * (0.45 + 0.55 * pow(max(dot(-to, normalize(vec3(sun.x, 0.0, sun.z))), 0.0), 2.0));
        // The thin wall of a great wave lets the light through.
        float wall = smoothstep(0.6, 3.5, roller.x) * smoothstep(5.0, -2.0, roller.y); body = mix(body, vec3(0.02, 0.62, 0.52), wall * 0.6);
        float cover = 1.0 - (1.0 - glance) * clear;
        vec3 color = (above * glance + (1.0 - glance) * (body * (1.0 - clear))) / max(cover, 0.02);
        float light = pow(max(dot(back, sun), 0.0), mix(700.0, 220.0, smoothstep(60.0, 500.0, far)));
        color += vec3(1.0, 0.93, 0.78) * light * (5.0 + 9.0 * sparkle);
        if (sparkle > 0.01) { // Single facets of the water flash up, each at a time of its own.
          vec2 g = spot.xz * 0.55 + bend * 0.8, cell = floor(g); float own = hash12(cell), flash = pow(max(0.0, sin(time * (1.6 + own * 2.0) + own * 60.0)), 26.0);
          color += vec3(1.0, 0.94, 0.8) * flash * step(0.72, hash12(cell + 17.0)) * smoothstep(0.2, 0.02, length(fract(g) - 0.5)) * sparkle * 2.6 * smoothstep(260.0, 60.0, far) * out1; }
        // White where crests break out at sea
        float fine = noise3(vec3(spot.xz * 1.3, time * 0.7)) * 0.6 + noise3(vec3(spot.xz * 3.1, time)) * 0.4;
        float caps = smoothstep(1.3, 2.6, lean.z + wave.z * 1.4 + fine * 0.8 - 0.5) * smoothstep(0.42, 0.62, fine) / (1.0 + far * 0.003);
        // Rollers come in with a steep white front, and leave a net of foam that is stretched, torn and carried back.
        vec3 edge_ = swash(spot.x, time); float turn = turnOf(spot.x, time), phase = fract(depth * 0.17 + turn), age = phase, strength = 0.6 + 0.8 * noise3(vec3(spot.x * 0.045, floor(depth * 0.17 + turn), 2.0));
        float roll = smoothstep(0.0, 0.03, phase) * exp(-phase * 6.5) * smoothstep(7.2, 2.2, depth) * strength;
        vec2 run = spot.xz + bend * 1.6 + vec2(0.0, edge_.z < 0.24 ? 0.0 : (edge_.z - 0.24) * -5.0) * smoothstep(2.0, 0.2, depth), loose = (vec2(noise3(vec3(run * 0.35, time * 0.12)), noise3(vec3(run * 0.35 + 9.0, time * 0.12))) - 0.5) * 2.4;
        float web = netOf(run * vec2(0.55, 0.85) + loose) * 0.62 + netOf(run * vec2(1.5, 2.1) + loose * 2.0) * 0.38, trail = smoothstep(0.02, 0.1, phase) * exp(-phase * 2.6) * smoothstep(5.5, 1.0, depth) * strength;
        // The edge itself: thick while it rushes up, thin lace while it runs off
        float rush = 1.0 - smoothstep(0.16, 0.5, edge_.z), rim = smoothstep(0.34 + 0.3 * rush, 0.0, depth + (fine - 0.5) * 0.24);
        // The crest of a great wave tumbles, and a wide net of foam stays behind it.
        float torn = smoothstep(0.25, 0.75, fine + 0.25 * sin(roller.y * 1.7 + fine * 5.0)), tall = min(1.0, roller.x * 0.45), tumble = tall * breaker.z * (smoothstep(3.0, 0.0, roller.y) * (0.45 + 0.75 * torn) + smoothstep(0.35, 0.8, web) * exp(-max(0.0, roller.y) * 0.05));
        float surf = clamp(tumble + roll * (0.75 + 0.9 * fine) + smoothstep(0.35, 0.8, web) * (trail * 1.15 + rim * 0.9) + rim * (0.3 + 0.75 * rush) * smoothstep(0.25, 0.6, fine + rush * 0.3) + caps * 0.8, 0.0, 1.0);
        color = mix(color, vec3(0.86, 0.93, 0.96) * (0.82 + 0.22 * fine), surf * 0.94);
        float solid = smoothstep(0.0, 0.05, depth) * max(cover, surf * 0.95);
        gl_FragColor = vec4(mix(color, vec3(0.60, 0.82, 0.90), smoothstep(500.0, 1300.0, far) * 0.35), solid);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const painted = paintSkyOnce(renderer, detailed), sky = new THREE.ShaderMaterial({
    uniforms: { time, sun, bow: swell.bow, painted: { value: painted.texture } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform float time; uniform vec3 sun; uniform samplerCube painted; uniform float bow; varying vec3 way;
      void main() {
        // The clouds drift a little to and fro; the sun stays. It is far brighter than the rest, so that it glitters in everything wet.
        vec3 w = normalize(way); float a = sin(time * 0.004) * 0.12; vec3 p = vec3(w.x * cos(a) - w.z * sin(a), w.y, w.x * sin(a) + w.z * cos(a)), color = textureCube(painted, p).rgb;
        color += vec3(1.0, 0.92, 0.75) * smoothstep(0.9994, 0.9998, dot(w, sun)) * 30.0;
        if (bow > 0.0) { // A rainbow in the haze, with red outside and a pale second one around it
          float off = acos(clamp(dot(w, normalize(vec3(-0.04, -0.14, -1.0))), -1.0, 1.0)), at = (off - 0.4) / 0.06, two = (0.64 - off) / 0.07;
          vec3 first = (0.5 + 0.5 * cos(6.283 * (at * 0.72 + vec3(0.28, 0.62, 0.95)))) * smoothstep(0.0, 0.25, at) * smoothstep(1.0, 0.75, at), second = (0.5 + 0.5 * cos(6.283 * (two * 0.72 + vec3(0.28, 0.62, 0.95)))) * smoothstep(0.0, 0.3, two) * smoothstep(1.0, 0.7, two);
          color = mix(color, vec3(0.9, 0.95, 0.98), bow * 0.1 * smoothstep(0.44, 0.25, off)) + (first * 0.5 + second * 0.13) * bow * smoothstep(-0.01, 0.1, w.y) * (1.0 - 0.45 * smoothstep(0.2, 0.55, w.y)); }
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return {
    time, water, sky, swell, dispose: () => painted.dispose(),
    /** The calm surface mirrors the beach. */
    mirror(mirrors: Mirrors, surface: THREE.Mesh) { Object.assign(water.uniforms, mirrors.reflect(surface).uniforms); },
  };
}
