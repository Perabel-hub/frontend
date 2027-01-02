import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FRAME, GOLD, HALF, isCorner, LINES, MIDDLE, sides, SIDE_Z, sideWide, sideX, SPOTS, spotAt, THICK, WELL, wellAt } from "@/features/perabel/games/yutnori/yut-config";
import { paintOrnament } from "@/features/perabel/games/yutnori/scene/yut-ornaments";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** Where the wooden frame begins, how high it stands above the paper, and the tray in front of the board. */
const INNER = FRAME - 0.36, RAIL = 0.1, TRAY = { z: 4.53, d: 1.44, w: 9.9 };
export const TRAY_BACK = TRAY.z - TRAY.d / 2;

const helpers = /* glsl */ `
varying vec2 vUv; ${noise}
float n2(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), u.x), u.y); }
float fbm2(vec2 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 5; i++) { sum += n2(p) * part; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; part *= 0.5; } return sum; }`;
/** Old walnut, sawn along the trunk. Red to blue is its colour; its height lies in alpha. */
const walnut = /* glsl */ `${helpers}
void main() {
  vec2 p = vUv * vec2(4.0, 10.0); vec2 bend = vec2(fbm2(p * vec2(0.5, 0.2) + 3.0), fbm2(p * vec2(0.5, 0.17) + 19.0)) - 0.48;
  float ring = (p.x + bend.x * 1.9 + 0.35 * sin(p.y * 0.5 + bend.y * 5.0)) * 4.6, year = floor(ring), turn = fract(ring), luck = hash12(vec2(year, 11.0)), late = smoothstep(0.3, 0.86, turn) * (1.0 - smoothstep(0.9, 1.0, turn)) * (0.35 + 0.65 * luck);
  float fibre = n2(vec2((p.x + bend.x * 0.4) * 60.0, p.y * 1.6)) * 0.6 + n2(vec2(p.x * 130.0, p.y * 3.0)) * 0.4, pore = smoothstep(0.64, 0.9, n2(vec2((p.x + bend.x * 0.4) * 84.0, p.y * 4.6 + 31.0))), cloud = fbm2(p * vec2(0.6, 0.3) + 41.0), silk = fbm2(vec2(p.x * 2.0, p.y * 0.8 + 7.0));
  vec3 c = mix(vec3(0.088, 0.036, 0.017), vec3(0.17, 0.076, 0.033), smoothstep(0.25, 0.75, cloud)); c = mix(c, vec3(0.05, 0.02, 0.011), late * 0.7); c *= 0.82 + 0.34 * fibre; c = mix(c, vec3(0.03, 0.012, 0.008), pore * 0.5); c *= 0.9 + 0.25 * silk;
  gl_FragColor = vec4(c, clamp(0.55 + 0.2 * (fibre - 0.5) - 0.2 * late - 0.35 * pore, 0.0, 1.0));
}`;
/** Hanji: long mulberry fibres that lie over each other, thicker and thinner like clouds. */
const hanji = /* glsl */ `${helpers}
float strands(vec2 p, float turn, float luck) { p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p; p.x += 0.5 * (fbm2(p * 0.7 + luck) - 0.5) * 2.2; float row = floor(p.x * 3.0), at = fract(p.x * 3.0) - 0.5, pick = hash12(vec2(row, luck)); float wave = 0.3 * sin(p.y * (1.0 + pick * 2.0) + pick * 20.0); return (1.0 - smoothstep(0.0, 0.05 + 0.05 * pick, abs(at - wave))) * smoothstep(0.5, 0.62, n2(vec2(row * 7.3 + luck, p.y * 0.55 + pick * 30.0))); }
void main() {
  vec2 p = vUv * 22.0; float web = 0.0; for (int i = 0; i < 9; i++) { float k = float(i); web += strands(p * (0.8 + 0.1 * k), k * 0.7 + 0.3, k * 5.1 + 2.0) * (0.5 + 0.5 * hash12(vec2(k, 3.0))); }
  float cloud = fbm2(p * 0.32 + 9.0), pulp = fbm2(p * 2.7), fine = n2(p * 21.0), gone = smoothstep(0.55, 0.9, fbm2(p * 0.18 + 50.0));
  vec3 c = mix(vec3(0.50, 0.375, 0.225), vec3(0.62, 0.49, 0.31), smoothstep(0.25, 0.72, cloud)); c *= 0.94 + 0.1 * pulp; c += vec3(0.085, 0.075, 0.055) * min(1.0, web * 0.8); c = mix(c, vec3(0.40, 0.27, 0.14), gone * 0.3); c *= 0.985 + 0.03 * fine;
  // Here and there a dark fibre of bark was left in the pulp.
  float bark = strands(p * 1.3 + 40.0, 1.1, 71.0) * step(0.86, hash12(floor(p * 0.32))); c = mix(c, vec3(0.3, 0.18, 0.09), bark * 0.5);
  gl_FragColor = vec4(c, clamp(0.4 + 0.3 * min(1.0, web * 0.7) + 0.25 * (pulp - 0.5) + 0.08 * fine, 0.0, 1.0));
}`;

