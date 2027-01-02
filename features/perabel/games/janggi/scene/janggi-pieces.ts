import * as THREE from "three";
import { GOLD, kindOf, sideOf, sideTones, type PieceKind } from "@/features/perabel/games/janggi/janggi-config";
import { LETTER_REACH, letterPicture, LETTERS_ACROSS, signOf } from "@/features/perabel/games/janggi/scene/janggi-letters";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** Half the width of each piece and how thick it is, in cells. The king is the largest, guards and soldiers are small and stout. */
export const sizes: Record<PieceKind, { wide: number; high: number }> = {
  k: { wide: 0.5, high: 0.285 }, r: { wide: 0.448, high: 0.235 }, c: { wide: 0.44, high: 0.235 }, n: { wide: 0.44, high: 0.235 }, e: { wide: 0.44, high: 0.235 }, a: { wide: 0.385, high: 0.215 }, p: { wide: 0.372, high: 0.21 },
};

/** One piece as it is seen in this picture. */
export type Piece = {
  code: string;
  /** Where its foot is, in units of the table. */
  at: THREE.Vector3;
  scale: number;
  /** Round which level axis it leans and how far. */
  leanX: number; leanZ: number;
  /** Light along its edge, and whether that light is gold or the colour of its side. */
  rim: number; gold: number;
  /** How much it has broken and lost its letter, how much colour it has lost, and how bright it is beyond what the lamps give. */
  broken: number; dull: number; flash: number;
  /** How much of it is there; what is missing has turned into ink. */
  there: number;
  /** A number that a piece keeps, so that its grain always looks the same. */
  luck: number;
  /** How much of its shade lies on the board. */
  shade: number;
};
export const luckOf = (i: number, k = 1) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

/** An octagon with worn corners whose profile is cut in steps: foot, upright side, a broad bevel and the face. Its half width and its height are 1. */
function shape(compact: boolean) {
  const arc = compact ? 2 : 4, sharp = 0.13, ring: [number, number][] = [];
  // The corners are small arcs, so that light runs round them instead of jumping.
  for (let side = 0; side < 8; side++) {
    const turn = (side + 0.5) * Math.PI / 4, flat = 1 - sharp, corner = flat / Math.cos(Math.PI / 8);
    for (let k = 0; k <= arc; k++) { const a = turn - Math.PI / 8 + k / arc * Math.PI / 4; ring.push([Math.cos(turn) * corner + Math.cos(a) * sharp, Math.sin(turn) * corner + Math.sin(a) * sharp]); }
  }
  const rows: [number, number][] = [[0.9, 0], [0.955, 0.035], [0.97, 0.09], [0.985, 0.2], [1, 0.6], [0.997, 0.66], [0.985, 0.71], [0.925, 0.9], [0.865, 0.985], [0.845, 1], [0.83, 1], [0.6, 1]];
  const n = ring.length, place: number[] = [], index: number[] = [];
  // Each side keeps its own flat middle because rows and corners are close together at every edge.
  for (const [r, y] of rows) for (const [x, z] of ring) place.push(x * r, y, z * r);
  for (let row = 1; row < rows.length; row++) for (let i = 0; i < n; i++) { const a = (row - 1) * n + i, b = (row - 1) * n + (i + 1) % n; index.push(a, a + n, b, b, a + n, b + n); }
  const top = place.length / 3; place.push(0, 1, 0);
  for (let i = 0; i < n; i++) index.push((rows.length - 1) * n + i, top, (rows.length - 1) * n + (i + 1) % n);
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
  made.setIndex(index);
  // The thickness of a piece is about a quarter of its width; normals are worked out for that and then for the unit shape.
  made.scale(1, 0.53, 1); made.computeVertexNormals(); made.scale(1, 1 / 0.53, 1);
  return made;
}

