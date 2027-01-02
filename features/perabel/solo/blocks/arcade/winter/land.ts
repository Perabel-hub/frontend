import * as THREE from "three";
import { shown, winterLight, type Winter } from "@/features/perabel/solo/blocks/arcade/winter/night";

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function bumps(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (hash(ix, iz) * (1 - u) + hash(ix + 1, iz) * u) * (1 - v) + (hash(ix, iz + 1) * (1 - u) + hash(ix + 1, iz + 1) * u) * v;
}
/** Sharp crests, each finer than the one before */
const crests = (x: number, z: number) => { let sum = 0, part = .5, tall = 1; for (let i = 0; i < 6; i++) { const one = (1 - Math.abs(bumps(x, z) * 2 - 1)) ** 1.6 * tall; sum += one * part; tall = Math.min(1, one * 1.5); [x, z, part] = [x * 1.7 + z * .9 + 5.2, z * 1.7 - x * .9 + 1.3, part * .5]; } return sum; };
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** The mountains: where each stands, how wide it is and how high */
const peaks = [[-172, -350, 130, 104], [-30, -345, 92, 74], [58, -370, 130, 98], [176, -350, 130, 92], [-310, -340, 150, 104], [300, -350, 150, 104], [-98, -400, 90, 58]] as const;
export const SNOW = -19.8;

/** How high the snow lies outside. Before the window it is level; further away it rises to the foot of the mountains. */
export function groundAt(x: number, z: number) {
  const away = -z - 40, soft = (bumps(x * .035, z * .035) - .5) * 7 + (bumps(x * .11 + 9, z * .11) - .5) * 1.8;
  let high = soft * smooth((away - 8) / 40) + smooth((away - 90) / 190) * 6 + smooth((away - 8) / 62) * 12;
  const ridge = smooth((away - 165) / 90);
  if (ridge > 0) {
    let mountain = 0; for (const [px, pz, wide, tall] of peaks) { const far = Math.hypot(x - px, (z - pz) * 1.15) / wide; if (far < 1) mountain = Math.max(mountain, tall * (1 - far) ** 1.12); }
    high += ridge * (mountain * (.66 + .5 * crests(x * .017, z * .017)) + crests(x * .03 + 4, z * .03) * 9);
  }
  return SNOW + high;
}
/** Snow over the land up to the mountains, in one piece. */
export function createLand(parent: THREE.Object3D, winter: Winter, detailed: boolean) {
  const across = detailed ? 260 : 120, deep = detailed ? 170 : 80, at = new Float32Array((across + 1) * (deep + 1) * 3), faces: number[] = [];
  for (let j = 0, k = 0; j <= deep; j++) for (let i = 0; i <= across; i++, k += 3) {
    const t = j / deep, z = -41 - 400 * t ** 1.35, s = i / across * 2 - 1, x = s * (80 + 400 * t);
    at[k] = x; at[k + 1] = groundAt(x, z); at[k + 2] = z;
    if (i < across && j < deep) { const a = j * (across + 1) + i, b = a + across + 1; faces.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.BufferAttribute(at, 3)); made.setIndex(faces); made.computeVertexNormals();
  const land = new THREE.Mesh(made, new THREE.ShaderMaterial({ uniforms: winter,
    vertexShader: "varying vec3 here, out_; void main() { here = (modelMatrix * vec4(position, 1.0)).xyz; out_ = normal; gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0); }",
    fragmentShader: /* glsl */ `varying vec3 here, out_; ${winterLight}
      void main() {
        vec3 n = normalize(out_); float away = -here.z - 40.0, high = smoothstep(150.0, 230.0, away);
        // Ripples that the wind has drawn, and grains that catch the moon
        float ripple = noise3(vec3(here.x * 0.35 + noise3(here * 0.12) * 3.0, here.z * 1.3, 3.0)), fine = noise3(here * 2.6); n = normalize(n + vec3((fine - 0.5) * 0.16, 0.0, (ripple - 0.5) * 0.34) * (1.0 - high));
        vec3 tone = vec3(0.86, 0.91, 1.0) * (0.9 + 0.16 * ripple);
        // Rock where the slopes are too steep for snow, with seams of it, and woods at the foot
        float rough = fbm3(here * vec3(0.10, 0.16, 0.10)), steep = smoothstep(0.80, 0.58, n.y + (rough - 0.5) * 0.55) * high; tone = mix(tone, mix(vec3(0.13, 0.14, 0.19), vec3(0.27, 0.27, 0.33), rough) * (0.6 + 0.8 * noise3(here * vec3(0.5, 1.6, 0.5))), steep * 0.93);
        float wood = smoothstep(0.42, 0.62, noise3(vec3(here.xz * 0.045, 5.0))) * smoothstep(95.0, 150.0, away) * smoothstep(26.0, 2.0, here.y) * step(0.42, noise3(vec3(here.x * 0.9, here.y * 0.5, here.z * 0.35))); tone = mix(tone, vec3(0.055, 0.085, 0.10), wood * 0.85);
        vec3 color = litOutside(tone, n, here); float spark = hash13(floor(here * 5.0)); color += vec3(0.7, 0.85, 1.0) * step(0.9975, spark) * (0.5 + 0.5 * sin(time * 2.0 + spark * 9000.0 + cameraPosition.x * 2.0)) * smoothstep(60.0, 10.0, away) * 0.7;
        gl_FragColor = vec4(throughAir(color, here), 1.0);
        ${shown}
      }` }));
  land.userData.moves = true; land.userData.mirrored = 0; land.frustumCulled = false; parent.add(land);
  return land;
}