type C = CanvasRenderingContext2D;
/** What is painted on the paper: ink in red, gold leaf in green, and the pigments in a picture of their own. */
function paintings(size: number, start: string) {
  const layer = () => { const canvas = document.createElement("canvas"); canvas.width = canvas.height = size; const c = canvas.getContext("2d", { willReadFrequently: true })!; c.lineCap = c.lineJoin = "round"; return c; };
  const unit = size / (FRAME * 2), px = (v: number) => (v + FRAME) * unit, ink = layer(), gold = layer(), paint = layer();
  for (const c of [ink, gold]) { c.fillStyle = "#000"; c.fillRect(0, 0, size, size); c.fillStyle = c.strokeStyle = "#fff"; }
  let now = 4711; const random = () => (now = now * 16807 % 2147483647) / 2147483647;
  /** One stroke of a wide, half-dry brush between two places: many hairs that begin and end where they like. */
  const stroke = (c: C, a: [number, number], b: [number, number], wide: number, dark: number, hairs: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], far = Math.hypot(dx, dy), nx = -dy / far, ny = dx / far, sway = (random() - 0.5) * wide * 0.3;
    for (let i = 0; i < hairs; i++) {
      const u = (i + 0.5) / hairs * 2 - 1, off = u * wide / 2, from = random() * 0.03 + Math.abs(u) ** 4 * 0.03, to = 1 - random() * 0.035 - Math.abs(u) ** 4 * 0.03, gap = random() < 0.22 ? 0.3 + random() * 0.5 : 2;
      c.globalAlpha = dark * (0.5 + 0.5 * random()) * (1 - 0.3 * u * u); c.lineWidth = wide / hairs * unit * (1.3 + random());
      for (const [p, q] of gap < 1 ? [[from, gap], [gap + 0.03 + random() * 0.1, to]] : [[from, to]]) { if (q <= p) continue; c.beginPath(); c.moveTo(px(a[0] + dx * p + nx * off), px(a[1] + dy * p + ny * off)); c.quadraticCurveTo(px(a[0] + dx * (p + q) / 2 + nx * (off + sway)), px(a[1] + dy * (p + q) / 2 + ny * (off + sway)), px(a[0] + dx * q + nx * off), px(a[1] + dy * q + ny * off)); c.stroke(); }
    }
    c.globalAlpha = 1;
  };
  for (const line of LINES) { const a = spotAt(line[0]), b = spotAt(line.at(-1)!); stroke(ink, a, b, 0.13, 1, 26); if (line.length > 6) for (const s of [-1, 1]) { const off = 0.115 * s / Math.SQRT2, sign = Math.sign((b[0] - a[0]) * (b[1] - a[1])); gold.lineWidth = unit * 0.016; gold.globalAlpha = 0.85; gold.beginPath(); gold.moveTo(px(a[0] + off), px(a[1] - off * sign)); gold.lineTo(px(b[0] + off), px(b[1] - off * sign)); gold.stroke(); gold.globalAlpha = 1; } }
  // The lines end where a hollow was turned out of the board.
  for (const c of [ink, gold]) { c.fillStyle = "#000"; for (const spot of SPOTS) { const [x, z] = spotAt(spot); c.beginPath(); c.arc(px(x), px(z), unit * (isCorner(spot) ? 0.52 : 0.36), 0, 7); c.fill(); } c.fillStyle = "#fff"; }
  // A double border, its corners turned in like those of an old chest
  for (const [far, wide, c] of [[INNER - 0.1, 0.02, gold], [INNER - 0.045, 0.045, gold]] as [number, number, C][]) { c.lineWidth = wide * unit; c.strokeRect(px(-far), px(-far), far * 2 * unit, far * 2 * unit); }
  // The four fields between the ways: a round of lotus and vine, washed in teal and red, with clouds beside it
  const field = (x: number, z: number, colour: string) => {
    paint.globalAlpha = 0.3; paint.fillStyle = colour; const blot = paint.createRadialGradient(px(x), px(z), 0, px(x), px(z), unit * 0.8); blot.addColorStop(0, colour); blot.addColorStop(0.75, colour); blot.addColorStop(1, `${colour}00`); paint.fillStyle = blot; paint.fillRect(px(x - 0.8), px(z - 0.8), unit * 1.6, unit * 1.6); paint.globalAlpha = 1; paint.fillStyle = colour; paintOrnament(paint, "roundel", px(x), px(z), unit * 0.72); paint.globalAlpha = 1;
    ink.globalAlpha = 0.11; paintOrnament(ink, "roundel", px(x + 0.008), px(z + 0.01), unit * 0.72); ink.globalAlpha = 1;
  };
  const at = HALF * 0.64; field(0, -at, "#1d5b58"); field(at, 0, "#8a2a1c"); field(-at, 0, "#8a2a1c"); field(0, at, "#1d5b58");
  for (const [x, z, r] of [[-1.02, -2.72, 0.33], [1.02, -2.72, 0.33], [-2.72, -0.98, 0.3], [2.72, -0.98, 0.3], [-2.72, 0.98, 0.3], [2.72, 0.98, 0.3], [-1.02, 2.72, 0.33], [1.02, 2.72, 0.33]]) { gold.globalAlpha = 0.95; paintOrnament(gold, "cloud", px(x), px(z), unit * r); gold.globalAlpha = 1; }
  // What lies in the hollows
  for (const spot of SPOTS) {
    const [x, z] = spotAt(spot), corner = isCorner(spot);
    if (!corner) { ink.globalAlpha = 0.34; paintOrnament(ink, "flower", px(x), px(z), unit * 0.15); ink.globalAlpha = 1; continue; }
    const red = spot === 0 || spot === 10, tone = spot === 22 ? "#8f2a1e" : red ? "#8f2a1e" : "#1f5a58"; paint.fillStyle = tone; paint.globalAlpha = 0.9; paint.beginPath(); paint.arc(px(x), px(z), unit * 0.4, 0, 7); paint.fill(); paint.globalAlpha = 1;
    if (spot === 0) { gold.font = `900 ${Math.round(unit * (start.length > 3 ? 0.66 / start.length * 1.5 : 0.28))}px "Nanum Myeongjo", "Noto Serif KR", "Batang", "Yu Mincho", Georgia, serif`; gold.textAlign = "center"; gold.textBaseline = "middle"; gold.fillText(start, px(x), px(z + 0.01), unit * 0.66); gold.lineWidth = unit * 0.014; gold.beginPath(); gold.arc(px(x), px(z), unit * 0.37, 0, 7); gold.stroke(); }
    else paintOrnament(gold, spot === 22 ? "centre" : "lattice", px(x), px(z), unit * (spot === 22 ? 0.4 : 0.34));
  }
  const a = ink.getImageData(0, 0, size, size).data, b = gold.getImageData(0, 0, size, size).data, data = new Uint8Array(size * size * 2);
  for (let i = 0; i < size * size; i++) { data[i * 2] = a[i * 4]; data[i * 2 + 1] = b[i * 4]; }
  const lines = new THREE.DataTexture(data, size, size, THREE.RGFormat), colours = new THREE.CanvasTexture(paint.canvas); lines.unpackAlignment = 1; lines.needsUpdate = true; colours.flipY = false; colours.colorSpace = THREE.SRGBColorSpace;
  for (const map of [lines, colours]) { map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; }
  return { lines, colours };
}

