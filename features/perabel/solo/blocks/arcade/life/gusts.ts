import * as THREE from "three";

const MOST = 4;
/** Thin curves of wind that run once around the board and are gone. They show which way a block was turned. */
export function createGusts(parent: THREE.Object3D, { color, r, z, flat = .42 }: { color: number; /** How far from the middle of the board they run */ r: number; z: number; /** How deep their way is against its width */ flat?: number }) {
  const shape = new THREE.PlaneGeometry(1, 1, 64, 1), each = Array.from({ length: MOST }, () => {
    const uniforms = { run: { value: 0 }, way: { value: 1 }, own: { value: new THREE.Vector4() }, tone: { value: new THREE.Color(color) }, size: { value: new THREE.Vector2(r, flat) } };
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */ `uniform float run, way; uniform vec4 own; uniform vec2 size; varying vec2 vOn;
        void main() { vOn = uv; float a = own.x + way * (uv.x * 2.2 + run * 1.6), far = size.x * (1.0 + 0.06 * sin(uv.x * 7.0 + own.y)), thin = own.w * sin(uv.x * 3.1416);
          vec3 p = vec3(cos(a) * far, own.z + 1.6 * sin(uv.x * 4.0 + own.y) + uv.x * 2.0 + (uv.y - 0.5) * thin, sin(a) * far * size.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */ `uniform float run; uniform vec3 tone; varying vec2 vOn;
        void main() { float head = run * 1.5, body = smoothstep(head, head - 0.08, vOn.x) * smoothstep(head - 0.75, head - 0.1, vOn.x), soft = 1.0 - abs(vOn.y * 2.0 - 1.0); gl_FragColor = vec4(tone * body * soft * soft * (1.0 - run), 0.0);
          #include <colorspace_fragment>
        }`,
    }));
    mesh.position.z = z; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.moves = mesh.userData.unlit = true; mesh.renderOrder = 4;
    parent.add(mesh);
    return { mesh, uniforms, t: Infinity, long: 1 };
  });
  let next = 0;
  return {
    blow(side: number, much: number) {
      for (const k of [0, 1]) { const one = each[next]; next = (next + 1) % MOST; one.uniforms.way.value = side || 1; one.uniforms.own.value.set((k ? 0 : Math.PI) + Math.random(), Math.random() * 9, Math.random() * 16 - 7, .18 + .3 * much); one.t = -k * .05; one.long = .5 + .15 * much; }
    },
    step(seconds: number) {
      let any = false;
      for (const one of each) { if (one.t > one.long) { one.mesh.visible = false; continue; } one.t += seconds; any = true; one.mesh.visible = one.t > 0; one.uniforms.run.value = Math.min(1, Math.max(0, one.t / one.long)); }
      return any;
    },
  };
}
