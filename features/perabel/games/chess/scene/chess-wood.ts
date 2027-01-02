import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** Nine squares wide: eight to play on, and half of one all round. */
const WIDE = 9;
/** So many men that are in the air can throw a soft shade of their own. */
const FLYERS = 8;

/**
 * Maple and walnut in two pictures that are painted once: the colour, and the height, gloss and figure of the wood.
 * Each square is a veneer of its own, cut from another place of the trunk, turned a little and lighter or darker than its neighbours.
 */
const veneer = (relief: boolean) => /* glsl */ `
varying vec2 vUv; ${noise}
float n2(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), u.x), u.y); }
float fbm2(vec2 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 5; i++) { sum += n2(p) * part; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; part *= 0.5; } return sum; }
vec3 tone(int hex) { vec3 c = vec3(float(hex >> 16 & 255), float(hex >> 8 & 255), float(hex & 255)) / 255.0; return pow(c, vec3(2.2)); }
void main() {
  vec2 g = (vUv - 0.5) * ${WIDE.toFixed(1)}, a = abs(g); bool field = max(a.x, a.y) < 4.0;
  vec2 cell = floor(g + 4.0), q; float pale = 0.0, tint = 0.5;
  if (field) {
    pale = mod(cell.x + 7.0 - cell.y, 2.0) < 0.5 ? 1.0 : 0.0;
    vec3 luck = vec3(hash12(cell + 3.1), hash12(cell + 17.7), hash12(cell + 41.3)); tint = luck.z;
    float way = (luck.x - 0.5) * 0.34 + (luck.y > 0.5 ? 3.14159 : 0.0) + (pale < 0.5 ? 1.5708 : 0.0);
    q = mat2(cos(way), -sin(way), sin(way), cos(way)) * (fract(g) - 0.5) + vec2(luck.x * 23.0, luck.y * 37.0) + cell * 3.7;
  } else {
    // The four boards of the frame meet in a mitre, and the grain runs along each of them
    bool across = a.y > a.x; q = across ? vec2(g.y, g.x) : g; q += (across ? (g.y > 0.0 ? 11.0 : 29.0) : (g.x > 0.0 ? 47.0 : 71.0)); tint = 0.42;
  }
  vec2 bend = vec2(fbm2(q * vec2(0.9, 0.24) + 3.0), fbm2(q * vec2(0.8, 0.3) + 19.0)) - 0.48;
  float s = q.x + bend.x * (pale > 0.5 ? 0.5 : 0.8);
  float ring = s * (pale > 0.5 ? 5.0 : 7.5) + 1.3 * fbm2(vec2(s * 1.1, q.y * 0.12)), turn = fract(ring), luck1 = hash12(vec2(floor(ring), 7.0));
  float late = smoothstep(0.1, 0.84, turn) * (1.0 - smoothstep(0.87, 1.0, turn)) * (0.3 + 0.7 * luck1);
  float fibre = n2(vec2(s * 92.0, q.y * 3.1 + luck1 * 9.0)) * 0.6 + n2(vec2(s * 190.0, q.y * 5.0)) * 0.4;
  float pore = smoothstep(0.76, 0.96, n2(vec2(s * 120.0, q.y * 7.5 + 31.0))) * smoothstep(0.25, 0.7, n2(q * vec2(3.0, 1.0) + 5.0));
  // Waves across the grain that catch the light, as in figured maple
  float figure = n2(vec2(q.y * 5.2 + bend.y * 3.0, s * 1.3)), cloud = fbm2(q * vec2(0.9, 0.5) + 41.0), oil = fbm2(q * 2.3 + 77.0);
${relief ? /* glsl */ `
  float high = 0.5 + 0.16 * (fibre - 0.5) - (pale > 0.5 ? 0.08 : 0.2) * late - (pale > 0.5 ? 0.06 : 0.34) * pore;
  gl_FragColor = vec4(high, (pale > 0.5 ? 0.38 : 0.40) + 0.24 * (oil - 0.48) + 0.22 * pore + 0.05 * late, figure, 1.0);` : /* glsl */ `
  vec3 c;
  if (pale > 0.5) {
    c = mix(tone(0xE3C798), tone(0xEED9B2), smoothstep(0.25, 0.7, cloud)); c = mix(c, tone(0xC9A26C), late * 0.34); c *= 0.965 + 0.07 * fibre; c *= 0.95 + 0.1 * figure; c = mix(c, tone(0xB98A55), pore * 0.14);
    c *= 0.93 + 0.13 * tint;
  } else {
    c = mix(tone(0x62402C), tone(0x7A543E), smoothstep(0.25, 0.72, cloud)); c = mix(c, tone(0x38241A), late * 0.72); c *= 0.9 + 0.2 * fibre; c *= 0.94 + 0.12 * figure; c = mix(c, tone(0x2A1710), pore * 0.6);
    c *= 0.84 + 0.3 * tint;
  }
  gl_FragColor = vec4(c * (0.97 + 0.06 * oil), 1.0);`}
}`;

