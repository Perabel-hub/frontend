import * as THREE from "three";
import { airFragment, airVertex, type Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";

export type Puff = { at: THREE.Vector3; size: number; turn?: number; /** Which of the eight pictures. */ kind?: number; alpha?: number };
const GLOWS = 4;
const vertex = /* glsl */ `${airVertex} attribute vec4 place, state; varying vec2 on, cell; varying float alpha, tilt; varying vec3 spot;
void main() { vec4 p = viewMatrix * vec4(place.xyz, 1.0); tilt = state.x; on = position.xy * 2.0; float s = sin(tilt), c = cos(tilt); vec2 corner = mat2(c, s, -s, c) * position.xy; p.xy += corner * place.w; spot = p.xyz; deep = -p.z; cell = vec2(mod(state.y, 4.0), floor(state.y / 4.0)); alpha = state.z; gl_Position = projectionMatrix * p; }`;
const fragment = /* glsl */ `${airFragment} varying vec2 on, cell; varying float alpha, tilt; varying vec3 spot; uniform sampler2D mapA, mapB; uniform vec3 sunView, sunColor, skyColor, groundColor; uniform vec4 glows[${GLOWS}]; uniform vec3 tones[${GLOWS}]; uniform float thick, fade; uniform vec4 fogTone;
// Each picture knows how the cloud looks when light comes from the right, the left, above, below and behind.
float litFrom(vec3 l, vec3 a, vec3 b) { float s = sin(tilt), c = cos(tilt); l.xy = mat2(c, -s, s, c) * l.xy; vec3 w = l * l; return (l.x > 0.0 ? a.r : a.g) * w.x + (l.y > 0.0 ? a.b : b.r) * w.y + (l.z < 0.0 ? b.g * 1.4 : dot(a, vec3(0.28)) + b.r * 0.2) * w.z; }
void main() {
  vec2 uv = (cell + clamp(on * 0.5 + 0.5, 0.004, 0.996)) / vec2(4.0, 2.0); vec3 a = texture2D(mapA, uv).rgb, b = texture2D(mapB, uv).rgb; a *= a * 1.5; b.rg *= b.rg * 1.5;
  float cover = b.b; if (cover < 0.01) discard;
  vec3 color = sunColor * litFrom(sunView, a, b) + skyColor * (a.b * 0.6 + 0.2) + groundColor * b.r * 0.6;
  for (int i = 0; i < ${GLOWS}; i++) { vec4 g = glows[i]; if (g.w <= 0.0) continue; vec3 to = g.xyz - spot; float far = length(to); color += tones[i] * litFrom(to / max(far, 0.01), a, b) / (1.0 + cxSquare(far / g.w) * 3.0); }
  float much = clamp(cover * alpha * thick, 0.0, 1.0) * softly(fade); color = mix(color, fogTone.rgb, 1.0 - exp(-deep * fogTone.a)); gl_FragColor = vec4(color * much, much);
}`;
/** Clouds with a body: every one is a picture that was rendered under light from all sides, so that the sun, lightning and whatever glows shape them. */
export function createClouds(set: Stage, [mapA, mapB]: [THREE.Texture, THREE.Texture], most: number, { sun = "#ffffff", sky = "#556677", ground = "#1a1c22", thick = 1, fade = 1.4, fog = "#000000", haze = 0, order = 0 } = {}) {
  const plane = new THREE.InstancedBufferGeometry(), flat = new THREE.PlaneGeometry(1, 1); plane.index = flat.index; plane.setAttribute("position", flat.attributes.position);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage), state = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage); plane.setAttribute("place", place); plane.setAttribute("state", state);
  const tone = new THREE.Color(fog), glows = Array.from({ length: GLOWS }, () => new THREE.Vector4()), tones = Array.from({ length: GLOWS }, () => new THREE.Color());
  const uniforms = { ...set.airUniforms, mapA: { value: mapA }, mapB: { value: mapB }, sunView: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color(sun) }, skyColor: { value: new THREE.Color(sky) }, groundColor: { value: new THREE.Color(ground) }, glows: { value: glows }, tones: { value: tones }, thick: { value: thick }, fade: { value: fade }, fogTone: { value: new THREE.Vector4(tone.r, tone.g, tone.b, haze) } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: `float cxSquare(float x) { return x * x; }\n${fragment}`, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), mesh = new THREE.Mesh(plane, material);
  mesh.frustumCulled = false; mesh.renderOrder = order; set.air.add(mesh); let puffs: (Puff & { far: number })[] = [], lit = 0; const way = new THREE.Vector3();
  return {
    uniforms, most,
    begin() { puffs = []; lit = 0; for (const glow of glows) glow.w = 0; },
    add(puff: Puff) { if (puffs.length < most && (puff.alpha ?? 1) > 0.004) { way.copy(puff.at).applyMatrix4(set.camera.matrixWorldInverse); if (way.z < 0.3 + puff.size * 0.2) puffs.push({ ...puff, far: -way.z }); } },
    /** A light inside or between the clouds. */
    glow(at: THREE.Vector3, size: number, color: THREE.Color, power: number) { if (lit >= GLOWS || power <= 0.002) return; way.copy(at).applyMatrix4(set.camera.matrixWorldInverse); glows[lit].set(way.x, way.y, way.z, size); tones[lit++].copy(color).multiplyScalar(power); },
    end() {
      puffs.sort((a, b) => b.far - a.far); puffs.forEach(({ at, size, turn = 0, kind = 0, alpha = 1 }, i) => { place.setXYZW(i, at.x, at.y, at.z, size); state.setXYZ(i, turn, kind % 8, alpha); });
      plane.instanceCount = puffs.length; mesh.visible = puffs.length > 0; place.needsUpdate = state.needsUpdate = true; uniforms.sunView.value.copy(set.airUniforms.sunWay.value).transformDirection(set.camera.matrixWorldInverse);
    },
  };
}
export type Clouds = ReturnType<typeof createClouds>;
