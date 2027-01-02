import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/**
 * Old kaya wood in two pictures that are painted once: its colour, and its height, gloss and pores.
 * The grain runs away from the player. Broad warps bend narrower ones, so that nothing repeats.
 */
const wood = (relief: boolean) => /* glsl */ `
varying vec2 vUv; ${noise}
float n2(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), u.x), u.y); }
float fbm2(vec2 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 5; i++) { sum += n2(p) * part; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; part *= 0.5; } return sum; }
vec3 tone(int hex) { vec3 c = vec3(float(hex >> 16 & 255), float(hex >> 8 & 255), float(hex & 255)) / 255.0; return pow(c, vec3(2.2)); }
void main() {
  vec2 p = vUv * 10.0;
  // How the trunk grew: slow bends, and smaller ones that follow them
  vec2 bend = vec2(fbm2(p * vec2(0.34, 0.11) + 3.0), fbm2(p * vec2(0.3, 0.12) + 19.0)) - 0.48;
  float across = p.x + bend.x * 1.5 + 0.12 * (fbm2(p * vec2(1.3, 0.3) + bend * 4.0) - 0.48);
  // Rings of uneven width, each darker towards its outer side
  float ring = across * 5.2 + 1.9 * fbm2(vec2(across * 0.9, p.y * 0.05)), year = floor(ring), turn = fract(ring), luck = hash12(vec2(year, 7.0));
  float late = smoothstep(0.1, 0.82, turn) * (1.0 - smoothstep(0.86, 1.0, turn)) * (0.35 + 0.65 * luck);
  // Fibres much longer than wide, and short dark pores between them
  float fibre = n2(vec2(across * 74.0, p.y * 1.7 + luck * 9.0)) * 0.6 + n2(vec2(across * 151.0, p.y * 3.1)) * 0.4;
  float pore = smoothstep(0.8, 0.97, n2(vec2(across * 96.0, p.y * 4.6 + 31.0))) * smoothstep(0.3, 0.75, n2(p * vec2(2.0, 0.6) + 5.0));
  // Where the oil has soaked in more deeply
  float cloud = fbm2(p * vec2(0.5, 0.24) + 41.0), oil = fbm2(p * 1.15 + 77.0), silk = n2(vec2(across * 2.1 + 3.0, p.y * 0.55 + fbm2(p * 0.7) * 2.4));
${relief ? /* glsl */ `
  float high = 0.5 + 0.2 * (fibre - 0.5) - 0.22 * late - 0.3 * pore;
  gl_FragColor = vec4(high, 0.42 + 0.3 * (oil - 0.48) + 0.2 * pore + 0.07 * late, silk, 1.0);` : /* glsl */ `
  vec3 c = mix(tone(0xDCA963), tone(0xE4B875), smoothstep(0.25, 0.7, cloud));
  c = mix(c, tone(0xF0CB8B), 0.34 * smoothstep(0.5, 0.95, silk) * (1.0 - late));
  c = mix(c, tone(0xC7904E), late * 0.85);
  c *= 0.945 + 0.11 * fibre;
  c = mix(c, tone(0x9A6632), pore * 0.3);
  c *= 0.965 + 0.07 * oil;
  gl_FragColor = vec4(c, 1.0);`}
}`;

