import * as THREE from "three";
import { createSet } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { beats, track } from "@/features/perabel/games/mahjong/cinematic/core/time";
import { createTitle } from "@/features/perabel/games/mahjong/cinematic/core/title";
import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { createDragon, type Coat } from "@/features/perabel/games/mahjong/cinematic/models/dragon";
import { createTiles3D } from "@/features/perabel/games/mahjong/cinematic/models/tiles";
import { createClouds } from "@/features/perabel/games/mahjong/cinematic/particles/clouds";
import { createSwarm } from "@/features/perabel/games/mahjong/cinematic/particles/swarm";
import { noise3 } from "@/features/perabel/games/mahjong/cinematic/shaders/noise";
import { chance, clamp, mix, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { rail } from "@/features/perabel/games/mahjong/cinematic/core/rail";

const DOWN = -200, SKY = 2.15, ROAR = 6.75, OPEN = 7.1;
const sky = /* glsl */ `
vec3 sky(vec3 way) {
  float up = way.y, open = a.x; vec3 deep = mix(vec3(0.012, 0.02, 0.05), vec3(0.035, 0.07, 0.17), open), low = mix(vec3(0.05, 0.075, 0.13), vec3(0.44, 0.17, 0.06), open);
  vec3 c = mix(low, deep, smoothstep(-0.08, 0.36, up)); c = mix(c, mix(vec3(0.10, 0.14, 0.24), vec3(0.30, 0.13, 0.06), open) * (0.6 + 0.8 * cxFbm(way * 5.0 + 3.0)), smoothstep(-0.12, -0.4, up)); float sun = max(0.0, dot(way, normalize(vec3(0.0, 0.16, -1.0))));
  c += vec3(1.0, 0.62, 0.26) * (pow(sun, 6.0) * 0.26 + pow(sun, 60.0) * 0.9 + pow(sun, 1500.0) * 5.0) * (0.06 + open * 1.25);
  // Far clouds in two heights, torn apart where the light comes through.
  vec2 p = way.xz / (abs(up) + 0.16); float n = cxFbm(vec3(p * 0.75 + vec2(time * 0.02, 0.0), 2.0 + time * 0.02)), m = cxFbm(vec3(p * 1.9 - vec2(time * 0.035, 0.0), 7.0)); float hole = open * smoothstep(0.25, 1.0, sun) * 0.5, thick = smoothstep(0.42 + hole, 0.78 + hole, n * 0.75 + m * 0.35);
  vec3 lit = mix(vec3(0.07, 0.10, 0.17), vec3(0.95, 0.42, 0.17), open * (0.25 + 0.75 * sun)) * (0.45 + 1.1 * m); c = mix(c, lit, thick * 0.8 * smoothstep(-0.3, 0.05, up));
  float star = step(0.9975, cxHash(floor(way * 190.0))) * (1.0 - open) * smoothstep(0.1, 0.5, up) * (1.0 - thick); c += star * 0.8;
  // A cold moon from the left above keeps the shapes readable.
  c += vec3(0.5, 0.66, 1.0) * pow(max(0.0, dot(way, normalize(vec3(-0.6, 0.65, 0.5)))), 24.0) * 2.4 * (1.0 - open * 0.5); return c;
}`;
const COATS: Coat[] = [
  { skin: "#e9edf2", shade: "#5f6f86", belly: "#fff6e2", rim: "#f6e3b0", hair: "#8fa4bd", tip: "#ffffff", eye: "#7fd4ff", glow: "#a9d8ff", rough: 0.34, metal: 0.2 },
  { skin: "#0f8a5a", shade: "#02281b", belly: "#d8cf96", rim: "#ecc766", hair: "#06402c", tip: "#9df0b8", eye: "#ffe25a", glow: "#3dffa0", rough: 0.36, metal: 0.3 },
  { skin: "#b3170f", shade: "#2c0405", belly: "#e9b56a", rim: "#ffc257", hair: "#5a0a06", tip: "#ff9a3a", eye: "#ffd23d", glow: "#ff6a2a", rough: 0.36, metal: 0.3 },
];
const ENDS: [number, number, number][] = [[-3.5, 1.1, 5.2], [0, 3.9, 3.4], [3.5, 1.1, 5.2]];

/** The three dragons: white, green and red rise out of a sea of clouds, circle a burning pearl and roar together, until the sky opens. */
export const daisangen: Film = {
  shapes: ["dragon-head", "dragon-foot"], length: 10,
  make(cine, hand, stock) {
    const set = createSet(cine, {
      sky, ambient: 0.9, sun: { at: [-14, 15, 12], color: "#cfe0ff", power: 2.6, reach: 11 }, fog: { color: "#131c2e", glow: "#3a2210", much: 0.012, from: -4, fall: 0.06 },
      blows: [{ t: 0.62, much: 0.25, long: 0.25 }, { t: ROAR, much: 1, long: 1.1 }],
      keys: [
        { t: 0, at: [-2.5, DOWN + 2.3, 4.2], look: [0.25, DOWN + 0.45, 0], fov: 30, tall: { at: [-2, DOWN + 2.9, 6.2], fov: 36 } }, { t: 1.3, at: [-0.9, DOWN + 1.2, 3.5], look: [0, DOWN + 0.66, 0], fov: 29, tall: { at: [-0.9, DOWN + 1.5, 5.6], fov: 36 } }, { t: 2.14, at: [0, DOWN + 2.1, 2.4], look: [0, DOWN + 2.2, -1], fov: 40 },
        { t: SKY, cut: true, at: [-11, -2.4, 12], look: [-1, 0.5, 0], fov: 46, tall: { at: [-11, -2.4, 15], fov: 60 } }, { t: 3.9, at: [-3.5, -0.6, 15.5], look: [0, 1.4, 0], fov: 44, tall: { at: [-4, -0.6, 19], fov: 60 } }, { t: 5.4, at: [5.5, 2.4, 14.5], look: [0, 2.0, 0], fov: 42, tall: { at: [5, 2.4, 19], fov: 60 } },
        { t: 6.6, at: [0.8, 0.5, 14.8], look: [0, 2.3, 0], fov: 40, tall: { at: [0.5, 0.4, 20], look: [0, 2.6, 0], fov: 56 } }, { t: 7.3, at: [0, 0.3, 13.2], look: [0, 2.2, 0], fov: 41, tall: { at: [0, 0.2, 19], look: [0, 2.6, 0], fov: 56 } }, { t: 10, at: [-0.4, 1.0, 15.6], look: [0, 1.75, 0], fov: 41, tall: { at: [-0.3, 1, 21], look: [0, 2.8, 0], fov: 56 } },
      ],
    });
    const { scene } = set, clouds = createClouds(set, stock.clouds, Math.round(260 * set.tier.clouds), { sun: "#a9bddf", sky: "#2a3b5c", ground: "#0b111f", thick: 1.1, fade: 1.6, fog: "#131c2e", haze: 0.008 }), cold = new THREE.Color("#a9bddf"), warm = new THREE.Color("#ffd3a0"), coldSky = new THREE.Color("#2a3b5c"), warmSky = new THREE.Color("#5e3626");
    const dragons = COATS.map((coat, k) => createDragon(set, stock, coat, { size: 1.3, long: 14, stout: 1 - 0.03 * k }));
    // On a screen that stands on its end they stand above each other.
    const ends = cine.camera.aspect < 0.8 ? [[-1.5, -1.0, 6.4], [0.1, 4.0, 2.6], [1.3, 1.5, 4.6]] : ENDS;
    const ways = ends.map(([x, y, z], k) => {
      const turn = k === 1 ? -1 : 1, from = -Math.PI / 2 - turn * TAU * (k === 1 ? 1.02 : k ? 1.22 : 1.4), list: THREE.Vector3[] = [v3(Math.cos(from) * 10, -20, Math.sin(from) * 10), v3(Math.cos(from) * 9, -11, Math.sin(from) * 9)], STEPS = 9;
      for (let i = 0; i <= STEPS; i++) { const u = i / STEPS, a = mix(from, -Math.PI / 2 - x * 0.03, u), r = mix(8.2, 6.2, u) + Math.sin(u * 7 + k * 2) * 0.7; list.push(v3(Math.cos(a) * r, mix(-4.2, y + 1.4, smooth(clamp(u * 1.5))) + Math.sin(u * 9 + k * 2.1) * 1.3, Math.sin(a) * r)); }
      list.push(v3(x * 0.72, y + 0.9, -2.2), v3(x, y, z), v3(x * 0.99, y - 0.5, z + 3.2)); const curve = new THREE.CatmullRomCurve3(list, false, "centripetal"); return rail((s, to) => { curve.getPoint(s, to); }, 0, 1, 420);
    });
    // The pearl: milk and fire that turn under glass
    const light = new THREE.PointLight("#ffc27a", 0, 26, 1.6), pearlU = { time: set.time, power: { value: 0 } }, pearl = new THREE.Mesh(new THREE.SphereGeometry(0.92, 48, 32), new THREE.ShaderMaterial({ uniforms: pearlU, toneMapped: false,
      vertexShader: "varying vec3 n, v, p; void main() { p = position; vec4 q = modelViewMatrix * vec4(position, 1.0); v = -q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }",
      fragmentShader: `varying vec3 n, v, p; uniform float time, power; ${noise3} void main() { vec3 a = normalize(n), b = normalize(v); float f = pow(1.0 - max(0.0, dot(a, b)), 2.2); vec3 q = p * 1.5; q.xz = cxTurn(time * 0.7 + p.y * 1.4) * q.xz; float w = cxRidged(q + cxFbm(q * 1.4 + time * 0.25) * 1.5), fire = pow(w, 3.0); vec3 c = mix(vec3(0.5, 0.18, 0.05), vec3(1.0, 0.72, 0.36), w) * (0.35 + fire * 2.6) + vec3(1.0, 0.9, 0.72) * f * 1.6; c += vec3(1.0) * pow(max(0.0, dot(reflect(-b, a), normalize(vec3(-0.5, 0.7, 0.5)))), 60.0) * 3.0; gl_FragColor = vec4(c * power, 1.0); }` }));
    pearl.position.set(0, 1.5, 0); scene.add(pearl); light.position.copy(pearl.position); scene.add(light); const heart = { value: pearl.position };
    const lamp = new THREE.SpotLight("#ffe3b4", 0, 30, 0.5, 0.8, 1.4); lamp.position.set(2.5, DOWN + 7, 3.5); lamp.target.position.set(0, DOWN, 0); scene.add(lamp, lamp.target);
    const tiles = createTiles3D(set, [124, 128, 132], { glow: ["#bfe2ff", "#4dffa6", "#ff5a34"] }), floor = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshStandardMaterial({ color: "#070a0d", roughness: 0.28, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = DOWN; floor.receiveShadow = true; scene.add(floor);
    const gold = createSwarm(set, { count: 2600, look: "glow", drawn: 0.03, uniforms: { heart }, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float a = l.x * 6.2832 + t * (0.5 + l.y * 0.9), r = 1.3 + 7.5 * l.z * l.z, y = (l.w - 0.5) * (1.0 + r * 0.9); at = heart + vec3(cos(a) * r, y + sin(t * 0.8 + l.x * 20.0) * 0.4, sin(a) * r) + cxCurl(vec3(a, r, t * 0.3)) * 0.35; size = 0.02 + 0.045 * l.y * l.y; float pulse = 0.4 + 0.6 * sin(t * 2.0 + l.x * 60.0); tone = vec4(mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.85, 0.5), l.z), pulse * 0.9); }` });
    const spray = createSwarm(set, { count: 1300, look: "streak", drawn: 0.035, uniforms: { heart }, move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { vec3 d = ball(l); float life = 1.1 + l.z * 1.8, u = t / life; if (t < 0.0 || u > 1.0) { size = 0.0; return; } float go = (1.0 - exp(-t * 2.4)) * (3.0 + 11.0 * l.w); at = heart + d * (0.9 + go) + cxCurl(d * 3.0 + t) * 0.5 * u - vec3(0.0, t * t * 0.35, 0.0); size = (0.018 + 0.03 * l.x) * (1.0 - u); tone = vec4(mix(vec3(1.0, 0.9, 0.62), vec3(1.0, 0.36, 0.08), u), (1.0 - u) * 0.9); }` });
    const motes = createSwarm(set, { count: 260, look: "glow", move: `void move(float t, float i, vec4 l, inout vec3 at, inout float size, inout vec4 tone) { float u = fract(t * (0.12 + l.w * 0.2) + l.z), k = floor(l.x * 3.0) - 1.0; at = vec3(k * 1.12 + (l.y - 0.5) * 1.1, ${DOWN.toFixed(1)} + u * 2.6, (l.w - 0.5) * 0.8) + cxCurl(vec3(l.xy * 9.0, t * 0.5)) * 0.12; size = 0.012 + 0.018 * l.w; tone = vec4(k < -0.5 ? vec3(0.7, 0.86, 1.0) : k < 0.5 ? vec3(0.25, 1.0, 0.6) : vec3(1.0, 0.35, 0.15), sin(u * 3.14)); }` });
    const beat = beats([[ROAR, 0.12]]), open = track([OPEN - 0.3, 0], [OPEN + 1.1, 1]), title = createTitle(cine, hand.names.map((name, i) => ({ signs: i ? name : "大三元", label: hand.labels[i], ink: "gold" as const })), { from: 7.9, until: 10 }), spot = v3(), puff = v3(), plane = v3(), EYES = v3(0, 1.6, 30);
    const drive = track([SKY - 0.1, 0], [3.1, 0.34], [4.6, 0.62], [6.3, 0.925], [7.2, 0.942], [10, 0.965]);
    return {
      length: 10, stage: set, paint: set.paint, compile: set.compile, end: set.dispose,
      draw(real) {
        const t = beat(real), below = real < SKY, o = open(t); set.begin(real); set.a.x = o; set.cover.value = smooth(part(real, 0, 0.5)) * (1 - smooth(part(real, 9.55, 10)));
        set.sun.color.copy(cold).lerp(warm, o * 0.75); set.sun.intensity = below ? 0.35 : 2.4 + o * 0.9; scene.environmentIntensity = below ? 0.25 : 0.95 + o * 0.5; set.fog.set(mix(0.012, 0.12, o), mix(0.018, 0.05, o), mix(0.034, 0.03, o), below ? 0 : 0.012);
        // The three tiles on dark lacquer, the last one falls into its place
        for (const thing of [floor, lamp, lamp.target]) thing.visible = below; lamp.intensity = below ? 62 * smooth(part(real, 0, 0.6)) : 0; motes.at(real, below ? smooth(part(real, 0.7, 1.2)) : 0);
        const fall = part(real, 0.12, 0.62), land = Math.exp(-Math.max(0, real - 0.62) * 9) * (real > 0.62 ? 1 : 0), lit = (k: number) => smooth(part(real, 0.72 + k * 0.1, 1.3 + k * 0.1)) * 0.42 + part(real, 1.5, 2.1) * 0.9;
        tiles.draw(below ? [0, 1, 2].map((k) => ({ at: spot.clone().set((k - 1) * 1.12, DOWN + 0.67 + (k === 2 ? 2.6 * (1 - fall * fall) + Math.abs(Math.sin((real - 0.62) * 22)) * land * 0.05 : 0), 0), turn: k === 2 ? [0.5 * (1 - fall), -0.7 * (1 - fall), 0.16 * (1 - fall) + land * 0.03 * Math.sin(real * 50)] as [number, number, number] : [0, 0, 0] as [number, number, number], glow: lit(k) })) : []);
        // The sea of clouds; where the dragons break through it, it is thrown up, and the roar drives it away
        clouds.begin(); const push = out(part(t, ROAR, ROAR + 1.9), 2); (clouds.uniforms.sunColor.value as THREE.Color).copy(cold).lerp(warm, o).multiplyScalar(0.9 + o * 0.1); (clouds.uniforms.skyColor.value as THREE.Color).copy(coldSky).lerp(warmSky, o);
        if (below) { const rise = smooth(part(real, 1.35, SKY)); for (let i = 0; i < 40; i++) { const a = chance(i) * TAU, r = 1.4 + chance(i, 1) * 3.4; puff.set(Math.cos(a) * r, DOWN - 0.6 + rise * (1.2 + 3.2 * chance(i, 2)), Math.sin(a) * r * 0.7 + 0.5 * rise); clouds.add({ at: puff.clone(), size: 2 + 2.4 * chance(i, 3) + rise * 2, kind: i, turn: chance(i, 4) * 6 + real * 0.15, alpha: 0.16 * smooth(part(real, 0.2, 1.2)) + rise * 0.9 }); } clouds.glow(spot.set(0, DOWN + 0.8, 0.9), 2, new THREE.Color("#ffd9a0"), lit(1) * 0.9); }
        else {
          const veil = 1 - smooth(part(real, SKY, SKY + 0.55));
          for (let i = 0; i < clouds.most; i++) {
            const u = chance(i), a = chance(i, 1) * TAU + t * 0.02 * (1.4 - u), r = 2 + 34 * Math.sqrt(u), near = clamp(1 - r / 16); let y = -5.2 + chance(i, 2) * 1.9 - u * 1.4 + Math.sin(t * 0.7 + i) * 0.16, x = Math.cos(a) * r, z = Math.sin(a) * r - 6, size = 5.5 + 6 * chance(i, 3) + u * 5;
            const go = push * (5 + 9 * near); x += Math.cos(a) * go; z += Math.sin(a) * go; y -= push * near * 2.4; size *= 1 + push * 0.25;
            clouds.add({ at: puff.set(x, y, z).clone(), size, kind: i, turn: (chance(i, 4) - 0.5) * 1.1 + t * 0.02 * (i % 2 ? 1 : -1), alpha: 0.92 * clamp((set.camera.position.z - 1 - z) / 6) });
          }
          if (veil > 0) for (let i = 0; i < 14; i++) { puff.set((chance(i, 7) - 0.5) * 9, (chance(i, 8) - 0.5) * 5, -3 - chance(i, 9) * 3).applyMatrix4(set.camera.matrixWorld); clouds.add({ at: puff.clone(), size: 7 + part(real, SKY, SKY + 0.55) * 5, kind: i, turn: i, alpha: veil }); }
          clouds.glow(pearl.position, 3.6, new THREE.Color("#ffad5a"), pearlU.power.value * 1.5);
        }
        // The dragons
        const roar = smooth(part(t, ROAR - 0.35, ROAR - 0.02)) * (1 - smooth(part(t, ROAR + 1.5, ROAR + 2.3))), calm = smooth(part(t, 5.6, 6.5));
        dragons.forEach((dragon, k) => {
          dragon.group.visible = !below; if (below) return; const way = ways[k], late = [0.0, 0.16, 0.3][k], own = t - late * (1 - smooth(part(t, 4.5, 6.2))), at = way.length * drive(own);
          dragon.draw(t + k * 2.3, { way: (s, to) => { way.at(s, to); }, at, jaw: 0.12 + 0.08 * Math.sin(t * 1.7 + k * 2) + roar * 0.95, nod: roar * 0.22 - 0.06 * Math.sin(t * 1.3 + k), turn: 0.07 * Math.sin(t * 1.1 + k * 2), roll: 0.05 * Math.sin(t * 0.9 + k), wind: 0.75, glow: 0.05 + roar * 0.2, look: EYES, gaze: calm * 0.72 });
        });
        pearl.visible = !below; const power = smooth(part(t, 2.3, 3.6)) * (0.6 + 0.06 * Math.sin(t * 3)) + roar * 0.45; pearlU.power.value = power; light.intensity = below ? 0 : power * 60; pearl.scale.setScalar(0.85 + 0.15 * smooth(part(t, 2.3, 4)) + roar * 0.12); pearl.rotation.y = t * 0.5;
        gold.at(t, below ? 0 : smooth(part(t, 2.6, 4))); spray.at(t - ROAR, below || t < ROAR ? 0 : 1);
        clouds.end(); tiles.end(); if (below) set.sharp(spot.set(0.4, DOWN + 0.7, 0.3), 0.55); else set.sharp(spot.set(0, 2, 2.4), 0.35);
        set.flat(pearl.position, plane); cine.rays(below ? 0 : 0.08 + o * 0.12 + roar * 0.12, plane); cine.bloom(0.4); cine.vignette(0.5);
        const since = t - ROAR; if (since > 0 && since < 1.4) { cine.wave(plane, out(since / 1.4, 2) * cine.wide * 1.7, 0.075 * (1 - since / 1.4)); cine.split(1.1 * Math.exp(-since * 6)); cine.blaze(0.16 * Math.exp(-since * 7), "#ffdca8"); }
        title(real);
      },
    };
  },
};