const given = "varying vec3 vAt, vUp, vX, vZ; varying vec4 vKind, vShow, vMore;";
const face = /* glsl */ `
uniform sampler2D signs; uniform vec3 inks[2], tones[2], gold, lampWay; uniform float cut, detail;
float letter, wall, goldHere, edgeHere; vec2 wallWay;
${noise}
float octagon(vec2 p) { p = abs(p); return max(max(p.x, p.y), (p.x + p.y) * 0.70711); }
float signAt(vec2 uv) { float n = floor(vKind.x + 0.5); vec2 cell = vec2(mod(n, ${LETTERS_ACROSS}.0), floor(n / ${LETTERS_ACROSS}.0)); return (texture2D(signs, (cell + clamp(uv, 0.01, 0.99)) / ${LETTERS_ACROSS}.0).r - 0.5) * ${(LETTER_REACH * 2).toFixed(5)}; }`;
const colour = /* glsl */ `
{
  float seed = vKind.w, side = vKind.z, king = vKind.y; vec3 up = normalize(vUp);
  // Ivory maple, cut from another part of the tree for each piece: the grain runs through the whole block
  float turn = (seed - 0.5) * 1.5; vec3 q = vec3(mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * vAt.xz, vAt.y * 0.5).xzy; q += vec3(seed * 17.0, seed * 5.0, seed * 29.0);
  float bend = noise3(vec3(q.xy * 1.3, q.z * 0.5)), rings = fract(length(vec2(q.x + bend * 0.7 - seed * 17.0 + 1.4, q.y * 1.3 - seed * 6.0 + 2.1)) * 5.4 + seed * 7.0);
  float fibre = noise3(vec3(q.x * 30.0, q.y * 30.0, q.z * 1.7)), late = smoothstep(0.45, 0.9, rings) * smoothstep(1.0, 0.93, rings);
  float curl_ = noise3(vec3(q.x * 2.0, q.y * 2.0, q.z * 7.0));
  vec3 timber = mix(vec3(0.72, 0.52, 0.30), vec3(0.84, 0.67, 0.44), 0.25 + 0.6 * bend);
  timber *= 0.95 + 0.1 * seed; timber = mix(timber, vec3(0.55, 0.35, 0.17), late * 0.3); timber *= 0.93 + 0.12 * fibre + 0.05 * curl_;
  float far = octagon(vAt.xz);
  // Sides are darker than the face, and the bevel has been rubbed smooth and a little yellow.
  float bevel = smoothstep(0.985, 0.8, up.y) * smoothstep(0.15, 0.5, up.y);
  timber *= mix(0.66, 1.0, smoothstep(0.05, 0.75, up.y)) * (1.0 - 0.3 * smoothstep(0.5, 0.0, vAt.y) * step(up.y, 0.6));
  timber = mix(timber, timber * vec3(1.1, 1.02, 0.86), bevel);
  edgeHere = smoothstep(0.79, 0.86, far) * smoothstep(0.3, 0.75, vAt.y);
  letter = wall = goldHere = 0.0; wallWay = vec2(0.0);
  float broken = vMore.y, crack = 0.0;
  if (up.y > 0.9) {
    vec2 uv = vAt.xz / 1.42 + 0.5; float d = signAt(uv), e = 0.006;
    vec2 way = vec2(signAt(uv + vec2(e, 0.0)) - signAt(uv - vec2(e, 0.0)), signAt(uv + vec2(0.0, e)) - signAt(uv - vec2(0.0, e))); way /= max(length(way), 1e-4);
    d += (noise3(vec3(vAt.xz * 21.0, seed * 9.0)) - 0.5) * 0.006 * detail;
    float w = max(fwidth(d), 1e-4); letter = smoothstep(-w * 0.75, w * 0.75, d + 0.0015);
    float seen = clamp(0.012 / w, 0.0, 1.0);
    // The knife leaves a leaning wall all round and a level floor, both filled with pigment.
    wall = letter * (1.0 - smoothstep(0.004, 0.026, d)) * seen; wallWay = way;
    float lit = dot(way, -lampWay.xz), shade = letter * (1.0 - smoothstep(-0.006, 0.012, signAt(uv - lampWay.xz * 0.022 * cut))) * seen;
    vec3 ink = side < 0.5 ? inks[0] : inks[1], dry = ink * (0.86 + 0.3 * noise3(vec3(vAt.xz * 9.0, 3.0 + seed)) + 0.18 * fibre);
    dry = mix(dry, ink * 0.5, 0.5 * (1.0 - smoothstep(0.0, 0.02, d))); dry *= 1.0 - 0.62 * shade;
    dry += ink * max(0.0, -lit) * wall * 0.9;
    // The lip of the cut: its far side catches the lamp.
    float lip = smoothstep(-0.02, -0.002, d) * (1.0 - letter) * seen; timber *= 1.0 + lip * (lit > 0.0 ? 0.32 : 0.24) * lit * cut - lip * 0.05;
    // A piece that fell loses its colour, and ink creeps out of the cut into the wood.
    float stain = broken * smoothstep(-0.11 * broken, 0.0, d + (noise3(vec3(vAt.xz * 7.0, 1.0)) - 0.5) * 0.07) * 0.6;
    timber = mix(timber, vec3(0.022, 0.018, 0.016), stain * (1.0 - letter)); dry = mix(dry, vec3(0.012, 0.011, 0.011), broken);
    timber = mix(timber, dry, letter);
    // Only the king has a line of gold leaf round its face, and gold on the bevel.
    float line = (1.0 - smoothstep(0.0, 0.006 + w, abs(far - 0.765) - 0.0075)) * king; goldHere = max(goldHere, line);
  }
  goldHere = max(goldHere, king * smoothstep(0.55, 0.9, bevel) * (0.86 + 0.14 * fibre));
  timber = mix(timber, vec3(0.50, 0.29, 0.075) * (0.86 + 0.3 * fibre), goldHere * 0.92);
  if (broken > 0.001) {
    vec2 cells = cellsTile(vAt.xz * 1.7 + 4.0 + 0.22 * vec2(noise3(vec3(vAt.xz * 5.0, 1.0)), noise3(vec3(vAt.xz * 5.0, 6.0))), vec2(40.0));
    crack = (1.0 - smoothstep(0.012, 0.05 * broken + 0.012, cells.y - cells.x)) * smoothstep(1.35 - 1.5 * broken, 1.0 - 1.1 * broken, length(vAt.xz - vec2(0.2, -0.3)));
    timber *= 1.0 - 0.85 * crack;
  }
  float grey = dot(timber, vec3(0.3, 0.55, 0.15)); timber = mix(timber, vec3(grey) * vec3(0.78, 0.77, 0.76), vShow.z);
  if (vMore.z < 0.999) { float gone = fbm3(vec3(vAt * 3.2) + seed * 9.0) * 1.15; if (gone > vMore.z * 1.2 - 0.1) discard; timber = mix(vec3(0.01), timber, smoothstep(0.0, 0.16, vMore.z * 1.2 - 0.1 - gone)); }
  diffuseColor.rgb = timber * vec3(0.80, 0.72, 0.66);
}`;
const shine = /* glsl */ `
{
  vec3 tone = mix(vKind.z < 0.5 ? tones[0] : tones[1], gold, vShow.y); float slope = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
  totalEmissiveRadiance += tone * vShow.x * (edgeHere * 0.55 + slope * slope * 0.35 + 0.05);
  totalEmissiveRadiance += mix(tone, vec3(1.0, 0.95, 0.84), 0.55) * vShow.w * (0.22 + 0.5 * edgeHere);
  totalEmissiveRadiance += gold * goldHere * 0.03;
}`;

