import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { createBrush } from "@/features/perabel/games/mahjong/effects/engine/brush";
import type { Kit } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { createSparks } from "@/features/perabel/games/mahjong/effects/engine/sparks";
import { createTiles, type TileSet } from "@/features/perabel/games/mahjong/effects/engine/tiles";
import { simplex } from "@/features/perabel/games/yacht/effects/core/noise";
import { createSheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import { createStrips } from "@/features/perabel/games/yacht/effects/core/strips";
import { fxNoise } from "@/features/perabel/games/yacht/effects/shaders/noise";
import type { Quality } from "@/features/perabel/games/table/graphics";
import { meter } from "@/features/perabel/games/mahjong/effects/engine/meter";
import { clock } from "@/features/perabel/shared/effects/clock";

/** How rich the large pictures are: pieces in the air, pixels, and everything that is done to the finished picture. */
const LEVELS: Record<Quality, { part: number; most: number; pixels: number; bloom: number; samples: number; bend: boolean }> = {
  low: { part: 0.24, most: 1400, pixels: 0.75e6, bloom: 3, samples: 0, bend: false }, medium: { part: 0.5, most: 3000, pixels: 1.5e6, bloom: 4, samples: 2, bend: true }, high: { part: 1, most: 6000, pixels: 2.6e6, bloom: 5, samples: 4, bend: true },
};
const WAVES = 3;
const screenVertex = "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const down = /* glsl */ `varying vec2 at; uniform sampler2D map; uniform vec2 pixel; uniform float first;
void main() {
  vec3 sum = vec3(0.0); float all = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 c = min(texture2D(map, at + vec2(x, y) * pixel).rgb, 24.0); float w = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.75, 1.7, l); w /= 1.0 + l * 0.25; } sum += c * w; all += w; }
  gl_FragColor = vec4(sum / all, 1.0);
}`;
const up = /* glsl */ `varying vec2 at; uniform sampler2D map, more; uniform vec2 pixel; uniform float wide;
void main() { vec3 sum = texture2D(map, at).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0); sum += texture2D(map, at + d * pixel).rgb * 1.0 + texture2D(map, at + vec2(d.x, 0.0) * pixel).rgb + texture2D(map, at + vec2(0.0, d.y) * pixel).rgb; } gl_FragColor = vec4(sum / 16.0 * wide + texture2D(more, at).rgb, 1.0); }`;
const final = /* glsl */ `
varying vec2 at; uniform sampler2D picture, bloom; uniform vec4 waves[${WAVES}], pull; uniform vec3 tint; uniform float split, bright, rays, flash, grain, edge, time, ratio; uniform vec2 rayAt; ${fxNoise}
vec3 film(vec3 x) { x *= 0.62; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 to = at; float part = split;
  #ifdef BEND
  for (int i = 0; i < ${WAVES}; i++) { vec4 w = waves[i]; if (w.w <= 0.0) continue; vec2 off = (at - w.xy) * vec2(ratio, 1.0); float far = length(off), front = (far - w.z) / (0.03 + w.z * 0.14), push = exp(-front * front) * front * w.w * (0.8 + 0.4 * fxNoise(off * 7.0)); to -= off / max(far, 1e-3) / vec2(ratio, 1.0) * push; part += abs(push) * 9.0; }
  if (pull.w != 0.0) { vec2 off = (at - pull.xy) * vec2(ratio, 1.0); float u = clamp(1.0 - length(off) / pull.z, 0.0, 1.0); u *= u; to += off * pull.w * u / vec2(ratio, 1.0); }
  #endif
  vec4 seen = texture2D(picture, to);
  if (part > 0.01) { vec2 off = (at - 0.5) * min(part, 2.5) * 0.012; seen.r = texture2D(picture, to + off).r; seen.b = texture2D(picture, to - off).b; }
  vec3 color = seen.rgb, shine = texture2D(bloom, to).rgb;
  if (rays > 0.0) { vec3 sum = vec3(0.0); vec2 d = (rayAt - at) / 14.0; float fade = 1.0; for (int i = 0; i < 14; i++) { sum += texture2D(bloom, at + d * (float(i) + fxHash(gl_FragCoord.xy))).rgb * fade; fade *= 0.9; } shine += sum * rays * 0.14; }
  color += shine * bright;
  color = mix(color, tint * (1.0 + flash), min(0.92, flash));
  color = film(color); float a = clamp(max(seen.a, max(color.r, max(color.g, color.b)) * 0.9 * step(0.02, seen.a + dot(shine, vec3(1.0)))), 0.0, 1.0); a = max(a, min(0.92, flash));
  color *= 1.0 - edge * smoothstep(0.35, 1.05, length((at - 0.5) * vec2(1.2, 1.1)) * 1.3) * a;
  color = pow(color, vec3(1.0 / 2.2)); color += (fxHash(gl_FragCoord.xy + fract(time) * 91.0) - 0.5) * grain * a;
  gl_FragColor = vec4(min(color, vec3(a)), a);
}`;
/** What a backdrop may use in its shader. `p` has its middle at 0 and goes up to 1; it is as much wider as the picture is. */
const scenery = /* glsl */ `
varying vec2 at; uniform float time, t, ratio; uniform vec4 a, b, tone; ${fxNoise}
mat2 turned(float x) { float s = sin(x), c = cos(x); return mat2(c, -s, s, c); }
float ridged(vec2 p) { float s = 0.0, m = 0.5; for (int i = 0; i < 5; i++) { s += (1.0 - abs(fxNoise(p) * 2.0 - 1.0)) * m; p = turned(0.6) * p * 2.07 + 3.1; m *= 0.5; } return s; }
float fbm(vec2 p) { float s = 0.0, m = 0.5; for (int i = 0; i < 5; i++) { s += fxNoise(p) * m; p = turned(0.5) * p * 2.03 + 7.3; m *= 0.5; } return s; }
/** Clouds that fold into themselves, as ink does in water. */
float folded(vec2 p, float move) { vec2 q = vec2(fbm(p + vec2(move, 0.0)), fbm(p + vec2(5.2, move * 0.7))); return fbm(p + q * 1.9 + vec2(move * 0.4, -move * 0.3)); }
/** The line of far mountains. */
float range(float x, float seed, float high) { return high * (ridged(vec2(x * 0.7 + seed, seed * 3.0)) * 1.15 - 0.35); }
float starsAt(vec2 p, float size) { vec2 i = floor(p * size), f = fract(p * size) - 0.5; float n = fxHash(i); vec2 o = vec2(fxHash(i + 3.1), fxHash(i + 7.7)) - 0.5; return smoothstep(0.09 * n, 0.0, length(f - o * 0.7)) * step(0.72, n) * (0.5 + 0.5 * sin(time * (2.0 + n * 5.0) + n * 40.0)); }
/** Light that falls through mist from one place. */
float shafts(vec2 p, vec2 from, float much) { vec2 d = p - from; float w = atan(d.x, d.y); return pow(fxNoise(vec2(w * 9.0 + 3.0, time * 0.25)) * 0.6 + fxNoise(vec2(w * 23.0, time * 0.4)) * 0.4, 2.0) * exp(-length(d) * much); }
float flow(vec2 p, float t) { return fbm(p * vec2(1.0, 2.6) + vec2(t, 0.0)); }
`;
export type Backdrop = { uniforms: { a: THREE.IUniform<THREE.Vector4>; b: THREE.IUniform<THREE.Vector4>; tone: THREE.IUniform<THREE.Vector4> }; set(t: number): void; mesh: THREE.Mesh };
export type Cine = Kit & {
  scene: THREE.Group; camera: THREE.PerspectiveCamera; tiles: TileSet; quality: Quality; compact: boolean;
  /** Pictures with a world of their own paint it with this, and may use more than the chosen level on a strong device. */
  renderer: THREE.WebGLRenderer; tier: Quality | "ultra";
  /** Half of the width and of the height that is seen where z is 0. */
  wide: number; high: number;
  /** A picture that fills the whole window, or only darkens what is behind it. `far` ones are drawn first. It paints `vec4 paint(vec2 p)`, light and how much it covers. */
  backdrop: (paint: string, order?: number) => Backdrop;
  /** The whole picture turns white or another colour for a moment. */
  blaze: (strength: number, tone?: string) => void;
  /** Light streams from here. */
  rays: (strength: number, at?: THREE.Vector3) => void;
  bloom: (strength: number) => void;
  /** Dark edges of the picture. */
  vignette: (strength: number) => void;
  /** Where a place on the page is on the plane where z is 0, and how long one pixel is there. */
  spot: (x: number, y: number, to: THREE.Vector3) => THREE.Vector3; pixel: number;
  /** Where the hand and the buttons at the bottom of the page begin, on the same plane. */
  floor: number;
  /** Something that has to be put away with the show. */
  keep: <T extends { dispose(): void }>(thing: T) => T;
};
/** One show on the large picture. `draw` gets the seconds since its start. */
export type Act = { draw: (t: number) => void; /** It goes on for so long. */ length: number; end?: () => void; /** Paints a world of its own first; what `draw` has made lies over it. */ paint?: (target: THREE.WebGLRenderTarget) => void; /** The world itself, so that others can add to it. */ stage?: unknown; /** Gets its shaders ready. */ compile?: () => Promise<unknown> };
export type MakeAct = (cine: Cine) => Act;

/** A large picture over the table. It exists only while a hand is being settled, and costs nothing when nothing moves on it. */
export function createCinema(canvas: HTMLCanvasElement, quality: Quality, tier: Quality | "ultra" = quality, /** Tells the second of the show that is to be seen, for somebody who looks at it picture by picture. */ moment?: () => number) {
  const level = tier === "ultra" ? { ...LEVELS.high, part: 1.25, most: 8000, pixels: 5e6 } : LEVELS[quality], renderer = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance", depth: false, stencil: false });
  renderer.setClearColor(0x000000, 0); renderer.autoClear = false; renderer.info.autoReset = false;
  const compact = Math.min(canvas.clientWidth, canvas.clientHeight) < 600, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80), stage = new THREE.Group(); scene.add(stage);
  const picture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: level.samples }), chain = Array.from({ length: level.bloom }, () => [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })));
  const pass = (shader: string, uniforms: Record<string, THREE.IUniform>, defines = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: screenVertex, fragmentShader: shader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }));
  const d = { map: { value: null as THREE.Texture | null }, pixel: { value: new THREE.Vector2() }, first: { value: 0 } }, u = { map: { value: null as THREE.Texture | null }, more: { value: null as THREE.Texture | null }, pixel: { value: new THREE.Vector2() }, wide: { value: 0.85 } };
  const f = { picture: { value: picture.texture }, bloom: { value: null as THREE.Texture | null }, waves: { value: Array.from({ length: WAVES }, () => new THREE.Vector4()) }, pull: { value: new THREE.Vector4(0, 0, 1, 0) }, tint: { value: new THREE.Color(1, 1, 1) }, split: { value: 0 }, bright: { value: 0.5 }, rays: { value: 0 }, rayAt: { value: new THREE.Vector2(0.5, 0.5) }, flash: { value: 0 }, grain: { value: 0.03 }, edge: { value: 0.35 }, time: { value: 0 }, ratio: { value: 1 } };
  const quads = { down: pass(down, d), up: pass(up, u), final: pass(final, f, level.bend ? { BEND: "" } : {}) };
  const sparks = createSparks(stage, level.most), strips = createStrips(stage, 9000), flat = createSheets(stage, 120), brush = createBrush(stage, compact ? 130 : 210), tiles = createTiles(stage, compact);
  // Here a picture of light faces the player unless it is told otherwise; on the table it lies.
  const sheets: typeof flat = { ...flat, draw: (look, at, sheet) => flat.draw(look, at, { ...sheet, turn: sheet.turn ?? camera.quaternion }) };
  let act: Act | null = null, kept: { dispose(): void }[] = [], backs: THREE.Mesh[] = [], from = 0, frame = 0, closed = false, crowd = 1, scale = 1, before = 0, slow = 0, seen = 0, blow = 0, blown = 0, waved = 0, drawn = 0, ending: Act | null = null;
  const spot = new THREE.Vector3(), eye = new THREE.Vector3(), HOME = 10;
  const see = (at: THREE.Vector3) => { spot.copy(at).project(camera); return [spot.x / 2 + 0.5, spot.y / 2 + 0.5] as const; };
  const cine: Cine = {
    scene: stage, camera, sparks, strips, sheets, brush, tiles, quality, compact, renderer, tier, facing: camera.quaternion, time: 0, wide: 1, high: 1, pixel: 0.01, floor: 0,
    much: (full) => Math.max(1, Math.round(full * level.part * crowd)),
    wave(at, radius, strength) { if (waved >= WAVES || strength <= 0.0005) return; const [x, y] = see(at); f.waves.value[waved++].set(x, y, radius / cine.high / 2, strength); },
    pull(at, radius, strength) { const [x, y] = see(at); f.pull.value.set(x, y, radius / cine.high / 2, strength); },
    split(strength) { f.split.value = Math.max(f.split.value, strength); }, hit(strength) { blow = strength; blown = cine.time; },
    // The picture never turns white altogether: a flash that strong hurts the eyes.
    blaze(much, tone = "#fff") { const strength = much / (1 + much * 0.75); if (strength > f.flash.value) { f.flash.value = strength; f.tint.value.set(tone); } }, rays(strength, at) { f.rays.value = strength; if (at) { const [x, y] = see(at); f.rayAt.value.set(x, y); } },
    bloom(strength) { f.bright.value = strength; }, vignette(strength) { f.edge.value = strength; },
    spot(x, y, to) { const box = canvas.getBoundingClientRect(); return to.set(((x - box.left) / box.width * 2 - 1) * cine.wide, (1 - (y - box.top) / box.height * 2) * cine.high, 0); },
    keep(thing) { kept.push(thing); return thing; },
    backdrop(paint, order = -10) {
      const uniforms = { time: { value: 0 }, t: { value: 0 }, ratio: f.ratio, a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector4() }, tone: { value: new THREE.Vector4() } };
      const material = new THREE.ShaderMaterial({ uniforms, vertexShader: screenVertex, fragmentShader: `${scenery}\n${paint}\nvoid main() { vec4 made = paint((at * 2.0 - 1.0) * vec2(ratio, 1.0)); gl_FragColor = vec4(made.rgb * made.a, made.a); }`, depthTest: false, depthWrite: false, transparent: order >= 0, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); mesh.frustumCulled = false; mesh.renderOrder = order; stage.add(mesh); backs.push(mesh);
      return { uniforms, mesh, set(t) { uniforms.t.value = t; uniforms.time.value = cine.time; } };
    },
  };
  let maker: MakeAct | null = null, upright = false, tall = 0, foot = 0, made: { id: string; act: Act } | null = null;
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false;
    const sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt(level.pixels * scale / (w * h))), x = Math.max(8, Math.round(w * sharp)), y = Math.max(8, Math.round(h * sharp));
    if (canvas.width !== x || canvas.height !== y) { renderer.setSize(x, y, false); picture.setSize(x, y); chain.forEach((pair, i) => pair.forEach((each) => each.setSize(Math.max(2, x >> (i + 1)), Math.max(2, y >> (i + 1))))); }
    camera.aspect = f.ratio.value = w / h; camera.updateProjectionMatrix(); cine.high = Math.tan(camera.fov * Math.PI / 360) * HOME; cine.wide = cine.high * camera.aspect; cine.pixel = cine.high * 2 / h;
    if (h !== tall) { tall = h; foot = parseFloat(getComputedStyle(canvas).getPropertyValue("--foot")) || 0; }
    cine.floor = Math.min(0, foot * cine.pixel - cine.high);
    return true;
  }
  function clear() { (ending ?? act ?? made?.act)?.end?.(); act = ending = made = maker = null; for (const thing of kept) thing.dispose(); kept = []; for (const back of backs) { back.removeFromParent(); back.geometry.dispose(); (back.material as THREE.Material).dispose(); } backs = []; sparks.clear(); brush.clear(); camera.position.set(0, 0, HOME); camera.quaternion.identity(); stage.position.set(0, 0, 0); stage.rotation.set(0, 0, 0); blow = 0; f.edge.value = 0.35; f.bright.value = 0.5; }
  function picture2screen() {
    if (!meter.wanted) renderer.info.reset(); renderer.setRenderTarget(picture); renderer.clear(); act?.paint?.(picture); renderer.setRenderTarget(picture); renderer.render(scene, camera);
    let source = picture.texture;
    chain.forEach(([low], i) => { d.map.value = source; d.pixel.value.set(1 / Math.max(2, low.width * 2), 1 / Math.max(2, low.height * 2)); d.first.value = i ? 0 : 1; renderer.setRenderTarget(low); quads.down.render(renderer); source = low.texture; });
    for (let i = chain.length - 2; i >= 0; i--) { u.map.value = i === chain.length - 2 ? chain[i + 1][0].texture : chain[i + 1][1].texture; u.more.value = chain[i][0].texture; u.pixel.value.set(1 / chain[i + 1][0].width, 1 / chain[i + 1][0].height); renderer.setRenderTarget(chain[i][1]); quads.up.render(renderer); }
    f.bloom.value = chain[0][1].texture; renderer.setRenderTarget(null); renderer.clear(); quads.final.render(renderer); drawn = renderer.info.render.calls;
  }
  function render(stamp: number) {
    frame = 0; if (closed || !act) return;
    frame = requestAnimationFrame(render);
    const now = clock.stamp(stamp) / 1000, t = moment ? moment() : Math.max(0, now - from), gap = stamp - before; before = stamp;
    // A slow device gets fewer pixels first and then fewer pieces.
    if (gap > 0 && gap < 250 && clock.rate === 1) { seen++; if (gap > 24) slow++; if (seen >= 20) { if (slow > 9) { if (scale > 0.5) scale *= 0.8; else crowd = Math.max(0.4, crowd * 0.8); } seen = slow = 0; } }
    if (!fit()) return;
    // A screen that was turned gets the other set of camera ways and places, at the same moment of the show.
    if (act.paint && maker && upright !== camera.aspect < 0.8) { upright = !upright; act.end?.(); for (const thing of kept) thing.dispose(); kept = []; act = maker(cine); }
    cine.time = t; f.time.value = t; f.split.value = 0; f.flash.value = 0; f.rays.value = 0; f.pull.value.w = 0; waved = 0; for (const wave of f.waves.value) wave.w = 0;
    camera.position.set(0, 0, HOME); camera.quaternion.identity(); eye.copy(camera.position);
    sparks.step(t); strips.begin(eye, t); sheets.begin(t); brush.begin(t); tiles.begin(t); camera.updateMatrixWorld();
    act.draw(t);
    const left = blow * Math.exp(-(t - blown) * 7); if (left > 0.001) { camera.position.x += simplex(t * 19, 0.5, 1) * left; camera.position.y += simplex(1.7, t * 19, 7) * left; camera.rotateZ(simplex(t * 15, 3, 2) * left * 0.06); }
    strips.end(); sheets.end(); brush.end(); tiles.end(); camera.updateMatrixWorld(); sparks.step(t);
    picture2screen();
    if (meter.wanted) meter.take("cinema", { particles: sparks.alive, bodies: tiles.count, renderer });
  }
  // Asking every shader for its faults makes the page wait for the graphics card.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  camera.position.set(0, 0, HOME);
  return {
    get failed() { return renderer.getContext().isContextLost(); },
    /** Builds a show that begins soon while nothing else is shown, so that it can begin without a pause. */
    ready(id: string, make: MakeAct) { if (act || !fit()) return; clear(); cine.time = 0; sparks.step(0); made = { id, act: make(cine) }; renderer.compileAsync(scene, camera).catch(() => {}); made.act.compile?.().catch(() => {}); },
    /** Begins a show. What was shown before is put away first. */
    play(id: string, make: MakeAct, start = clock.now()) { const early = made?.id === id ? made.act : null; if (!early) clear(); made = null; if (!fit()) return; from = start / 1000; if (!early) { cine.time = 0; sparks.step(0); } upright = camera.aspect < 0.8; maker = make; act = early ?? make(cine); before = performance.now(); if (!frame) frame = requestAnimationFrame(render); },
    /** Nothing is shown any more. */
    rest() { clear(); meter.take("cinema", null); if (frame) cancelAnimationFrame(frame); frame = 0; renderer.setRenderTarget(null); renderer.clear(); },
    read: () => ({ particles: sparks.alive, calls: drawn, scale, pixels: canvas.width * canvas.height }),
    dispose() { closed = true; meter.take("cinema", null); if (frame) cancelAnimationFrame(frame); clear(); for (const each of [sparks, strips, sheets, brush, tiles, picture, ...chain.flat(), ...Object.values(quads)]) each.dispose(); for (const { material } of Object.values(quads)) (material as THREE.Material).dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
export type Cinema = ReturnType<typeof createCinema>;
