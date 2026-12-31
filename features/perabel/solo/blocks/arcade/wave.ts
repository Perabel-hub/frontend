import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { COLUMNS } from "@/features/perabel/solo/blocks/block-engine";

/** How long a wave takes to run over a row, in milliseconds. */
export const WAVE_MS = 460;
const AROUND = 1.6, HIGH = 3.4;

/** Water that runs along full rows from the left and takes the blocks with it. */
export function createWaves(face: THREE.Object3D) {
  const shape = new THREE.PlaneGeometry(COLUMNS + AROUND, HIGH), rows = Array.from({ length: 4 }, (_, seed) => {
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms: { front: { value: 0 }, seed: { value: seed * 7.3 } }, transparent: true, depthWrite: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 at; uniform float front, seed; ${noise}
        void main() {
          float x = at.x * ${(COLUMNS + AROUND).toFixed(1)}, y = (at.y - 0.5) * ${HIGH.toFixed(1)}, crest = front * ${(COLUMNS + AROUND + 7).toFixed(1)};
          // How far this point lies behind the crest, which curls over at the top
          float behind = crest - x - y * 0.7 + (noise3(vec3(y * 2.2, seed, front * 9.0)) - 0.5) * 1.1;
          float flow = fbm3(vec3(x * 0.8 - front * 13.0, y * 1.9, seed + front * 3.0));
          float swell = 0.72 + 0.85 * exp(-behind * behind * 0.35) + (noise3(vec3(x * 1.2 - front * 9.0, seed, front * 5.0)) - 0.5) * 0.36;
          float inside = smoothstep(swell, swell - 0.16, abs(y)) * smoothstep(-0.15, 0.12, behind) * (1.0 - smoothstep(2.6, 6.4, behind + flow * 2.0));
          float foam = max(exp(-max(behind, 0.0) * 1.6), smoothstep(0.5, 0.66, flow)) ;
          foam = max(foam, smoothstep(swell - 0.34, swell - 0.12, abs(y)) * 0.8);
          vec3 color = mix(vec3(0.02, 0.42, 0.72), vec3(0.16, 0.82, 0.92), smoothstep(-0.6, 0.7, y + flow - 0.5));
          gl_FragColor = vec4(mix(color, vec3(1.0), foam * 0.88), inside * mix(0.8, 0.97, foam));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.visible = false;
    mesh.renderOrder = 3;
    face.add(mesh);
    return mesh;
  });
  return {
    start(at: number, x: number, y: number, z: number) { rows[at].position.set(x, y, z); rows[at].visible = true; },
    /** `front` runs from 0 to 1. The water drains a little after it has reached the wall. */
    move(front: number) { for (const row of rows) { row.material.uniforms.front.value = front; if (front >= 1) row.visible = false; } },
    /** The column that the crest has reached. */
    reached: (front: number) => front * (COLUMNS + AROUND + 7) - AROUND / 2,
  };
}
