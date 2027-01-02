import type * as THREE from "three";

/** What a finish does to the shader of its material. Each part is a piece of GLSL that is put behind the step of the same name. `vPlace` is where a point lies in the world. */
export type Patch = {
  uniforms?: Record<string, THREE.IUniform>;
  /** Helpers for the fragment shader, and for the vertex shader. */
  head?: string; vertexHead?: string;
  /** Moves `transformed`. */
  move?: string;
  /** Changes `diffuseColor`, `roughnessFactor`, `normal` (seen from the eye) and `totalEmissiveRadiance`. */
  color?: string; rough?: string; normal?: string; light?: string;
  /** Changes `gl_FragColor` at the end, such as by the air that lies between. */
  air?: string;
};

/** Gives a material of three.js something of its own. `createSurfaces` keeps it when it lays its grain on top. */
export function patched<M extends THREE.Material>(material: M, key: string, { uniforms = {}, head = "", vertexHead = "", move = "", color = "", rough = "", normal = "", light = "", air = "" }: Patch): M {
  const patch: THREE.Material["onBeforeCompile"] = shader => {
    Object.assign(shader.uniforms, uniforms);
    const after = (code: string, step: string, more: string) => more ? code.replace(`#include <${step}>`, `#include <${step}>\n${more}`) : code;
    shader.vertexShader = after(`varying vec3 vPlace;\n${vertexHead}\n${shader.vertexShader}`, "begin_vertex", `${move}
      #ifdef USE_INSTANCING
      vPlace = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
      vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
      #endif`);
    let code = `varying vec3 vPlace;\n${shader.fragmentShader}`.replace("void main() {", `${head}\nvoid main() {`);
    for (const [step, more] of [["color_fragment", color], ["roughnessmap_fragment", rough], ["normal_fragment_maps", normal], ["emissivemap_fragment", light], ["opaque_fragment", air]]) code = after(code, step, more);
    shader.fragmentShader = code;
  };
  material.userData.first = patch;
  material.onBeforeCompile = patch;
  material.customProgramCacheKey = () => key;
  return material;
}
/** Turns `normal` by a slope that is given in the world, as `vec3 slope`. */
export const leaned = "{ vec3 inWorld = inverseTransformDirection(normal, viewMatrix); normal = normalize((viewMatrix * vec4(normalize(inWorld - slope), 0.0)).xyz); }";