const given = "attribute float part; varying vec3 vAt, vUp, vX, vZ; varying float vPart;", seen = given.replace("attribute float part; ", "");
const face = /* glsl */ `
uniform sampler2D walnut, hanji, lines, colours; uniform vec3 gold, lampWay, waveTone; uniform vec2 waveAt; uniform vec4 wells[16]; uniform float fine, waveFar, wavePower, edgePower, edgeAt, sweep, sweepPower, spread, warm; uniform int wellCount;
float high, polish, metal, inkOn; vec2 slopeWay;
${noise}
/** The nearest spot: its middle, and whether it is a corner or the centre (1) or an ordinary one (0). */
vec3 spotNear(vec2 p) {
  const float H = ${HALF.toFixed(4)}; float step_ = H * 0.4, third = H / 3.0; vec2 s = clamp(floor((p + H) / step_ + 0.5), 0.0, 5.0) * step_ - H, a = vec2(s.x, p.y > 0.0 ? H : -H), b = vec2(p.x > 0.0 ? H : -H, s.y);
  float d1 = clamp(floor((p.x + p.y) * 0.5 / third + 0.5), -3.0, 3.0) * third, d2 = clamp(floor((p.x - p.y) * 0.5 / third + 0.5), -3.0, 3.0) * third; vec2 c = vec2(d1, d1), d = vec2(d2, -d2), best = a;
  if (distance(p, b) < distance(p, best)) best = b; if (distance(p, c) < distance(p, best)) best = c; if (distance(p, d) < distance(p, best)) best = d;
  return vec3(best, step(abs(abs(best.x) - abs(best.y)), 0.01) * (step(length(best), 0.01) + step(H - 0.01, abs(best.x))));
}`;
const colour = /* glsl */ `
{
  vec3 up = normalize(vUp); vec2 p = vAt.xz - vec2(0.0, ${MIDDLE.toFixed(3)}); vec3 c; high = 0.0; metal = 0.0; inkOn = 0.0; slopeWay = vec2(0.0); float touch = noise3(vec3(vAt.xz * 2.3, vAt.y * 4.0));
  if (vPart < 0.5 && up.y > 0.5) {
    vec2 uv = p / ${(FRAME * 2).toFixed(3)} + 0.5; vec4 paper = texture2D(hanji, uv); c = paper.rgb; high = paper.a * 0.4; polish = 0.86 - 0.1 * paper.a;
    vec2 drawn = texture2D(lines, uv).rg; vec4 wash = texture2D(colours, uv);
    vec3 s = spotNear(p); vec2 off = p - s.xy; float r = length(off), wide = mix(0.315, 0.47, s.z), w = fwidth(r) + 1e-4, in_ = 1.0 - smoothstep(wide - w, wide + w, r);
    // Ink soaks in along the fibres, and the pigments let the paper shine through.
    float soak = smoothstep(0.03, 0.5, drawn.r) * (0.74 + 0.26 * paper.a) * (1.0 - in_); c = mix(c, wash.rgb * (0.7 + 0.45 * paper.a), wash.a * (1.0 - in_) * 0.9); c = mix(c, vec3(0.045, 0.019, 0.010), soak * 0.94); inkOn = soak;
    float leaf = drawn.g * (1.0 - in_ * (1.0 - s.z)); vec3 foil = gold * (0.72 + 0.5 * noise3(vec3(p * 17.0, 1.0)));
    // Old paper is darker towards its border, and worn pale in the middle where the sticks fall.
    float edge = max(abs(p.x), abs(p.y)); c *= 1.03 - 0.17 * smoothstep(2.9, ${INNER.toFixed(3)}, edge) - 0.06 * touch;
    // A hollow: turned wood below, a raised ring round it, and the far wall in the light of the lamp
    if (r < wide + 0.1) {
      vec3 wood = texture2D(walnut, uv * vec2(2.4, 1.0) + s.xy * 0.13).rgb; vec3 floor_ = mix(mix(vec3(0.22, 0.105, 0.036), wood * 1.6, 0.42), wash.rgb * 0.5, s.z * wash.a); float u = r / wide, bowl = smoothstep(0.66, 1.0, u) * in_;
      floor_ *= 0.74 + 0.5 * texture2D(walnut, uv * vec2(4.0, 1.7)).a; floor_ = mix(floor_, vec3(0.06, 0.026, 0.012), drawn.r * (1.0 - s.z) * 0.9); c = mix(c, floor_, in_);
      vec2 out_ = off / max(r, 1e-4); float lit = dot(out_, lampWay.xz); c *= 1.0 + bowl * (0.55 * max(0.0, lit) - 0.62 * max(0.0, -lit)); c *= 1.0 - 0.26 * smoothstep(0.55, 1.05, u + 0.34 * max(0.0, -lit)) * in_; slopeWay += out_ * bowl * 1.25;
      float rim = mix(0.036, 0.058, s.z), ring = 1.0 - smoothstep(rim - w, rim + w, abs(r - wide - rim * 0.55)), round_ = (r - wide - rim * 0.55) / rim; c = mix(c, mix(wood * 0.7, foil * 0.8, s.z), ring); metal = ring * s.z; slopeWay -= out_ * ring * clamp(round_, -1.0, 1.0) * 1.1 * -1.0; polish = mix(polish, mix(0.42, 0.3, s.z), max(ring, in_));
      // The paper next to the ring lies in its shade.
      c *= 1.0 - 0.3 * (1.0 - smoothstep(wide + rim * 1.5, wide + 0.12, r)) * (1.0 - in_) * (1.0 - ring) * (0.5 + 0.5 * max(0.0, lit));
    }
    c = mix(c, foil, leaf * 0.9); metal = max(metal, leaf * 0.72); polish = mix(polish, 0.36, leaf);
    // The frame stands above the paper and keeps the light of the lamp from it.
    vec2 back = vec2(${INNER.toFixed(3)}) + p; c *= 1.0 - 0.42 * exp(-max(0.0, back.x) * 9.0) - 0.42 * exp(-max(0.0, back.y) * 9.0) - 0.12 * exp(-max(0.0, ${INNER.toFixed(3)} - edge) * 14.0);
  } else {
    // Wood: the grain runs along each part, and the joints of the frame are mitred.
    bool along = vPart > 1.5 || (vPart > 0.5 ? abs(p.x) < abs(p.y) : false); vec2 q = along ? vec2(vAt.z + vAt.y, vAt.x) : vec2(vAt.x + vAt.y, vAt.z); vec2 uv = q / vec2(4.0, 10.0) + vec2(vPart * 0.31, 0.4); vec4 wood = texture2D(walnut, uv); c = wood.rgb * (vPart > 1.5 ? 0.36 : 0.42); high = wood.a * 0.32; polish = 0.62 - 0.12 * wood.a + 0.1 * touch; c *= vec3(1.16, 0.96, 0.84);
    float bevel = smoothstep(0.995, 0.8, up.y) * smoothstep(0.05, 0.4, up.y); c = mix(c, c * 2.0 + vec3(0.02, 0.009, 0.003), bevel * smoothstep(0.35, 0.7, touch) * 0.8);
    if (vPart > 0.5 && vPart < 1.5 && up.y > 0.5) {
      float w = fwidth(p.x) + fwidth(p.y) + 1e-4, edge = max(abs(p.x), abs(p.y)), joint = 1.0 - smoothstep(0.0, 0.012 + w, abs(abs(p.x) - abs(p.y))); c *= 1.0 - 0.6 * joint;
      float inlay = 1.0 - smoothstep(0.011 - w * 0.5, 0.011 + w * 0.5, abs(edge - ${((INNER + FRAME) / 2).toFixed(3)})); c = mix(c, gold * 0.9, inlay * 0.9); metal = inlay * 0.8; polish = mix(polish, 0.32, inlay);
    }
    if (vPart > 1.5 && up.y > 0.5) for (int i = 0; i < wellCount; i++) {
      // A well for each piece that waits, and for the same piece once it is home
      vec2 off = vAt.xz - wells[i].xy; float r = length(off), wide = wells[i].z, w = fwidth(r) + 1e-4; if (r > wide + 0.06) continue;
      float in_ = 1.0 - smoothstep(wide - w, wide + w, r), u = r / wide, bowl = smoothstep(0.62, 1.0, u) * in_, ring = 1.0 - smoothstep(0.02 - w, 0.02 + w, abs(r - wide - 0.012)); vec2 out_ = off / max(r, 1e-4); float lit = dot(out_, lampWay.xz);
      c = mix(c, c * 0.5, in_); c *= 1.0 + bowl * (0.8 * max(0.0, lit) - 0.6 * max(0.0, -lit)); slopeWay += out_ * bowl * 1.2; vec3 tone = mix(gold * 0.4, gold * 1.2, wells[i].w); c = mix(c, tone, ring * 0.85); metal = ring * 0.8; polish = mix(polish, 0.34, ring);
    }
  }
  diffuseColor.rgb = c * mix(vec3(1.0), vec3(1.06, 1.0, 0.9), warm);
}`;
const shine = /* glsl */ `
{
  vec2 p = vAt.xz - vec2(0.0, ${MIDDLE.toFixed(3)}); vec3 glow = vec3(0.0);
  if (wavePower > 0.001) { float far = distance(vAt.xz, waveAt) - waveFar; glow += waveTone * wavePower * exp(far > 0.0 ? -far * far * 26.0 : -far * far * 2.6) * (0.55 + 0.9 * metal + 0.5 * inkOn); }
  if (sweepPower > 0.001) glow += vec3(1.0, 0.86, 0.6) * sweepPower * exp(-pow((dot(p / ${FRAME.toFixed(2)}, vec2(0.7, 0.7)) - sweep) * 3.4, 2.0));
  if (spread > 0.001) { float far = length(p - vec2(${HALF.toFixed(3)})) / ${(HALF * 2.9).toFixed(3)}, lit = smoothstep(far - 0.02, far + 0.06, spread * 1.15); glow += waveTone * lit * (inkOn * 1.5 + metal * 0.9 + 0.1) + waveTone * 2.0 * exp(-pow((far - spread * 1.15) * 16.0, 2.0)) * (inkOn + metal * 0.6) * step(spread, 0.97); }
  if (edgePower > 0.001 && vPart > 0.5 && vPart < 1.5) { float way = atan(p.y, p.x) / 6.28318 + 0.5, far = abs(fract(way * 2.0 - edgeAt + 0.5) - 0.5); glow += waveTone * edgePower * (exp(-far * far * 90.0) * 1.4 + 0.18) * (0.4 + 1.6 * metal + 0.3 * high); }
  totalEmissiveRadiance += (diffuseColor.rgb * 0.9 + 0.05) * glow;
}`;

