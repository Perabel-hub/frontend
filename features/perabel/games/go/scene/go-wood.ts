import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/**
 * Kaya that was cut along its rings, so that fine lines run straight away from the player. Painted once into two pictures:
 * its colour, and its height, gloss and pores. Slow bends lie under quick ones, so that nothing is seen to repeat.
 */
const kaya = (relief: boolean) => /* glsl */ `
varying vec2 vUv; ${noise}
float n2(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), u.x), u.y); }
float fbm2(vec2 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 5; i++) { sum += n2(p) * part; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; part *= 0.5; } return sum; }
vec3 tone(int hex) { vec3 c = vec3(float(hex >> 16 & 255), float(hex >> 8 & 255), float(hex & 255)) / 255.0; return pow(c, vec3(2.2)); }
void main() {
  vec2 p = vUv * 10.0;
  // The tree leaned a little while it grew, and its rings are closer on one side.
  float lean = fbm2(vec2(p.x * 0.16, p.y * 0.09) + 11.0) - 0.48, ripple = fbm2(vec2(p.x * 0.9, p.y * 0.2) + lean * 3.0) - 0.48;
  float across = p.x + lean * 0.85 + ripple * 0.1, ring = across * (8.5 + 2.2 * smoothstep(0.0, 10.0, p.x)) + 1.5 * fbm2(vec2(across * 0.7, p.y * 0.035));
  float year = floor(ring), turn = fract(ring), luck = hash12(vec2(year, 3.0));
  // Every year ends in a thin darker line; some years are hardly seen.
  float late = smoothstep(0.35, 0.9, turn) * (1.0 - smoothstep(0.93, 1.0, turn)) * (0.22 + 0.78 * luck * luck);
  float fibre = n2(vec2(across * 88.0, p.y * 1.3 + luck * 7.0)) * 0.55 + n2(vec2(across * 176.0, p.y * 2.7)) * 0.45;
  float pore = smoothstep(0.84, 0.985, n2(vec2(across * 118.0, p.y * 3.6 + 17.0))) * smoothstep(0.35, 0.8, n2(p * vec2(1.7, 0.5) + 9.0));
  float cloud = fbm2(p * vec2(0.42, 0.16) + 23.0), oil = fbm2(p * 1.3 + 51.0), silk = n2(vec2(across * 1.7 + 5.0, p.y * 0.4 + fbm2(p * 0.6) * 2.0));
${relief ? /* glsl */ `
  gl_FragColor = vec4(0.5 + 0.2 * (fibre - 0.5) - 0.16 * late - 0.3 * pore, 0.44 + 0.26 * (oil - 0.48) + 0.2 * pore + 0.05 * late, silk, 1.0);` : /* glsl */ `
  vec3 c = mix(tone(0xD9A456), tone(0xE8BC74), smoothstep(0.28, 0.68, cloud));
  c = mix(c, tone(0xF5D594), 0.3 * smoothstep(0.45, 0.95, silk) * (1.0 - late));
  c = mix(c, tone(0xAC7636), late * 0.8);
  c *= 0.95 + 0.1 * fibre;
  c = mix(c, tone(0x94632E), pore * 0.3);
  c *= 0.97 + 0.06 * oil;
  gl_FragColor = vec4(c, 1.0);`}
}`;

