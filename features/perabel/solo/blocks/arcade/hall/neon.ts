import * as THREE from "three";
import { waveCode } from "@/features/perabel/solo/blocks/arcade/life/waves";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";

/** So many other machines stand in the hall: seven along the back, then five on each side. */
export const SEATS = 17;
export const SIDE = 118, BACK = -150;
/** Where a machine stands on the floor, and how it is turned. */
export const seatAt = (seat: number): { x: number; z: number; turn: number } => seat < 7 ? { x: (seat - 3) * 28, z: BACK + 16, turn: 0 } : { x: seat < 12 ? 16 - SIDE : SIDE - 16, z: -104 + (seat - 7) % 5 * 32, turn: seat < 12 ? Math.PI / 2 : -Math.PI / 2 };

const head = /* glsl */ `${waveCode}
uniform float lit[${SEATS}], feast[${SEATS}], dim; uniform vec3 chase;
int seatOf(vec3 p) { return abs(p.x) > 86.0 && p.z > -117.0 ? (p.x < 0.0 ? 7 : 12) + clamp(int(floor((p.z + 104.0) / 32.0 + 0.5)), 0, 4) : clamp(int(floor(p.x / 28.0 + 0.5)) + 3, 0, 6); }
/** All tubes together: fronts of light run through them, and sometimes a pattern wanders along. It never goes on and off at once. */
float tubes(vec3 p) {
  float way = chase.z > 0.5 ? abs(p.x) * 0.5 + p.y * 1.2 - p.z * 0.2 : p.x * 0.45 - p.z * 0.45 + p.y * 0.5, run = pow(0.5 + 0.5 * sin(way * 0.13 - chase.y), 3.0);
  return dim * mix(1.0, 0.45 + 1.9 * run, chase.x) * (1.0 + 1.5 * min(1.6, waveSum(p)));
}`;

/** Every light of the hall hears the same few numbers: how awake each machine is, the fronts that run through the room, and how dim it is. */
export function createNeon(life: Life, feastSheet: THREE.Texture) {
  const lit = new Float32Array(SEATS).fill(1), feast = new Float32Array(SEATS);
  const uniforms = { ...life.waves.uniforms, lit: { value: lit }, feast: { value: feast }, dim: { value: 1 }, chase: { value: new THREE.Vector3() }, feastSheet: { value: feastSheet } };
  const glow = (strength: number) => `gl_FragColor.a += ${Math.max(0, Math.min(1, strength - .5)).toFixed(2)};`;
  return {
    lit, feast, uniforms,
    /** A tube on a wall or under the ceiling */
    tube: (color: number, strength: number) => patched(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) }), `tube ${strength}`, { uniforms, head, air: `gl_FragColor.rgb *= tubes(vPlace); ${glow(strength)}` }),
    /** Something lit on a machine, which wakes up with it */
    own: <M extends THREE.MeshBasicMaterial>(material: M, strength: number) => patched(material, `own ${strength}`, { uniforms, head, air: `gl_FragColor.rgb *= tubes(vPlace) * lit[seatOf(vPlace)]; ${glow(strength)}` }),
    /** A picture tube behind curved glass: lines, darker corners and the light of the room on it. A feast takes the picture over dot by dot. */
    screen: (material: THREE.MeshBasicMaterial) => patched(material, "crt", {
      uniforms, head: `${head} uniform sampler2D feastSheet; float dots(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
      color: `{ int seat = seatOf(vPlace); vec2 at = fract(vMapUv * 2.0), off = at - 0.5; float party = feast[seat];
        if (party > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(feastSheet, vMapUv).rgb * 1.25, step(dots(floor(at * 22.0)), party * 1.02 - 0.01));
        float fine = fwidth(at.y) * 120.0, line = mix(0.84 + 0.16 * sin(at.y * 120.0 * 6.2832), 0.92, smoothstep(0.35, 0.9, fine));
        diffuseColor.rgb *= line * (1.06 - 1.5 * dot(off, off)) * (0.45 + 0.62 * lit[seat]) * mix(0.72, 1.0, dim);
        // A long lamp of the ceiling lies on the glass.
        float band = smoothstep(0.1, 0.0, abs(at.y - 0.86 + off.x * off.x * 0.5)) * smoothstep(0.5, 0.2, abs(off.x)), sheen = smoothstep(0.62, 0.0, length(off - vec2(-0.34, 0.36)));
        diffuseColor.rgb += vec3(0.16, 0.13, 0.3) * band + vec3(0.05, 0.06, 0.1) * sheen; }`,
    }),
    /** The floor throws back the light of the fronts, most where its pattern is bright. */
    floor: <M extends THREE.Material>(material: M) => patched(material, "neon floor", { uniforms, head, light: "{ vec3 ran = waveLight(vPlace); totalEmissiveRadiance += ran * (0.03 + 0.55 * dot(diffuseColor.rgb, vec3(0.4))); }" }),
  };
}
export type Neon = ReturnType<typeof createNeon>;