const shadeVertex = /* glsl */ `
attribute vec4 place; attribute vec2 kind; varying vec2 at; varying float high, much;
void main() { at = position.xy; high = kind.x; much = kind.y; float wide = place.w * (1.42 + high * 1.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + position.x * wide + high * 0.34, place.y, place.z + position.y * wide + high * 0.27, 1.0); }`;
const shadeFragment = /* glsl */ `
varying vec2 at; varying float high, much; uniform float lamps;
void main() {
  vec2 p = abs(at); float r = max(max(p.x, p.y), (p.x + p.y) * 0.70711) * (1.42 + high * 1.5), soft = 0.16 + high * 1.1;
  // Nearly black where the foot touches, wide and thin once the piece is in the air
  float a = (1.0 - smoothstep(1.0 - soft, 1.02 + soft * 1.35, r)) * 0.62 / (1.0 + high * 3.4) + (1.0 - smoothstep(0.82, 1.42, r)) * 0.2 * (1.0 - smoothstep(0.0, 0.5, high));
  // Where the lamps throw shadows themselves only the touch of the foot is left to this one.
  a *= much * mix(1.0, exp(-high * 7.0), lamps); if (a < 0.004) discard;
  gl_FragColor = vec4(vec3(0.028, 0.013, 0.006), a);
}`;

