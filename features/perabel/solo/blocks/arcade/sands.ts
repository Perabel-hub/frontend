import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { shoreline, WATER, type Swell } from "@/features/perabel/solo/blocks/arcade/ocean";
import { leaned, patched } from "@/features/perabel/solo/blocks/arcade/patch";

/** The sand of the beach. Dry it is a heap of single grains, with ripples that the wind has drawn, dents, and sparks where a grain faces the sun. Where the sea has been it is level, dark and glossy, and it dries slowly until the next wave comes; under water nets of light run over it. Nothing in it repeats. */
export function createSand(time: { value: number }, detailed: boolean, { flood }: Swell) {
  const head = /* glsl */ `uniform float time; ${noise} ${shoreline}
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y); }
    const mat2 askew2 = mat2(0.8, 0.6, -0.6, 0.8);
    float fbm2(vec2 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 4; i++) { sum += vn(p) * part; p = askew2 * p * 2.07 + 3.1; part *= 0.5; } return sum; }
    /** Where the wind has drawn ripples, and how high they are. */
    float ripplesAt(vec2 p) { float turn = dot(p, vec2(0.34, 0.94)) * 2.3 + (vn(p * 0.13) - 0.5) * 11.0 + (vn(p * 0.52) - 0.5) * 2.6, wave = 0.5 + 0.5 * sin(turn + 0.5 * sin(turn)); return wave * smoothstep(0.4, 0.66, fbm2(p * 0.07 + 5.0)); }
    /** Dents of feet and of things that lay there */
    float dentsAt(vec2 p) { vec2 i = floor(p), f = fract(p); float low = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), h = hash22(i + o), d = o + h - f; float wide = 0.16 + 0.3 * h.y, r = length(d * vec2(1.0, 0.72)) / wide; if (h.x > 0.42) low += r < 1.4 ? (r < 1.0 ? -(1.0 - r * r) : 0.3 * (1.0 - abs(r - 1.18) * 4.5) * step(0.96, r)) * wide : 0.0; } return low; }
    /** Somebody has walked along the water, and somebody else up to the board: heels, soles and the rim that each step has pressed up. */
    float stepsAt(vec2 p, float stride, float wide) { float i = floor(p.x / stride), left = mod(i, 2.0) * 2.0 - 1.0; vec2 q = vec2(p.x - (i + 0.5) * stride, p.y - left * wide - (hash12(vec2(i, 3.0)) - 0.5) * 0.2); float r = min(length(q * vec2(1.5, 3.1) - vec2(0.3, 0.0)), length(q * vec2(2.3, 3.6) + vec2(1.1, 0.0))); return r < 1.5 ? smoothstep(0.35, 1.05, r) - 1.0 + 0.16 * exp(-pow((r - 1.15) * 4.0, 2.0)) : 0.0; }
    float trailsAt(vec2 p) { return stepsAt(vec2(p.x, p.y + 20.0 + p.x * p.x * 0.0022 - sin(p.x * 0.11) * 1.4), 1.75, 0.42) + stepsAt(vec2(p.y * 0.96 - p.x * 0.28, p.x * 0.96 + p.y * 0.28 - 17.5 + sin(p.y * 0.2)), 1.6, 0.38); }
    float highAt(vec2 p, float loose) { return (fbm2(p * 0.42) * 0.5 + ripplesAt(p) * 0.085 + dentsAt(p * 0.5) * 0.34 + trailsAt(p) * 0.13 ${detailed ? "+ vn(p * 7.0) * 0.022 + vn(p * 17.0) * 0.011" : ""}) * loose; }
    float wetness, film, under, close;`;
  const material = patched(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), `sand ${detailed}`, {
    uniforms: { time, flood }, head,
    color: /* glsl */ `
      vec2 p = vPlace.xz; float far = length(cameraPosition - vPlace), dot_ = max(length(dFdx(p)), length(dFdy(p))); close = 1.0 - smoothstep(0.03, 0.16, dot_);
      // How long it is since the water left this height
      vec3 sea = swash(p.x, time); float more = floodAt(p); sea.x += flood.x * more; sea.y = max(sea.y, sea.y * 0.6 + flood.y * more); float ragged = (fbm2(p * 0.5) - 0.5) * 0.22, above = vPlace.y - ${WATER.toFixed(1)} + ragged * 0.4, k = clamp((above + 0.3) / (sea.y + 0.3), 0.0, 1.0);
      float y = 1.0 - k, left = 0.24 + 0.76 * (0.5 - sin(asin(clamp(1.0 - 2.0 * y, -1.0, 1.0)) / 3.0)), since = sea.z >= left ? sea.z - left : sea.z + 1.0 - left, met = 1.0 - smoothstep(0.92, 1.0, k + 0.0001);
      under = smoothstep(0.02, -0.06, above - sea.x); film = max(under, met * exp(-since * 3.4)); wetness = max(film, max(met, 1.0 - smoothstep(sea.y + 0.02, sea.y + 0.5 + ragged * 1.6, above)) * (0.95 - 0.25 * since * met));
      // Large patches, small patches, and single grains of quartz, of shell and of dark rock
      float patchy = fbm2(p * 0.045 + 2.0), small = fbm2(p * 0.6); vec3 tone = mix(vec3(0.70, 0.50, 0.29), vec3(0.88, 0.70, 0.46), smoothstep(0.25, 0.7, patchy * 0.6 + small * 0.4));
      tone = mix(tone, tone * vec3(1.05, 0.98, 0.9), ripplesAt(p)); tone *= 0.93 + 0.14 * vn(p * 2.3);
      ${detailed ? `vec2 g = askew2 * p * 15.0; float h = hash12(floor(g)), h2 = hash12(floor(askew2 * g * 2.1 + 7.0)); vec3 grains = vec3(1.0 + (h - 0.5) * 0.34 + (h2 - 0.5) * 0.3); grains = mix(grains, vec3(1.5, 1.42, 1.3), step(0.94, h2)); grains = mix(grains, vec3(0.4, 0.34, 0.3), step(0.965, h)); grains = mix(grains, vec3(1.3, 0.92, 0.78), step(0.98, hash12(floor(g * 0.5)))); tone *= mix(vec3(1.0), grains, close);` : ""}
      // Pebbles and crumbs of shell, most of them in a line that the last flood has left
      vec2 c = floor(p * 1.7), q = fract(p * 1.7) - 0.5; vec2 own = hash22(c); float crumb = step(0.955 - 0.16 * exp(-pow((above - sea.y - 0.35) * 2.5, 2.0)), own.x) * smoothstep(0.17, 0.11, length((q - (own - 0.5) * 0.5) * vec2(1.0, 0.7 + own.y))); tone = mix(tone, mix(vec3(0.32, 0.29, 0.27), vec3(0.94, 0.86, 0.78), step(0.5, own.y)), crumb * 0.85);
      tone *= mix(vec3(1.0), vec3(0.47, 0.40, 0.35), wetness);
      // Foam that stays behind at the highest line and sinks into the sand
      float lace = netOf(p * vec2(0.8, 1.1) + fbm2(p * 0.7) * 2.0) * smoothstep(0.35, 0.6, vn(p * 1.3)) * met * exp(-since * 5.0) * (1.0 - under); tone = mix(tone, vec3(0.9), lace * 0.55);
      diffuseColor.rgb = tone;`,
    rough: "roughnessFactor = mix(mix(0.96, 0.5, wetness), 0.07, film * 0.95);",
    normal: /* glsl */ `{ float e = max(0.05, dot_ * 1.2), loose = 1.0 - 0.93 * wetness, h0 = highAt(p, loose); vec3 slope = vec3(highAt(p + vec2(e, 0.0), loose) - h0, 0.0, highAt(p + vec2(0.0, e), loose) - h0) / e; slope *= 1.0 - smoothstep(60.0, 240.0, far); ${leaned} }`,
    light: /* glsl */ `
      ${detailed ? `{ // A few grains face the sun just now.
        vec2 s = floor(askew2 * p * 9.0); vec2 r = hash22(s) * 2.0 - 1.0; vec3 facing = normalize(vec3(r.x * 0.9, 1.0, r.y * 0.9)), half_ = normalize(normalize(cameraPosition - vPlace) + normalize(vec3(-0.38, 0.69, 0.61))); totalEmissiveRadiance += vec3(1.0, 0.93, 0.78) * pow(max(dot(facing, half_), 0.0), 900.0) * step(0.55, hash12(s + 31.0)) * (1.0 - wetness) * close * 1.6; }` : ""}
      if (under > 0.0) { vec2 r = p * 0.42 + vec2(vn(p * 0.6 + time * 0.25), vn(p * 0.6 + 9.0 - time * 0.22)) * 0.9; float net = pow(netOf(r + time * 0.05), 2.0) * 0.6 + pow(netOf(r * 1.7 - time * 0.07), 2.0) * 0.4, deep = max(0.0, sea.x - above); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.9, 1.0, 0.85) * net * under * smoothstep(0.1, 1.2, deep) * exp(-deep * 0.35) * 1.5; }`,
  });
  return material;
}
