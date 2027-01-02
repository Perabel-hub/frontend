import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { paintCube } from "@/features/perabel/solo/blocks/arcade/cube";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

export type SkyLook = {
  /** Colours of the sky at the horizon below the sun, away from it, half way up and above, as light. */
  near: string; away: string; middle: string; high: string;
  /** Clouds: how much of the sky they take, the light on them, in their shade, and along their edges before the sun. */
  cover: number; lit: string; dark: string; edge: string;
  sun: { size: number; strength: number; /** Where it is seen, if that is lower than the light that it gives */ way?: readonly [number, number, number] };
};
/** A sky with clouds that have a body: light is followed through them once, when the place is made, and after that they only drift. */
export function createSky(parent: THREE.Object3D, renderer: THREE.WebGLRenderer, outdoors: Outdoors, detailed: boolean, radius: number, look: SkyLook) {
  const sunWay = outdoors.uniforms.sunWay, steps = detailed ? 20 : 8;
  const clouds = paintCube(renderer, detailed ? 1024 : 384, /* glsl */ `uniform vec3 sunWay; ${noise}
    /** How thick a cloud is at a place in the layer, whose height is y from 0 to 1. Its foot is level, and its head is round. */
    float bodyAt(vec3 p, float high) { float broad = fbm3(vec3(p.x * 0.55, high * 0.25, p.z * 0.55) + 3.0), fine = fbm3(vec3(p.x * 2.1, high * 1.7, p.z * 2.1) + 11.0); float shape = smoothstep(0.0, 0.14, high) * smoothstep(1.0, 0.3, high); return smoothstep(0.0, 0.26, broad * 0.78 + fine * 0.34 - ${(1 - look.cover).toFixed(2)} * 0.86 - (1.0 - shape) * 0.34); }`, /* glsl */ `
    if (w.y > 0.012) {
      float clear = 1.0, towards = max(dot(w, sunWay), 0.0), pace = 1.0 / ${steps}.0;
      for (int i = 0; i < ${steps}; i++) {
        float high = (float(i) + 0.5) * pace; vec3 p = w * ((1.0 + high * 0.34) / (w.y + 0.13)) * 1.5; float thick = bodyAt(p, high); if (thick < 0.01) continue;
        // Light that comes from the side of the sun, held back by what lies between
        vec3 way = vec3(sunWay.x, 0.0, sunWay.z) * 0.34; float shade = bodyAt(p + way, min(0.98, high + 0.1)) + bodyAt(p + way * 2.4, min(0.98, high + 0.22)) * 0.8, lit = exp(-shade * 1.25), part = thick * pace * 5.0;
        vec3 tone = mix(${look.dark}, ${look.lit}, lit * (0.35 + 0.65 * high) + 0.1) + ${look.edge} * pow(towards, 5.0) * lit * (1.0 - thick * 0.6) * 1.3;
        color += tone * clear * min(1.0, part); clear *= 1.0 - min(1.0, part); if (clear < 0.02) break;
      }
      float away = smoothstep(0.012, 0.11, w.y); color *= away; cover = (1.0 - clear) * away;
    } else cover = 0.0;`, { sunWay }, detailed ? 6 : 2);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 24), new THREE.ShaderMaterial({
    uniforms: { ...outdoors.uniforms, discWay: { value: look.sun.way ? new THREE.Vector3(...look.sun.way).normalize() : sunWay.value }, clouds: { value: clouds.texture } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `varying vec3 way; uniform vec3 sunWay, discWay; uniform samplerCube clouds; uniform float time, flare, night; ${noise}
      vec4 drifting(vec3 w, float turn) { float c = cos(turn), s = sin(turn); return textureCube(clouds, vec3(w.x * c - w.z * s, w.y, w.x * s + w.z * c)); }
      void main() {
        vec3 w = normalize(way); float up = max(w.y, 0.0), towards = dot(w, discWay), side = 0.5 + 0.5 * dot(normalize(w.xz + 1e-4), normalize(sunWay.xz));
        vec3 low = mix(${look.away}, ${look.near}, side * side), color = mix(low, ${look.middle}, smoothstep(0.02, 0.3, up * (1.25 - 0.5 * side))); color = mix(color, ${look.high}, smoothstep(0.1, 0.62, up));
        // Light that the air scatters forward around the sun, and its disc
        float glowing = max(towards, 0.0); color += ${look.near} * (pow(glowing, 7.0) * 0.3 + pow(glowing, 60.0) * 0.7) * (1.0 + flare * 0.7);
        float disc = smoothstep(cos(${(look.sun.size * 1.08).toFixed(4)}), cos(${look.sun.size.toFixed(4)}), towards);
        // Two copies of the clouds drift and take turns, so that their light always stays on the side of the sun.
        float t = time / 210.0, a = fract(t), b = fract(t + 0.5), mixed = abs(a * 2.0 - 1.0); vec4 cloud = mix(drifting(w, (a - 0.5) * 0.12), drifting(w, (b - 0.5) * 0.12 + 0.7), smoothstep(0.3, 0.7, mixed));
        color += ${look.near} * disc * ${look.sun.strength.toFixed(1)} * (1.0 - cloud.a * 0.85); color = color * (1.0 - cloud.a) + cloud.rgb;
        if (night > 0.0) {
          // The last light lies over the roofs, and the first stars stand above it.
          vec3 evening = mix(vec3(0.34, 0.17, 0.16), vec3(0.045, 0.075, 0.21), smoothstep(0.0, 0.26, up)); evening = mix(evening, vec3(0.012, 0.022, 0.075), smoothstep(0.2, 0.8, up)) * (1.0 - cloud.a * 0.5) + cloud.rgb * vec3(0.10, 0.07, 0.10);
          vec3 cell = floor(w * 90.0), to = fract(w * 90.0) - 0.5; float own = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453); evening += vec3(0.85, 0.9, 1.0) * step(0.985, own) * smoothstep(0.32, 0.0, length(to)) * smoothstep(0.1, 0.35, up) * (1.0 - cloud.a) * (0.5 + 0.5 * sin(time * 2.0 + own * 900.0)); color = mix(color, evening, night);
        }
        color += (grainAt(gl_FragCoord.xy) - 0.5) * 0.006;
        gl_FragColor = vec4(color, 1.0 + disc * (1.0 - cloud.a) * 0.8 * (1.0 - night));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = -6; dome.frustumCulled = false; dome.userData.moves = true; parent.add(dome);
  return { dome, dispose() { clouds.dispose(); } };
}