export type Pieces = ReturnType<typeof createPieces>;
/** All pieces, drawn in one call, and the soft shade that each of them lays on the wood in another. */
export function createPieces(stage: Stage, parent: THREE.Object3D, cell: number, most = 72) {
  const picture = letterPicture(), { graphics, compact } = stage, geometry = shape(compact && !graphics.colorGrade);
  picture.texture.anisotropy = stage.anisotropy;
  const part = (name: string, size = 4) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, made); return made; };
  const kind = part("aKind"), show = part("aShow"), more = part("aMore");
  const uniforms = {
    signs: { value: picture.texture }, inks: { value: sideTones.map(({ ink }) => new THREE.Color(ink)) }, tones: { value: sideTones.map(({ glow }) => new THREE.Color(glow)) }, gold: { value: new THREE.Color(GOLD) },
    lampWay: { value: new THREE.Vector3(0.78, 0, 0.62) }, cut: { value: graphics.textures ? 1 : 0.8 }, detail: { value: graphics.textures ? 1 : 0 },
  };
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.46, clearcoat: graphics.textures ? 0.22 : 0, clearcoatRoughness: 0.38 }), "plain", { depth: 0 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `attribute vec4 aKind, aShow, aMore;\n${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; vUp = normal; vKind = aKind; vShow = aShow; vMore = aMore; vX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));");
    shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${face}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.5, 0.72, letter), 0.3, goldHere);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = goldHere * 0.72;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + (vX * wallWay.x + vZ * wallWay.y) * wall * 0.85 * cut);")
      .replace("#include <emissivemap_fragment>", shine)
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - 0.95 * letter;\n#endif\nmaterial.roughness = mix(material.roughness, 0.95, letter);")
      // What shines says so to the last pass, which lets only that glow.
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a += min(0.6, 0.3 * vShow.x * edgeHere + 0.3 * vShow.w);");
  };
  material.customProgramCacheKey = () => "janggi piece";
  const mesh = new THREE.InstancedMesh(geometry, material, most);
  mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.moves = true;
  parent.add(mesh);
  stage.own([material]);

  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 2, 1, 0, 3, 2]);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage), height = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute("place", place); quad.setAttribute("kind", height); quad.instanceCount = 0;
  const under = new THREE.ShaderMaterial({ vertexShader: shadeVertex, fragmentShader: shadeFragment, uniforms: { lamps: { value: graphics.textures ? 0.8 : 0.35 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), shades = new THREE.Mesh(quad, under);
  shades.frustumCulled = false; shades.renderOrder = 1; shades.userData.unlit = shades.userData.moves = true;
  parent.add(shades);

  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), lean = new THREE.Euler(), size = new THREE.Vector3();
  return {
    mesh,
    wide: (code: string) => sizes[kindOf(code)].wide * cell,
    high: (code: string) => sizes[kindOf(code)].high * cell,
    fresh: (code: string, at: THREE.Vector3, luck = 0.5): Piece => ({ code, at, scale: 1, leanX: 0, leanZ: 0, rim: 0, gold: 0, broken: 0, dull: 0, flash: 0, there: 1, luck, shade: 1 }),
    /** `floor` is how high the ground below a place is. */
    lay(all: Piece[], floor: (at: THREE.Vector3) => number) {
      mesh.count = quad.instanceCount = Math.min(all.length, most);
      for (let k = 0; k < mesh.count; k++) {
        const piece = all[k], of = kindOf(piece.code), { wide, high } = sizes[of], r = wide * cell * piece.scale;
        mesh.setMatrixAt(k, matrix.compose(piece.at, turn.setFromEuler(lean.set(piece.leanX, 0, piece.leanZ)), size.set(r, high * cell * piece.scale, r)));
        kind.setXYZW(k, signOf(piece.code), of === "k" ? 1 : 0, sideOf(piece.code), piece.luck);
        show.setXYZW(k, piece.rim, piece.gold, piece.dull, piece.flash);
        more.setXYZW(k, 0, piece.broken, piece.there, 0);
        const ground = floor(piece.at);
        place.setXYZW(k, piece.at.x, ground + 0.004 + k * 2e-5, piece.at.z, r); height.setXY(k, Math.max(0, piece.at.y - ground), piece.shade * piece.there ** 2);
      }
      mesh.instanceMatrix.needsUpdate = kind.needsUpdate = show.needsUpdate = more.needsUpdate = place.needsUpdate = height.needsUpdate = true;
      mesh.boundingSphere = null;
    },
    dispose() { picture.dispose(); mesh.dispose(); under.dispose(); },
  };
}
