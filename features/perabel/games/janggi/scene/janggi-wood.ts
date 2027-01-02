import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { JanggiLayout } from "@/features/perabel/games/janggi/scene/janggi-layout";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { sheet } from "@/features/perabel/games/table/stage/textures";

/**
 * One wide plank of an old hardwood tree, sawn flat, in two pictures that are painted once: its colour, and its height,
 * gloss, silk and the traces of many matches. The rings of the trunk come up as tall arches, so the grain never repeats.
 */
const plank = (relief: boolean) => /* glsl */ `
varying vec2 vUv; ${noise}
float n2(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), u.x), u.y); }
float fbm2(vec2 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 5; i++) { sum += n2(p) * part; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; part *= 0.5; } return sum; }
vec3 tone(int hex) { vec3 c = vec3(float(hex >> 16 & 255), float(hex >> 8 & 255), float(hex & 255)) / 255.0; return pow(c, vec3(2.2)); }
/** Hair-thin scratches of many directions, each broken off somewhere. */
float scratch(vec2 p, float turn, float many) {
  p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p; p.x += 0.05 * sin(p.y * 1.7 + turn * 9.0);
  float line = floor(p.x * many), at = fract(p.x * many), luck = hash12(vec2(line, turn * 31.0));
  float lasts = smoothstep(0.62, 0.7, n2(vec2(line * 3.7, p.y * (0.25 + luck) + luck * 40.0)));
  return step(0.86, luck) * lasts * (1.0 - smoothstep(0.0, 0.05, abs(at - 0.5)));
}
void main() {
  vec2 p = vUv * 10.0;
  vec2 bend = vec2(fbm2(p * vec2(0.42, 0.16) + 3.0), fbm2(p * vec2(0.36, 0.14) + 19.0)) - 0.48;
  // The plank cuts the rings of a trunk that leans a little: arches in the middle, straight grain at the sides
  float x = p.x - 4.6 + bend.x * 1.3, lean = 0.55 + p.y * 0.19 + bend.y * 1.6;
  float around = sqrt(x * x + lean * lean * 1.5) + 0.09 * (fbm2(p * vec2(1.7, 0.45) + bend * 3.0) - 0.48);
  float ring = around * 4.6 + 1.1 * fbm2(vec2(around * 1.1, 4.0)), year = floor(ring), turn = fract(ring), luck = hash12(vec2(year, 11.0));
  float late = smoothstep(0.25, 0.86, turn) * (1.0 - smoothstep(0.9, 1.0, turn)) * (0.4 + 0.6 * luck), early = smoothstep(0.34, 0.02, turn) * (0.5 + 0.5 * luck);
  // Fibres, and the open pores which such a tree lays down in spring
  vec2 along = vec2(p.x + bend.x * 0.5, p.y);
  float fibre = n2(vec2(along.x * 66.0, p.y * 1.5 + luck * 9.0)) * 0.6 + n2(vec2(along.x * 143.0, p.y * 2.9)) * 0.4;
  float pore = smoothstep(0.66, 0.9, n2(vec2(along.x * 88.0, p.y * 5.2 + 31.0))) * (0.16 + 0.84 * early);
  float cloud = fbm2(p * vec2(0.55, 0.28) + 41.0), oil = fbm2(p * 1.05 + 77.0), silk = n2(vec2(along.x * 2.6 + 3.0, p.y * 0.5 + fbm2(p * 0.7) * 2.4));
  float worn = scratch(p, 0.5, 9.0) + scratch(p + 3.0, 1.9, 7.0) + scratch(p + 8.0, 2.7, 8.0);
  // Small dents where pieces have been put down for years
  vec2 dents = cellsTile(p * 3.1, vec2(31.0)); float dent = smoothstep(0.16, 0.04, dents.x) * step(0.72, hash12(floor(p * 0.9) + 3.0));
${relief ? /* glsl */ `
  float high = 0.5 + 0.17 * (fibre - 0.5) - 0.2 * late - 0.34 * pore - 0.16 * dent - 0.12 * worn;
  gl_FragColor = vec4(high, 0.4 + 0.3 * (oil - 0.48) + 0.24 * pore + 0.05 * late + 0.14 * worn, silk, clamp(worn, 0.0, 1.0));` : /* glsl */ `
  vec3 c = mix(tone(0xB98648), tone(0xCDA063), smoothstep(0.25, 0.7, cloud));
  c = mix(c, tone(0xDDB878), 0.3 * smoothstep(0.5, 0.95, silk) * (1.0 - late));
  c = mix(c, tone(0x95653A), late * 0.62);
  c *= 0.93 + 0.14 * fibre;
  c = mix(c, tone(0x6B3F1B), pore * 0.46);
  c *= 0.95 + 0.1 * oil;
  c = mix(c, tone(0xE2BC80), worn * 0.16);
  c *= 1.0 - 0.1 * dent;
  gl_FragColor = vec4(c, 1.0);`}
}`;

