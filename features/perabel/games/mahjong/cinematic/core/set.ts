import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { bench } from "@/features/perabel/games/mahjong/cinematic/core/bench";
import { release } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import { createShots, type Blow, type Key } from "@/features/perabel/games/mahjong/cinematic/core/shots";
import { noise3 } from "@/features/perabel/games/mahjong/cinematic/shaders/noise";
import type { Cine } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import type { Quality } from "@/features/perabel/games/table/graphics";

/** What one picture costs. Every level shows the same models and the same story. */
export type Tier = { shadow: number; /** The air is painted in a picture that is so much smaller. */ air: number; blur: number; clouds: number; specks: number; samples: number };
const TIERS: Record<Quality | "ultra", Tier> = {
  low: { shadow: 512, air: 3, blur: 0, clouds: 0.4, specks: 0.3, samples: 0 }, medium: { shadow: 1024, air: 2, blur: 0, clouds: 0.65, specks: 0.55, samples: 2 },
  high: { shadow: 2048, air: 2, blur: 12, clouds: 1, specks: 1, samples: 4 }, ultra: { shadow: 4096, air: 1, blur: 22, clouds: 1.35, specks: 1.6, samples: 4 },
};
const screen = "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
/** Puts the air over what is solid: mist by how far something is, a lens that is sharp at one distance, and the small picture of clouds and light without hard borders. */
const join = /* glsl */ `varying vec2 at; uniform sampler2D solid, air, depth; uniform vec2 near, airSize; uniform vec4 fog; uniform vec2 fogHigh; uniform vec3 fogGlow, sunWay, eye; uniform vec2 focus; uniform mat4 back; uniform float ratio, cover;
float far(float d) { return near.x * near.y / (near.y - d * (near.y - near.x)); }
vec4 misted(vec2 uv) {
  vec4 c = texture2D(solid, uv); float d = texture2D(depth, uv).r; if (d >= 1.0 || fog.a <= 0.0) return c;
  vec4 p = back * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec3 way = p.xyz / p.w - eye; float reach = length(way); way /= reach;
  // Mist is thicker below.
  float drop = way.y * fogHigh.y, thick = fog.a * exp(-(eye.y - fogHigh.x) * fogHigh.y) * (abs(drop) > 1e-4 ? (1.0 - exp(-clamp(reach * drop, -20.0, 20.0))) / drop : reach), much = 1.0 - exp(-max(0.0, thick));
  vec3 tone = fog.rgb + fogGlow * pow(max(0.0, dot(way, sunWay)), 6.0); return vec4(mix(c.rgb, tone * cover, much * c.a), c.a);
}
void main() {
  float d = texture2D(depth, at).r, z = far(d); vec4 color;
  #if BLUR > 0
  float wide = clamp(abs(1.0 - focus.x / z) * focus.y, 0.0, 1.0) * 0.011; color = misted(at); float all = 1.0;
  if (focus.y > 0.0 && wide > 0.0007) for (int i = 0; i < BLUR; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / float(BLUR)); vec2 uv = at + vec2(cos(a) / ratio, sin(a)) * r * wide; float there = far(texture2D(depth, uv).r), own = clamp(abs(1.0 - focus.x / there) * focus.y, 0.0, 1.0) * 0.011, w = there < z - 0.1 ? smoothstep(r * wide * 0.5, r * wide, own) : 1.0; vec4 c = misted(uv); w *= 1.0 + min(3.0, max(c.r, max(c.g, c.b)) * 0.35); color += c * w; all += w; }
  color /= all;
  #else
  color = misted(at);
  #endif
  vec2 px = 1.0 / airSize, base = at - px * 0.5; vec4 sum = vec4(0.0); float weigh = 0.0;
  for (int i = 0; i < 4; i++) { vec2 uv = (floor(base * airSize) + 0.5 + vec2(i & 1, i >> 1)) * px, f = 1.0 - abs(at - uv) * airSize; float w = max(0.0, f.x) * max(0.0, f.y) / (0.02 + abs(far(texture2D(depth, uv).r) - z) / z) + 1e-5; sum += texture2D(air, uv) * w; weigh += w; }
  sum /= weigh; gl_FragColor = vec4(color.rgb * (1.0 - sum.a) + sum.rgb, color.a * (1.0 - sum.a) + sum.a);
}`;
/** Everything in the air fades where it meets something solid. */
export const airVertex = /* glsl */ `varying float deep;`;
export const airFragment = /* glsl */ `uniform sampler2D solidDepth; uniform vec2 airPixels, lens; varying float deep;
float softly(float much) { float d = texture2D(solidDepth, gl_FragCoord.xy / airPixels).r, z = lens.x * lens.y / (lens.y - d * (lens.y - lens.x)); return clamp((z - deep) / much, 0.0, 1.0) * smoothstep(0.15, 1.2, deep); }`;
export type SetPlan = {
  /** Paints `vec3 sky(vec3 way)`, which also lights everything. It knows `time`, `a`, `b` and `sunWay`. */ sky: string;
  keys: Key[]; blows?: Blow[]; drift?: number;
  sun: { at: [number, number, number]; color: THREE.ColorRepresentation; power: number; /** How far its shadows reach. */ reach?: number };
  fog?: { color: string; much: number; glow?: string; from?: number; fall?: number };
  /** How strong the light of the sky is. */ ambient?: number;
};
/** A place of its own, far from the table: a sky that lights it, a sun with shadows, a camera on its way, solid things and air between them. */
export function createSet(cine: Cine, plan: SetPlan) {
  const tier = TIERS[cine.tier], { renderer } = cine, scene = new THREE.Scene(), air = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.12, 400), view = createShots(plan.keys, plan.blows, plan.drift);
  const solid = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier.samples }); solid.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); const mist = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const sun = new THREE.DirectionalLight(plan.sun.color, plan.sun.power), reach = plan.sun.reach ?? 9; sun.position.set(...plan.sun.at); sun.castShadow = true; sun.shadow.mapSize.setScalar(tier.shadow); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: sun.position.length() * 2 + reach }); scene.add(sun, sun.target);
  const sunWay = { value: sun.position.clone().normalize() }, time = { value: 0 }, a = { value: new THREE.Vector4() }, b = { value: new THREE.Vector4() }, cover = { value: 1 };
  const back = { value: new THREE.Matrix4() }, eye = { value: new THREE.Vector3() }, airUniforms = { solidDepth: { value: solid.depthTexture }, airPixels: { value: new THREE.Vector2() }, lens: { value: new THREE.Vector2(camera.near, camera.far) }, time, sunWay };
  const painted = (vertexShader: string, body: string) => new THREE.ShaderMaterial({ uniforms: { time, a, b, sunWay, cover, back, eye }, vertexShader, fragmentShader: `varying vec2 at; varying vec3 way; uniform float time, cover; uniform vec4 a, b; uniform vec3 sunWay, eye; uniform mat4 back;\n${noise3}\n${plan.sky}\n${body}`, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), painted("varying vec2 at; varying vec3 way; void main() { at = uv; way = vec3(0.0); gl_Position = vec4(position.xy, 1.0, 1.0); }", "void main() { vec4 p = back * vec4(at * 2.0 - 1.0, 1.0, 1.0); gl_FragColor = vec4(min(vec3(40.0), sky(normalize(p.xyz / p.w - eye))) * cover, cover); }")); dome.frustumCulled = false; dome.renderOrder = -1000; scene.add(dome);
  // The same sky, seen once from the middle, lights all that stands below it.
  const world = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), painted("varying vec2 at; varying vec3 way; void main() { at = uv; way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", "void main() { gl_FragColor = vec4(min(vec3(12.0), sky(normalize(way))), 1.0); }")); world.add(ball);
  const pmrem = new THREE.PMREMGenerator(renderer); let lit: THREE.WebGLRenderTarget | null = null;
  function light() { const before = lit, auto = renderer.autoClear; renderer.autoClear = true; lit = pmrem.fromScene(world, 0, 0.1, 60, { size: 128 }); renderer.autoClear = auto; scene.environment = lit.texture; before?.dispose(); }
  scene.environmentIntensity = plan.ambient ?? 1;
  const fog = { value: new THREE.Vector4() }, fogGlow = { value: new THREE.Color(plan.fog?.glow ?? "#000") }, haze = new THREE.Color(plan.fog?.color ?? "#000"); fog.value.set(haze.r, haze.g, haze.b, plan.fog?.much ?? 0);
  const u = { solid: { value: solid.texture }, air: { value: mist.texture }, depth: { value: solid.depthTexture }, near: { value: new THREE.Vector2(camera.near, camera.far) }, airSize: { value: new THREE.Vector2() }, fog, fogHigh: { value: new THREE.Vector2(plan.fog?.from ?? 0, plan.fog?.fall ?? 0.02) }, fogGlow, sunWay, eye, focus: { value: new THREE.Vector2(5, 0) }, back, ratio: { value: 1 }, cover };
  const joined = new THREE.ShaderMaterial({ uniforms: u, vertexShader: screen, fragmentShader: join, defines: { BLUR: tier.blur }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }), quad = new FullScreenQuad(joined), spot = new THREE.Vector3();
  let w = 0, h = 0, warm = false;
  /** Everything is painted once into the dark before the show, also what comes later, so that no moment of it has to wait for the graphics card. */
  function prepare() {
    const hidden: THREE.Object3D[] = []; for (const each of [scene, air]) each.traverse((one) => { if (!one.visible) { one.visible = true; hidden.push(one); } });
    const { shadowMap } = renderer, on = shadowMap.enabled; shadowMap.enabled = true; solid.setSize(16, 16); mist.setSize(16, 16); renderer.setRenderTarget(solid); renderer.render(scene, camera); shadowMap.enabled = on; renderer.setRenderTarget(mist); renderer.render(air, camera); for (const one of hidden) one.visible = false;
  }
  const set = {
    scene, air, camera, sun, tier, /** Painted before the rest, such as what a water shows upside down. */ before: [] as (() => void)[], /** Given back with the scene. */ kept: [] as { dispose(): void }[], renderer, time, cover, a: a.value, b: b.value, fog: fog.value, focus: u.focus.value, airUniforms, light,
    /** Sets up the camera and the clocks for a moment. Everything that moves is moved after this. */
    begin(t: number) { time.value = t; view(t, camera, cine.camera.aspect); eye.value.copy(camera.position); back.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); sunWay.value.copy(sun.position).sub(sun.target.position).normalize(); },
    /** Sharp there, and blurred before and behind it. */
    sharp(at: THREE.Vector3, much: number) { u.focus.value.set(Math.max(0.3, -spot.copy(at).applyMatrix4(camera.matrixWorldInverse).z), much); },
    /** Where a place of this world is on the plane of the signs and waves that lie over the picture. */
    flat(at: THREE.Vector3, to: THREE.Vector3) { to.copy(at).project(camera); if (to.z > 1) return to.set(0, cine.high * 3, 0); return to.set(to.x * cine.wide, to.y * cine.high, 0); },
    /** Lets the sky be seen from this camera. */
    seenBy(one: THREE.PerspectiveCamera) { eye.value.setFromMatrixPosition(one.matrixWorld); back.value.multiplyMatrices(one.matrixWorld, one.projectionMatrixInverse); },
    paint(target: THREE.WebGLRenderTarget) {
      if (!lit) light(); if (!warm) { warm = true; prepare(); } if (set.before.length) { for (const each of set.before) each(); set.seenBy(camera); }
      if (w !== target.width || h !== target.height) { ({ width: w, height: h } = target); solid.setSize(w, h); const x = Math.ceil(w / tier.air), y = Math.ceil(h / tier.air); mist.setSize(x, y); u.airSize.value.set(x, y); airUniforms.airPixels.value.set(x, y); u.ratio.value = w / h; }
      const { shadowMap } = renderer, on = shadowMap.enabled; shadowMap.enabled = true;
      renderer.setRenderTarget(solid); renderer.clear(); if (bench.layer !== "air") renderer.render(scene, camera); shadowMap.enabled = on;
      renderer.setRenderTarget(mist); renderer.clear(); if (air.children.length && bench.layer !== "solid") renderer.render(air, camera);
      renderer.setRenderTarget(target); quad.render(renderer);
    },
    /** Builds all shaders while nothing is shown. */
    compile() { light(); return Promise.all([renderer.compileAsync(scene, camera, scene), renderer.compileAsync(air, camera)]); },
    dispose() { for (const each of [scene, air, world]) release(each); for (const each of set.kept) each.dispose(); for (const each of [solid, mist, pmrem, quad, joined, ...(lit ? [lit] : [])]) each.dispose(); solid.depthTexture?.dispose(); },
  };
  return set;
}
export type Stage = ReturnType<typeof createSet>;
