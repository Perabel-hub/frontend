import * as THREE from "three";
import { FINISH } from "@/features/perabel/games/skullking/effects/core/glsl";
import { skullArt } from "@/features/perabel/games/skullking/skull-art";
import { paintFace } from "@/features/perabel/games/table-game/paint";

const moved = new THREE.Quaternion();
/** Cards seen from behind on both sides, so that nobody learns anything from a deal. They bend like paper. One unit wide. */
export function createDeck(parent: THREE.Object3D, most: number) {
  const sheet = new THREE.PlaneGeometry(1, 1.4, 8, 10), shape = new THREE.InstancedBufferGeometry();
  shape.index = sheet.index; shape.setAttribute("position", sheet.attributes.position); shape.setAttribute("uv", sheet.attributes.uv);
  const part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; }, place = part("place"), turn = part("turn"), more = part("more");
  const face = new THREE.CanvasTexture(paintFace(skullArt("ko"), { id: "back", kind: "card", face: "back", x: 0, z: 0, w: 1, d: 1.4 }));
  face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4;
  const material = new THREE.ShaderMaterial({
    uniforms: { face: { value: face } }, side: THREE.DoubleSide, transparent: true,
    vertexShader: `attribute vec4 place, turn, more; varying vec2 spot; varying vec3 side; varying float seen;
vec3 by(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { spot = uv; seen = more.z; vec3 p = position; float bend = more.x, curl = more.y; p.z = bend * (0.49 - p.y * p.y) + curl * p.x * p.x; vec3 n = normalize(vec3(-2.0 * curl * p.x, 2.0 * bend * p.y, 1.0)); side = normalize(mat3(modelMatrix) * by(turn, n)); gl_Position = projectionMatrix * modelViewMatrix * vec4(place.xyz + by(turn, p * place.w), 1.0); }`,
    fragmentShader: `uniform sampler2D face; varying vec2 spot; varying vec3 side; varying float seen; void main() { vec4 paint = texture2D(face, spot); if (paint.a * seen < 0.02) discard; vec3 n = normalize(side); if (n.y < 0.0) n = -n; float lit = max(dot(n, normalize(vec3(-0.35, 0.85, 0.3))), 0.0), shine = pow(lit, 24.0) * 0.16; gl_FragColor = vec4(paint.rgb * (0.3 + 0.95 * lit) + vec3(1.0, 0.88, 0.66) * shine, paint.a * seen);${FINISH}}`,
  });
  const mesh = new THREE.Mesh(shape, material);
  mesh.frustumCulled = mesh.visible = false; mesh.renderOrder = 2;
  mesh.userData.unlit = mesh.userData.moves = true;
  parent.add(mesh);
  return {
    mesh,
    begin() { shape.instanceCount = 0; mesh.visible = false; },
    draw(at: { x: number; y: number; z: number }, size: number, lies: THREE.Quaternion, bend = 0, curl = 0, alpha = 1) {
      const i = shape.instanceCount;
      if (i >= most || alpha <= 0.01) return;
      shape.instanceCount++; mesh.visible = true;
      place.setXYZW(i, at.x, at.y, at.z, size); moved.copy(lies); turn.setXYZW(i, moved.x, moved.y, moved.z, moved.w); more.setXYZW(i, bend, curl, alpha, 0);
    },
    end() { if (mesh.visible) place.needsUpdate = turn.needsUpdate = more.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); sheet.dispose(); shape.dispose(); material.dispose(); face.dispose(); },
  };
}