/** What is cut into the frame: letters, numbers, two fine lines and a rosette in each corner. */
function engraving(columns: string, flipped: boolean) {
  const size = 2048, unit = size / WIDE, { context: c, texture } = sheet(size);
  c.fillStyle = "#000"; c.fillRect(0, 0, size, size);
  c.fillStyle = c.strokeStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineCap = "round";
  c.font = `600 ${unit * 0.235}px "Times New Roman", Georgia, serif`;
  for (let i = 0; i < 8; i++) {
    const at = (i + 1) * unit, file = columns[flipped ? 7 - i : i], rank = String(flipped ? i + 1 : 8 - i), near = unit * 0.262;
    for (const far of [size - near, near]) c.fillText(file, at, far + unit * 0.012);
    for (const far of [near, size - near]) c.fillText(rank, far, at + unit * 0.012);
  }
  for (let k = 0; k < 4; k++) {
    c.save(); c.translate(size / 2, size / 2); c.rotate(k * Math.PI / 2); c.translate(-size / 2, -size / 2);
    const m = unit * 0.262; c.translate(m, m); c.rotate(-Math.PI / 4);
    // A small rosette: four pointed petals, four thin ones between them and an eye in the middle
    for (let n = 0; n < 8; n++) { const long = unit * (n % 2 ? 0.1 : 0.15), wide = unit * (n % 2 ? 0.02 : 0.05); c.save(); c.rotate(n * Math.PI / 4 + Math.PI / 4); c.beginPath(); c.moveTo(0, -unit * 0.03); c.quadraticCurveTo(wide, -long * 0.55, 0, -long); c.quadraticCurveTo(-wide, -long * 0.55, 0, -unit * 0.03); c.fill(); c.restore(); }
    c.beginPath(); c.arc(0, 0, unit * 0.018, 0, 7); c.fill();
    c.restore();
  }
  texture.colorSpace = THREE.NoColorSpace; texture.generateMipmaps = true;
  return texture;
}

