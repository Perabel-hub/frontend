import * as THREE from "three";
import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { createSet } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { track } from "@/features/perabel/games/mahjong/cinematic/core/time";
import { createTitle } from "@/features/perabel/games/mahjong/cinematic/core/title";
import { createLand } from "@/features/perabel/games/mahjong/cinematic/models/land";
import { createPhoenix, type Plumage } from "@/features/perabel/games/mahjong/cinematic/models/phoenix";
import { createBamboo } from "@/features/perabel/games/mahjong/cinematic/models/plants";
import type { Lying } from "@/features/perabel/games/mahjong/cinematic/models/tiles";
import { createClouds } from "@/features/perabel/games/mahjong/cinematic/particles/clouds";
import { createShafts } from "@/features/perabel/games/mahjong/cinematic/particles/shafts";
import { createSwarm } from "@/features/perabel/games/mahjong/cinematic/particles/swarm";
import { createOpening, DOWN, dropped, facing, fan, shade, strike, titles, veil } from "@/features/perabel/games/mahjong/cinematic/scenes/common";
import { chance, mix, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

const WOOD = 2.35, FORM = 4.9, OPEN = 6.7;
const JADE: Plumage = { root: "#04382a", mid: "#12805a", tip: "#7fe0ad", rim: "#e6ffe2", glow: "#58ffb4", eye: "#0c6b6b", ring: "#ffe9a8", metal: 0.05, rough: 0.2, clear: true };
const sky = /* glsl */ `
vec3 sky(vec3 way) {
  float s = max(0.0, dot(way, normalize(vec3(-0.35, 0.55, -0.75)))), up = way.y; vec3 c = mix(vec3(0.10, 0.20, 0.12), vec3(0.36, 0.52, 0.34), smoothstep(-0.05, 0.5, up)) * (0.35 + 0.65 * a.x);
  c += vec3(1.0, 0.94, 0.62) * (pow(s, 5.0) * 0.55 + pow(s, 60.0) * 1.6) * a.x; c *= 0.75 + 0.5 * cxFbm(way * vec3(7.0, 1.6, 7.0)); c = mix(c, vec3(0.035, 0.06, 0.03), smoothstep(0.0, -0.4, up));
  c += vec3(0.75, 1.0, 0.85) * pow(max(0.0, dot(way, normalize(vec3(0.5, 0.5, 0.8)))), 10.0) * 0.55; return c;
}`;
/** All green: shoots break through the mat and become a wood of bamboo, whose lights gather into a phoenix of jade. */
export const ryuuiisou: Film = {
  shapes: ["phoenix"], length: 10,
  make(cine, hand, stock) {
    const set = createSet(cine, {
      sky, ambient: 1, sun: { at: [-6, 15, -9], color: "#fff0bd", power: 4, reach: 12 }, fog: { color: "#3f5f45", glow: "#8a8a48", much: 0.022, from: 0, fall: 0.16 }, blows: [{ t: OPEN, much: 0.25, long: 0.8 }], drift: 0.014,
      keys: [
        { t: 0, at: [-1.8, DOWN + 1.5, 3.8], look: [0, DOWN + 0.5, 0], fov: 42, tall: { at: [-1.5, DOWN + 2.2, 6.6], fov: 50 } }, { t: 1.4, at: [-0.5, DOWN + 0.9, 4.0], look: [0, DOWN + 0.9, 0], fov: 42, tall: { at: [-0.5, DOWN + 1.5, 6.6], fov: 50 } }, { t: 2.34, at: [0.3, DOWN + 0.7, 2.9], look: [0, DOWN + 2.6, 0], fov: 50 },
        { t: WOOD, cut: true, at: [-2.6, 0.5, 9], look: [0.4, 2.0, 0], fov: 52, tall: { fov: 64 } }, { t: 3.7, at: [-1.2, 1.0, 8.4], look: [0, 4.6, -2], fov: 52, tall: { fov: 64 } }, { t: 5.0, at: [2.4, 1.5, 9.0], look: [0, 2.9, -0.5], fov: 48, tall: { at: [2, 1.6, 11], fov: 62 } }, { t: 6.6, at: [0.5, 1.5, 10.2], look: [0, 3.4, -1], fov: 46, tall: { at: [0.4, 1.6, 13.5], look: [0, 3.6, -1], fov: 60 } }, { t: 10, at: [-0.5, 1.8, 11.3], look: [0, 3.3, -1], fov: 46, tall: { at: [-0.3, 1.8, 15], look: [0, 4.0, -1], fov: 60 } },
      ],
    });
    const { scene } = set, own = hand.tiles.slice(-5), opening = createOpening(set, own, { glow: "#6dffae", floor: "#0c1f14", rough: 0.8, lamp: "#eafbd8", power: 74 });
    const shoots = createBamboo(set, Array.from({ length: 34 }, (_, i) => { const a = chance(i) * TAU, r = 1.9 + 3.6 * chance(i, 1); return { x: Math.cos(a) * r * 1.35, z: Math.sin(a) * r * 0.75 - 1.1, high: 2.6 + 3 * chance(i, 2), thick: 0.035 + 0.02 * chance(i, 3), late: 0.3 * chance(i, 4) }; }).filter(({ x, z }) => z < 0.4 || Math.abs(x) > 2.6), { leaves: 40 });
    const wood = createBamboo(set, Array.from({ length: Math.round(150 * Math.min(1, set.tier.specks + 0.25)) }, (_, i) => { const z = 7 - 26 * Math.sqrt(chance(i, 1)), side = i % 2 ? 1 : -1, open1 = z > -5 ? 3.4 + Math.max(0, z) * 0.22 : 0.3; return { x: side * (open1 + chance(i) ** 1.3 * 12), z, high: 13 + 8 * chance(i, 2), thick: 0.1 + 0.09 * chance(i, 3), late: 0.28 * chance(i, 4) }; }), { leaves: 78 });
    const ground = createLand(set, { size: [44, 40], steps: [70, 60], land: "float land(vec2 p) { return (cxFbm(vec3(p * 0.35, 2.0)) - 0.5) * 0.7 * smoothstep(1.0, 6.0, length(p)) + (cxFbm(vec3(p * 2.4, 5.0)) - 0.5) * 0.09; }", color: "float moss = cxFbm(vec3(on * 1.7, 1.0)), litter = cxNoise(vec3(on * vec2(26.0, 9.0), 3.0)) * cxNoise(vec3(on * vec2(8.0, 31.0), 7.0)); diffuseColor.rgb = mix(vec3(0.05, 0.075, 0.022), vec3(0.10, 0.19, 0.045), smoothstep(0.35, 0.65, moss)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.24, 0.10), smoothstep(0.22, 0.42, litter) * 0.7);" }); ground.position.z = -6;
    const bird = createPhoenix(set, stock, JADE, { long: 5.4, tone: "#c8ffe0" }), light = new THREE.PointLight("#7dffc0", 0, 16, 1.6); scene.add(light); const clouds = createClouds(set, stock.clouds, Math.round(70 * set.tier.clouds), { sun: "#dfe8b8", sky: "#4f6b50", ground: "#1c2a1c", thick: 0.55, fade: 2.2 }), shafts = createShafts(set, 12, { color: "#fff0b0", fade: 2.2 });
    const form = { value: 0 }, heart = { value: v3(0, 3.5, -1) }, flies = createSwarm(set, { count: 2400, look: "glow", uniforms: { form, heart }, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { vec3 free = vec3((l.x - 0.5) * 15.0, 0.2 + l.y * 5.5, (l.z - 0.5) * 11.0) + cxCurl(vec3(l.xyz * 5.0 + t * 0.14)) * 0.9; float s = l.x < 0.5 ? -1.0 : 1.0, r = l.w; vec3 shape = l.z < 0.62 ? vec3(s * (0.3 + r * 4.0), 0.5 + sin(r * 2.6) * 0.9 - l.y * (0.5 + 1.4 * sin(r * 2.2 + 0.4)), 0.1) : l.z < 0.75 ? vec3((l.y - 0.5) * 0.7, (r - 0.4) * 2.2, 0.2) : vec3((l.y - 0.5) * (0.5 + r * 2.0), -0.7 - r * 3.6, -0.3); float go = clamp(form * 1.5 - l.w * 0.5, 0.0, 1.0), e = go * go * (3.0 - 2.0 * go); vec3 to = heart + shape; to.xz += (1.0 - e) * 2.0 * vec2(cos(t * 2.0 + l.x * 9.0), sin(t * 2.0 + l.x * 9.0)); at = mix(free, to, e) + cxCurl(at + t) * 0.05; size = (0.016 + 0.026 * l.y * l.y) * (1.0 + e * 0.4); float blink = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * (1.5 + l.y * 2.0) + l.x * 50.0), 2.0); tone = vec4(mix(vec3(0.75, 1.0, 0.35), vec3(0.35, 1.0, 0.7), e), mix(blink, 1.0, e)); }` });
    const sprouts = createSwarm(set, { count: 300, look: "glow", move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float u = fract(t * (0.18 + 0.2 * l.w) + l.z); at = vec3((l.x - 0.5) * 7.0, ${DOWN}.0 + 0.1 + u * 3.5, (l.y - 0.5) * 2.4) + cxCurl(vec3(l.xy * 9.0, t * 0.6)) * 0.25; size = (0.01 + 0.02 * l.w) * sin(u * 3.14); tone = vec4(0.5, 1.0, 0.55, 1.0); }` });
    const gust = { value: 0 }, leaves = createSwarm(set, { count: 900, look: "leaf", glow: 0, uniforms: { gust, heart }, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float u = fract(t * (0.07 + 0.05 * l.w) + l.z); vec3 fall = vec3((l.x - 0.5) * 20.0, 11.0 - u * 12.0, (l.y - 0.5) * 17.0) + vec3(sin(t * 1.3 + l.x * 30.0), 0.0, cos(t * 1.1 + l.y * 30.0)) * 0.6; vec3 out1 = fall - heart; out1.y *= 0.5; fall += normalize(out1) * gust * (1.0 + 4.0 * l.w); at = fall; size = (0.09 + 0.09 * l.w) * sin(min(1.0, u * 1.05) * 3.14); tone = vec4(mix(vec3(0.17, 0.32, 0.06), vec3(0.55, 0.72, 0.18), l.w * l.y), 1.0); }` });
    const grow = track([0.55, 0], [2.3, 0.85]), rise = track([WOOD - 0.1, 0.12], [4.2, 1]), a = v3(), b = v3(), spot = v3(), plane = v3(), stand = facing(v3(0, 0.88, 0.6), v3(0, 0.6, -0.88)), q = new THREE.Quaternion(), e = new THREE.Euler(), title = createTitle(cine, titles(hand, "jade"), { from: 7.9, until: 10 }), green = new THREE.Color("#8dffc0"), tall = () => cine.camera.aspect < 0.8;
    return {
      length: 10, stage: set, paint: set.paint, compile: set.compile, end: set.dispose,
      draw(t) {
        const below = t < WOOD, since = t - OPEN, blow = since > 0 ? out(part(since, 0, 0.5), 2) * Math.exp(-since * 0.9) : 0, day = smooth(part(t, WOOD, 4.4)); set.begin(t); set.a.x = 0.35 + 0.65 * day; set.cover.value = shade(t, 10); scene.environmentIntensity = below ? 0.3 : 0.85; set.sun.intensity = below ? 0.3 : 1.5 + 3.2 * day; set.fog.w = below ? 0 : 0.02; ground.visible = !below; wood.show(!below); shoots.show(below);
        shoots.stand(DOWN); shoots.uniforms.grown.value = grow(t); wood.uniforms.grown.value = rise(t); wood.uniforms.gust.value = blow; gust.value = blow * 1.3 + 0.3 * out(part(since, 0, 2)); wood.uniforms.wind.value = 1 + blow * 2;
        const list: Lying[] = [], n = own.length, size = tall() ? 0.62 : 0.72;
        if (below) for (let i = 0; i < n; i++) { const at = v3(fan(n, i) * 1.04, DOWN + 0.67, 0); list.push({ ...(i === n - 1 ? dropped(t, 0.58, at) : { at }), glow: smooth(part(t, 0.62 + (n - 1 - i) * 0.09, 1.3 + (n - 1 - i) * 0.09)) * 0.5 }); }
        else { const gone = smooth(part(t, FORM - 0.4, FORM + 0.5)), back = smooth(part(t, 7.0, 7.7)); for (let i = 0; i < n; i++) { a.set(fan(n, i) * 1.06, 1.0 + 0.5 * day + Math.sin(t * 1.4 + i) * 0.06, 2.2); b.set(fan(n, i) * size * 1.08, (tall() ? 1.6 : 2.0) + Math.sin(t * 1.3 + i) * 0.04, 3.2); list.push({ at: a.lerp(b, back).clone(), size: mix(0.8, size, back) * (1 - gone * (1 - back)), turn: [-0.05, Math.sin(t * 0.9 + i) * 0.1, 0], glow: 0.1 + gone * (1 - back) }); } }
        opening.draw(below, 1.1 * smooth(part(t, 0, 0.5)), list); sprouts.at(t, below ? smooth(part(t, 0.7, 1.4)) : 0);
        // --- Fireflies become the bird
        form.value = part(t, 4.1, 5.5); flies.at(t, below ? 0 : smooth(part(t, 2.8, 3.8)) * (1 - 0.75 * smooth(part(t, 5.5, 6.3)))); const born = smooth(part(t, FORM, 5.9)), wide = smooth(part(t, 6.35, 6.95)), calm = smooth(part(t, 7.2, 8.2)); bird.group.visible = born > 0; heart.value.set(0, 3.35 + 0.35 * wide + 0.08 * Math.sin(t * 1.5), -1); light.position.copy(heart.value).add(a.set(0, t < FORM ? 0 : 0.4, t < FORM ? 6 : 5.2)); light.intensity = below ? 0 : 30 * day + born * 24 + blow * 24;
        if (born > 0) { q.copy(stand).multiply(new THREE.Quaternion().setFromEuler(e.set(0.1 * Math.sin(t * 1.2), 0.1 * Math.sin(t * 0.8), 0.05 * Math.sin(t)))); bird.draw(t, { at: heart.value, turn: q, size: (tall() ? 1.15 : 1.3) * (0.7 + 0.3 * born), beat: t < OPEN ? 0.62 * t + 0.25 : 0.62 * OPEN + 0.25 + 0.5 * (1 - Math.exp(-since * 1.4)) + since * 0.2, force: mix(0.9, 0.5, calm), spread: 0.25 + 0.75 * Math.max(wide, 0.25 * born), neck: 1, look: 0.25 * Math.sin(t * 0.8), nod: 0.85, wind: v3(0.3 * Math.sin(t * 0.9), 0.15 * Math.sin(t * 1.1), 0.5), glow: 1.5 * (1 - born) + 0.3 + blow * 0.5, fan: 0.8 + wide }); }
        leaves.at(t, below ? 0 : day);
        clouds.begin(); if (!below) for (let i = 0; i < clouds.most; i++) { const z = 5 - chance(i, 1) * 22, x = (chance(i) - 0.5) * 30 + t * 0.25; clouds.add({ at: spot.set(x, 0.2 + chance(i, 2) * 1.6, z).clone(), size: 4 + 5 * chance(i, 3), kind: i, turn: chance(i, 4) * 6, alpha: 0.22 * Math.min(1, (6.5 - z) / 5) * (1 - blow * 0.5) }); } veil(set, clouds, t, WOOD, { before: 0.35, after: 0.8 }); clouds.glow(heart.value, 3, green, born * 0.8); clouds.end();
        shafts.begin(); if (!below) for (let i = 0; i < 9; i++) { const x = fan(9, i) * 2.1 + Math.sin(t * 0.2 + i) * 0.5, z = -7 + chance(i, 5) * 8; shafts.add(a.set(x - 5.5, 15, z - 7), b.set(x + 2.5, -1.5, z + 3), 0.35 + 0.5 * chance(i, 6), 0.9 + 0.9 * chance(i, 7), day * (0.3 + 0.3 * chance(i, 8)) * (0.8 + 0.2 * Math.sin(t + i))); } shafts.end();
        if (below) set.sharp(spot.set(0.5, DOWN + 0.7, 0.3), 0.5); else set.sharp(t < FORM ? spot.set(0, 2.6, 0) : heart.value, 0.3); set.flat(heart.value, plane); cine.bloom(0.36 + born * 0.08); cine.vignette(0.48); strike(cine, plane, since, { much: 0.5, tone: "#c8ffd8", light: 0.06, long: 1.6 }); title(t);
      },
    };
  },
};
