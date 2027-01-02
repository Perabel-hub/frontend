import * as THREE from "three";
import { shown, winterLight, type Winter } from "@/features/perabel/solo/blocks/arcade/winter/night";

/** Snow in the air. Near flakes are large, soft and quick, far ones small and slow; the wind carries them all, in gusts that differ from place to place. None comes nearer than the window. */
export function createFall(parent: THREE.Object3D, winter: Winter, detailed: boolean, back: number) {
  const many = detailed ? 2600 : 700, seeds = new Float32Array(many * 3); for (let i = 0; i < seeds.length; i++) seeds[i] = (Math.sin(i * 12.9898 + 4.1) * 43758.5453 % 1 + 1) % 1;
  const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
  const flakes = new THREE.Points(made, new THREE.ShaderMaterial({ uniforms: { ...winter, tall: { value: 900 } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `uniform float time, carried, gust, tall; varying float strong, soft, own;
      void main() {
        vec3 s = position; own = fract(s.x * 91.7 + s.y * 13.3); float deep = s.z * s.z, away = 3.5 + deep * 100.0, wide = 62.0 + away * 1.5, size = (0.10 + 0.16 * own * own) * (1.0 + deep * 0.9);
        float drop = time * (0.050 + 0.045 * own) * (62.0 / (50.0 + away * 0.5)) * 0.9, x = s.x + (carried * (0.7 + 0.6 * own) + time * 0.25) / wide;
        vec3 at = vec3((fract(x) - 0.5) * wide - 7.0, fract(s.y - drop) * 62.0 - 20.0, ${(back - 1).toFixed(1)} - away);
        // Each tumbles on a way of its own, and a gust lifts some of them.
        at.x += sin(time * (0.7 + own) + s.y * 40.0) * (0.7 + 0.5 * own); at.z -= abs(sin(time * 0.6 + s.x * 30.0)) * 0.8; at.y += gust * abs(sin(at.x * 0.13 + time * 1.6)) * 3.5 * own;
        vec4 p = viewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * p; float dots = projectionMatrix[1][1] * tall * size / -p.z; gl_PointSize = clamp(dots, 1.4, 20.0); soft = smoothstep(10.0, 2.0, away); strong = min(1.0, dots / 1.4) * mix(0.55, 0.9, smoothstep(50.0, 5.0, away));
      }`,
    fragmentShader: /* glsl */ `varying float strong, soft, own; ${winterLight}
      void main() { vec2 p = gl_PointCoord - 0.5; float d = length(p) * 2.0, a = atan(p.y, p.x + 1e-4) + own * 6.0, star = 0.82 + 0.18 * cos(a * 6.0); gl_FragColor = vec4(vec3(0.66, 0.76, 1.0) + curtainTone(own) * aurora * 0.22, smoothstep(star, mix(0.35, 0.1, soft), d) * strong);
        ${shown}
      }` }));
  flakes.userData.moves = flakes.userData.unlit = true; flakes.userData.mirrored = 0; flakes.frustumCulled = false; flakes.raycast = () => undefined; flakes.renderOrder = -1; parent.add(flakes);
  return flakes;
}
