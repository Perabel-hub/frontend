import * as THREE from "three";
import { FINISH, FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";

/** A cloth on a pole, waved by the wind. White with torn edges, or black with a skull. */
export function createFlag(parent: THREE.Object3D, shadows: boolean) {
  const uniforms = { time: { value: 0 }, wind: { value: 1 }, black: { value: 0 }, hang: { value: 0 } }, all = new THREE.Group();
  const cloth = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `uniform float time, wind, hang; varying vec2 spot; varying vec3 face, look; ${FX_NOISE}
vec3 placeAt(vec2 u) { float free = u.x, beat = free * 6.5 - time * 7.5 + u.y * 1.1; vec3 p = vec3((u.x) * 1.25, (u.y - 0.5) * 0.82, 0.0); p.z = (sin(beat) * 0.15 + sin(beat * 1.9 + 1.3) * 0.05 + simplex(vec2(free * 2.0 - time * 1.4, u.y * 1.5)) * 0.1) * free * wind; p.y += sin(beat * 0.5 + 1.0) * 0.05 * free - free * free * (0.1 + 0.5 * hang); p.x *= 1.0 - 0.1 * wind * free - 0.35 * hang; return p; }
void main() { spot = uv; vec3 p = placeAt(uv), a = placeAt(uv + vec2(0.02, 0.0)) - p, b = placeAt(uv + vec2(0.0, 0.02)) - p; face = normalize(normalMatrix * cross(a, b)); vec4 seen = modelViewMatrix * vec4(p, 1.0); look = seen.xyz; gl_Position = projectionMatrix * seen; }`,
    fragmentShader: `uniform float black; varying vec2 spot; varying vec3 face, look; ${FX_NOISE}
float skullAt(vec2 p) { float head = length((p - vec2(0.0, 0.12)) * vec2(1.0, 1.06)) - 0.42, jaw = max(abs(p.x) - 0.24, abs(p.y + 0.34) - 0.17), d = min(head, jaw); vec2 e = vec2(abs(p.x) - 0.17, p.y - 0.08); d = max(d, 0.125 - length(e * vec2(1.0, 1.15))); d = max(d, 0.05 - length(vec2(p.x, (p.y + 0.13) * 0.7))); return max(d, -max(abs(abs(p.x) - 0.08) - 0.018, abs(p.y + 0.4) - 0.1)); }
void main() {
  float torn = spot.x + simplex(vec2(spot.y * 9.0, 2.0)) * 0.05 + abs(simplex(vec2(spot.y * 23.0, 7.0))) * 0.03; if (torn > 1.0) discard;
  vec3 n = normalize(face), eye = normalize(-look); if (!gl_FrontFacing) n = -n; float weave = 0.94 + 0.06 * sin(spot.x * 420.0) * sin(spot.y * 300.0), lit = clamp(dot(n, normalize(vec3(-0.5, 0.45, 0.75))), 0.0, 1.0), hem = min(spot.y, 1.0 - spot.y);
  vec3 color = mix(vec3(0.93, 0.9, 0.82), vec3(0.025, 0.022, 0.026), black); vec2 p = (spot - vec2(0.5, 0.52)) * vec2(3.0, 2.0); float bones = 9.0; for (int i = 0; i < 2; i++) { vec2 b = turned(i == 0 ? 0.6 : -0.6) * (p + vec2(0.0, 0.28)); bones = min(bones, min(max(abs(b.y) - 0.055, abs(b.x) - 0.72), length(vec2(abs(b.x) - 0.74, abs(b.y) - 0.07)) - 0.1)); }
  float mark = min(skullAt(p * 1.15), max(bones, 0.03 - skullAt(p * 1.15))); color = mix(color, vec3(0.9, 0.86, 0.76), black * smoothstep(0.02, -0.01, mark)); color *= weave * (0.86 + 0.14 * smoothstep(0.03, 0.06, hem));
  // Light shines through thin cloth.
  color = color * (0.3 + 0.85 * lit) + color * pow(1.0 - abs(dot(n, eye)), 2.0) * 0.25; gl_FragColor = vec4(color, 1.0);${FINISH}}`,
  });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6d431d, roughness: 0.6 }), brass = new THREE.MeshStandardMaterial({ color: 0xe5ab42, roughness: 0.3, metalness: 1 });
  wood.userData.own = brass.userData.own = true;
  const HIGH = 2.1, shapes = [new THREE.PlaneGeometry(1, 1, 30, 10), new THREE.CylinderGeometry(0.03, 0.04, HIGH, 12).translate(0, HIGH / 2, 0), new THREE.SphereGeometry(0.07, 14, 10).translate(0, HIGH + 0.04, 0)];
  const [flag] = [cloth, wood, brass].map((material, i) => { const mesh = new THREE.Mesh(shapes[i], material); mesh.frustumCulled = false; mesh.castShadow = shadows && i > 0; all.add(mesh); return mesh; });
  flag.userData.unlit = flag.userData.moves = true;
  flag.position.set(0.03, HIGH - 0.45, 0);
  all.visible = false;
  all.userData.moves = true;
  parent.add(all);
  return { all, uniforms, dispose() { all.removeFromParent(); for (const shape of shapes) shape.dispose(); cloth.dispose(); wood.dispose(); brass.dispose(); } };
}