const given = "varying vec3 vWoodAt, vWoodUp, vWoodX, vWoodZ;";
const face = /* glsl */ `
uniform sampler2D woodMap, reliefMap, cutMap, menMap; uniform float unit, warm, relief, sweep, sweepPower; uniform vec3 lampWay; uniform vec4 flyers[${FLYERS}]; uniform int flying;
float seamHere, brassHere, cutHere, woodHigh; vec2 woodUv, grid;
/** A line of this half width round the middle, as sharp as the screen can show it. */
float lineAt(float d, float half_) { float w = max(fwidth(d), 1e-5) * 0.8; return 1.0 - smoothstep(half_ - w, half_ + w, abs(d)); }
/** What the men keep from the light: a small dark one where wood stands on wood, and a wide faint one. */
float underMan(vec2 away, float foot, float high) {
  float touch = smoothstep(foot * 1.22 + high * 0.5, foot * 0.72, length(away - lampWay.xz * (0.02 + high * 0.4)));
  float around = smoothstep(foot * 2.1 + high * 1.0, foot * 0.55, length(away - lampWay.xz * (0.11 + high * 0.62)));
  return touch * 0.72 / (1.0 + high * 9.0) + around * around * 0.42 / (1.0 + high * 1.7);
}
float underMen(vec2 g) {
  float shade = 0.0; ivec2 here = ivec2(floor(g + 4.0));
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 c = here + ivec2(x, y); if (any(lessThan(c, ivec2(0))) || any(greaterThan(c, ivec2(7)))) continue;
    vec4 man = texelFetch(menMap, c, 0); if (man.r > 0.0) shade = max(shade, man.r * underMan(g - vec2(c) + 3.5, man.g, 0.0));
  }
  for (int i = 0; i < flying; i++) shade = max(shade, underMan(g - flyers[i].xy, flyers[i].w, flyers[i].z));
  return min(shade, 0.8);
}`;
const colour = /* glsl */ `
{
  vec3 up = normalize(vWoodUp); float top = step(0.9, up.y);
  // The pictures are laid over the edges, so that the grain runs on down the sides
  vec2 over = vWoodAt.xz - up.xz * vWoodAt.y * (1.0 - up.y);
  grid = over / unit; woodUv = clamp(vec2(grid.x, -grid.y) / ${WIDE.toFixed(1)} + 0.5, 0.002, 0.998);
  vec3 timber = texture2D(woodMap, woodUv).rgb; woodHigh = texture2D(reliefMap, woodUv).r;
  vec2 a = abs(grid); float e = max(a.x, a.y); seamHere = brassHere = cutHere = 0.0;
  if (up.y > 0.35) {
    vec2 s = grid - floor(grid + 0.5); float field = step(e, 4.0);
    seamHere = max(lineAt(s.x, 0.0042), lineAt(s.y, 0.0042)) * field;
    // A thread of brass round the field between two dark ones, and two fine cuts further out
    brassHere = lineAt(e - 4.052, 0.017) * top; seamHere = max(seamHere, max(lineAt(e - 4.018, 0.012), lineAt(e - 4.086, 0.011)));
    cutHere = max(texture2D(cutMap, woodUv).r, max(lineAt(e - 4.418, 0.0045), lineAt(e - 4.444, 0.0035) * 0.7)) * top * step(4.1, e);
    timber *= 1.0 - 0.62 * seamHere;
    // Old gold leaf that has sunk into the cuts
    timber = mix(timber, vec3(0.46, 0.305, 0.135), cutHere * 0.8);
    timber = mix(timber, vec3(0.62, 0.41, 0.155), brassHere);
    float out_ = length(grid / 4.5); timber *= 1.03 - 0.13 * smoothstep(0.4, 1.4, out_);
    timber *= 1.0 - underMen(grid);
  } else timber *= 0.92 - 0.16 * smoothstep(0.0, 0.6, -vWoodAt.y);
  float bevel = smoothstep(0.995, 0.8, up.y) * smoothstep(0.05, 0.4, up.y), side = dot(normalize(up.xz + 1e-5), -lampWay.xz);
  timber *= 1.0 + bevel * (side > 0.0 ? 0.5 : 0.34) * side;
  // The lamps of the table are warm and strong; this keeps the woods as they were mixed
  diffuseColor.rgb = timber * vec3(0.74, 0.68, 0.62);
}`;
const light = /* glsl */ `
{
  float rim = smoothstep(4.09, 4.2, max(abs(grid.x), abs(grid.y))), figure = texture2D(reliefMap, woodUv).b;
  // The figure of the wood wakes as the eye moves past it
  float glance = pow(saturate(dot(normalize(vViewPosition), normalize(normal + (vWoodZ * (figure - 0.5)) * 0.9))), 12.0);
  totalEmissiveRadiance += diffuseColor.rgb * glance * 0.09;
  totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * (brassHere * 0.34 + rim * 0.022) * warm;
  float pass = exp(-pow((dot(grid / 4.5, vec2(0.78, 0.62)) - sweep) * 3.6, 2.0)) * sweepPower;
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.62) * pass * (0.5 + 0.9 * smoothstep(0.35, 0.65, woodHigh));
}`;

