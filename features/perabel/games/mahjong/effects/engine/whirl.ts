import * as THREE from "three";
import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** A whirlwind: several skins of turning air, one in another, narrow at the ground and wide in the sky. It is 1 high. */
export function createWhirl(parent: THREE.Object3D, tone: string, { dark = "#1a2a2c", skins = 3, foot = 0.1, top = 0.62 } = {}) {
  const shape = new THREE.CylinderGeometry(1, 1, 1, 48, 24, true); shape.translate(0, 0.5, 0);
  const shared = { time: { value: 0 }, alpha: { value: 1 }, tone: { value: new THREE.Color(tone) }, dark: { value: new THREE.Color(dark) }, foot: { value: foot }, top: { value: top }, lean: { value: 0 } }, group = new THREE.Group(), materials: THREE.ShaderMaterial[] = [];
  for (let i = 0; i < skins; i++) {
    const material = new THREE.ShaderMaterial({ uniforms: { ...shared, skin: { value: i } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `uniform float time, foot, top, skin, lean; varying vec2 at; varying vec3 facing, seen; void main() { at = uv; float r = (foot + (top - foot) * pow(uv.y, 1.5)) * (0.62 + 0.24 * skin); vec3 p = vec3(position.x * r, position.y, position.z * r); p.x += (0.17 * sin(uv.y * 5.0 - time * 3.4) + lean * uv.y) * uv.y; p.z += 0.07 * cos(uv.y * 5.0 - time * 2.9) * uv.y; vec4 m = modelViewMatrix * vec4(p, 1.0); seen = -m.xyz; facing = normalize(normalMatrix * vec3(position.x, -0.35, position.z)); gl_Position = projectionMatrix * m; }`,
      fragmentShader: /* glsl */ `uniform float time, alpha, skin; uniform vec3 tone, dark; varying vec2 at; varying vec3 facing, seen; ${fxNoise}
void main() { float w = at.x * 6.2832, run = time * (4.6 - skin * 0.7) + at.y * (5.0 + skin * 2.0); vec2 c = vec2(cos(w + run), sin(w + run)); float thick = fxFbm(vec3(c * 1.5, 0.0).xy + vec2(at.y * 4.5, skin * 5.0)), fine = fxFbm(c * 1.2 + vec2(at.y * 22.0 + skin * 9.0, at.y * 3.0)), rim = pow(1.0 - abs(dot(normalize(facing), normalize(seen))), 1.3);
  float body = smoothstep(0.34, 0.75, thick * 0.55 + fine * 0.5), ends = smoothstep(0.0, 0.07, at.y) * smoothstep(1.0, 0.62, at.y), a = clamp(body * (0.5 + 0.5 * rim), 0.0, 1.0) * smoothstep(0.04, 0.42, abs(dot(normalize(facing), normalize(seen)))) * ends * alpha; vec3 color = mix(dark, tone, smoothstep(0.35, 0.8, fine) * 0.85 + rim * 0.25) * (0.7 + 0.5 * thick) + tone * pow(fine, 5.0) * 3.0;
  gl_FragColor = vec4(color, a); ${fxOut} gl_FragColor.rgb *= gl_FragColor.a; }` });
    const mesh = new THREE.Mesh(shape, material); mesh.frustumCulled = false; mesh.renderOrder = 5 + i; materials.push(material); group.add(mesh);
  }
  parent.add(group);
  return { group, uniforms: shared, dispose() { group.removeFromParent(); shape.dispose(); for (const material of materials) material.dispose(); } };
}
