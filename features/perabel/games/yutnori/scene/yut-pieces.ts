import * as THREE from "three";
import { GOLD, sides } from "@/features/perabel/games/yutnori/yut-config";
import { ACROSS_ART, artOf } from "@/features/perabel/games/yutnori/scene/yut-ornaments";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** How wide and how high a piece on the board is, and how much smaller those are that wait in front of it. */
export const ROUND = 0.345, TALL = 0.34, SMALL = 0.68;
/** Pieces that go together stand on each other; each sinks a little into the one below. */
export const LEVEL = 0.27;
/** How one piece looks at this moment. Whoever shows something changes these before it is drawn. */
export type Piece = {
  side: number; i: number; at: THREE.Vector3; scale: number; leanX: number; leanZ: number; spin: number;
  /** Pressed together when it is below 1. */ press: number;
  /** A shine round its edge, a flash over all of it, how much gold it wears since it is home, and how far its colour has gone. */
  rim: number; flash: number; gold: number; dull: number; shade: number; floor: number;
};

/** A turned piece: a foot, a waist, a shoulder with a ring of brass and a hollow top that holds the emblem. */
function shape(simple: boolean) {
  const line: [number, number][] = [[0, 0], [0.9, 0], [0.97, 0.03], [1, 0.1], [0.985, 0.17], [0.9, 0.23], [0.8, 0.32], [0.775, 0.45], [0.8, 0.57], [0.89, 0.67], [0.975, 0.72], [1, 0.79], [1, 0.87], [0.975, 0.945], [0.93, 0.985], [0.875, 1], [0.83, 0.975], [0.8, 0.945], [0.4, 0.95], [0, 0.95]];
  const made = new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), simple ? 28 : 56);
  return made;
}
const given = "varying vec3 vAt, vUp, vX, vZ; varying vec4 vKind, vShow;";
const face = /* glsl */ `
uniform sampler2D art; uniform vec3 lacquer[4], tones[4]; uniform vec3 gold, lampWay; uniform float fine; float goldHere, cutHere, polish; vec2 cutWay;
${noise}
vec2 artAt(vec2 p) { float n = floor(vKind.y + 0.5); vec2 uv = clamp(p * 0.47 + 0.5, 0.01, 0.99); return texture2D(art, (vec2(mod(n, ${ACROSS_ART}.0), floor(n / ${ACROSS_ART}.0)) + uv) / ${ACROSS_ART}.0).rg; }`;
const colour = /* glsl */ `
{
  int side = int(vKind.x + 0.5); vec3 up = normalize(vUp), paint = lacquer[side], tone = tones[side]; float r = length(vAt.xz), luck = vKind.z;
  // Rings of the lathe below the lacquer, which is thinner where hands hold it
  float turned = noise3(vec3(vAt.y * 60.0, r * 24.0, luck * 9.0)), cloud = noise3(vec3(vAt * 3.0) + luck * 31.0), grain_ = noise3(vec3(vAt.xz * 26.0, vAt.y * 2.0) + luck * 7.0);
  vec3 body = paint * (0.82 + 0.32 * cloud) * (0.92 + 0.14 * turned); float worn = smoothstep(0.58, 0.86, grain_) * (smoothstep(0.95, 1.0, r) * 0.5 + smoothstep(0.93, 0.99, vAt.y) * smoothstep(0.8, 0.9, r) * 0.7);
  body = mix(body, vec3(0.30, 0.15, 0.07), worn * 0.55);
  // The waist lies in the shade of the shoulder, the foot in that of the ground.
  body *= 1.0 - 0.45 * smoothstep(0.72, 0.5, vAt.y) * smoothstep(0.3, 0.5, vAt.y) * step(up.y, 0.5); body *= 0.66 + 0.34 * smoothstep(0.0, 0.35, vAt.y);
  goldHere = cutHere = 0.0; cutWay = vec2(0.0);
  float w = fwidth(r) + 1e-4, ring = 1.0 - smoothstep(0.03, 0.03 + fwidth(vAt.y) * 1.5 + 0.004, abs(vAt.y - 0.83)); goldHere = ring * step(up.y, 0.5) * step(0.9, r);
  if (up.y > 0.8 && vAt.y > 0.9) {
    // The emblem is cut into the top and filled with gold leaf, on a ground of the same lacquer that is a little darker.
    vec2 p = vAt.xz / 0.72, a = artAt(p); float e = 0.02; cutWay = vec2(artAt(p + vec2(e, 0.0)).g - artAt(p - vec2(e, 0.0)).g, artAt(p + vec2(0.0, e)).g - artAt(p - vec2(0.0, e)).g); cutHere = smoothstep(0.3, 0.7, a.r);
    body *= 0.72; body = mix(body, tone * 0.5, 0.22 * (1.0 - smoothstep(0.0, 0.8, r)));
    float line_ = 1.0 - smoothstep(0.014 - w, 0.014 + w, abs(r - 0.765)); goldHere = max(cutHere, line_ * 0.9); body *= 1.0 - 0.5 * smoothstep(0.08, 0.5, a.g) * (1.0 - cutHere) * max(0.0, dot(normalize(cutWay + 1e-5), lampWay.xz));
  }
  vec3 leaf = gold * (0.74 + 0.5 * grain_ * fine + 0.16 * cloud); body = mix(body, leaf, goldHere * (0.94 - 0.16 * smoothstep(0.72, 0.9, grain_)));
  // One that is home is gilded all over.
  float gilt = vShow.z * smoothstep(0.1, 0.5, fbm3(vAt * 2.4 + luck * 5.0) + vShow.z - 0.5); body = mix(body, mix(leaf, tone * 0.6, 0.3), gilt * 0.5 * (1.0 - cutHere)); goldHere = max(goldHere, gilt * 0.5);
  float grey = dot(body, vec3(0.3, 0.55, 0.15)); body = mix(body, vec3(grey) * vec3(0.9, 0.87, 0.84), vKind.w);
  polish = mix(0.27 + 0.12 * (cloud - 0.5) + 0.25 * worn + 0.34 * step(0.9, vAt.y) * step(r, 0.82), 0.34 + 0.16 * grain_, goldHere);
  diffuseColor.rgb = body * vec3(0.94, 0.9, 0.86);
}`;
const shine = /* glsl */ `
{
  vec3 tone = tones[int(vKind.x + 0.5)]; float slope = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), rim = smoothstep(0.72, 1.0, length(vAt.xz)) * smoothstep(0.55, 0.95, vAt.y);
  totalEmissiveRadiance += mix(tone, gold, 0.35) * vShow.x * (slope * slope * 0.7 + rim * 0.55 + 0.05) + mix(tone, vec3(1.0, 0.94, 0.82), 0.6) * vShow.y * (0.3 + 0.5 * rim) + gold * goldHere * 0.05;
}`;
const shadeVertex = /* glsl */ `
attribute vec4 place; attribute vec2 kind; varying vec2 at; varying float high, much;
void main() { at = position.xy; high = kind.x; much = kind.y; float wide = place.w * (1.5 + high * 1.5); at *= 1.5 + high * 1.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + position.x * wide + high * 0.34, place.y, place.z + position.y * wide + high * 0.3, 1.0); }`;
const shadeFragment = /* glsl */ `
varying vec2 at; varying float high, much; uniform float lamps;
void main() {
  float r = length(at), soft = 0.2 + high * 1.2, a = (1.0 - smoothstep(1.0 - soft * 0.5, 1.02 + soft, r)) * 0.55 / (1.0 + high * 3.0) * lamps + (1.0 - smoothstep(0.8, 1.45, r)) * 0.42 * exp(-high * 6.0);
  a *= much; if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.03, 0.014, 0.008), a);
}`;