/** Brass fittings for the four corners, each cut out like a cloud. */
function fittings() {
  const r = FRAME, all: THREE.BufferGeometry[] = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.98, 0); s.bezierCurveTo(-1.1, 0.06, -1.06, 0.2, -0.92, 0.2); s.bezierCurveTo(-0.9, 0.3, -0.72, 0.33, -0.66, 0.24); s.bezierCurveTo(-0.58, 0.36, -0.42, 0.34, -0.38, 0.38); s.bezierCurveTo(-0.34, 0.42, -0.36, 0.58, -0.24, 0.66); s.bezierCurveTo(-0.33, 0.72, -0.3, 0.9, -0.2, 0.92); s.bezierCurveTo(-0.2, 1.06, -0.06, 1.1, 0, 0.98); s.lineTo(0, 0);
    const made = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 8 });
    made.rotateX(-Math.PI / 2); made.scale(sx * 0.92, 1, sz * 0.92); if (sx * sz < 0) { if (made.index) made.index.array.reverse(); else flip(made); }
    made.computeVertexNormals(); made.translate(sx * (r - 0.03), RAIL + 0.006, MIDDLE + sz * (r - 0.03)); all.push(made);
  }
  return mergeGeometries(all)!;
}
/** Turns every side of a mirrored shape to the outside again. */
function flip(shape: THREE.BufferGeometry) { for (const name of Object.keys(shape.attributes)) { const { array, itemSize } = shape.getAttribute(name) as THREE.BufferAttribute; for (let i = 0; i < array.length; i += itemSize * 3) for (let k = 0; k < itemSize; k++) { const keep = array[i + itemSize + k]; array[i + itemSize + k] = array[i + itemSize * 2 + k]; array[i + itemSize * 2 + k] = keep; } } }