/** The board: veneers in a thick frame of walnut with an inlay of brass, on a lower plinth. */
export function createWood({ scene, bake, compact, graphics, own }: Stage, { across, deep, thickness, cell }: { across: number; deep: number; thickness: number; cell: number }, columns: string, flipped: boolean) {
  const size = compact && !graphics.colorGrade ? 1024 : 2048, pictures = [bake(veneer(false), size, true), bake(veneer(true), size)], cuts = engraving(columns, flipped);
  const men = new Float32Array(64 * 4), menMap = new THREE.DataTexture(men, 8, 8, THREE.RGBAFormat, THREE.FloatType);
  menMap.needsUpdate = true;
  const uniforms = {
    woodMap: { value: pictures[0].texture }, reliefMap: { value: pictures[1].texture }, cutMap: { value: cuts }, menMap: { value: menMap }, unit: { value: cell }, warm: { value: 0 }, relief: { value: graphics.textures ? 1 : 0.5 }, sweep: { value: -2 }, sweepPower: { value: 0 },
    // Away from the lamp, which stands at the back left in every place
    lampWay: { value: new THREE.Vector3(0.78, 0, 0.62) }, flyers: { value: Array.from({ length: FLYERS }, () => new THREE.Vector4()) }, flying: { value: 0 },
  };
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, clearcoat: graphics.textures ? 0.22 : 0, clearcoatRoughness: 0.36 }), "plain", { depth: 0, mirror: 0.16 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWoodAt = position; vWoodUp = normal; vWoodX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vWoodZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));");
    shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${face}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(texture2D(reliefMap, woodUv).g + 0.04 + 0.15 * cutHere, 0.2, 1.0), 0.26, brassHere);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = brassHere * 0.9;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec2 h = vec2(1.0 / 2048.0, 0.0);
        #define HIGH(o) (texture2D(reliefMap, woodUv + o).r * 0.55 - texture2D(cutMap, woodUv + o).r * 0.9 * step(0.5, vWoodUp.y))
        float x1 = HIGH(h.xy) - HIGH(-h.xy), z1 = HIGH(-h.yx) - HIGH(h.yx);
        // Each veneer is rounded off a little where it meets the next
        vec2 s = grid - floor(grid + 0.5); float field = step(max(abs(grid.x), abs(grid.y)), 4.004) * step(0.9, vWoodUp.y); vec2 fall = sign(s) * smoothstep(0.016, 0.004, abs(s)) * field;
        normal = normalize(normal - (vWoodX * (x1 * relief + fall.x * 0.34 * -1.0) + vWoodZ * (z1 * relief + fall.y * 0.34 * -1.0)) * 0.55); }`)
      .replace("#include <emissivemap_fragment>", light);
  };
  material.customProgramCacheKey = () => "chess wood";
  // The upper board and a wider, lower plinth under it
  const low = thickness * 0.3, high = thickness - low + 0.02, upper = new THREE.Mesh(new RoundedBoxGeometry(across, high, deep, 5, 0.085).translate(0, -high / 2, 0), material), plinth = new THREE.Mesh(new RoundedBoxGeometry(across + 0.2, low, deep + 0.2, 4, 0.06).translate(0, low / 2 - thickness, 0), material);
  for (const mesh of [upper, plinth]) { mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); }
  own([material]);
  return {
    uniforms,
    /** Tells the wood who stands on which square, and who is in the air or on the way, all in squares from the middle. */
    shade(standing: Iterable<{ x: number; z: number; foot: number; there: number }>, moving: { x: number; z: number; foot: number; high: number }[]) {
      men.fill(0);
      for (const { x, z, foot, there } of standing) men.set([there, foot, 0, 0], ((z + 3.5) * 8 + x + 3.5) * 4);
      menMap.needsUpdate = true;
      uniforms.flying.value = Math.min(FLYERS, moving.length);
      moving.slice(0, FLYERS).forEach(({ x, z, foot, high: up }, i) => uniforms.flyers.value[i].set(x, z, up, foot));
    },
    dispose() { for (const picture of pictures) picture.dispose(); cuts.dispose(); menMap.dispose(); },
  };
}
export type Wood = ReturnType<typeof createWood>;
