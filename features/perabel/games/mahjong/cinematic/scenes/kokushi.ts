import * as THREE from "three";
import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { createSet } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { beats, path, track } from "@/features/perabel/games/mahjong/cinematic/core/time";
import { createTitle } from "@/features/perabel/games/mahjong/cinematic/core/title";
import { createTiles3D, type Lying } from "@/features/perabel/games/mahjong/cinematic/models/tiles";
import { createWargod } from "@/features/perabel/games/mahjong/cinematic/models/wargod";
import { createClouds } from "@/features/perabel/games/mahjong/cinematic/particles/clouds";
import { createRibbon } from "@/features/perabel/games/mahjong/cinematic/particles/ribbon";
import { createSwarm } from "@/features/perabel/games/mahjong/cinematic/particles/swarm";
import { chance, clamp, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

const DOWN = -200, HALL = 2.3, CUT = 6.62, SIZE = 1.9, KINDS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
/** A burnt evening without a sun: a black disc with a burning rim stands behind the god. */
const sky = /* glsl */ `
vec3 sky(vec3 way) {
  float rage = a.x, up = way.y; vec3 c = mix(vec3(0.12, 0.028, 0.012), vec3(0.012, 0.008, 0.012), smoothstep(-0.1, 0.55, up)) * (0.6 + rage);
  vec2 p = way.xz / (abs(up) + 0.22); float n = cxFbm(vec3(p * 1.1 + vec2(time * 0.05, time * 0.02), 1.0)), m = cxRidged(vec3(p * 1.7 - vec2(time * 0.07, 0.0), 4.0)); float front = smoothstep(0.2, -0.9, way.z);
  c += vec3(0.75, 0.19, 0.045) * pow(n * m * 1.9, 3.4) * (0.25 + front) * (0.5 + rage * 0.6);
  vec3 to = normalize(vec3(0.0, 0.17, -1.0)); float far = acos(clamp(dot(way, to), -1.0, 1.0)), turn = atan(way.x, way.y - to.y), disc = 0.27, flare = cxNoise(vec3(turn * 3.0, far * 7.0 - time * 0.35, time * 0.2)) * cxNoise(vec3(turn * 9.0, far * 16.0 - time * 0.7, 3.0));
  float outside = smoothstep(disc - 0.004, disc + 0.004, far); c = mix(vec3(0.006, 0.003, 0.004), c, outside); c += vec3(1.0, 0.50, 0.16) * outside * (exp(-(far - disc) * 70.0) * 2.6 + exp(-(far - disc) * 11.0) * (0.14 + 1.5 * flare)) * (a.y * (0.6 + rage * 0.9));
  // A cool light from the side and a small warm one from above, only to model the armour.
  c += vec3(0.28, 0.42, 0.75) * pow(max(0.0, dot(way, normalize(vec3(-1.0, 0.35, 0.35)))), 12.0) * 1.5 + vec3(1.0, 0.66, 0.36) * pow(max(0.0, dot(way, normalize(vec3(0.75, 0.55, 0.8)))), 26.0) * 2.4; return c;
}`;
/** Thirteen seals, one god: he rises out of the smoke among the thirteen tiles, draws the old sword and cuts the sky in two. */
export const kokushi: Film = {
  shapes: ["wargod", "wargod-sword"], length: 10,
  make(cine, hand, stock) {
    const set = createSet(cine, {
      sky, ambient: 0.95, sun: { at: [7, 11, 9], color: "#ffd2a0", power: 2.3, reach: 8 }, fog: { color: "#1c0805", glow: "#3a1408", much: 0.016, from: -4, fall: 0.12 }, blows: [{ t: 0.55, much: 0.3, long: 0.3 }, { t: CUT + 0.1, much: 1.5, long: 0.9 }],
      keys: [
        { t: 0, at: [0.6, DOWN + 7.2, 3.4], look: [0, DOWN, 0.2], fov: 42, tall: { at: [0.6, DOWN + 12, 4], fov: 46 } }, { t: 1.3, at: [-1.6, DOWN + 5.2, 4.3], look: [0, DOWN, 0], fov: 42, roll: 0.12, tall: { at: [-1.2, DOWN + 11, 4.6], fov: 46 } }, { t: 2.28, at: [-0.2, DOWN + 2.4, 1.6], look: [0, DOWN + 0.2, 0], fov: 48, roll: 0.3 },
        { t: HALL, cut: true, at: [-3.0, -2.2, 6.2], look: [0, 0.6, 0], fov: 44, tall: { at: [-2.4, -2, 8.5], fov: 58 } }, { t: 3.5, at: [-1.0, 0.9, 5.0], look: [0, 1.65, 0], fov: 36, tall: { at: [-1, 0.9, 6], look: [0, 1.5, 0], fov: 50 } }, { t: 4.6, at: [3.2, 0.6, 7.4], look: [-0.2, 0.9, 0], fov: 40, tall: { at: [2.6, 0.6, 10], fov: 56 } },
        { t: 5.9, at: [1.2, -1.4, 8.6], look: [0, 1.3, 0], fov: 42, tall: { at: [1, -1.4, 11.5], fov: 58 } }, { t: 6.5, at: [0.3, -1.0, 9.0], look: [0, 1.1, 0], fov: 42, tall: { at: [0.3, -1.2, 12.5], fov: 58 } }, { t: 7.2, at: [0, -0.5, 7.9], look: [0, 0.7, 0], fov: 44, tall: { at: [0, -0.4, 11.5], look: [0, 1, 0], fov: 58 } }, { t: 10, at: [-0.5, 0.1, 9.8], look: [0, 0.55, 0], fov: 44, tall: { at: [-0.4, 0.2, 13.5], look: [0, 1.5, 0], fov: 58 } },
      ],
    });
    const { scene } = set, god = createWargod(set, stock); god.group.scale.setScalar(SIZE);
    const own = new Map<number, number>(); for (const tile of hand.tiles) if (!own.has(tile >> 2)) own.set(tile >> 2, tile); const seals = KINDS.map((kind) => own.get(kind) ?? kind * 4 + 3), last = Math.max(0, KINDS.indexOf((hand.tiles.at(-1) ?? 132) >> 2)), tiles = createTiles3D(set, seals, { glow: "#ff7414", wide: 384 }); for (const { mesh } of tiles.made) (mesh.material as THREE.MeshPhysicalMaterial).envMapIntensity = 0.6;
    const stone = new THREE.MeshStandardMaterial({ color: "#1a1512", roughness: 0.75 }), floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), stone); floor.rotation.x = -Math.PI / 2; floor.position.y = DOWN; floor.receiveShadow = true; scene.add(floor); const mark = { value: 0 };
    // Old cuts in the floor: three rings and a line from every seal to the middle, through which the light runs
    stone.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, { mark, time: set.time }); shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 on;").replace("#include <begin_vertex>", "#include <begin_vertex>\non = position.xy;"); shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 on; uniform float mark, time; float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); } float cutBy(vec2 p) { float r = length(p), a = atan(p.x, p.y) / 6.28319 * 13.0, l = min(abs(r - 1.05), min(abs(r - 1.2) * 1.3, min(abs(r - 3.75), abs(r - 3.95)))); float ray = abs(fract(a + 0.5) - 0.5) / 13.0 * 6.28319 * r; if (r > 1.2 && r < 3.75) l = min(l, ray); float tick = abs(fract(a * 4.0) - 0.5) / 52.0 * 6.28319 * r; if (r > 3.75 && r < 3.95) l = min(l, tick); return l; }").replace("#include <map_fragment>", "float cutIn = smoothstep(0.03, 0.008, cutBy(on)); float worn = n2(on * 3.0) * 0.5 + n2(on * 11.0) * 0.3 + n2(on * 40.0) * 0.2; diffuseColor.rgb *= (0.5 + worn) * (1.0 - 0.75 * cutIn);").replace("#include <roughnessmap_fragment>", "float roughnessFactor = 0.42 + 0.5 * worn;").replace("#include <emissivemap_fragment>", "float got = smoothstep(mark * 4.6, mark * 4.6 - 0.9, abs(length(on) - 0.0)); totalEmissiveRadiance += vec3(1.0, 0.42, 0.1) * cutIn * got * (1.1 + 0.5 * n2(on * 4.0 - time * 3.0)) * step(0.001, mark);"); };
    const lamp = new THREE.SpotLight("#ffd9a8", 0, 40, 0.6, 0.9, 1.3); lamp.position.set(-3, DOWN + 9, 3); lamp.target.position.set(0, DOWN, 0); scene.add(lamp, lamp.target); const blaze = new THREE.PointLight("#ff8a35", 0, 14, 1.7); scene.add(blaze);
    const clouds = createClouds(set, stock.clouds, Math.round(190 * set.tier.clouds), { sun: "#8b5a3c", sky: "#1e1512", ground: "#5a1a08", thick: 0.95, fade: 1.2, fog: "#1c0805", haze: 0.01 }), hot = new THREE.Color("#ff6a20");
    const blow = { value: 0 }, embers = createSwarm(set, { count: 2200, look: "glow", drawn: 0.03, uniforms: { blow }, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float u = fract(t * (0.09 + 0.14 * l.w) + l.z); at = vec3((l.x - 0.5) * 17.0, -4.0 + u * 10.0, (l.y - 0.5) * 13.0 - 1.0); at += cxCurl(at * 0.35 + vec3(0.0, -t * 0.25, l.w * 3.0)) * (0.35 + u * 0.7); at.xz += normalize(at.xz + 0.01) * blow * (2.0 + 4.0 * l.w); size = (0.012 + 0.03 * l.w * l.w) * smoothstep(1.0, 0.75, u); tone = vec4(mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.16, 0.03), u), 0.9 * (0.55 + 0.45 * sin(t * 7.0 + l.x * 90.0))); }` });
    const sparks = createSwarm(set, { count: 1500, look: "streak", drawn: 0.03, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float life = 0.7 + 1.5 * l.z, late = l.x * 0.1, u = (t - late) / life; if (u < 0.0 || u > 1.0) { size = 0.0; return; } float s = t - late, w = l.x * 2.0 - 1.0; at = vec3(-w * 4.2, 1.4 * w + 0.5, 1.6 + 1.2 * (1.0 - w * w)); vec3 d = normalize(ball(l) * 0.8 + vec3(-0.9, -0.25, 1.1)); at += d * (1.0 - exp(-s * 2.6)) * (1.2 + 4.5 * l.w) - vec3(0.0, s * s * 1.6, 0.0); size = (0.012 + 0.022 * l.y) * (1.0 - u); tone = vec4(mix(vec3(1.0, 0.85, 0.5), vec3(1.0, 0.25, 0.04), u), 1.3 * (1.0 - u)); }` });
    const dust = createSwarm(set, { count: 500, look: "glow", move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float k = floor(l.x * 13.0), a = k / 13.0 * 6.28319, u = fract(t * (0.2 + 0.2 * l.w) + l.z); at = vec3(sin(a) * 3.1 + (l.y - 0.5) * 0.8, ${DOWN}.0 + 0.3 + u * 2.4, cos(a) * 3.1 + (l.w - 0.5) * 0.9) + cxCurl(vec3(l.xy * 9.0, t * 0.6)) * 0.14; size = (0.014 + 0.022 * l.w) * step(k / 13.0, t * 0.9 - 0.55); tone = vec4(1.0, 0.55, 0.16, sin(u * 3.14)); }` });
    const trail = createRibbon(set, 44, { color: "#ff7a1c", core: "#fff0c8", flow: 2, grain: 2 }), arc = createRibbon(set, 64, { color: "#ff9a2e", core: "#fffbe8", flow: 3, grain: 1.4, order: 3 });
    // How he holds the sword
    const hilt = path([2.3, 0.34, -0.22, 0.42], [3.9, 0.34, -0.22, 0.42], [4.5, 0.02, 0.12, 0.82], [4.95, -0.66, 0.62, 0.72], [5.5, -0.5, 0.95, 0.62], [6.15, -0.14, 1.3, 0.5], [6.56, -0.16, 1.36, 0.42], [6.66, 0.02, 0.85, 0.92], [6.74, 0.22, -0.02, 0.95], [6.95, 0.4, -0.26, 0.78], [7.6, 0.36, -0.28, 0.74], [8.5, -0.5, -0.06, 0.78], [10, -0.52, -0.04, 0.78]);
    const point = path([2.3, 0.35, -0.42, -0.84], [3.9, 0.35, -0.42, -0.84], [4.3, 0.75, -0.1, -0.5], [4.62, 0.85, 0.3, 0.35], [4.95, 0.1, 0.98, 0.22], [5.5, -0.2, 0.96, 0.1], [6.15, -0.1, 0.78, -0.6], [6.56, -0.12, 0.55, -0.82], [6.64, -0.05, 0.8, 0.55], [6.7, 0.35, -0.2, 0.7], [6.78, 0.62, -0.72, 0.35], [6.95, 0.72, -0.64, -0.1], [7.6, 0.7, -0.64, -0.05], [8.5, 0.36, 0.9, 0.26], [10, 0.34, 0.91, 0.26]);
    const both = track([5.2, 0], [5.8, 1], [7.5, 1], [8.0, 0]), rest = path([2.3, 0.6, -0.36, 0.3], [4.6, 0.62, -0.34, 0.34], [5.2, 0.5, 0.2, 0.6], [7.4, 0.5, -0.1, 0.6], [8.3, 0.66, -0.36, 0.28], [10, 0.66, -0.36, 0.28]), lean = track([2.3, 0.22], [3.5, 0], [5.9, -0.06], [6.5, -0.2], [6.74, 0.34], [7.5, 0.3], [8.6, 0.02]), twist = track([3.8, 0], [4.4, 0.35], [5.1, -0.32], [6.5, -0.2], [6.76, 0.42], [7.5, 0.38], [8.6, -0.12]), fire = track([4.35, 0], [5.3, 1]);
    const beat = beats([[CUT + 0.09, 0.14]]), a = v3(), b = v3(), c = v3(), spot = v3(), plane = v3(), low = v3(), high = v3(), from = new THREE.Quaternion(), to = new THREE.Quaternion(), euler = new THREE.Euler(), title = createTitle(cine, hand.names.map((name, i) => ({ signs: i ? name : "國士無雙", label: hand.labels[i], ink: "gold" as const })), { from: 7.9, until: 10 });
    const inWorld = (t: number, far: number, into: THREE.Vector3) => { hilt(t, into); point(t, c).normalize(); return into.addScaledVector(c, far).multiplyScalar(SIZE).add(god.group.position); };
    return {
      length: 10, stage: set, paint: set.paint, compile: set.compile, end: set.dispose,
      draw(real) {
        const t = beat(real), below = real < HALL, rage = smooth(part(t, 5.2, 6.5)) * 0.7 + smooth(part(t, CUT, CUT + 0.3)) * 0.5 - smooth(part(t, 7.6, 9)) * 0.45; set.begin(real); set.a.set(rage, below ? 0 : smooth(part(t, HALL, 3.8)), 0, 0); set.cover.value = smooth(part(real, 0, 0.5)) * (1 - smooth(part(real, 9.55, 10)));
        for (const thing of [floor, lamp, lamp.target]) thing.visible = below; lamp.intensity = below ? 78 * smooth(part(real, 0, 0.7)) * (1 - 0.6 * part(real, 1.3, 2.2)) : 0; set.sun.intensity = below ? 0.1 : 5.5 * smooth(part(t, HALL, 3.6)) + rage * 0.8; scene.environmentIntensity = below ? 0.35 : 1.7; set.fog.w = below ? 0 : 0.016; mark.value = smooth(part(real, 0.75, 1.75));
        // --- Thirteen seals: they lie in a ring, circle around the god, and stand behind him like a halo at the end
        const list: Lying[] = [], halo = smooth(part(t, CUT + 0.15, 8.1)), gather = smooth(part(real, 1.5, HALL));
        for (let i = 0; i < 13; i++) {
          const n = (i - last + 13) % 13, angle = n / 13 * TAU;
          if (below) { const fall = n ? 1 : part(real, 0.05, 0.55), up = smooth(part(real, 1.35 + n * 0.02, HALL)), r = 3.1 - gather * 1.1, w = angle + gather * 1.3, lit = part(real, 0.62 + n * 0.065, 0.8 + n * 0.065); list.push({ at: v3(Math.sin(w) * r, DOWN + 0.39 + up * 1.6 + (1 - fall * fall) * 5, Math.cos(w) * r), turn: from.setFromEuler(euler.set(-Math.PI / 2 + (1 - fall) * 0.9, w, (1 - fall) * 0.8, "YXZ")).clone(), size: 1, glow: smooth(lit) * (0.5 + 0.6 * Math.exp(-Math.max(0, real - 0.8 - n * 0.065) * 5)) }); continue; }
          const w = angle + t * 0.55 + 0.6, r = 4.5 + out(part(t, CUT + 0.08, CUT + 0.6), 2) * 1.4, y = 0.75 + Math.sin(w * 2 + t) * 0.2 - 2.5 * Math.cos(w); a.set(Math.sin(w) * r, y, Math.cos(w) * r - 0.5); from.setFromEuler(euler.set(0, w, Math.sin(t * 1.3 + i) * 0.12, "YXZ"));
          const v = (i - 6) / 13 * TAU, big = cine.camera.aspect < 0.8 ? 2.9 : 3.5; b.set(Math.sin(v) * big, 1.35 + Math.cos(v) * big, -2.2); to.setFromEuler(euler.set(0, 0, -v)); list.push({ at: a.lerp(b, halo).clone(), turn: from.slerp(to, halo).clone(), size: 0.72 + 0.14 * halo, glow: 0.4 + 0.25 * Math.sin(t * 2 + i) * (1 - halo) + rage * 0.3 });
        }
        tiles.draw(list); dust.at(real, below ? 1 : 0);
        // --- The god
        god.group.visible = !below; const rise = out(part(t, HALL, 3.9), 2);
        if (!below) { god.group.position.set(0, -2.6 * (1 - rise) - 0.1, 0); god.draw(t, { hilt: hilt(t, a).clone(), point: point(t, b).clone(), edge: v3(0.2, -0.4, 1), both: both(t), rest: rest(t, c).clone(), lean: lean(t), twist: twist(t), nod: -0.05 + 0.2 * (1 - smooth(part(t, 2.9, 3.5))), look: 0.1 * Math.sin(t * 0.8), eyes: smooth(part(t, 2.95, 3.3)) * (0.7 + 0.3 * Math.sin(t * 5)) + rage * 0.5, fire: fire(t), wind: 0.4 + 0.25 * Math.sin(t * 0.9) + 0.8 * Math.exp(-Math.max(0, t - CUT) * 1.6) * (t > CUT ? 1 : 0) }); }
        // --- Fire along the blade, the way it has gone, and the cut that crosses the whole sky
        const hotness = fire(t) * (below ? 0 : 1); inWorld(t, 1.5, blaze.position); blaze.intensity = hotness * (22 + rage * 26);
        const fast = hotness * (t < CUT - 0.1 ? 0.28 * part(t, 4.4, 4.7) : 1.15 * (1 - smooth(part(t, CUT + 0.25, CUT + 0.75)))), span = t < CUT - 0.1 ? 0.3 : 0.26; trail.draw(fast, (u, lowTo, highTo) => { const at = Math.min(t, t < CUT + 0.1 ? t : CUT + 0.2 + (t - CUT) * 0.1) - (1 - u) * span; inWorld(at, 0.9, lowTo); inWorld(at, 2.66, highTo); });
        const since = t - CUT - 0.05, open = out(clamp(since / 0.22), 2); arc.draw(since > 0 ? 1.5 * Math.exp(-since * 1.9) : 0, (u, lowTo, highTo) => { const w = (u - 0.5) * 2 * open, far = 5.6 + since * 1.1, wide = 1.5 * (1 - w * w) * (0.5 + since * 0.5) + 0.01; low.set(-w * far * 1.15, w * far * 0.52 + 0.7, 2.3 + since * 0.9 - w * w * 2.2); highTo.copy(low); high.set(0.42, 0.9, 0).multiplyScalar(wide); lowTo.copy(low).add(high); });
        sparks.at(t - CUT - 0.05, since > 0 && !below ? 1 : 0); blow.value = out(clamp(since / 1.4)) * 1.2; embers.at(t, below ? 0 : smooth(part(t, HALL, 3.2)));
        // --- Smoke
        clouds.begin(); const push = out(clamp(since / 1.6), 2);
        if (below) { for (let i = 0; i < 30; i++) { const w = chance(i) * TAU, r = 3.4 + chance(i, 1) * 4; clouds.add({ at: spot.set(Math.cos(w + real * 0.1) * r, DOWN + 0.2 + gather * 2.5 * chance(i, 2), Math.sin(w + real * 0.1) * r).clone(), size: 3 + 3 * chance(i, 3), kind: i, turn: i + real * 0.1, alpha: 0.28 * smooth(part(real, 0.1, 1)) + gather * 0.7 }); } clouds.glow(spot.set(0, DOWN + 0.3, 0), 3, hot, mark.value * 0.7); }
        else {
          for (let i = 0; i < clouds.most; i++) { const u = chance(i), w = chance(i, 1) * TAU + t * 0.05 * (1.3 - u), r = 1.2 + 15 * Math.sqrt(u), near = clamp(1 - r / 9), go = push * (2 + 6 * near); spot.set(Math.cos(w) * (r + go), -4.3 + chance(i, 2) * 1.5 + near * 1.3 * (1 - push) * (1 - 0.5 * smooth(part(t, 3, 5))) + Math.sin(t * 0.8 + i) * 0.1, Math.sin(w) * (r + go) - 2); clouds.add({ at: spot.clone(), size: 2.6 + 3.4 * chance(i, 3) + u * 2, kind: i, turn: chance(i, 4) * 6 + t * 0.05 * (i % 2 ? 1 : -1), alpha: 0.85 * clamp((set.camera.position.z - 1 - spot.z) / 4) }); }
          const veil = 1 - smooth(part(real, HALL, HALL + 0.5)); if (veil > 0) for (let i = 0; i < 12; i++) { spot.set((chance(i, 7) - 0.5) * 7, (chance(i, 8) - 0.5) * 4, -2.5 - chance(i, 9) * 2).applyMatrix4(set.camera.matrixWorld); clouds.add({ at: spot.clone(), size: 6 + part(real, HALL, HALL + 0.5) * 4, kind: i, turn: i, alpha: veil }); }
          clouds.glow(blaze.position, 1.8, hot, hotness * 1.1 + rage * 0.5); clouds.glow(spot.set(0, -3.4, -3), 4, hot, 0.5 + rage * 0.9);
        }
        clouds.end(); if (below) set.sharp(spot.set(0, DOWN + 0.6, 1.5), 0.25); else set.sharp(spot.set(0, 1.4, 0.6), 0.4);
        set.flat(spot.set(0, 1.1, 0), plane); cine.bloom(0.42); cine.vignette(0.55); cine.rays(below ? 0 : 0.03 + rage * 0.06, plane);
        if (since > 0 && since < 1.2) { cine.wave(plane, out(since / 1.2, 2) * cine.wide * 1.7, 0.08 * (1 - since / 1.2)); cine.split(1.5 * Math.exp(-since * 6)); cine.blaze(0.09 * Math.exp(-since * 8), "#ffc88a"); }
        title(real);
      },
    };
  },
};
