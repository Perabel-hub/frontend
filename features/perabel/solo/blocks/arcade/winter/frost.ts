import * as THREE from "three";
import type { Place3 } from "@/features/perabel/games/table/stage/shapes";
import { shown, winterLight, type Winter } from "@/features/perabel/solo/blocks/arcade/winter/night";

/** Ice on the panes: feathers that grow from the bars into the glass and grow fewer towards the middle of each pane. */
export function createFrost(parent: THREE.Object3D, at: Place3, wide: number, high: number, winter: Winter) {
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.ShaderMaterial({ uniforms: winter, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 at; varying vec3 here; void main() { at = position.xy; vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: /* glsl */ `varying vec2 at; varying vec3 here; ${winterLight}
      float feathers(vec2 p, float own) { vec2 cell = floor(p), to = fract(p) - 0.5; float a = hash12(cell + own) * 6.28, c = cos(a), s = sin(a); vec2 q = vec2(c * to.x + s * to.y, c * to.y - s * to.x); float spine = smoothstep(0.03, 0.0, abs(q.y)), side = smoothstep(0.16, 0.0, abs(fract((q.x + abs(q.y) * 0.9) * 9.0) - 0.5) - 0.12) * smoothstep(0.30 - q.x * 0.35, 0.05, abs(q.y)); return max(spine, side * 0.75) * smoothstep(0.5, 0.25, max(abs(to.x), abs(to.y))); }
      void main() {
        // How far it is to the next bar: four panes, and the wood covers their edges
        float x = min(abs(at.x), ${(wide / 2).toFixed(2)} - abs(at.x)) - 0.7, low = at.y + ${(high / 2).toFixed(2)}, bar = ${(high / 2 + 3).toFixed(2)}, y = low < bar ? min(low - 0.8, bar - low - 0.5) : min(low - bar - 0.5, ${high.toFixed(2)} - low - 0.5);
        float corner = length(max(vec2(0.0), 5.2 - vec2(x, y))) / 5.2, rough = fbm3(vec3(at * 0.42, 1.0)), much = smoothstep(0.62, 1.25, corner + (rough - 0.5) * 0.95) + 0.3 * smoothstep(1.6, 0.0, min(x, y) + rough * 1.2);
        vec2 warp = at + (vec2(noise3(vec3(at * 0.8, 3.0)), noise3(vec3(at * 0.8, 9.0))) - 0.5) * 1.1; float ice = max(feathers(warp * 0.55, 1.0), max(feathers(warp * 0.95 + 0.4, 5.0) * 0.8, feathers(warp * 1.9 + 0.2, 8.0) * 0.55));
        vec3 tone = vec3(0.46, 0.58, 0.88) + curtainTone(rough) * aurora * 0.25 + vec3(0.5, 0.25, 0.08) * 0.25; gl_FragColor = vec4(tone, clamp(much * (0.13 + ice * 0.62 + 0.12 * noise3(vec3(at * 9.0, 2.0))), 0.0, 0.8));
        ${shown}
      }` }));
  frost.position.set(...at); frost.userData.moves = frost.userData.unlit = true; frost.userData.mirrored = 0; frost.raycast = () => undefined; frost.renderOrder = 1; parent.add(frost);
}
