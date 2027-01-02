import * as THREE from "three";

/** The cut of a sword that runs out over the garden: a level crescent of thin air, bright at its front, with a fading veil behind it. */
export function createBlade(parent: THREE.Object3D) {
  const far = { value: 0 }, much = { value: 0 }, mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 96, 6), new THREE.ShaderMaterial({
    uniforms: { far, much }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    // It leans a little, as a sword that was drawn from below, and its veil trails upwards, so that it is never seen from its edge alone.
    vertexShader: /* glsl */ `uniform float far; varying vec2 vOn;
      void main() { vOn = uv; float a = (uv.x - 0.5) * 2.3, back = 1.0 - uv.y, r = far - back * 22.0 * cos(a) * min(1.0, far / 40.0); vec3 p = vec3(sin(a) * r, 9.0 + sin(a) * (4.0 + far * 0.09) + back * (6.0 + far * 0.1) * cos(a), -50.0 - cos(a) * r); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float much; varying vec2 vOn;
      void main() { float u = clamp(vOn.y, 0.0, 1.0), side = smoothstep(0.0, 0.25, vOn.x) * smoothstep(1.0, 0.75, vOn.x), edge = smoothstep(0.84, 0.98, u), veil = u * 0.9 * (0.75 + 0.25 * sin(vOn.x * 130.0 + u * 5.0)); gl_FragColor = vec4((vec3(1.0, 0.95, 0.85) * edge * 3.0 + vec3(1.0, 0.8, 0.56) * veil) * side * much, 0.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false; mesh.visible = false; mesh.userData.moves = mesh.userData.unlit = true; mesh.renderOrder = 5; parent.add(mesh);
  return { mesh, far, much };
}
