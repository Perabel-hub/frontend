import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

/** The sky and what lies under it. Colours are linear light; the sun is far brighter than the rest. */
export type Sky = {
  high: number; low: number; hill: number; ground: number;
  sun: { color: number; strength: number; at: [x: number, y: number, z: number]; size: number };
  /** How much of the sky is covered, from 0 to 1. */
  clouds: number;
  stars?: boolean;
  strength: number;
};
export const skies = {
  noon: { high: 0x4f8fd0, low: 0xd8ecf5, hill: 0x6f9a55, ground: 0x9db877, sun: { color: 0xfff0cf, strength: 60, at: [-0.5, 0.75, -0.35], size: 0.03 }, clouds: 0.5, strength: 1.5 },
  morning: { high: 0x5c9bd6, low: 0xffe9cf, hill: 0x7f9f7a, ground: 0xa9bd84, sun: { color: 0xffe2b0, strength: 55, at: [-0.55, 0.42, -0.72], size: 0.035 }, clouds: 0.55, strength: 1.25 },
  dusk: { high: 0x1b2550, low: 0xe0764a, hill: 0x1c1a2a, ground: 0x18141c, sun: { color: 0xff9a5a, strength: 10, at: [0.9, 0.04, -0.4], size: 0.04 }, clouds: 0.45, stars: true, strength: 0.75 },
  night: { high: 0x070f26, low: 0x2d4a72, hill: 0x0a1620, ground: 0x0c1614, sun: { color: 0xfff4d6, strength: 9, at: [-0.9, 0.34, -0.15], size: 0.055 }, clouds: 0.35, stars: true, strength: 0.9 },
} satisfies Record<string, Sky>;
export type SkyName = keyof typeof skies;

/** Paints a sky all around as an HDR picture, for the background, the windows and everything that mirrors them. */
export function paintSky(renderer: THREE.WebGLRenderer, name: SkyName | Sky) {
  const { high, low, hill, ground, sun, clouds, strength, ...more }: Sky = typeof name === "string" ? skies[name] : name;
  const target = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  target.texture.mapping = THREE.EquirectangularReflectionMapping;
  const tone = (color: number) => ({ value: new THREE.Color(color) });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: {
      high: tone(high), low: tone(low), hill: tone(hill), ground: tone(ground), sunColor: tone(sun.color), sunAt: { value: new THREE.Vector3(...sun.at).normalize() },
      sun: { value: new THREE.Vector2(sun.strength, sun.size) }, cover: { value: clouds }, stars: { value: Number(!!more.stars) }, strength: { value: strength },
    },
    vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: `varying vec2 at; uniform vec3 high, low, hill, ground, sunColor, sunAt; uniform vec2 sun; uniform float cover, stars, strength; ${noise}
      void main() {
        float turn = (at.x - 0.5) * 6.2831853, rise = (at.y - 0.5) * 3.1415927;
        vec3 way = vec3(cos(rise) * cos(turn), sin(rise), cos(rise) * sin(turn));
        float up = max(way.y, 0.0), near = dot(way, sunAt);
        vec3 color = mix(low, high, 1.0 - exp(-up * 4.5));
        color += sunColor * (pow(max(near, 0.0), 6.0) * 0.18 + pow(max(near, 0.0), 90.0) * 0.6) * min(1.0, sun.x * 0.05);
        if (stars > 0.5) {
          vec3 cell = floor(way * 130.0);
          color += vec3(0.9, 0.95, 1.0) * step(0.9965, hash13(cell)) * smoothstep(0.6, 0.1, length(fract(way * 130.0) - 0.5)) * smoothstep(0.05, 0.35, up) * 1.6;
        }
        color += sunColor * sun.x * smoothstep(cos(sun.y * 1.15), cos(sun.y), near);
        // Clouds lie on a flat layer, so they grow smaller towards the horizon.
        vec2 over = way.xz / (up + 0.16);
        float body = fbm3(vec3(over * 0.9, 1.7)), light = fbm3(vec3(over * 0.9 + sunAt.xz * 0.25, 1.7));
        float cloud = smoothstep(1.0 - cover, 1.32 - cover, body + 0.12) * smoothstep(0.0, 0.16, up);
        vec3 lit = mix(low, sunColor, 0.45) * (0.75 + 1.6 * clamp(body - light, -0.25, 0.4)) * mix(1.15, 0.45, stars);
        color = mix(color, lit, cloud * 0.85);
        // Hills and trees stand in front of it.
        float far = 0.05 + 0.09 * fbm3(way * 3.0 + 4.0), trees = 0.015 + 0.07 * fbm3(way * 11.0) ;
        color = mix(color, mix(hill, low, 0.45), smoothstep(far + 0.004, far - 0.004, way.y));
        color = mix(color, hill * (0.55 + 0.9 * fbm3(way * 40.0)), smoothstep(trees + 0.003, trees - 0.003, way.y));
        color = mix(color, ground * (0.7 + 0.6 * fbm3(vec3(way.xz / max(-way.y, 0.02) * 2.0, 3.0))), smoothstep(-0.04, -0.1, way.y));
        gl_FragColor = vec4(color * strength, 1.0);
      }`,
  }));
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  (quad.material as THREE.Material).dispose();
  quad.dispose();
  return target;
}

/** A window pane that shows the sky in the direction in which one looks through it. */
export function pane(sky: THREE.Texture, strength: number) {
  return new THREE.ShaderMaterial({
    uniforms: { sky: { value: sky }, strength: { value: strength } }, toneMapped: false,
    vertexShader: "varying vec3 there; void main() { vec4 p = modelMatrix * vec4(position, 1.0); there = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `uniform sampler2D sky; uniform float strength; varying vec3 there;
      void main() {
        // Windows are far below the player's eyes; what is outside is seen from the height of the table.
        vec3 way = normalize(vec3(there.x, there.y + 4.0, there.z) - cameraPosition * vec3(0.4, 0.12, 0.4));
        gl_FragColor = vec4(min(textureLod(sky, vec2(atan(way.z, way.x) * 0.15915494 + 0.5, asin(clamp(way.y, -1.0, 1.0)) * 0.31830989 + 0.5), 0.0).rgb, vec3(8.0)) * strength, 1.0);
      }`,
  });
}
