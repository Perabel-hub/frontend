import * as THREE from "three";
import type { Place3 } from "@/features/perabel/games/table/stage/shapes";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

/** Steam over something hot. Three strands leave it thin and sharp, curl, widen and run into one another, and where the sun falls through them they shine. */
export function createSteam(parent: THREE.Object3D, outdoors: Outdoors, detailed: boolean) {
  const stir = { value: 0 }, lean = { value: 0 };
  return {
    stir, /** To which side a turn has bent it, and how far */ lean,
    /** `jet` is how strongly it is blown out, for a wand; 0 is what rises by itself. */
    add([x, y, z]: Place3, w: number, h: number, seed: number, strong: number, jet?: { value: number }) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.ShaderMaterial({
        uniforms: { ...outdoors.uniforms, stir, lean, jet: jet ?? { value: -1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: /* glsl */ `varying vec2 at; varying vec3 here; void main() { at = vec2((uv.x - 0.5) * 2.0, uv.y); vec3 foot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 to = normalize(cameraPosition.xz - foot.xz); here = foot + vec3(to.y, 0.0, -to.x) * position.x * ${w.toFixed(2)} + vec3(0.0, position.y * ${h.toFixed(2)}, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0); }`,
        fragmentShader: /* glsl */ `varying vec2 at; varying vec3 here; uniform float stir, lean, jet; ${outdoors.head}
          void main() {
            float y = at.y, t = time * (jet < 0.0 ? 0.42 : 1.5), all = 0.0;
            for (int i = 0; i < ${detailed ? 4 : 2}; i++) { float k = float(i), own = k * 7.3 + ${seed.toFixed(1)};
              // The line of a strand bends more the higher it is; what bends it rises with it.
              float way = (k - 1.5) * 0.13 * (0.5 + y) + (noise3(vec3(y * 2.4 - t, own, t * 0.3)) - 0.5) * (0.15 + 1.5 * y) * (1.0 + 1.2 * stir) + (noise3(vec3(y * 6.5 - t * 1.7, own + 3.0, t * 0.5)) - 0.5) * 0.5 * y + sin(time * 2.6 + y * 5.0 + k) * stir * 0.3 * y + lean * y * (1.5 - y) * 0.75;
              float wide = mix(0.045, 0.42, y * y * 0.8 + 0.2 * y), d = (at.x * 0.9 - way) / wide, curl = noise3(vec3(d * 1.3 + own, y * 5.0 - t * 2.2, t * 0.6 + k));
              float veil = exp(-d * d * 1.7), edge = exp(-pow(abs(d + (curl - 0.5) * 2.0) - 0.8, 2.0) * mix(46.0, 7.0, y)); all += (veil * 0.34 + edge * 0.6) * smoothstep(0.18, 0.72, curl) * mix(1.0, 0.42, y); }
            float ends = smoothstep(0.0, 0.05, y) * pow(1.0 - y, 1.3) * smoothstep(1.0, 0.72, abs(at.x)), much = all * ends * ${strong.toFixed(2)} * (jet < 0.0 ? 1.0 : jet) * (1.0 + 0.5 * stir);
            float lit = sunAt(here, ${detailed ? 4 : 1}); vec3 tone = mix(vec3(0.62, 0.63, 0.66), vec3(1.9, 1.68, 1.35) * (1.0 + 0.4 * flare), lit) * mix(vec3(1.0), vec3(0.62, 0.50, 0.40), night);
            gl_FragColor = vec4(tone, clamp(much * mix(0.34, 0.62, lit), 0.0, 0.85));
            #include <tonemapping_fragment>
          }` }));
      mesh.position.set(x, y, z); mesh.userData.unlit = true; mesh.userData.moves = true; mesh.userData.mirrored = 0; mesh.renderOrder = 3; mesh.frustumCulled = false; (mesh.material as THREE.Material).userData.own = true; mesh.raycast = () => undefined; parent.add(mesh);
      return mesh;
    },
  };
}