/** The letters and numbers at the edge, as ink on nothing. */
function coordinates({ width, height, flipped }: JanggiLayout, columns: string) {
  const size = 2048, x = size / (width + 1), y = size / (height + 1), { context: c, texture } = sheet(size);
  c.fillStyle = "#000"; c.fillRect(0, 0, size, size);
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
  // The picture is square and the board is not.
  const write = (text: string, at: number, down: number) => { c.save(); c.translate(at, down); c.scale((height + 1) / (width + 1), 1); c.font = `600 ${Math.round(y * 0.25)}px "Times New Roman", Georgia, serif`; c.fillText(text, 0, 0); c.restore(); };
  for (let i = 0; i < width; i++) write(columns[flipped ? width - 1 - i : i], (i + 1) * x, size - y * 0.27);
  for (let i = 0; i < height; i++) write(String(flipped ? i + 1 : height - i), x * 0.25, (i + 1) * y);
  texture.colorSpace = THREE.NoColorSpace;
  texture.generateMipmaps = true;
  return texture;
}

const given = "varying vec3 vWoodAt, vWoodUp, vWoodX, vWoodZ;";
const face = /* glsl */ `
uniform sampler2D woodMap, reliefMap, inkMap; uniform float unit, sweep, sweepPower, relief, fine, waveFar, wavePower, tintFar, tintPower, nearPower; uniform vec2 board, waveAt, tintAt; uniform vec3 lampWay, waveTone, tintTone, nearTone;
float woodHigh, inkHere, grooveHere; vec2 woodUv, grooveWay; bool onTop;
${noise}
/** The nearest ruled line: how far its middle is (x), how wide it is (y), and the way to it (zw). All in cells. */
vec4 ruled(vec2 g) {
  const vec2 last = vec2(8.0, 9.0); vec2 near = clamp(floor(g + 0.5), vec2(0.0), last), off = g - near, in_ = clamp(g, vec2(0.0), last);
  vec2 wide = mix(vec2(0.0165), vec2(0.0255), step(last * 0.5 - 0.5, abs(near - last * 0.5)));
  // Each line ends where the next one crosses it.
  vec2 a = vec2(off.x, g.y - in_.y), b = vec2(g.x - in_.x, off.y); float da = length(a) - wide.x, db = length(b) - wide.y;
  vec4 best = da < db ? vec4(length(a), wide.x, a) : vec4(length(b), wide.y, b);
  for (int k = 0; k < 2; k++) {
    // The two diagonals of each palace
    vec2 p = g - vec2(4.0, k == 0 ? 1.0 : 8.0);
    for (int s = 0; s < 2; s++) { vec2 way = vec2(0.70711, s == 0 ? 0.70711 : -0.70711), d = p - way * clamp(dot(p, way), -1.41421, 1.41421); float far = length(d); if (far - 0.0165 < best.x - best.y) best = vec4(far, 0.0165, d); }
  }
  return best;
}`;
const colour = /* glsl */ `
{
  vec3 up = normalize(vWoodUp); onTop = up.y > 0.985;
  // The pictures are laid over the edges, so the grain runs on down the sides.
  vec2 over = vWoodAt.xz - up.xz * vWoodAt.y * (1.0 - up.y);
  woodUv = vec2(over.x, -over.y) / board + 0.5;
  vec3 timber = texture2D(woodMap, woodUv).rgb; vec4 made = texture2D(reliefMap, woodUv);
  woodHigh = made.r; inkHere = grooveHere = 0.0; grooveWay = vec2(0.0);
  vec2 g = vWoodAt.xz / unit + vec2(4.0, 4.5);
  if (up.y > 0.5) {
    vec4 line = ruled(g); float w = max(length(fwidth(g)) * 0.71, 1e-5), rough = (noise3(vec3(g * 27.0, 9.0)) - 0.5) * 0.004, press = 0.9 + 0.2 * noise3(vec3(g * 2.3, 4.0));
    float half_ = max(line.y * press + rough, w * 0.5);
    inkHere = (1.0 - smoothstep(half_ - w * 0.7 - 0.0015, half_ + w * 0.7 + 0.0015, line.x)) * min(1.0, line.y * press / max(w * 0.5, 1e-5) + 0.35);
    // The line was cut with a knife before the ink went in: its walls lean, and the one next to the lamp keeps the light away.
    float wall = smoothstep(half_ * 2.1, half_ * 0.7, line.x) * smoothstep(0.0, half_ * 0.55, line.x); grooveHere = wall * fine; grooveWay = normalize(line.zw + 1e-6);
    float lit = dot(grooveWay, lampWay.xz);
    timber *= 1.0 + grooveHere * (lit > 0.0 ? 0.34 : 0.5) * lit;
    vec3 ink = mix(vec3(0.030, 0.0125, 0.0072), vec3(0.058, 0.026, 0.012), made.b); ink *= 1.0 + 0.9 * max(0.0, lit) * smoothstep(0.35, 1.0, line.x / half_) * fine;
    timber = mix(timber, ink, clamp(inkHere, 0.0, 1.0) * (0.9 + 0.1 * press));
    timber = mix(timber, ink, texture2D(inkMap, woodUv).r * 0.62);
    inkHere = max(inkHere, texture2D(inkMap, woodUv).r * 0.5);
    // Hands have polished the middle and worn the edges pale; the oil is darkest between the two.
    vec2 out_ = abs(vWoodAt.xz) / board * 2.0; float edge = max(out_.x, out_.y), patch_ = noise3(vec3(vWoodAt.xz * 1.9, 2.0));
    timber *= 1.07 - 0.2 * smoothstep(0.3, 1.25, length(out_)) - 0.1 * smoothstep(0.86, 0.985, edge) * patch_;
  } else timber *= 0.84 - 0.16 * smoothstep(0.0, 0.6, -vWoodAt.y);
  // The rounded edge is bare where it was touched most. It catches the lamp at the back and at the left.
  float bevel = smoothstep(0.995, 0.8, up.y) * smoothstep(0.03, 0.4, up.y), side = dot(normalize(up.xz + 1e-5), -lampWay.xz), touch = noise3(vec3(vWoodAt.xz * 2.7, vWoodAt.y * 6.0));
  timber = mix(timber, timber * 1.25 + vec3(0.035, 0.022, 0.008), bevel * smoothstep(0.42, 0.72, touch) * 0.8);
  timber *= 1.0 + bevel * (side > 0.0 ? 0.5 : 0.36) * side;
  // The lamps of the table are warm and strong; this keeps the yellow brown of the wood as it was mixed.
  diffuseColor.rgb = timber * vec3(0.63, 0.545, 0.49);
}`;
const light = /* glsl */ `
{
  float along = dot(vWoodAt.xz / board, vec2(0.78, 0.62)), pass = exp(-pow((along - sweep) * 5.2, 2.0)) * sweepPower;
  float caught = 0.5 + 0.9 * smoothstep(0.35, 0.65, woodHigh); vec3 glow = vec3(1.0, 0.9, 0.7) * pass;
  if (wavePower > 0.001) { float far = distance(vWoodAt.xz, waveAt) - waveFar; glow += waveTone * wavePower * exp(far > 0.0 ? -far * far * 30.0 : -far * far * 3.0); }
  if (tintPower > 0.001) { float far = distance(vWoodAt.xz, tintAt) - tintFar + (noise3(vec3(vWoodAt.xz * 1.4, 7.0)) - 0.5) * 1.4; glow += tintTone * tintPower * smoothstep(0.9, -0.9, far); }
  glow += nearTone * nearPower * smoothstep(0.33, 0.5, vWoodAt.z / board.y) * smoothstep(0.52, 0.36, abs(vWoodAt.x / board.x));
  totalEmissiveRadiance += diffuseColor.rgb * glow * caught * (1.0 - 0.7 * inkHere);
}`;

