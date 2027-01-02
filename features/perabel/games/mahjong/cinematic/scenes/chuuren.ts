import * as THREE from "three";
import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { createSet } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { createTitle } from "@/features/perabel/games/mahjong/cinematic/core/title";
import { patch } from "@/features/perabel/games/mahjong/cinematic/materials/patch";
import { createHall } from "@/features/perabel/games/mahjong/cinematic/models/halls";
import { createLotus } from "@/features/perabel/games/mahjong/cinematic/models/lotus";
import type { Lying } from "@/features/perabel/games/mahjong/cinematic/models/tiles";
import { createWater } from "@/features/perabel/games/mahjong/cinematic/models/water";
import { createClouds } from "@/features/perabel/games/mahjong/cinematic/particles/clouds";
import { createRibbon } from "@/features/perabel/games/mahjong/cinematic/particles/ribbon";
import { createShafts } from "@/features/perabel/games/mahjong/cinematic/particles/shafts";
import { createSwarm } from "@/features/perabel/games/mahjong/cinematic/particles/swarm";
import { createOpening, DOWN, dropped, fan, shade, strike, titles } from "@/features/perabel/games/mahjong/cinematic/scenes/common";
import { chance, clamp, into, mix, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

const LAKE = 2.3, MEET = 7.0, NINE = 9;
const sky = /* glsl */ `
vec3 sky(vec3 way) {
  float up = way.y, front = max(0.0, -way.z), day = a.x; vec2 p = way.xz / (abs(up) + 0.16); float n = cxFbm(vec3(p * vec2(0.45, 1.1) + time * 0.02, 3.0));
  vec3 c = mix(mix(vec3(0.05, 0.15, 0.21), vec3(0.008, 0.022, 0.060), smoothstep(-0.02, 0.55, up)), mix(vec3(0.52, 0.36, 0.30), vec3(0.045, 0.085, 0.19), smoothstep(-0.05, 0.6, up)), day);
  c += mix(vec3(0.10, 0.22, 0.26), vec3(0.95, 0.60, 0.28), day) * pow(front, 7.0) * exp(-abs(up - 0.08) * 4.0) * (0.35 + day * 0.9); c += mix(vec3(0.07, 0.12, 0.17), vec3(0.75, 0.42, 0.30), day) * smoothstep(0.48, 0.78, n) * smoothstep(0.02, 0.25, up) * 0.55;
  vec3 q = way * 170.0, k = floor(q); float s = cxHash(k); c += step(0.9972, s) * smoothstep(0.5, 0.1, length(fract(q) - 0.5)) * (0.7 + 0.4 * sin(time * 2.0 + s * 900.0)) * smoothstep(0.1, 0.4, up) * (1.0 - day * 0.8) * 1.5;
  // The light of heaven stands behind the palace.
  float w = atan(way.x, -way.z), rays = cxNoise(vec3(w * 14.0, time * 0.1, 1.0)) * cxNoise(vec3(w * 33.0, -time * 0.14, 6.0)); c += vec3(1.0, 0.76, 0.42) * day * pow(front, 3.0) * rays * exp(-abs(w) * 1.6) * smoothstep(-0.02, 0.3, up) * 1.3;
  c += vec3(1.0, 0.82, 0.72) * pow(max(0.0, dot(way, normalize(vec3(-0.5, 0.6, 0.75)))), 11.0) * 1.5; return c;
}`;
/** Nine gates: the table turns to water, nine lotus flowers open one after another before a palace of heaven, and their lights become one golden flower. */
export const chuuren: Film = {
  shapes: ["palace"], length: 10,
  make(cine, hand, stock) {
    const narrow = cine.camera.aspect < 0.8, set = createSet(cine, {
      sky, ambient: 1, sun: { at: [-7, 11, 9], color: "#ffe9d6", power: 2.2, reach: 11 }, fog: { color: "#14303c", much: 0.01, from: 0, fall: 0.3 }, blows: [{ t: 0.55, much: 0.15, long: 0.3 }, { t: MEET, much: 0.35, long: 0.9 }], drift: 0.016,
      keys: [
        { t: 0, at: [-1.4, DOWN + 3.6, 5.2], look: [0, DOWN + 0.3, 0], fov: 42, tall: { at: [-1, DOWN + 7, 7.2], fov: 52 } }, { t: 1.5, at: [0.6, DOWN + 2.3, 4.6], look: [0.2, DOWN + 0.3, 0], fov: 42, tall: { at: [0.4, DOWN + 5.4, 6.4], fov: 52 } }, { t: 2.28, at: [0.8, DOWN + 1.5, 3.4], look: [0.4, DOWN + 0.2, -1], fov: 46 },
        { t: LAKE, cut: true, at: [-3.9, 0.55, 5.4], look: [-1.6, 0.7, 0], fov: 42, tall: { at: [-2.6, 0.6, 6.4], look: [-1.0, 0.8, 0], fov: 54 } }, { t: 3.9, at: [-1.6, 0.9, 5.6], look: [0.2, 0.75, 0], fov: 42, tall: { at: [-1, 1.0, 7], look: [0.2, 0.9, 0], fov: 54 } }, { t: 5.4, at: [1.8, 1.7, 7.6], look: [0.2, 1.3, -3], fov: 46, tall: { at: [1.2, 2.2, 10], look: [0, 1.7, -3], fov: 58 } },
        { t: 6.7, at: [0.6, 3.9, 9.4], look: [0, 1.5, -3], fov: 46, tall: { at: [0.5, 5.2, 13.5], look: [0, 2.2, -3], fov: 58 } }, { t: 7.9, at: [0, 4.1, 11.0], look: [0, 0.75, -3], fov: 48, tall: { at: [0, 5.6, 16], look: [0, 3.4, -3], fov: 58 } }, { t: 10, at: [-0.5, 4.3, 12.0], look: [0, 0.5, -3], fov: 48, tall: { at: [-0.4, 6, 17.5], look: [0, 3.6, -3], fov: 58 } },
      ],
    });
    const { scene } = set, suit = Math.floor((hand.tiles[0] ?? 0) / 36), nine = Array.from({ length: NINE }, (_, i) => hand.tiles.find((tile) => tile >> 2 === suit * 9 + i) ?? (suit * 9 + i) * 4), last = (hand.tiles.at(-1) ?? 0) >> 2, wet = { value: 0 }, pool = patch(new THREE.MeshStandardMaterial({ color: "#07161c", roughness: 0.55 }), { wet, time: set.time }, { head: `uniform float wet, time; float wave(vec2 p) { float h = 0.0; for (int i = 0; i < 9; i++) { vec2 c = vec2((float(i) - 4.0) * 0.98, 0.0); float d = distance(p, c), age = wet * 3.0 - float(i) * 0.05; if (age > 0.0) h += sin((d - age * 1.5) * 11.0) * exp(-cxSquare((d - age * 1.1) * 0.9)) / (1.0 + d); } return h; }`, color: "float water = smoothstep(0.0, 0.35, wet), h = wave(rest.xz); diffuseColor.rgb = mix(diffuseColor.rgb * (0.7 + 0.6 * cxNoise(rest * 60.0)), vec3(0.01, 0.05, 0.065), water);", rough: "roughnessFactor = mix(roughnessFactor, 0.06, water);", metal: "metalnessFactor = mix(metalnessFactor, 0.5, water);", bump: "high = h * 0.05 * water;", light: "totalEmissiveRadiance += vec3(0.25, 0.75, 0.85) * max(0.0, h) * water * 0.16;" });
    const opening = createOpening(set, nine, { glow: "#ffd9a0", skin: pool, lamp: "#e9fbff", power: 78 });
    const water = createWater(set, { deep: "#020d14", shallow: "#0a3440", calm: 0.5, sharp: 0.6 }), lotus = createLotus(set, NINE), heart = createLotus(set, 1, { pale: "#ffdf8e", deep: "#e98d1c", glow: "#ffb640" }), palace = createHall(set, stock, "palace", { glaze: "#a8701c", stone: "#c9c2b4", red: "#8d1d10" }); palace.group.position.set(0, 1.35, -31); palace.group.scale.setScalar(1.75);
    const clouds = createClouds(set, stock.clouds, Math.round(120 * set.tier.clouds), { sun: "#e8c3a6", sky: "#4a6476", ground: "#1c303c", thick: 0.9, fade: 2 }), shafts = createShafts(set, 12, { color: "#ffe6b4", fade: 1.4 }), trails = Array.from({ length: NINE }, () => createRibbon(set, 40, { color: "#ffc35c", core: "#fff4d2", glow: 0.9 })), lamp = new THREE.PointLight("#ffbe62", 0, 14, 1.5); scene.add(lamp); water.uniforms.sunTone.value.set("#ffdcae");
    // Where the nine stand: on a wide arc around the middle, the nearest at its ends
    const CENTRE = v3(0, 0, -2.4), spots = Array.from({ length: NINE }, (_, i) => { const w = (i + 0.5) / NINE * TAU, x = Math.sin(w) * (narrow ? 2.55 : 4.3), z = CENTRE.z - Math.cos(w) * (narrow ? 4.4 : 3.1); return v3(x, 0, z); }), order = [7, 1, 6, 2, 8, 0, 5, 3, 4], opens = (i: number) => 3.1 + order.indexOf(i) * 0.33;
    const motes = createSwarm(set, { count: 1300, look: "glow", uniforms: { centre: { value: CENTRE } }, move: "void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float u = fract(t * (0.07 + 0.06 * l.w) + l.z); at = vec3((l.x - 0.5) * 17.0, 0.1 + u * 5.0, (l.y - 0.5) * 15.0 - 3.0) + cxCurl(vec3(l.xy * 6.0, t * 0.2 + u)) * 0.5; size = (0.01 + 0.026 * l.w * l.w) * sin(u * 3.14); tone = vec4(mix(vec3(1.0, 0.82, 0.5), vec3(1.0, 0.66, 0.74), step(0.6, l.x)), 0.9); }" }), loose = createSwarm(set, { count: 260, look: "petal", glow: 0.1, drawn: 0, move: "void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float s = t - l.z * 0.5, u = s / 3.2; if (u < 0.0 || u > 1.0) { size = 0.0; return; } float w = l.x * 6.2832; at = vec3(0.0, 0.7, -2.4) + vec3(cos(w), 0.0, sin(w)) * (0.4 + 4.6 * (1.0 - exp(-s * 0.8)) * (0.3 + l.y)) + vec3(0.0, 2.6 * (1.0 - exp(-s * 1.4)) * (0.4 + l.w) - 0.32 * s * s, 0.0) + cxCurl(vec3(l.xyz * 5.0 + s * 0.3)) * 0.3; size = 0.07 + 0.08 * l.w; tone = vec4(mix(vec3(1.0, 0.66, 0.2), vec3(1.0, 0.86, 0.55), l.y), smoothstep(1.0, 0.8, u)); }" });
    const spot = v3(), b = v3(), plane = v3(), core = v3(CENTRE.x, 1.0, CENTRE.z), gold = new THREE.Color("#ffb44e"), title = createTitle(cine, titles(hand, "gold"), { from: 7.9, until: 10 });
    return {
      length: 10, stage: set, paint: set.paint, compile: set.compile, end: set.dispose,
      draw(t) {
        const below = t < LAKE, since = t - MEET, day = smooth(part(t, 4.0, 7.3)); set.begin(t); set.a.x = day; set.cover.value = shade(t, 10) * (1 - Math.exp(-(((t - LAKE) / 0.09) ** 2)) * 0.9); scene.environmentIntensity = below ? 0.35 : 0.85 + day * 0.25; set.sun.intensity = below ? 0.2 : 1.5 + day * 1.5; set.fog.set(mix(0.07, 0.42, day), mix(0.17, 0.31, day), mix(0.22, 0.27, day), below ? 0 : 0.011); set.fog.w = below ? 0 : 0.009; water.mesh.visible = palace.group.visible = !below;
        const row = smooth(part(t, 7.2, 7.95)), size = narrow ? 0.47 : 0.68, list: Lying[] = nine.map((tile, i) => { if (below) { const at = v3(fan(NINE, i) * 1.08, DOWN + 0.39, 0), own = tile >> 2 === last; return { ...(own ? dropped(t, 0.55, at) : { at }), turn: own ? ((d) => [-Math.PI / 2 + d.turn[0], 0, d.turn[2]] as [number, number, number])(dropped(t, 0.55, at)) : [-Math.PI / 2, 0, 0] as [number, number, number], glow: smooth(part(t, 1.1 + i * 0.05, 1.6 + i * 0.05)) * 0.22 }; } return { at: v3(fan(NINE, i) * size * 1.07, (narrow ? 4.1 : 2.75) + 0.05 * Math.sin(t * 1.3 + i) + (1 - row) * -0.8, 1.2), size: size * (0.4 + 0.6 * row) + (row ? 0 : -1), turn: [-0.14, (1 - row) * 2.4, 0], glow: 0.04 + 0.4 * (1 - row) }; }); if (!below && !row) list.length = 0;
        opening.draw(below, smooth(part(t, 0, 0.45)), list); wet.value = part(t, 0.7, 2.4);
        // --- Nine flowers rise, and open one after another.
        const give = smooth(part(t, 6.15, MEET)); for (let i = 0; i < NINE; i++) { const rise = out(part(t, 2.05 + order.indexOf(i) * 0.1, 3.5 + order.indexOf(i) * 0.1), 2), open = smooth(part(t, opens(i), opens(i) + 1.7)); spot.copy(spots[i]); spot.y = mix(-1.5, 0.1, rise) + 0.03 * Math.sin(t * 1.2 + i); lotus.put(i, spot, (narrow ? 0.86 : 1.08) * (0.55 + 0.45 * rise), 0.05 + 0.95 * open, 0.15 + open * (0.75 - 0.35 * give) + Math.exp(-(((t - opens(i) - 0.7) / 0.35) ** 2)) * 0.6, rise, -spot.y * 0 + 0.0); }
        // --- Their lights meet in the middle and the tenth flower is of gold.
        const great = out(part(t, 6.5, 7.6), 2), wide = smooth(part(t, MEET - 0.1, 8.3)); spot.copy(CENTRE); spot.y = mix(-2.6, 0.12, great); heart.put(0, spot, narrow ? 1.5 : 1.85, 0.05 + 0.95 * wide, 0.4 + 0.5 * wide + Math.exp(-Math.max(0, since) * 1.5) * (since > 0 ? 0.9 : 0), 0);
        trails.forEach((trail, i) => { const go = into(part(t, 5.9 + (i % 3) * 0.06, MEET), 1.7), from = spots[i]; trail.draw(below ? 0 : Math.min(1, go * 9) * (1 - part(t, MEET, MEET + 0.25)), (s, low, top) => { const u = clamp(go - (1 - s) * 0.3); b.copy(from).setY(0.5).lerp(core, u); const w = u * 4 + i, r = Math.sin(u * Math.PI) * 0.9; low.set(b.x + Math.cos(w) * r, b.y + Math.sin(u * Math.PI) * 2.3, b.z + Math.sin(w) * r); top.copy(low); const thin = 0.07 * s; low.y -= thin; top.y += thin; }); });
        palace.lit.value = smooth(part(t, 3.8, 6)) * 1.1; palace.shine.value = day * 0.5; palace.open(0);
        shafts.begin(); if (!below) { for (let i = 0; i < NINE; i++) { const on = smooth(part(t, opens(i) + 0.4, opens(i) + 1.3)) * (1 - give); if (on > 0.01) shafts.add(spot.copy(spots[i]).setY(0.25), b.copy(spots[i]).setY(5.5), 0.2, 0.65, on * 0.34); } if (since > -0.2) shafts.add(spot.copy(CENTRE).setY(0.3), b.copy(CENTRE).setY(11), 0.5, 1.9, 0.5 * wide); } shafts.end();
        water.rings(below ? [] : [...spots.map((at, i): [number, number, number, number] => [at.x, at.z, t - 2.15 - order.indexOf(i) * 0.1, 1.5]), [CENTRE.x, CENTRE.z, t - 6.6, 2.2], [CENTRE.x, CENTRE.z, since, 2.6]]); water.uniforms.glowAt.value.copy(CENTRE); water.uniforms.glowTone.value.copy(gold).multiplyScalar(0.02 + 0.22 * wide); lamp.position.copy(CENTRE).setY(1.5); lamp.intensity = below ? 0 : 3 + 20 * wide + 20 * (since > 0 ? Math.exp(-since * 2) : 0);
        motes.at(t, below ? 0 : 0.35 + 0.65 * day); loose.at(since, since > 0 ? 1 : 0);
        clouds.begin(); if (!below) for (let i = 0; i < clouds.most; i++) { const far = i % 3, x = (chance(i) - 0.5) * (far ? 74 : 30) + t * 0.15; spot.set(x, 0.2 + chance(i, 1) * (far ? 2.4 : 0.7), far ? -19 - chance(i, 2) * 22 : -8 - chance(i, 2) * 7); if (far && Math.abs(x) < 7 && spot.z > -29) spot.y -= 0.9; clouds.add({ at: spot.clone(), size: far ? 7 + 6 * chance(i, 3) : 3.5, kind: i, turn: (chance(i, 4) - 0.5) * 0.5, alpha: far ? 0.6 : 0.2 }); } clouds.end();
        if (below) set.sharp(spot.set(0.5, DOWN + 0.4, 0.4), 0.3); else set.sharp(t < 5 ? spot.set(0, 0.6, mix(1.2, -2, part(t, 3, 5))) : core, t < 5 ? 0.35 : 0.14);
        set.flat(core, plane); cine.bloom(0.36); cine.vignette(0.42); if (!below) cine.rays(0.02 + day * 0.05 + 0.1 * (since > 0 ? Math.exp(-since * 1.3) : 0), plane); strike(cine, plane, since, { much: 0.6, tone: "#ffe7b4", light: 0.1, long: 1.6 }); title(t);
      },
    };
  },
};
