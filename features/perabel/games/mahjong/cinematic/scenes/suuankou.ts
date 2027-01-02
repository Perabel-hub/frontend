import * as THREE from "three";
import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { createSet } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { beats, track } from "@/features/perabel/games/mahjong/cinematic/core/time";
import { createTitle } from "@/features/perabel/games/mahjong/cinematic/core/title";
import { createLion } from "@/features/perabel/games/mahjong/cinematic/models/guardians";
import { stoneSkin } from "@/features/perabel/games/mahjong/cinematic/models/rocks";
import type { Lying } from "@/features/perabel/games/mahjong/cinematic/models/tiles";
import { createClouds } from "@/features/perabel/games/mahjong/cinematic/particles/clouds";
import { createSwarm } from "@/features/perabel/games/mahjong/cinematic/particles/swarm";
import { createOpening, DOWN, dropped, fan, shade, strike, titles } from "@/features/perabel/games/mahjong/cinematic/scenes/common";
import { chance, clamp, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

const DARK = 2.3, LOOK = 6.05, PRESS = 6.35, BURST = 6.85, SPOTS: [number, number][] = [[-5.3, -0.6], [-2.3, -4.2], [2.3, -4.2], [5.3, -0.6]], EYES = [3.55, 4.25, 4.9, 5.5];
const sky = /* glsl */ `
vec3 sky(vec3 way) {
  float up = way.y, s = max(0.0, dot(way, normalize(vec3(0.0, 0.35, -1.0)))); vec3 c = mix(vec3(0.014, 0.010, 0.026), vec3(0.004, 0.004, 0.010), smoothstep(0.0, 0.6, up)); float n = cxFbm(vec3(way.xz / (abs(up) + 0.3) * 1.1, time * 0.06));
  c += vec3(0.10, 0.045, 0.21) * pow(s, 4.0) * n * (0.5 + 2.6 * a.x) * (1.0 - a.y);
  // Moonlight from above and a cold border from behind, only to show the stone.
  c += (vec3(0.50, 0.58, 0.95) * pow(max(0.0, dot(way, normalize(vec3(-0.5, 0.62, 0.62)))), 9.0) * 1.5 + vec3(0.55, 0.40, 1.0) * pow(max(0.0, dot(way, normalize(vec3(0.25, 0.9, -0.38)))), 14.0) * 1.6) * (1.0 - 0.9 * a.y); return c;
}`;
/** Four hidden sets: the lights go out one after another, and in the dark four guardians of stone wake up. */
export const suuankou: Film = {
  shapes: ["lion0", "lion1", "lion2", "lion3"], length: 10,
  make(cine, hand, stock) {
    const set = createSet(cine, {
      sky, ambient: 1, sun: { at: [-5, 13, 5], color: "#8fa2e6", power: 1.5, reach: 9 }, fog: { color: "#07060f", glow: "#1a0f33", much: 0.045, from: 0, fall: 0.25 }, blows: [{ t: BURST, much: 0.9, long: 0.9 }], drift: 0.01,
      keys: [
        { t: 0, at: [0.4, DOWN + 4.4, 6.6], look: [0, DOWN + 0.3, 0.1], fov: 42, tall: { at: [0.4, DOWN + 9.4, 8.6], fov: 50 } }, { t: 2.0, at: [0.1, DOWN + 2.6, 4.0], look: [0, DOWN + 0.4, 0.9], fov: 40, tall: { at: [0.1, DOWN + 5, 6], fov: 48 } },
        { t: DARK, cut: true, at: [1.2, 0.5, 4.6], look: [-1.2, 2.2, -2], fov: 50, tall: { at: [1, 0.6, 6.4], fov: 56 } }, { t: 3.5, at: [-2.0, 1.1, 3.4], look: [-5.1, 2.7, -0.4], fov: 46, tall: { at: [-0.9, 0.9, 2.8], fov: 56 } }, { t: 4.25, at: [-1.0, 1.1, 1.4], look: [-2.3, 3.2, -4], fov: 46, tall: { at: [-0.4, 0.9, 2.6], fov: 52 } }, { t: 4.95, at: [1.0, 1.1, 1.4], look: [2.3, 3.2, -4], fov: 46, tall: { at: [0.4, 0.9, 2.6], fov: 52 } }, { t: 5.6, at: [2.0, 1.1, 3.4], look: [5.0, 2.7, -0.4], fov: 46, tall: { at: [0.9, 1.0, 3], fov: 56 } },
        { t: 6.25, at: [0.3, 0.9, 8.6], look: [0, 2.5, -1], fov: 44, tall: { at: [0.3, 1.6, 16], look: [0, 2.9, -1], fov: 62 } }, { t: BURST, at: [0, 1.0, 7.9], look: [0, 2.4, -1], fov: 43, tall: { at: [0, 1.7, 15], look: [0, 2.8, -1], fov: 62 } }, { t: 7.3, at: [0, 1.1, 9.4], look: [0, 2.4, -1], fov: 45, tall: { at: [0, 2, 17.5], look: [0, 3.2, -1], fov: 62 } }, { t: 10, at: [0, 1.3, 10.4], look: [0, 2.15, -1], fov: 45, tall: { at: [0, 2.3, 18.6], look: [0, 3.5, -1], fov: 62 } },
      ],
    });
    const { scene } = set, last = hand.tiles.at(-1)!, groups = Array.from({ length: 4 }, (_, k) => hand.tiles.slice(k * 3, k * 3 + 3)), shown = [...groups.flat(), last], opening = createOpening(set, shown, { glow: "#a86bff", floor: "#08070d", lamp: "#e8e2ff", power: 0 }), lamps = SPOTS.map((_, k) => { const lamp = new THREE.SpotLight(["#ffe6c2", "#ffe0b4", "#ffe6c2", "#ffdcae"][k], 0, 12, 0.34, 0.7, 1.2), x = (k % 2 ? 1 : -1) * 2.15, z = k < 2 ? -1.35 : 1.0; lamp.position.set(x * 1.1, DOWN + 6, z + 0.8); lamp.target.position.set(x, DOWN, z); scene.add(lamp, lamp.target); return { lamp, x, z }; }), own = new THREE.PointLight("#9a5cff", 0, 14, 1.5); scene.add(own);
    const lions = SPOTS.map(([x, z], k) => { const lion = createLion(set, stock, k as 0); const big = k === 1 || k === 2 ? 2.25 : 1.95; lion.group.position.set(x, 1.17 * big, z); lion.group.scale.setScalar(big); lion.group.rotation.y = Math.atan2(-x, 2.6 - z); return lion; });
    const run = { value: 0 }, press = { value: 0 }, floor = new THREE.Mesh(new THREE.CircleGeometry(34, 64).rotateX(-Math.PI / 2), stoneSkin("#3a3744", { run, press, time: set.time }, { head: "uniform float run, press, time;", color: "vec2 slab = rest.xz * 0.55; slab.x += 0.5 * mod(floor(slab.y), 2.0); vec2 gap = abs(fract(slab) - 0.5); float joint = smoothstep(0.475, 0.5, max(gap.x, gap.y)), r = length(rest.xz - vec2(0.0, 2.2)); vec3 v = vec3(rest.xz * 0.75, 1.0); float w = min(abs(cxFbm(v + cxNoise(v * 1.6)) - 0.47), abs(cxFbm(v * 2.1 + 7.0) - 0.47) * 1.8 + 0.003), crack = smoothstep(0.009, 0.002, w) * smoothstep(run * 9.0, run * 9.0 - 1.6, r + cxNoise(v) * 1.4); diffuseColor.rgb *= (1.0 - 0.7 * joint) * (1.0 - 0.8 * crack);", light: "float back1 = exp(-cxSquare((r - press * 11.0) * 0.9)) * step(0.001, press); totalEmissiveRadiance += vec3(0.50, 0.22, 1.0) * (crack * (1.5 + 0.6 * sin(time * 3.0 - r * 2.0)) + smoothstep(0.06, 0.0, w) * smoothstep(run * 9.0, run * 9.0 - 1.6, r) * 0.06) * (1.0 + 2.0 * back1);" })); floor.receiveShadow = true; scene.add(floor);
    const clouds = createClouds(set, stock.clouds, Math.round(110 * set.tier.clouds), { sun: "#3a3c66", sky: "#16142a", ground: "#07060c", thick: 0.75, fade: 1.3 }), violet = new THREE.Color("#8a4dff"), gather = { value: 0 }, spread = { value: 0 }, souls = createSwarm(set, { count: 1700, look: "glow", drawn: 0.025, uniforms: { gather, spread }, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float a1 = l.x * 6.2832 + t * 0.12 * (0.5 + l.w), r = 0.6 + 8.0 * sqrt(l.y), u = fract(t * (0.07 + 0.07 * l.w) + l.z); vec3 heart = vec3(0.0, 1.9, 2.2); at = vec3(cos(a1) * r, u * 4.6, sin(a1) * r * 0.8) + cxCurl(vec3(l.xy * 6.0, t * 0.3 + u)) * 0.4; at = mix(at, heart + (at - heart) * 0.06, gather); vec3 d = ball(l); at += d * spread * (2.0 + 9.0 * l.w); size = (0.01 + 0.022 * l.w * l.w) * sin(u * 3.14); tone = vec4(mix(vec3(0.45, 0.25, 1.0), vec3(0.85, 0.7, 1.0), l.y), 0.9); }` });
    const beat = beats([[BURST, 0.13]]), spot = v3(), plane = v3(), heart = v3(0, 1.9, 2.2), title = createTitle(cine, titles(hand, "violet"), { from: 7.9, until: 10 }), pressed = track([PRESS - 0.1, 0], [BURST - 0.08, 1], [BURST + 0.05, 0]);
    return {
      length: 10, stage: set, paint: set.paint, compile: set.compile, end: set.dispose,
      draw(real) {
        const t = beat(real), below = real < DARK, since = t - BURST, much = pressed(t), lit = since > 0 ? out(part(since, 0, 0.5)) : 0; set.begin(real); set.a.set(lit, much, 0, 0); set.cover.value = shade(real, 10) * (below ? 1 : smooth(part(real, DARK, DARK + 0.5))) * (below ? 1 - 0.9 * smooth(part(real, 2.1, DARK)) : 1); scene.environmentIntensity = below ? 0.1 : (2.1 + lit * 1.2) * (1 - 0.85 * much); set.sun.intensity = below ? 0 : (2.6 + lit * 1.4) * (1 - 0.9 * much); set.fog.w = below ? 0 : 0.045;
        // --- Four lights over four sets, which go out one after another
        const list: Lying[] = []; lamps.forEach(({ lamp, x, z }, k) => { const off = 0.72 + k * 0.33, on = part(real, 0, 0.35) * (1 - smooth(part(real, off, off + 0.1))) + 0.25 * Math.exp(-(((real - off - 0.16) / 0.03) ** 2)); lamp.visible = below; lamp.intensity = on * 75; if (below) for (let i = 0; i < 3; i++) list.push({ at: v3(x + fan(3, i) * 1.03, DOWN + 0.67, z), turn: [-0.05, 0, 0], glow: 0 }); });
        if (below) { const flip = dropped(real, 0.5, v3(0, DOWN + 0.67, 2.35)); list.push({ ...flip, glow: smooth(part(real, 1.75, 2.2)) * 0.9 }); } else { while (list.length < shown.length - 1) list.push({ at: v3(0, -60, 0), size: 0.01 }); list.push({ at: heart.clone().setY(1.9 + Math.sin(t * 1.2) * 0.04), size: 0.85, turn: [0, Math.sin(t * 0.7) * 0.25 * (1 - lit), 0], glow: 0.3 + 0.1 * Math.sin(t * 2.4) * (1 - much) + much * 0.5 }); }
        opening.draw(below, 0, list); own.position.copy(below ? spot.set(0, DOWN + 2.6, 4.2) : spot.set(heart.x, heart.y + 0.9, heart.z - 1.5)); own.intensity = below ? 9 * smooth(part(real, 1.6, 2.2)) : 9 + 3 * Math.sin(t * 2.4) + 30 * lit * Math.exp(-since * 0.7) + 20 * lit - much * 3;
        // --- Light runs through the floor and climbs into the stone; eye after eye opens
        floor.visible = !below; run.value = smooth(part(t, DARK + 0.2, 4.6)) * 0.85 + lit * 0.9; press.value = since > 0 ? out(part(since, 0, 1.4), 2) : 0;
        lions.forEach((lion, k) => { lion.group.visible = !below; if (below) return; const [x] = SPOTS[k], wake = EYES[k], back = smooth(part(t, LOOK, LOOK + 0.24)), mine = smooth(part(t, wake + 0.15, wake + 0.5)) * (1 - back), side = x < 0 ? 1 : -1; lion.draw({ crack: 0.02 + 0.8 * smooth(part(t, wake - 0.95, wake + 0.1)) + lit * 0.25, eyes: (0.15 * part(t, wake - 0.1, wake) + 0.85 * part(t, wake + 0.03, wake + 0.16)) * (1 - 0.7 * much) * (1 + lit * 0.5) + 0.3 * Math.exp(-Math.max(0, t - wake) * 4) * (t > wake ? 1 : 0), nod: -0.16 * mine + 0.14 * back - 0.2 * lit * Math.exp(-since * 0.5), look: side * 0.28 * mine }); });
        gather.value = much; spread.value = since > 0 ? out(part(since, 0, 1.6)) : 0; souls.at(t, below ? 0 : smooth(part(t, 2.6, 4)));
        clouds.begin(); if (!below) { for (let i = 0; i < clouds.most; i++) { const w = chance(i) * TAU + t * 0.03, r = (2.4 + 12 * chance(i, 1)) * (1 - 0.25 * much) + spread.value * 3; spot.set(Math.cos(w) * r, -0.3 + chance(i, 2) * 0.9, Math.sin(w) * r - 1); clouds.add({ at: spot.clone(), size: 2.6 + 3 * chance(i, 3), kind: i, turn: chance(i, 4) * 6 + t * 0.04, alpha: 0.5 * clamp((set.camera.position.z - 1 - spot.z) / 4) }); } clouds.glow(heart, 2.2, violet, 0.7 + lit * 2.2 * Math.exp(-since * 0.5)); clouds.glow(spot.set(0, 0.3, -5), 4, violet, run.value * 0.5 + lit * 0.8); } clouds.end();
        if (below) set.sharp(spot.set(0, DOWN + 0.7, 1.6), 0.3); else set.sharp(t > 3 && t < 5.9 ? spot.set(SPOTS[t < 3.9 ? 0 : t < 4.6 ? 1 : t < 5.25 ? 2 : 3][0], 3.2, SPOTS[t < 3.9 ? 0 : t < 4.6 ? 1 : t < 5.25 ? 2 : 3][1]) : heart, 0.28);
        set.flat(heart, plane); cine.bloom(0.44); cine.vignette(0.55 + much * 0.35); cine.rays(lit * 0.1 * Math.exp(-since * 0.5), plane); if (much > 0.01) cine.pull(plane, cine.high * 1.5, 0.11 * much); strike(cine, plane, since, { much: 1.2, tone: "#c9a8ff", light: 0.1 }); title(real);
      },
    };
  },
};