/** The letters and numbers at the edge, as ink on nothing. */
function coordinates({ width, height }: BoardLayout, columns: string) {
  const size = 2048, unit = size / (width + 1), { context: c, texture } = sheet(size);
  c.fillStyle = "#000";
  c.fillRect(0, 0, size, size);
  c.fillStyle = "#fff";
  c.font = `600 ${Math.min(54, unit * 0.38)}px "Times New Roman", Georgia, serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 0; i < width; i++) c.fillText(columns[i], (i + 1) * unit, size - unit * 0.3);
  for (let i = 0; i < height; i++) c.fillText(String(height - i), unit * 0.3, (i + 1) * unit);
  texture.colorSpace = THREE.NoColorSpace;
  texture.generateMipmaps = true;
  return texture;
}

const given = "varying vec3 vWoodAt, vWoodUp, vWoodX, vWoodZ;";
const face = (reach: number) => /* glsl */ `
uniform sampler2D woodMap, reliefMap, inkMap, stones; uniform float places, unit, sweep, sweepPower, awake, turnLight, relief; uniform vec2 board; uniform vec3 lampWay, aim;
float woodHigh, inkHere; vec2 woodUv;
${noise}
/** The ruled lines and star points. They are worked out for each pixel, so they are as sharp as the screen can show them from everywhere. */
float ruled(vec2 g) {
  vec2 w = max(fwidth(g), vec2(1e-5)), last = vec2(places - 1.0), near = abs(g - clamp(floor(g + 0.5), vec2(0.0), last));
  // A brush of lacquer leaves a little more or less along the way.
  float press = 0.9 + 0.2 * noise3(vec3(g * vec2(1.9, 1.7), 4.0)), rough = (noise3(vec3(g * 27.0, 9.0)) - 0.5) * 0.0024;
  vec2 outer = step(last * 0.5 - 0.5, abs(floor(g + 0.5) - last * 0.5)), edge = mix(vec2(0.0165), vec2(0.027), outer);
  vec2 half_ = max(edge * press + rough, w * 0.55), soft = w * 0.75 + 0.004, inside = smoothstep(-soft - 0.026, soft - 0.026, g) * smoothstep(-soft - 0.026, soft - 0.026, last - g);
  float up = (1.0 - smoothstep(half_.x - soft.x, half_.x + soft.x, near.x)) * inside.y, flat_ = (1.0 - smoothstep(half_.y - soft.y, half_.y + soft.y, near.y)) * inside.x;
  float inset = places < 10.0 ? 2.0 : 3.0, middle = last.x * 0.5;
  vec2 star = min(abs(g - middle), min(abs(g - inset), abs(g - (last - inset))));
  float fw = max(w.x, w.y), dot_ = 1.0 - smoothstep(0.092 + rough * 2.0 - fw, 0.092 + rough * 2.0 + fw, length(star));
  // Where the player aims, its two lines are a little stronger.
  vec2 on = 1.0 - smoothstep(vec2(0.0), w * 1.2 + 0.03, abs(g - aim.xy));
  return max(max(up * (1.0 + aim.z * on.x), flat_ * (1.0 + aim.z * on.y)) * (0.74 + 0.16 * press), dot_ * 0.94);
}
/** How much light the stones keep from the wood. The darkest one counts, so that many together do not turn the board black. */
float underStones(vec2 g) {
  float shade = 0.0; ivec2 here = ivec2(floor(g + 0.5)), most = ivec2(int(places) - 1);
  for (int y = -${reach}; y <= ${reach}; y++) for (int x = -${reach}; x <= ${reach}; x++) {
    ivec2 c = here + ivec2(x, y);
    if (any(lessThan(c, ivec2(0))) || any(greaterThan(c, most))) continue;
    vec4 stone = texelFetch(stones, c, 0);
    if (stone.r <= 0.0) continue;
    vec2 away = g - vec2(c); float high = stone.g;
    // A thin dark line where it touches, and a wide soft shade away from the lamp. As the stone rises, the first goes and the second spreads.
    float touch = smoothstep(0.525 + high * 0.5, 0.37, length(away - lampWay.xz * (0.045 + high * 0.45)));
    float around = smoothstep(0.84 + high * 1.1, 0.24, length(away - lampWay.xz * (0.19 + high * 0.8)));
    shade = max(shade, stone.r * (touch * 0.74 / (1.0 + high * 9.0) * (1.0 + stone.b * 0.5) + around * around * 0.72 / (1.0 + high * 1.6)));
  }
  return min(shade, 0.76);
}`;
const colour = /* glsl */ `
{
  vec3 up = normalize(vWoodUp);
  vec2 over = vWoodAt.xz - up.xz * vWoodAt.y * (1.0 - up.y);
  woodUv = vec2(over.x, -over.y) / board + 0.5;
  vec3 timber = texture2D(woodMap, woodUv).rgb; vec4 fine = texture2D(reliefMap, woodUv);
  woodHigh = fine.r; inkHere = 0.0;
  vec2 g = vWoodAt.xz / unit + (places - 1.0) * 0.5;
  if (up.y > 0.5) {
    inkHere = ruled(g) * step(0.9, up.y);
    inkHere = max(inkHere, texture2D(inkMap, woodUv).r * mix(0.5, 0.78, awake) * step(0.9, up.y));
    timber = mix(timber, mix(vec3(0.0200, 0.0090, 0.0060), vec3(0.0380, 0.0180, 0.0095), fine.b), clamp(inkHere, 0.0, 1.0));
    float out_ = length(vWoodAt.xz / board * 2.0); timber *= 1.04 - 0.16 * smoothstep(0.35, 1.4, out_);
    timber *= 1.0 - underStones(g);
  } else if (abs(up.z) > abs(up.x)) {
    // The sawn end of the block: the rings stand upright in it and bend, darker than along the grain.
    float bow = vWoodAt.x + 0.32 * vWoodAt.y * sin(vWoodAt.x * 0.55), rings = fract(bow * 8.5 + 1.4 * noise3(vec3(bow * 0.8, vWoodAt.y * 0.6, 2.0)));
    timber *= (0.8 - 0.2 * smoothstep(0.4, 0.9, rings) * (1.0 - smoothstep(0.93, 1.0, rings)) + 0.07 * (noise3(vec3(vWoodAt.xy * vec2(46.0, 30.0), 5.0)) - 0.5)) * (1.0 - 0.14 * smoothstep(0.0, 0.85, -vWoodAt.y));
  } else timber *= 0.88 - 0.12 * smoothstep(0.0, 0.85, -vWoodAt.y);
  // Worn bevels catch the lamp at the back and at the left, and lose it at the front and at the right.
  float bevel = smoothstep(0.995, 0.8, up.y) * smoothstep(0.05, 0.4, up.y), side = dot(normalize(up.xz + 1e-5), -lampWay.xz);
  timber *= 1.0 + bevel * (side > 0.0 ? 0.5 : 0.36) * side;
  // The lamps of the table are warm and strong; this keeps the gold of the wood as it was mixed.
  diffuseColor.rgb = timber * vec3(0.72, 0.565, 0.42);
}`;
const light = /* glsl */ `
{
  // The light that passes over the board is caught by the fibres.
  float along = dot(vWoodAt.xz / board, vec2(0.78, 0.62)), pass = exp(-pow((along - sweep) * 3.6, 2.0)) * sweepPower;
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.88, 0.66) * pass * (0.55 + 0.8 * smoothstep(0.35, 0.65, woodHigh)) * (1.0 - 0.7 * inkHere);
  // Whose turn it is: one soft light along the edge of the board that is theirs.
  float near = vWoodAt.z / board.y + 0.5;
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.82, 0.54) * turnLight * smoothstep(0.86, 1.0, near) * smoothstep(0.62, 0.2, abs(vWoodAt.x / board.x));
}`;

/** The board: a thick block of oiled kaya on which the lines, the coordinates and the shade of the stones are worked out for each pixel. */
export function createWood({ scene, bake, compact, graphics, own }: Stage, layout: BoardLayout, columns: string) {
  const { across, deep, thickness, width, height, cell } = layout, size = compact && !graphics.colorGrade ? 1024 : 2048;
  const pictures = [bake(kaya(false), size, true), bake(kaya(true), size)], ink = coordinates(layout, columns);
  const shade = new Float32Array(width * height * 4), stones = new THREE.DataTexture(shade, width, height, THREE.RGBAFormat, THREE.FloatType);
  stones.needsUpdate = true;
  const uniforms = {
    woodMap: { value: pictures[0].texture }, reliefMap: { value: pictures[1].texture }, inkMap: { value: ink }, stones: { value: stones }, places: { value: width }, unit: { value: cell },
    board: { value: new THREE.Vector2(across, deep) }, sweep: { value: -2 }, sweepPower: { value: 0 }, awake: { value: 0 }, turnLight: { value: 0 }, aim: { value: new THREE.Vector3(-9, -9, 0) }, relief: { value: graphics.textures ? 1 : 0.6 },
    // Away from the lamp, which stands at the back left in every place.
    lampWay: { value: new THREE.Vector3(0.78, 0, 0.62) },
  };
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.52, clearcoat: graphics.textures ? 0.12 : 0, clearcoatRoughness: 0.46, ...(graphics.lens ? { anisotropy: 0.4, anisotropyRotation: Math.PI / 2 } : {}) }), "plain", { depth: 0, mirror: 0.07 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWoodAt = position; vWoodUp = normal; vWoodX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vWoodZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));");
    shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${face(graphics.textures ? 2 : 1)}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(texture2D(reliefMap, woodUv).g + 0.08 + 0.18 * inkHere, 0.2, 1.0);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec2 stepBy = vec2(1.0 / 2048.0, 0.0); float x1 = texture2D(reliefMap, woodUv + stepBy.xy).r - texture2D(reliefMap, woodUv - stepBy.xy).r, z1 = texture2D(reliefMap, woodUv - stepBy.yx).r - texture2D(reliefMap, woodUv + stepBy.yx).r;
        normal = normalize(normal - (vWoodX * x1 + vWoodZ * z1) * relief * 0.5); }`)
      .replace("#include <emissivemap_fragment>", light);
  };
  material.customProgramCacheKey = () => "go wood";
  // The shader measures from the top of the board.
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(across, thickness, deep, 5, 0.09).translate(0, -thickness / 2, 0), material);
  // The shade of the stones is worked out above, softer than a shadow map could draw it.
  mesh.castShadow = true;
  scene.add(mesh);
  own([material]);
  return {
    uniforms,
    /** Forgets all shade of the last picture. */
    begin() { shade.fill(0); },
    /** How much of a stone is there, how high it is in cells and how hard it presses. */
    shade(i: number, there: number, high: number, press: number) { const at = i * 4; if (there >= shade[at]) { shade[at] = there; shade[at + 1] = high; shade[at + 2] = press; } },
    end() { stones.needsUpdate = true; },
    dispose() { for (const picture of pictures) picture.dispose(); ink.dispose(); stones.dispose(); },
  };
}
export type Wood = ReturnType<typeof createWood>;