/** The name of a side, and how many of its pieces are home. */
function createSigns(stage: Stage, parent: THREE.Object3D, count: number, pieces: number) {
  const wide = sideWide(count) - 0.1, high = 0.4, W = Math.round(1024 * Math.min(1, wide / 3)), H = Math.round(W * high / wide), geometry = new THREE.PlaneGeometry(wide, high).rotateX(-Math.PI / 2);
  const all = Array.from({ length: count }, (_, side) => {
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = stage.anisotropy; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
    const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), mesh = new THREE.Mesh(geometry, material); mesh.position.set(sideX(side, count), 0.012, SIDE_Z); mesh.renderOrder = 2; mesh.userData.unlit = true; parent.add(mesh);
    return { canvas, map, material, mesh, drawn: "" };
  });
  return {
    /** Writes what has changed. `lit` is how brightly the side shines whose turn it is. */
    write(side: number, name: string, done: number, lit: boolean) {
      const sign = all[side], key = `${name}/${done}/${lit}`; if (!sign || sign.drawn === key) return; sign.drawn = key;
      const c = sign.canvas.getContext("2d")!, tone = new THREE.Color(sides[side % 4].pale).getStyle(), h = H; c.clearRect(0, 0, W, H);
      if (lit) { const glow = c.createLinearGradient(0, 0, W, 0), line = new THREE.Color(sides[side % 4].glow); for (const [at, a] of [[0, 0], [0.1, 0.3], [0.5, 0.16], [1, 0]]) glow.addColorStop(at, `rgba(${Math.round(line.r * 255)},${Math.round(line.g * 255)},${Math.round(line.b * 255)},${a})`); c.fillStyle = glow; c.fillRect(0, h * 0.04, W, h * 0.92); }
      c.fillStyle = tone; paintOrnament(c, sides[side % 4].emblem, h * 0.56, h * 0.5, h * 0.42);
      // Homes as small lozenges: gilded ones are filled.
      const r = h * 0.13, gap = h * 0.34, from = W - h * 0.3 - (pieces - 1) * gap; for (let i = 0; i < pieces; i++) { const x = from + i * gap; c.beginPath(); c.moveTo(x, h / 2 - r * 1.25); c.lineTo(x + r, h / 2); c.lineTo(x, h / 2 + r * 1.25); c.lineTo(x - r, h / 2); c.closePath(); c.fillStyle = "#f2c868"; c.strokeStyle = i < done ? "#fff0c0" : "#c9a86a"; c.lineWidth = h * 0.035; if (i < done) c.fill(); c.stroke(); }
      c.font = `700 ${Math.round(h * 0.56)}px "Noto Serif KR", "Batang", "Yu Mincho", Georgia, serif`; c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = lit ? "#fff6e0" : "#ecdcc0"; c.shadowColor = "#000"; c.shadowBlur = h * 0.08; const room = from - r - h * 1.3; let text = name; while (text.length > 1 && c.measureText(text).width > room) text = `${text.slice(0, -2).trimEnd()}…`; c.fillText(text, h * 1.12, h * 0.53); c.shadowBlur = 0;
      sign.map.needsUpdate = true;
    },
    dispose() { geometry.dispose(); for (const { map, material } of all) { map.dispose(); material.dispose(); } },
  };
}

