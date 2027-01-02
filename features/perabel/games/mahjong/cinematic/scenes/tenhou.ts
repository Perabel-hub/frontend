import * as THREE from "three";
import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { createSet } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { path, track } from "@/features/perabel/games/mahjong/cinematic/core/time";
import { createTitle } from "@/features/perabel/games/mahjong/cinematic/core/title";
import { createFeathers, createPhoenix, type Plumage } from "@/features/perabel/games/mahjong/cinematic/models/phoenix";
import type { Lying } from "@/features/perabel/games/mahjong/cinematic/models/tiles";
import { createClouds } from "@/features/perabel/games/mahjong/cinematic/particles/clouds";
import { createShafts } from "@/features/perabel/games/mahjong/cinematic/particles/shafts";
import { createSwarm } from "@/features/perabel/games/mahjong/cinematic/particles/swarm";
import { createOpening, DOWN, dragged, facing, fan, near, shade, titles, veil } from "@/features/perabel/games/mahjong/cinematic/scenes/common";
import { chance, clamp, held, mix, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

const SKY = 2.5, TOUCH = 1.28, OPEN = 6.7;
export const GOLDEN: Plumage = { root: "#4a1206", mid: "#b8480c", tip: "#f2a62c", rim: "#ffe19a", glow: "#ff9a35", eye: "#1f8f7c", ring: "#ffd76a", metal: 0.55, rough: 0.34 };
const sky = /* glsl */ `
vec3 sky(vec3 way) {
  float up = way.y, dawn = a.x; vec3 sunTo = normalize(vec3(0.0, mix(-0.03, 0.10, dawn), -1.0)); float s = max(0.0, dot(way, sunTo)), flat1 = length(way.xz);
  vec3 high = mix(vec3(0.016, 0.03, 0.085), vec3(0.10, 0.23, 0.44), dawn), mid1 = mix(vec3(0.07, 0.07, 0.16), vec3(0.62, 0.45, 0.40), dawn), low = mix(vec3(0.20, 0.11, 0.13), vec3(1.0, 0.55, 0.24), dawn);
  vec3 c = mix(low, mid1, smoothstep(-0.02, 0.2, up)); c = mix(c, high, smoothstep(0.1, 0.6, up)); c = mix(c, mix(vec3(0.07, 0.08, 0.14), vec3(0.55, 0.36, 0.27), dawn), smoothstep(-0.02, -0.25, up));
  c += vec3(1.0, 0.66, 0.32) * (pow(s, 8.0) * 0.38 + pow(s, 90.0) * 0.8 + smoothstep(0.99925, 0.99955, s) * 5.0) * (0.12 + dawn);
  vec2 p = way.xz / (abs(up) + 0.13); float n = cxFbm(vec3(p * vec2(0.35, 1.1) + vec2(time * 0.01, 0.0), 3.0)), m = cxFbm(vec3(p * vec2(1.2, 4.0), 8.0)); float veil1 = smoothstep(0.42, 0.75, n * 0.7 + m * 0.4) * smoothstep(0.02, 0.2, up);
  c = mix(c, mix(vec3(0.16, 0.15, 0.25), vec3(1.25, 0.74, 0.46), dawn * (0.35 + 0.65 * s)), veil1 * 0.62); c += step(0.998, cxHash(floor(way * 210.0))) * (1.0 - dawn) * smoothstep(0.15, 0.5, up) * 0.7;
  c += vec3(1.0, 0.86, 0.7) * pow(max(0.0, dot(way, normalize(vec3(0.5, 0.6, 0.7)))), 14.0) * (0.35 + 1.3 * dawn); return c;
}`;
/** The blessing of heaven: all is still, a golden feather falls on the hand, and above the clouds the phoenix brings the morning. */
export const tenhou: Film = {
  shapes: ["phoenix"], length: 10,
  make(cine, hand, stock) {
    const end = hand.tiles.length > 13 && cine.camera.aspect >= 0.8 ? 6.6 : 2; const set = createSet(cine, {
      sky, ambient: 1, sun: { at: [5, 9, 12], color: "#ffe2bd", power: 2.4, reach: 9 }, fog: { color: "#6a4a48", glow: "#a05a28", much: 0.004, from: -3, fall: 0.1 }, drift: 0.012,
      keys: [
        { t: 0, at: [end - 2.6, DOWN + 2.3, 5.0], look: [end - 0.5, DOWN + 1.9, 0], fov: 46, tall: { at: [1, DOWN + 4, 12], look: [0, DOWN + 2, 0], fov: 46 } }, { t: 1.3, at: [end - 1.9, DOWN + 1.5, 4.4], look: [end - 0.5, DOWN + 0.95, 0], fov: 38, tall: { at: [0.5, DOWN + 3.2, 12.5], look: [0, DOWN + 1, 0], fov: 46 } }, { t: 1.95, at: [0.2, DOWN + 2.2, 9.6], look: [0, DOWN + 1.4, 0], fov: 46, tall: { at: [0.2, DOWN + 2, 12], look: [0, DOWN + 2, 0], fov: 50 } }, { t: 2.48, at: [0, DOWN + 2.0, 8.4], look: [0, DOWN + 11, 0], fov: 56 },
        { t: SKY, cut: true, at: [0.8, -3.2, 15], look: [0, 5, -20], fov: 50, tall: { fov: 62 } }, { t: 3.8, at: [-1.5, 0.2, 15], look: [0.5, 2.6, -8], fov: 46, tall: { fov: 60 } }, { t: 5.2, at: [3.2, 1.6, 14], look: [0, 2.0, 0], fov: 44, tall: { at: [2.6, 1.6, 17], fov: 60 } }, { t: 6.7, at: [0.6, 0.9, 13.6], look: [0, 2.7, 0], fov: 42, tall: { at: [0.4, 0.8, 19], look: [0, 2.5, 0], fov: 56 } }, { t: 10, at: [-0.3, 1.5, 15.2], look: [0, 2.35, 0], fov: 42, tall: { at: [-0.2, 1.3, 21], look: [0, 2.9, 0], fov: 56 } },
      ],
    });
    const { scene } = set, n = hand.tiles.length, opening = createOpening(set, hand.tiles, { glow: "#ffb845", lamp: "#ffe9c8", power: 58 }), bird = createPhoenix(set, stock, GOLDEN, { long: 6.4 }), feathers = createFeathers(set, GOLDEN, 26), clouds = createClouds(set, stock.clouds, Math.round(270 * set.tier.clouds), { sun: "#ffdcb8", sky: "#5a5f86", ground: "#3a2530", thick: 1.05, fade: 1.8, fog: "#8a5f58", haze: 0.006 }), shafts = createShafts(set, 9, { color: "#ffcf8a", fade: 2.5 });
    const light = new THREE.PointLight("#ffb45a", 0, 20, 1.5); scene.add(light); const heart = { value: v3() }, dust = createSwarm(set, { count: 1700, look: "glow", uniforms: { heart }, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float age = l.z * 4.5 + fract(l.w * 9.0 + t * 0.2) * 1.0, u = fract(t * 0.16 + l.x); at = heart + vec3((l.x - 0.5) * 9.0, 4.0 - u * 9.0, (l.y - 0.5) * 6.0) + cxCurl(vec3(l.xy * 6.0, t * 0.35 + u * 2.0)) * 0.7; size = (0.012 + 0.03 * l.w * l.w) * sin(u * 3.14); tone = vec4(mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.92, 0.68), l.y), 0.5 + 0.5 * sin(t * 3.0 + l.x * 80.0)); }` });
    const fleck = createSwarm(set, { count: 260, look: "glow", move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float u = fract(t * (0.2 + 0.25 * l.w) + l.z); at = vec3((l.x - 0.5) * 11.0, ${DOWN}.0 + 0.2 + u * 5.0, (l.y - 0.5) * 1.6) + cxCurl(vec3(l.xy * 9.0, t * 0.5)) * 0.2; size = (0.01 + 0.02 * l.w) * sin(u * 3.14); tone = vec4(1.0, 0.75, 0.35, 1.0); }` });
    const way = path([SKY, 1, -9, -46], [3.3, 7, 0.5, -28], [4.1, 6.2, 5.4, -7], [4.8, -3.4, 5.2, -1.5], [5.5, -5.4, 2.0, -4.5], [6.2, -1.4, 2.6, -3.4], [6.8, 0, 3.5, -2], [10, 0, 3.75, -2]), dawn = track([SKY, 0], [5.6, 0.45], [7.4, 1]), a = v3(), b = v3(), c = v3(), d = v3(), spot = v3(), plane = v3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), stand = facing(v3(0, 0.9, 0.62), v3(0, 0.62, -0.9)), title = createTitle(cine, titles(hand, "gold"), { from: 7.9, until: 10 }), tall = () => cine.camera.aspect < 0.8;
    // Its wings beat slower and slower; once they are open they only carry.
    const beatOf = (t: number) => t < 6 ? 1.15 * t : 6.9 + (1.15 * (1 - Math.exp(-(t - 6) * 0.9)) / 0.9) * 0.9 + (t - 6) * 0.28;
    return {
      length: 10, stage: set, paint: set.paint, compile: set.compile, end: set.dispose,
      draw(t) {
        const below = t < SKY, light1 = dawn(t); set.begin(t); set.a.x = light1; set.cover.value = shade(t, 10); scene.environmentIntensity = below ? 0.22 : 0.75 + light1 * 0.45; set.sun.intensity = below ? 0.25 : 1.2 + light1 * 2; set.fog.w = below ? 0 : 0.0035; const list: Lying[] = [];
        feathers.begin(); feathers.glowing.value = 0.55;
        // The hand stands in a row, and everything holds its breath until the feather touches it.
        if (below) {
          const run = (i: number) => Math.exp(-(((t - TOUCH - 0.05 - (n - 1 - i) * 0.032) / 0.16) ** 2)) * 0.9 + smooth(part(t, TOUCH + (n - 1 - i) * 0.032, TOUCH + 0.5)) * 0.5, wide = tall() ? 7 : n;
          for (let i = 0; i < n; i++) { const row = tall() ? Math.floor(i / 7) : 0, k = tall() ? i % 7 : i; list.push({ at: v3(fan(Math.min(wide, n), k) * 1.02, DOWN + 0.67, row * 1.6), turn: [-0.05, 0, 0], glow: t < TOUCH ? 0 : run(i) }); }
          const last = list[n - 1].at, u = part(t, 0.1, TOUCH), swing = (1 - u) ** 0.8; spot.set(last.x + Math.sin(u * 8.5) * 1.5 * swing, last.y + 0.7 + (1 - u) * 2.2 + Math.abs(Math.cos(u * 8.5)) * 0.35 * swing, last.z + 0.25); q.setFromEuler(e.set(1.35 - 0.3 * u, 0.5 * Math.cos(u * 8.5), -1.2 + Math.cos(u * 8.5) * 0.75 * swing, "YXZ")); if (t > TOUCH) spot.y -= 0; feathers.add(spot, q, 1.55 * (1 - smooth(part(t, TOUCH + 0.25, TOUCH + 0.9)))); opening.light.target.position.x = mix(last.x, 0, smooth(part(t, 1.3, 2))); light.position.copy(spot); light.intensity = 5 + 24 * held(t, TOUCH, TOUCH + 0.2, 2.2, 2.6);
        } else {
          // Gold runs out of the clouds and becomes the hand below the bird.
          const rows = tall() ? 2 : 1, per = Math.ceil(n / rows), size = tall() ? 0.62 : 0.74;
          for (let i = 0; i < n; i++) { const late = 5.1 + 0.07 * Math.abs(fan(n, i)), u = out(part(t, late, late + 1.25), 3); if (u <= 0) continue; const row = Math.floor(i / per), x = fan(row ? n - per : per, i % per) * size * 1.06; a.set(x * 2.8 + Math.sin(i * 2.1) * 2, -7 - chance(i) * 2, 4 + chance(i, 2) * 3); b.set(x, (tall() ? 0.3 : 1.1) - row * size * 1.42 + Math.sin(t * 1.3 + i * 0.5) * 0.05, 3.2); list.push({ at: a.lerp(b, u).clone(), size, turn: [(1 - u) * 5 - 0.08, (1 - u) * 3, (1 - u) * 2], glow: 0.05 + 0.6 * Math.exp(-Math.max(0, t - late - 1.1) * 2) * u }); }
        }
        opening.draw(below, smooth(part(t, 0, 0.5)) * (1.5 - 0.6 * smooth(part(t, 0.5, 1.2)) + 0.35 * part(t, TOUCH, 2)), list); fleck.at(t, below ? smooth(part(t, TOUCH + 0.1, TOUCH + 0.6)) : 0);
        // --- The phoenix
        bird.group.visible = !below;
        if (!below) {
          way(t, spot); way(t + 0.05, a); way(t - 0.05, b); c.subVectors(a, b); way(t + 0.3, a); way(t - 0.3, b); d.copy(a).add(b).addScaledVector(spot, -2); const calm = smooth(part(t, 5.9, 6.75)); d.multiplyScalar(0.55).setY(d.y * 0.2 + 1).normalize(); if (c.lengthSq() < 1e-6) c.set(0, 0, 1); facing(c.normalize(), d, q).slerp(stand, calm); q.multiply(q2.setFromEuler(e.set(Math.sin(t * 1.1) * 0.03, 0, Math.sin(t * 0.8) * 0.03)));
          const show = smooth(part(t, 6.3, 7.1)), force = mix(1, 0.55, show) * (1 - 0.35 * held(t, 4.1, 4.5, 5.1, 5.6)); bird.draw(t, { at: spot, turn: q, size: tall() ? 1.5 : 1.72, beat: beatOf(t), force, spread: 1, neck: calm * 1.1, look: 0.25 * Math.sin(t * 0.7) * calm, nod: calm * 0.9, wind: dragged(way, t, q), glow: 0.14 + 0.42 * show + 0.25 * Math.exp(-Math.max(0, t - OPEN) * 2) * (t > OPEN ? 1 : 0), fan: 0.9 + 0.8 * show });
          heart.value.copy(spot); light.position.copy(spot).add(a.set(0, -1, 3)); light.intensity = 26 + 22 * show;
          for (let i = 1; i < 22; i++) { const begin = 4 + chance(i, 1) * 4, u = part(t, begin, begin + 5); if (!u) continue; way(Math.min(begin, 7), a); const s = Math.sin(t * 1.9 + i * 2), x = a.x + (chance(i, 2) - 0.5) * 9; feathers.add(b.set(x + s * 0.55, a.y + 1.5 - u * 7.5 + Math.abs(s) * 0.25, a.z + 2.5 + chance(i, 4) * 4), q2.setFromEuler(e.set(0.35 + 0.3 * Math.sin(i), t * 0.5 + i, Math.cos(t * 1.9 + i * 2) * 0.8 - 1.3)), 0.55 + 0.4 * chance(i, 5)); }
        }
        feathers.end(); dust.at(t, below ? 0 : smooth(part(t, 3.2, 5)));
        // --- The sea of clouds parts before the sun
        clouds.begin(); const way1 = smooth(part(t, 3.4, 7)); (clouds.uniforms.sunColor.value as THREE.Color).set("#7e86b4").lerp(new THREE.Color("#ffd9b0"), light1); (clouds.uniforms.skyColor.value as THREE.Color).set("#2c3560").lerp(new THREE.Color("#8d7f9c"), light1);
        if (!below) for (let i = 0; i < clouds.most; i++) { const u = chance(i), x = (chance(i, 1) - 0.5) * (30 + 55 * u), z = 9 - u * 70 + Math.sin(i) * 2, side = Math.sign(x || 1), gap = Math.exp(-((x / (5 + u * 9)) ** 2)) * way1; spot.set(x + side * gap * (4 + u * 5) + t * 0.18, -5.6 + chance(i, 2) * 2.3 - u * 1.2 - gap * 1.6 + Math.sin(t * 0.5 + i) * 0.14, z); clouds.add({ at: spot.clone(), size: 5 + 6 * chance(i, 3) + u * 9, kind: i, turn: (chance(i, 4) - 0.5) * 0.9, alpha: 0.9 * near(z, set, 5) * (1 - 0.75 * smooth(part(z, 1, 4)) * way1) }); }
        veil(set, clouds, t, SKY, { before: 0.45, after: 0.9 }); if (!below) clouds.glow(heart.value, 4.5, new THREE.Color("#ffab55"), 0.55); clouds.end();
        shafts.begin(); if (below) { const u = smooth(part(t, TOUCH + 0.1, SKY)); shafts.add(a.set(0, DOWN + 16, -1), b.set(0, DOWN - 2, 0), 1 + u * 2, 3.5 + u * 5, u * 0.55); } else for (let i = 0; i < 7; i++) shafts.add(a.set(fan(7, i) * 2.6, 3.5, -34), b.set(fan(7, i) * 9 + sway1(t, i), -3 + chance(i, 5) * 3, 14), 0.5, 2.6 + chance(i, 6) * 2, light1 * 0.16); shafts.end();
        opening.tiles.end(); if (below) set.sharp(spot.set(0, DOWN + 0.7, 0.3), 0.3); else set.sharp(heart.value, 0.28); set.flat(spot.set(0, 2.5, -30), plane); cine.rays(below ? 0 : light1 * 0.12, plane); cine.bloom(0.36); cine.vignette(0.42);
        // One soft wave when the wings have opened; nothing bursts here.
        const since = t - OPEN; if (since > 0 && since < 2) { set.flat(heart.value, plane); cine.wave(plane, out(since / 2, 2) * cine.wide * 1.6, 0.025 * (1 - since / 2)); } cine.blaze(0.05 * clamp(1 - Math.abs(t - SKY) * 3), "#ffe9c4"); title(t);
      },
    };
  },
};
const sway1 = (t: number, i: number) => Math.sin(t * 0.3 + i * TAU / 7) * 1.5;
