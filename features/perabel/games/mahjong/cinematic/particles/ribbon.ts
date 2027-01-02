import * as THREE from "three";
import { airFragment, airVertex, type Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { noise3 } from "@/features/perabel/games/mahjong/cinematic/shaders/noise";

/** A band of light between two lines of points, with currents that run along it: the way of a blade, a stream of water or of spirit. */
export function createRibbon(set: Stage, steps: number, { color = "#ffcf7a", core = "#fff6dc", flow = 1.5, grain = 3, glow = 1, order = 2, fade = 0.3 } = {}) {
  const shape = new THREE.BufferGeometry(), places = new THREE.BufferAttribute(new Float32Array((steps + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage), uv = new Float32Array((steps + 1) * 4), index: number[] = [];
  for (let i = 0; i <= steps; i++) { uv.set([i / steps, 0, i / steps, 1], i * 4); if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  shape.setAttribute("position", places); shape.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); shape.setIndex(index);
  const uniforms = { ...set.airUniforms, color: { value: new THREE.Color(color) }, core: { value: new THREE.Color(core) }, power: { value: 1 } };
  const material = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `${airVertex} varying vec2 at; void main() { at = uv; vec4 p = viewMatrix * vec4(position, 1.0); deep = -p.z; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `${airFragment} uniform float time, power; uniform vec3 color, core; varying vec2 at; ${noise3}
    void main() { float n = cxNoise(vec3(at.x * ${(grain * 3).toFixed(2)} - time * ${flow.toFixed(2)}, at.y * ${(grain * 2).toFixed(2)}, time * 0.7)), m = cxNoise(vec3(at.x * ${(grain * 9).toFixed(2)} - time * ${(flow * 2).toFixed(2)}, at.y * ${(grain * 7).toFixed(2)}, 4.0)), edge = pow(at.y, 2.2), end = smoothstep(0.0, 0.5, at.x) * (1.0 - smoothstep(0.97, 1.0, at.x) * 0.5);
      float much = (edge * (0.45 + 0.9 * n * m) + pow(at.y, 14.0) * 1.6) * end * smoothstep(1.0, 0.985, at.y) * power * softly(${fade.toFixed(2)}); vec3 c = mix(color, core, pow(at.y, 6.0) * end); gl_FragColor = vec4(c * much * 2.2, much * ${(1 - glow).toFixed(2)}); }` });
  const mesh = new THREE.Mesh(shape, material); mesh.frustumCulled = false; mesh.renderOrder = order; set.air.add(mesh); const a = new THREE.Vector3(), b = new THREE.Vector3();
  return { uniforms, mesh, /** `edge` tells both borders at a step from 0 (the oldest) to 1; the second one is the bright one. */ draw(power: number, edge: (u: number, low: THREE.Vector3, high: THREE.Vector3) => void) { mesh.visible = power > 0.003; if (!mesh.visible) return; uniforms.power.value = power; for (let i = 0; i <= steps; i++) { edge(i / steps, a, b); places.setXYZ(i * 2, a.x, a.y, a.z); places.setXYZ(i * 2 + 1, b.x, b.y, b.z); } places.needsUpdate = true; } };
}