export type Board = ReturnType<typeof createBoard>;
/** The board: hanji in a walnut frame with brass corners, and in front of it a tray where the pieces wait. Everything still is painted once. */
export function createBoard(stage: Stage, parent: THREE.Object3D, { start, count, pieces }: { start: string; count: number; pieces: number }) {
  const { bake, compact, graphics, own } = stage, size = compact ? 1024 : 2048, wood = bake(walnut, compact ? 1024 : 2048), paper = bake(hanji, size), { lines, colours } = paintings(compact ? 1536 : 2048, start);
  for (const map of [lines, colours]) map.anisotropy = stage.anisotropy;
  const uniforms = {
    walnut: { value: wood.texture }, hanji: { value: paper.texture }, lines: { value: lines }, colours: { value: colours }, gold: { value: new THREE.Color(GOLD) }, lampWay: { value: new THREE.Vector3(0.78, 0, 0.62) }, fine: { value: graphics.textures ? 1 : 0.5 }, warm: { value: 0 },
    wells: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, wellCount: { value: Math.min(16, count * pieces) },
    /** A ring of light that runs over the board, one that runs round its frame, one that crosses it, and the light that fills all ways at the end. */
    waveAt: { value: new THREE.Vector2() }, waveFar: { value: 0 }, wavePower: { value: 0 }, waveTone: { value: new THREE.Color(0xffc968) }, edgePower: { value: 0 }, edgeAt: { value: 0 }, sweep: { value: -2 }, sweepPower: { value: 0 }, spread: { value: 0 },
  };
  for (let side = 0; side < count; side++) for (let i = 0; i < pieces; i++) { const [x, z] = wellAt(side, count, i, pieces); uniforms.wells.value[side * pieces + i]?.set(x, z, WELL, 0); }
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.7, clearcoat: graphics.textures ? 0.12 : 0, clearcoatRoughness: 0.5 }), "plain", { depth: 0, mirror: 0.06 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; vUp = normal; vPart = part; vX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));");
    shader.fragmentShader = `${seen}\n${shader.fragmentShader}`.replace("void main() {", `${face}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(polish, 0.2, 1.0);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = metal * 0.85;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection, h = high * 0.022 * fine; vec2 dh = vec2(dFdx(h), dFdy(h)); vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(det) * normal - grad); normal = normalize(normal - (vX * slopeWay.x + vZ * slopeWay.y) * 0.62); }`)
      .replace("#include <emissivemap_fragment>", shine)
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a += min(0.5, 0.2 * length(totalEmissiveRadiance));");
  };
  material.customProgramCacheKey = () => "yut board";
  const group = new THREE.Group(); parent.add(group); own([material]);
  const wood_ = (w: number, h: number, d: number, x: number, y: number, z: number, part: number, r: number) => { const made = new RoundedBoxGeometry(w, h, d, 3, r).translate(x, y, z); made.setAttribute("part", new THREE.Float32BufferAttribute(new Float32Array(made.getAttribute("position").count).fill(part), 1)); return made; };
  const beam = FRAME - INNER, high = THICK + RAIL, y = RAIL - high / 2, mid = FRAME - beam / 2;
  const shapes = [wood_(FRAME * 2 - 0.1, THICK, FRAME * 2 - 0.1, 0, -THICK / 2, MIDDLE, 0, 0.02), ...[-1, 1].flatMap((s) => [wood_(FRAME * 2, high, beam, 0, y, MIDDLE + s * mid, 1, 0.045), wood_(beam, high, FRAME * 2, s * mid, y - 0.0015, MIDDLE, 1, 0.045)])];
  const geometry = mergeGeometries(shapes)!; for (const shape of shapes) shape.dispose();
  const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  const tray = new THREE.Mesh(wood_(TRAY.w, THICK, TRAY.d, 0, -THICK / 2, TRAY.z, 2, 0.06), material); tray.castShadow = tray.receiveShadow = true; group.add(tray);
  const brass = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xb98a3e, metalness: 0.9, roughness: 0.34 }), "metal", { depth: 0.6 }), corners = new THREE.Mesh(fittings(), brass); corners.castShadow = corners.receiveShadow = true; group.add(corners); own([brass]);
  const nails = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 12, 8), brass, 12); let n = 0; const matrix = new THREE.Matrix4();
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (const [a, b] of [[0.16, 0.16], [0.68, 0.14], [0.14, 0.68]]) nails.setMatrixAt(n++, matrix.makeScale(1, 0.6, 1).setPosition(sx * (FRAME - a), RAIL + 0.052, MIDDLE + sz * (FRAME - b)));
  nails.castShadow = true; group.add(nails);
  const signs = createSigns(stage, group, count, pieces);
  return {
    group, uniforms, signs,
    /** How far the ring round a well is gilded. */
    gild(side: number, piece: number, much: number) { const well = uniforms.wells.value[side * pieces + piece]; if (well) well.w = much; },
    /** Puts out every light that runs over the board. */
    still() { uniforms.wavePower.value = uniforms.edgePower.value = uniforms.sweepPower.value = uniforms.spread.value = uniforms.warm.value = 0; uniforms.waveTone.value.set(0xffc968); },
    dispose() { wood.dispose(); paper.dispose(); lines.dispose(); colours.dispose(); signs.dispose(); nails.dispose(); },
  };
}
