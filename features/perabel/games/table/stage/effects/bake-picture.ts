import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/** Paints a picture once, with smaller copies for looking at it from further away. A `color` picture keeps its dark tones fine. */
export function bakePicture(renderer: THREE.WebGLRenderer, fragment: string, size: number, color: boolean) {
  const made = new THREE.WebGLRenderTarget(size, size, {
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping,
    depthBuffer: false, anisotropy: renderer.capabilities.getMaxAnisotropy(), colorSpace: color ? THREE.SRGBColorSpace : THREE.NoColorSpace,
  });
  const material = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: fragment, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new FullScreenQuad(material), before = renderer.getRenderTarget();
  renderer.setRenderTarget(made);
  quad.render(renderer);
  renderer.setRenderTarget(before);
  quad.dispose();
  material.dispose();
  return made;
}