export type Pieces = ReturnType<typeof createPieces>;
/** All pieces in one call, with the soft shade below each of them in another. The emblem tells the sides apart without their colours. */
export function createPieces(stage: Stage, parent: THREE.Object3D, art: THREE.Texture, most = 24) {
  const { graphics, compact } = stage, geometry = shape(compact && !graphics.colorGrade), part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, made); return made; };
  const kind = part("aKind"), show = part("aShow"), colours = (of: "lacquer" | "glow") => sides.map((side) => new THREE.Color(side[of]));
  const uniforms = { art: { value: art }, lacquer: { value: colours("lacquer") }, tones: { value: colours("glow") }, gold: { value: new THREE.Color(GOLD) }, lampWay: { value: new THREE.Vector3(0.78, 0, 0.62) }, fine: { value: graphics.textures ? 1 : 0.6 } };
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: graphics.textures ? 0.2 : 0, clearcoatRoughness: 0.5 }), "plain", { depth: 0 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `attribute vec4 aKind, aShow;\n${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; vUp = normal; vKind = aKind; vShow = aShow; vX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));");
    shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${face}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(polish + 0.12, 0.3, 0.9);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = goldHere * 0.78;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + (vX * cutWay.x + vZ * cutWay.y) * 1.15);")
      .replace("#include <emissivemap_fragment>", shine)
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a += min(0.55, 0.22 * vShow.x + 0.35 * vShow.y);");
  };
  material.customProgramCacheKey = () => "yut piece";
  const mesh = new THREE.InstancedMesh(geometry, material, most); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.moves = true; parent.add(mesh); stage.own([material]);

  const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 2, 1, 0, 3, 2]); quad.instanceCount = 0;
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage), height = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(THREE.DynamicDrawUsage); quad.setAttribute("place", place); quad.setAttribute("kind", height);
  const under = new THREE.ShaderMaterial({ vertexShader: shadeVertex, fragmentShader: shadeFragment, uniforms: { lamps: { value: graphics.softShadows ? 0.3 : graphics.textures ? 0.5 : 0.55 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), shades = new THREE.Mesh(quad, under);
  shades.frustumCulled = false; shades.renderOrder = 1; shades.userData.unlit = shades.userData.moves = true; parent.add(shades);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), lean = new THREE.Euler(0, 0, 0, "YXZ"), size = new THREE.Vector3(), emblem = sides.map((side) => artOf(side.emblem));
  return {
    mesh,
    fresh: (side: number, i: number, at: THREE.Vector3, scale = 1): Piece => ({ side, i, at, scale, leanX: 0, leanZ: 0, spin: 0, press: 1, rim: 0, flash: 0, gold: 0, dull: 0, shade: 1, floor: 0 }),
    lay(all: readonly Piece[]) {
      mesh.count = quad.instanceCount = Math.min(all.length, most);
      for (let k = 0; k < mesh.count; k++) {
        const { side, i, at, scale, leanX, leanZ, spin, press, rim, flash, gold, dull, shade, floor } = all[k], r = ROUND * scale * (1 + (1 - press) * 0.45);
        mesh.setMatrixAt(k, matrix.compose(at, turn.setFromEuler(lean.set(leanX, spin, leanZ)), size.set(r, TALL * scale * press, r)));
        kind.setXYZW(k, side % 4, emblem[side % 4], (i * 0.37 + side * 0.19) % 1, dull); show.setXYZW(k, rim, flash, gold, 0);
        place.setXYZW(k, at.x, floor + 0.007 + k * 2e-5, at.z, ROUND * scale); height.setXY(k, Math.max(0, at.y - floor), shade);
      }
      mesh.instanceMatrix.needsUpdate = kind.needsUpdate = show.needsUpdate = place.needsUpdate = height.needsUpdate = true; mesh.boundingSphere = null;
    },
    dispose() { mesh.dispose(); under.dispose(); },
  };
}
