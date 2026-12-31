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

/** A part of the sky around the way to the back, in radians: how wide it is, and from how deep to how high it goes. */
type Part = { width: number; height: number; across: number; from: number; to: number };
/** Paints a sky as an HDR picture: all around, for the background, the windows and everything that mirrors them, or only a part of it with finer hills. */
function paint(renderer: THREE.WebGLRenderer, name: SkyName | Sky, part?: Part) {
  const { high, low, hill, ground, sun, clouds, strength, ...more }: Sky = typeof name === "string" ? skies[name] : name;
  const target = new THREE.WebGLRenderTarget(part?.width ?? 2048, part?.height ?? 1024, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: part ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping });
  if (!part) target.texture.mapping = THREE.EquirectangularReflectionMapping;
  const tone = (color: number) => ({ value: new THREE.Color(color) });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: {
      high: tone(high), low: tone(low), hill: tone(hill), ground: tone(ground), sunColor: tone(sun.color), sunAt: { value: new THREE.Vector3(...sun.at).normalize() },
      sun: { value: new THREE.Vector2(sun.strength, sun.size) }, cover: { value: clouds }, stars: { value: Number(!!more.stars) }, strength: { value: strength },
      part: { value: part ? new THREE.Vector3(part.across, part.from, part.to - part.from) : new THREE.Vector3() },
    },
    defines: part ? { PART: "" } : {}, vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: `varying vec2 at; uniform vec3 high, low, hill, ground, sunColor, sunAt; uniform vec2 sun; uniform float cover, stars, strength; uniform vec3 part; ${noise}
      // The line of a range of mountains: sharp ridges, and trees along them.
      float ridge(float turn, float many, float own) {
        float sum = 0.0, size = 0.55; vec3 p = vec3(turn * many, own, own * 1.7);
        for (int i = 0; i < 7; i++) { sum += (1.0 - abs(noise3(p) * 2.0 - 1.0)) * size; p = p * 2.07 + 5.3; size *= 0.47; }
        return sum;
      }
      void main() {
        #ifdef PART
        float turn = (at.x - 0.5) * part.x - 1.5707963, rise = part.y + at.y * part.z;
        #else
        float turn = (at.x - 0.5) * 6.2831853, rise = (at.y - 0.5) * 3.1415927;
        #endif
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
        #ifdef PART
        // Ranges behind each other, each paler than the one before it, with light on the slopes that face the sun.
        for (int i = 0; i < 4; i++) {
          float near_ = float(i) / 3.0, many = mix(5.0, 9.0, near_), own = 3.0 + float(i) * 9.0, high_ = mix(0.13, 0.035, near_) * ridge(turn, many, own) + mix(0.02, -0.01, near_);
          float slope = ridge(turn + 0.004 + way.y * 0.12, many, own + way.y * 6.0) - ridge(turn - 0.004 + way.y * 0.12, many, own + way.y * 6.0);
          float woods = 0.75 + 0.5 * fbm3(vec3(turn * 90.0, rise * 160.0, own));
          vec3 side = hill * woods * clamp(0.85 - slope * sign(sunAt.x - way.x) * 2.2, 0.35, 1.6) + sunColor * 0.05;
          color = mix(color, mix(mix(low, high, 0.25), side, mix(0.38, 0.92, near_)), smoothstep(0.0009, -0.0009, rise - high_));
        }
        #else
        // Hills and trees stand in front of it.
        float far = 0.05 + 0.09 * fbm3(way * 3.0 + 4.0), trees = 0.015 + 0.07 * fbm3(way * 11.0) ;
        color = mix(color, mix(hill, low, 0.45), smoothstep(far + 0.004, far - 0.004, way.y));
        color = mix(color, hill * (0.55 + 0.9 * fbm3(way * 40.0)), smoothstep(trees + 0.003, trees - 0.003, way.y));
        #endif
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

export const paintSky = (renderer: THREE.WebGLRenderer, name: SkyName | Sky) => paint(renderer, name);

export type View = { texture: THREE.Texture; /** How wide it is, from where it goes up, and how high it is, in radians. */ part: THREE.Vector3; dispose: () => void };
/** What is seen of a sky towards -z, painted so finely that it stays sharp on a large screen. */
export function paintView(renderer: THREE.WebGLRenderer, name: SkyName | Sky, width: number): View {
  const across = 1.9, from = -.22, to = .85, target = paint(renderer, name, { width, height: Math.round(width * (to - from) / across), across, from, to });
  return { texture: target.texture, part: new THREE.Vector3(across, from, to - from), dispose: () => target.dispose() };
}
/** Such a view behind a place. It stands before the background. */
export function createVista({ texture, part: { x: across, y: from, z: high } }: View, radius: number) {
  const to = from + high;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24, Math.PI * 1.5 - across / 2, across, Math.PI / 2 - to, to - from).scale(-1, 1, 1), new THREE.ShaderMaterial({
    uniforms: { sky: { value: texture }, part: { value: new THREE.Vector3(across, from, high) } }, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D sky; uniform vec3 part; varying vec3 way;
      void main() {
        vec3 w = normalize(way);
        gl_FragColor = vec4(textureLod(sky, vec2(atan(w.x, -w.z) / part.x + 0.5, (asin(w.y) - part.y) / part.z), 0.0).rgb, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  mesh.userData.moves = mesh.userData.unlit = true;
  return mesh;
}

/** A window pane that shows the sky in the direction in which one looks through it, and more sharply where there is a `view`. */
export function pane(sky: THREE.Texture, strength: number, view?: View) {
  return new THREE.ShaderMaterial({
    uniforms: { sky: { value: sky }, strength: { value: strength }, view: { value: view?.texture ?? null }, part: { value: view?.part ?? null } }, defines: view ? { VIEW: "" } : {}, toneMapped: false,
    vertexShader: "varying vec3 there; void main() { vec4 p = modelMatrix * vec4(position, 1.0); there = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `uniform sampler2D sky; uniform float strength; varying vec3 there;
      #ifdef VIEW
      uniform sampler2D view; uniform vec3 part;
      #endif
      void main() {
        // Windows are far below the player's eyes; what is outside is seen from the height of the table.
        vec3 way = normalize(vec3(there.x, there.y + 4.0, there.z) - cameraPosition * vec3(0.4, 0.12, 0.4));
        vec3 seen;
        #ifdef VIEW
        vec2 on = vec2(atan(way.x, -way.z) / part.x + 0.5, (asin(clamp(way.y, -1.0, 1.0)) - part.y) / part.z);
        if (on == clamp(on, 0.0, 1.0)) seen = textureLod(view, on, 0.0).rgb; else
        #endif
        seen = textureLod(sky, vec2(atan(way.z, way.x) * 0.15915494 + 0.5, asin(clamp(way.y, -1.0, 1.0)) * 0.31830989 + 0.5), 0.0).rgb;
        gl_FragColor = vec4(min(seen, vec3(8.0)) * strength, 1.0);
      }`,
  });
}
