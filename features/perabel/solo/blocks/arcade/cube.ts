import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

/** The sides of a cube picture, and which way is right and up on each of them */
const sides = [[[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]]] as const;

/** Draws a sky once into the six sides of a cube, so that it can be as rich as it likes. `body` is a shader that sets `vec3 color` for the direction `w`, and `float cover` if something behind it is to be seen through it. It is drawn in strips, or a weak graphics card would be busy for too long at a time. */
export function paintCube(renderer: THREE.WebGLRenderer, size: number, head: string, body: string, uniforms: Record<string, THREE.IUniform> = {}, strips = 1) {
  const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
  const material = new THREE.ShaderMaterial({
    uniforms: { ahead: { value: new THREE.Vector3() }, aside: { value: new THREE.Vector3() }, above: { value: new THREE.Vector3() }, ...uniforms }, vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
    fragmentShader: `varying vec2 at; uniform vec3 ahead, aside, above; ${head} void main() { vec2 s = at * 2.0 - 1.0; vec3 w = normalize(ahead + aside * s.x + above * s.y), color = vec3(0.0); float cover = 1.0; ${body} gl_FragColor = vec4(color, cover); }`,
  }), quad = new FullScreenQuad(material), before = renderer.getRenderTarget();
  target.scissorTest = true;
  sides.forEach(([ahead, aside, above], side) => {
    material.uniforms.ahead.value.set(...ahead); material.uniforms.aside.value.set(...aside); material.uniforms.above.value.set(...above);
    for (let i = 0; i < strips; i++) {
      target.scissor.set(0, Math.floor(i * size / strips), size, Math.ceil(size / strips));
      renderer.setRenderTarget(target, side);
      quad.render(renderer);
      if (strips > 1) renderer.getContext().flush();
    }
  });
  renderer.setRenderTarget(before);
  material.dispose();
  quad.dispose();
  return target;
}