/** The letters and numbers at the edge, as ink on nothing. */
function coordinates({ width }: BoardLayout, columns: string) {
  const size = 2048, unit = size / (width + 1), { context: c, texture } = sheet(size);
  c.fillStyle = "#000";
  c.fillRect(0, 0, size, size);
  c.fillStyle = "#fff";
  c.font = `600 ${Math.min(52, unit * 0.36)}px "Times New Roman", Georgia, serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 0; i < width; i++) {
    c.fillText(columns[i], (i + 1) * unit, size - unit * 0.33);
    c.fillText(String(width - i), unit * 0.33, (i + 1) * unit);
  }
  texture.colorSpace = THREE.NoColorSpace;
  texture.generateMipmaps = true;
  return texture;
}

const given = /* glsl */ `
varying vec3 vWoodAt, vWoodUp, vWoodX, vWoodZ;`;
const face = /* glsl */ `
uniform sampler2D woodMap, reliefMap, inkMap, stones; uniform float places, unit, sweep, sweepPower, warm, relief; uniform vec2 board; uniform vec3 lampWay;
float woodHigh, inkHere; vec2 woodUv; bool onTop;
${noise}
/** The ruled lines and star points, as sharp as the screen can show them at any size. */
float ruled(vec2 g) {
  vec2 w = max(fwidth(g), vec2(1e-5)), last = vec2(places - 1.0), near = abs(g - clamp(floor(g + 0.5), vec2(0.0), last));
  // Ink takes a little more or less to the wood along the way.
  float press = 0.88 + 0.24 * noise3(vec3(g * vec2(2.3, 2.1), 4.0)), rough = (noise3(vec3(g * 31.0, 9.0)) - 0.5) * 0.0028;
  vec2 edge = step(abs(floor(g + 0.5) - last * 0.5), last * 0.5) * mix(vec2(0.0175), vec2(0.029), step(last * 0.5 - 0.5, abs(floor(g + 0.5) - last * 0.5)));
  vec2 half_ = max(edge * press + rough, w * 0.55), soft = w * 0.75 + 0.004;
  vec2 inside = smoothstep(-soft - 0.026, soft - 0.026, g) * smoothstep(-soft - 0.026, soft - 0.026, last - g);
  float up = (1.0 - smoothstep(half_.x - soft.x, half_.x + soft.x, near.x)) * inside.y, flat_ = (1.0 - smoothstep(half_.y - soft.y, half_.y + soft.y, near.y)) * inside.x;
  float inset = places < 10.0 ? 2.0 : 3.0, middle = last.x * 0.5;
  vec2 star = min(abs(g - middle), min(abs(g - inset), abs(g - (last - inset))));
  float far = length(star), fw = max(w.x, w.y), dot_ = 1.0 - smoothstep(0.088 + rough * 2.0 - fw, 0.088 + rough * 2.0 + fw, far);
  return max(max(up, flat_) * (0.78 + 0.16 * press), dot_ * 0.94);
}
/** How much light the stones keep from the wood. The darkest one counts, so that many together do not turn the board black. */
float underStones(vec2 g) {
  float shade = 0.0; ivec2 here = ivec2(floor(g + 0.5)), most = ivec2(int(places) - 1);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 c = here + ivec2(x, y);
    if (any(lessThan(c, ivec2(0))) || any(greaterThan(c, most))) continue;
    vec4 stone = texelFetch(stones, c, 0);
    if (stone.r <= 0.0) continue;
    vec2 away = g - vec2(c); float high = stone.g;
    float touch = smoothstep(0.535 + high * 0.5, 0.36, length(away - lampWay.xz * (0.05 + high * 0.45)));
    float around = smoothstep(0.86 + high * 1.1, 0.24, length(away - lampWay.xz * (0.2 + high * 0.8)));
    shade = max(shade, stone.r * (touch * 0.8 / (1.0 + high * 7.0) * (1.0 + stone.b) + around * around * 0.8 / (1.0 + high * 1.6)));
  }
  return min(shade, 0.78);
}`;
const colour = /* glsl */ `
{
  vec3 up = normalize(vWoodUp); onTop = up.y > 0.985;
  // The pictures are laid over the edges, so the grain runs on down the sides.
  vec2 over = vWoodAt.xz - up.xz * vWoodAt.y * (1.0 - up.y);
  woodUv = vec2(over.x, -over.y) / board + 0.5;
  vec3 timber = texture2D(woodMap, woodUv).rgb; vec4 fine = texture2D(reliefMap, woodUv);
  woodHigh = fine.r; inkHere = 0.0;
  vec2 g = vWoodAt.xz / unit + (places - 1.0) * 0.5;
  if (up.y > 0.5) {
    inkHere = ruled(g) * step(0.9, up.y);
    inkHere = max(inkHere, texture2D(inkMap, woodUv).r * 0.72 * step(0.9, up.y));
    timber = mix(timber, mix(vec3(0.0382, 0.0137, 0.0097), vec3(0.0666, 0.0307, 0.0131), fine.b), clamp(inkHere, 0.0, 1.0));
    // A little lighter in the middle, as under a lamp
    float out_ = length(vWoodAt.xz / board * 2.0); timber *= 1.05 - 0.17 * smoothstep(0.35, 1.4, out_);
    timber *= 1.0 - underStones(g);
  } else timber *= 0.86 - 0.1 * smoothstep(0.0, 1.0, -vWoodAt.y);
  // Bevels catch the lamp at the back and at the left, and lose it at the front and at the right.
  float bevel = smoothstep(0.995, 0.8, up.y) * smoothstep(0.05, 0.4, up.y), side = dot(normalize(up.xz + 1e-5), -lampWay.xz);
  timber *= 1.0 + bevel * (side > 0.0 ? 0.55 : 0.38) * side;
  // The lamps of the table are warm and strong; this keeps the amber of the wood as it was mixed.
  diffuseColor.rgb = timber * vec3(0.70, 0.56, 0.45);
}`;
const light = /* glsl */ `
{
  float rim = smoothstep(0.42, 0.5, max(abs(vWoodAt.x) / board.x, abs(vWoodAt.z) / board.y));
  // The light that passes over the board is caught by the fibres.
  float along = dot(vWoodAt.xz / board, vec2(0.78, 0.62)), pass = exp(-pow((along - sweep) * 5.2, 2.0)) * sweepPower;
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.9, 0.7) * pass * (0.5 + 0.9 * smoothstep(0.35, 0.65, woodHigh)) * (1.0 - 0.7 * inkHere);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.2) * rim * warm * 0.55;
}`;

export type Wood = ReturnType<typeof createWood>;
/** The board: a thick block of oiled kaya on which the lines, the coordinates and the shade of the stones are worked out for each pixel. */
export function createWood({ scene, bake, compact, graphics, own }: Stage, layout: BoardLayout, columns: string) {
  const { across, deep, thickness, width, height, cell } = layout, size = compact && !graphics.colorGrade ? 1024 : 2048;
  const pictures = [bake(wood(false), size, true), bake(wood(true), size)], ink = coordinates(layout, columns);
  const shade = new Float32Array(width * height * 4), stones = new THREE.DataTexture(shade, width, height, THREE.RGBAFormat, THREE.FloatType);
  stones.needsUpdate = true;
  const uniforms = {
    woodMap: { value: pictures[0].texture }, reliefMap: { value: pictures[1].texture }, inkMap: { value: ink }, stones: { value: stones }, places: { value: width }, unit: { value: cell },
    board: { value: new THREE.Vector2(across, deep) }, sweep: { value: -2 }, sweepPower: { value: 0 }, warm: { value: 0 }, relief: { value: graphics.textures ? 1 : 0.6 },
    // Away from the lamp, which stands at the back left in every place.
    lampWay: { value: new THREE.Vector3(0.78, 0, 0.62) },
  };
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, clearcoat: graphics.textures ? 0.16 : 0, clearcoatRoughness: 0.42, ...(graphics.lens ? { anisotropy: 0.45, anisotropyRotation: Math.PI / 2 } : {}) }), "plain", { depth: 0, mirror: 0.1 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWoodAt = position; vWoodUp = normal; vWoodX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vWoodZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));");
    shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${face}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(texture2D(reliefMap, woodUv).g + 0.06 + 0.2 * inkHere, 0.2, 1.0);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec2 stepBy = vec2(1.0 / 2048.0, 0.0); float x1 = texture2D(reliefMap, woodUv + stepBy.xy).r - texture2D(reliefMap, woodUv - stepBy.xy).r, z1 = texture2D(reliefMap, woodUv - stepBy.yx).r - texture2D(reliefMap, woodUv + stepBy.yx).r;
        normal = normalize(normal - (vWoodX * x1 + vWoodZ * z1) * relief * 0.55); }`)
      .replace("#include <emissivemap_fragment>", light);
  };
  material.customProgramCacheKey = () => "gomoku wood";
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(across, thickness, deep, 5, 0.11), material);
  mesh.position.y = -thickness / 2;
  // The shade of the stones is worked out above, softer than a shadow map could draw it.
  mesh.castShadow = true;
  // The shader measures from the top of the board.
  mesh.geometry.translate(0, -thickness / 2, 0);
  mesh.position.y = 0;
  scene.add(mesh);
  own([material]);
  return {
    mesh, uniforms,
    /** Tells the wood where stones stand: how much of each is there, how high it is in cells and how hard it presses. */
    shade(cells: Iterable<{ cell: number; there: number; high: number; press: number }>) {
      shade.fill(0);
      for (const { cell: i, there, high, press } of cells) shade.set([there, high, press, 0], i * 4);
      stones.needsUpdate = true;
    },
    dispose() { for (const picture of pictures) picture.dispose(); ink.dispose(); stones.dispose(); },
  };
}
