import * as THREE from "three";
import { noise3 } from "@/features/perabel/games/mahjong/cinematic/shaders/noise";

export type Uniforms = Record<string, THREE.IUniform>;
/** Parts of a shader that are put into the usual material of three.js. They know `rest` and `restN`, place and normal of the point in its model, and `own`, a number of each copy. */
export type Patch = {
  /** Uniforms and functions for both halves. */ head?: string; /** Attributes and varyings of the first half alone. */ vertex?: string; varying?: string;
  /** Moves `transformed`, and `objectNormal` in `turn`. */ move?: string; turn?: string;
  /** Changes `diffuseColor`, `roughnessFactor`, `metalnessFactor`, `totalEmissiveRadiance`. */ color?: string; rough?: string; metal?: string; light?: string;
  /** Sets `high`, the height of fine detail, in the units of the model; `much` of it can be changed. */ bump?: string; much?: number;
};
const common = `${noise3}\nvarying vec3 rest, restN; varying float own;`;
const bumped = "vec3 cxBump(vec3 pos, vec3 n, float h, float much) { vec3 dx = dFdx(pos), dy = dFdy(pos), a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a); vec3 grad = sign(det) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(det) * n - grad * much); }";
const OWN = "\nrest = position; restN = normal;\n#ifdef USE_INSTANCING\nown = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 78.23, 37.72))) * 43758.5);\n#else\nown = 0.5;\n#endif\n";
function vertexOf(source: string, p: Patch) {
  return source.replace("#include <common>", `#include <common>\n${common}\n${p.varying ?? ""}\n${p.head ?? ""}\n${p.vertex ?? ""}`).replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>${OWN}${p.turn ?? ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${p.move ?? ""}`);
}
/** Gives a material of three.js more detail than a picture has, and keeps its light, shadows and mirrors. */
export function patch<M extends THREE.MeshStandardMaterial>(made: M, uniforms: Uniforms, p: Patch) {
  made.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms); shader.vertexShader = vertexOf(shader.vertexShader, p);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${common}\n${bumped}\n${p.varying ?? ""}\n${p.head ?? ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${p.color ?? ""}`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${p.rough ?? ""}`).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${p.metal ?? ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${p.bump ? `{ float high = 0.0, much = ${(p.much ?? 1).toFixed(3)}; ${p.bump} normal = cxBump(-vViewPosition, normal, high, much); }` : ""}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${p.light ?? ""}`);
  };
  made.customProgramCacheKey = () => JSON.stringify(p);
  return made;
}
/** The shadow of something whose points are moved by its shader. */
export function shadowOf(uniforms: Uniforms, p: Patch) {
  const made = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  made.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, uniforms); shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${common}\n${p.varying ?? ""}\n${p.head ?? ""}\n${p.vertex ?? ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvec3 objectNormal = normal; ${OWN}${p.turn ?? ""}\n${p.move ?? ""}`); };
  made.customProgramCacheKey = () => `shadow${p.move}${p.turn}`;
  return made;
}
/** All meshes of a model, with shadows. */
export function meshes(root: THREE.Object3D, visit: (mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>) => void) { root.traverse((one) => { const mesh = one as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; if (!mesh.isMesh) return; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; visit(mesh); }); }
