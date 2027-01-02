import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { seeded } from "@/features/perabel/games/table/stage/textures";

/** Golden light that falls in slanting shafts between the trees and the bamboo, for the rare moment when the clouds part. */
export function createShafts(parent: THREE.Object3D, time: { value: number }, detailed: boolean) {
  const much = { value: 0 }, many = detailed ? 11 : 6, random = seeded(88), shape = new THREE.PlaneGeometry(1, 1), own = new Float32Array(many), dummy = new THREE.Object3D();
  shape.setAttribute("own", new THREE.InstancedBufferAttribute(own, 1));
  const mesh = new THREE.InstancedMesh(shape, new THREE.ShaderMaterial({
    uniforms: { much, time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: "attribute float own; varying vec2 vOn; varying float vOwn; void main() { vOn = uv; vOwn = own; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `uniform float much, time; varying vec2 vOn; varying float vOwn; ${noise}
      void main() { float x = vOn.x * 2.0 - 1.0, soft = exp(-x * x * 4.5) * (1.0 - x * x), down = smoothstep(0.0, 0.35, vOn.y) * smoothstep(1.0, 0.8, vOn.y), streaks = 0.5 + 0.7 * noise3(vec3(vOn.x * 7.0, vOwn * 9.0, time * 0.25)), comes = smoothstep(vOwn * 0.45, vOwn * 0.45 + 0.5, much); gl_FragColor = vec4(vec3(1.0, 0.66, 0.26) * soft * down * streaks * comes * 0.62, 0.0);
        #include <colorspace_fragment>
      }`,
  }), many);
  for (let i = 0; i < many; i++) { dummy.position.set((i - (many - 1) / 2) * (250 / many) + random() * 12 - 6, 30, -92 - random() * 76); dummy.rotation.z = .42 + random() * .1; dummy.scale.set(11 + random() * 15, 104, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); own[i] = random(); }
  mesh.frustumCulled = false; mesh.visible = false; mesh.userData.moves = mesh.userData.unlit = true; mesh.renderOrder = 4; parent.add(mesh);
  return { shine(strong: number) { much.value = strong; mesh.visible = strong > .01; } };
}