export type Wood = ReturnType<typeof createWood>;
/** The board: a thick plank on which the lines and the coordinates are worked out for each pixel, so they stay sharp from everywhere. */
export function createWood({ bake, compact, graphics, own }: Stage, parent: THREE.Object3D, layout: JanggiLayout, columns: string) {
  const { across, deep, thickness, cell } = layout, size = compact && !graphics.colorGrade ? 1024 : 2048;
  const pictures = [bake(plank(false), size, true), bake(plank(true), size)], ink = coordinates(layout, columns);
  const uniforms = {
    woodMap: { value: pictures[0].texture }, reliefMap: { value: pictures[1].texture }, inkMap: { value: ink }, unit: { value: cell }, board: { value: new THREE.Vector2(across, deep) },
    sweep: { value: -2 }, sweepPower: { value: 0 }, relief: { value: graphics.textures ? 1 : 0.6 }, fine: { value: graphics.textures ? 1 : 0.7 },
    /** A ring of light that runs over the wood, and a colour that spreads in it. */
    waveAt: { value: new THREE.Vector2() }, waveFar: { value: 0 }, wavePower: { value: 0 }, waveTone: { value: new THREE.Color(0xffd690) },
    tintAt: { value: new THREE.Vector2() }, tintFar: { value: 0 }, tintPower: { value: 0 }, tintTone: { value: new THREE.Color() },
    /** A glow at the edge of the one whose turn it is. */
    nearPower: { value: 0 }, nearTone: { value: new THREE.Color() },
    // Away from the lamp, which stands at the back left in every place.
    lampWay: { value: new THREE.Vector3(0.78, 0, 0.62) },
  };
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, clearcoat: graphics.textures ? 0.2 : 0, clearcoatRoughness: 0.46, ...(graphics.lens ? { anisotropy: 0.4, anisotropyRotation: Math.PI / 2 } : {}) }), "plain", { depth: 0, mirror: 0.1 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWoodAt = position; vWoodUp = normal; vWoodX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vWoodZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));");
    shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${face}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(texture2D(reliefMap, woodUv).g + 0.08 + 0.24 * inkHere, 0.22, 1.0);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec2 stepBy = vec2(1.0 / 2048.0, 0.0); float x1 = texture2D(reliefMap, woodUv + stepBy.xy).r - texture2D(reliefMap, woodUv - stepBy.xy).r, z1 = texture2D(reliefMap, woodUv - stepBy.yx).r - texture2D(reliefMap, woodUv + stepBy.yx).r;
        normal = normalize(normal - (vWoodX * x1 + vWoodZ * z1) * relief * 0.6 - (vWoodX * grooveWay.x + vWoodZ * grooveWay.y) * grooveHere * 0.55); }`)
      .replace("#include <emissivemap_fragment>", light);
  };
  material.customProgramCacheKey = () => "janggi wood";
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(across, thickness, deep, 6, 0.13).translate(0, -thickness / 2, 0), material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  own([material]);
  return {
    mesh, uniforms,
    /** Puts out every light that runs over the wood. */
    still() { uniforms.sweepPower.value = uniforms.wavePower.value = uniforms.tintPower.value = 0; },
    dispose() { for (const picture of pictures) picture.dispose(); ink.dispose(); },
  };
}
