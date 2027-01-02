import { around, many, midOf } from "@/features/perabel/solo/blocks/arcade/fx/common";
import type { Full, Play, Stage } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const NEON = ["#35e6ff", "#ff4fb4", "#ffd23f", "#8a6bff"];
/** Every block falls apart into eight pieces of its own colour, from the middle of the row outwards, and they jump on the edge of the machine. */
function shatter(stage: Stage, rows: readonly Full[], strength: number) {
  const { luck, piece, each, share } = stage;
  each(rows, 1, (_, at, color, column) => {
    const y = Math.floor(at), wait = Math.abs(column - 4.5) * .016, force = .7 + strength * .55;
    for (let i = 0; i < 8; i++) {
      if (!luck.chance(.35 + share * .65)) continue;
      const a = i & 1 ? .25 : -.25, b = i & 2 ? .25 : -.25, c = i & 4 ? .25 : -.25;
      piece({ shape: "cube", stuff: "plastic", x: column + .5 + a, y: y + .5 + b, z: c - .8, vx: ((column - 4.5) * luck.near(.9, .3) + a * luck.near(20, .3) + luck.bell() * 1.6) * force, vy: (4 + b * 22 + luck.span(0, 6)) * force, vz: luck.span(4, 15) * force, size: luck.near(.37, .12), life: luck.span(.6, 1) + strength * .35, wait, fall: 34, spin: luck.bell() * 1.3, color, floor: { y: -1, bounce: luck.span(.25, .5), slide: .7, most: 1 } });
    }
  });
}
/** Neon and high voltage: current breaks out of the rows, and an empty board makes light run through the whole machine. */
export const arcade: Play = {
  light: { from: [-.3, .6, .75], sun: 0xfff0e2, sky: 0x6a5cff, ground: 0x3a1040 },
  shapes: { cube: 900, prism: 60 },
  clear: shatter,
  sheets: {
    bolts: { light: true, many: 2, order: 6, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        vec2 q = p * wide * 0.5; vec3 sum = vec3(0.0); float beat = floor(age * 26.0);
        for (int i = 0; i < 9; i++) {
          float k = float(i), luck = hash1(vec2(k, seed * 91.0)), start = luck * 0.35; if (u < start) continue;
          float a = (k + 0.7 * hash1(vec2(k * 3.1, seed * 17.0))) / 9.0 * 6.283, far = (5.5 + 8.0 * luck) * smoothstep(start, start + 0.16, u); vec2 way = vec2(cos(a), sin(a)); float s = dot(q, way), c = dot(q, vec2(-way.y, way.x));
          if (s < 0.0) continue;
          float bend = (blur2(vec2(s * 0.55 + k * 9.0, beat * 1.7 + k)) - 0.5) * 2.6 + (blur2(vec2(s * 2.3 + k * 5.0, beat * 3.1)) - 0.5) * 0.9, d = abs(c - bend * smoothstep(0.0, 2.5, s));
          float fork = abs(c - bend * smoothstep(0.0, 2.5, s) - (s - far * 0.45) * (luck - 0.5) * 1.8) + step(s, far * 0.45) * 9.0, on = step(0.3, hash1(vec2(beat, k))) * (1.0 - smoothstep(far * 0.75, far, s));
          sum += (mix(tone, tone2, step(0.5, luck)) * (0.05 / (d + 0.03) + 0.022 / (fork + 0.03)) + vec3(1.0) * 0.016 / (d * d + 0.012)) * on * 0.55;
        }
        return vec4(sum * 1.5, (1.0 - smoothstep(0.55, 1.0, u)) * (1.0 - smoothstep(0.8, 1.0, max(abs(p.x), abs(p.y)))));
      }` },
    // Light that runs around the frame of the machine, pulse after pulse
    current: { light: true, many: 2, order: 6, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        vec2 q = p * wide * 0.5, box = vec2(11.5, 11.8) , d2 = abs(q) - box; float d = abs(length(max(d2, 0.0)) + min(max(d2.x, d2.y), 0.0));
        float way = abs(q.x) * box.y > abs(q.y) * box.x ? (q.x > 0.0 ? 0.25 + q.y / box.y * 0.125 : 0.75 - q.y / box.y * 0.125) : (q.y > 0.0 ? 0.5 - q.x / box.x * 0.125 : 1.0 + q.x / box.x * 0.125);
        float sum = 0.0; vec3 color = vec3(0.0);
        for (int i = 0; i < 4; i++) { float k = float(i), head = fract(u * 2.2 + k * 0.25), back = fract(head - way), lit = exp(-back * 9.0) * smoothstep(0.0, 0.01, back); color += (0.55 + 0.45 * cos(6.283 * (k * 0.25 + u) + vec3(0.0, 2.1, 4.2))) * lit; }
        float halo = 0.09 / (d + 0.07) + 0.03 / (d * d + 0.03); return vec4(mix(tone, color * 1.6, tone2.r) * halo * (0.35 + color.r + color.g + color.b) * 0.5, smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.7, 1.0, u)) * (1.0 - smoothstep(0.85, 1.0, max(abs(p.x), abs(p.y)))));
      }` },
    // White light falls into a prism and leaves it as a fan of colours
    prism: { light: true, order: 6, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        vec2 q = p * wide * 0.5; float r = length(q), a = atan(q.y, q.x), open = smoothstep(0.08, 0.45, u); vec3 sum = vec3(0.0);
        for (int i = 0; i < 2; i++) { float side = float(i) * 3.14159, c = atan(sin(a - side - u * 0.9 - 0.35), cos(a - side - u * 0.9 - 0.35)) / (0.16 + 0.55 * open); if (abs(c) < 1.0) { vec3 hue = clamp(abs(fract(c * 0.42 + 0.5 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); float stripes = 0.72 + 0.28 * sin(c * 38.0 + blur2(vec2(r * 0.5, age * 3.0)) * 4.0); sum += hue * stripes * (1.0 - c * c) * smoothstep(0.5, 2.2, r) * exp(-r * 0.085); } }
        float line = exp(-abs(q.x) * 7.0) * (1.0 - smoothstep(0.25, 0.6, u)) * 0.9; sum += vec3(1.0) * (line + 0.35 * exp(-r * r * 1.6));
        return vec4(sum * 1.1, (1.0 - smoothstep(0.55, 1.0, u)) * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.75, 1.0, length(p))));
      }` },
  },
  four(stage, rows) {
    const { luck, mote, sheet, flash, each } = stage, y = midOf(rows);
    sheet("bolts", { x: 5, y, w: 30, h: 30, life: .85, wait: .02, tone: "#35e6ff", tone2: "#ff4fb4" });
    sheet("current", { x: 5, y: 10, w: 34, h: 34, life: .95, wait: .12, tone: "#59d8ff", tone2: "#000000", much: .9 });
    flash(5, y, "#7be9ff", 1, .22); flash(5, y, "#ff6ac8", .8, .3, .16); flash(5, y, "#8fdcff", .6, .25, .36);
    // Current leaves the rows as sparks that hit the edge of the machine and spring off it.
    each(rows, 3.4 * stage.share, (x, at) => {
      const fast = luck.small(5, 30, 1.6), a = luck.span(0, 6.283);
      mote({ look: "streak", x, y: at, z: luck.span(.8, 1.6), vx: Math.cos(a) * fast, vy: Math.sin(a) * fast * .8 + 5, vz: luck.span(0, 7), size: luck.small(.05, .15), life: luck.span(.35, 1), fall: 30, drag: .9, long: .09, color: luck.chance(.4) ? "#ffffff" : luck.pick(NEON), cold: "#3a49ff", wait: luck.small(0, .25), floor: { y: -1, bounce: .42, slide: .7, most: 2 } });
    });
    around(stage, 18, a => mote({ look: "star", x: 5 + Math.cos(a) * luck.span(5, 8), y: y + Math.sin(a) * luck.span(3, 8), z: 1.4, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, vz: 0, size: luck.small(.3, 1.1), life: luck.span(.25, .6), wait: luck.span(.05, .6), color: luck.pick(NEON) }));
    // What is burnt hangs in the air for a moment.
    for (let i = many(stage, 9); i > 0; i--) mote({ look: "smoke", x: luck.span(0, 10), y: y + luck.bell(), z: 1, vx: luck.bell(), vy: luck.span(1, 3), vz: 1, size: luck.span(.5, 1), life: luck.span(.7, 1.2), wait: .25, drag: 1, grown: 2.2, color: "#7a86c8", much: .22, rise: .3 });
  },
  perfect(stage) {
    const { luck, mote, piece, sheet, flash, shock } = stage;
    sheet("prism", { x: 5, y: 10, w: 44, h: 44, life: 1.9, wait: .1 });
    sheet("current", { x: 5, y: 10, w: 34, h: 34, life: 2, tone2: "#ffffff" });
    shock(5, 10, 1, .12); flash(5, 10, "#ffffff", 1.2, .4, .1);
    ["#ff5c7a", "#ffd23f", "#5cffa0", "#35e6ff", "#a06bff"].forEach((color, i) => flash(i % 2 ? 9 : 1, 4 + i * 3, color, .9, .5, .3 + i * .2));
    // Glass that breaks the light, drifting out of the middle
    around(stage, 22, a => { const fast = luck.span(5, 13); piece({ shape: "prism", stuff: "glass", x: 5 + Math.cos(a), y: 10 + Math.sin(a), z: 1.5, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, vz: luck.span(1, 6), size: luck.small(.2, .62), life: luck.span(1.2, 2), drag: 1.3, fall: 2, spin: luck.span(.3, 1.3), color: luck.pick(NEON), wait: .12 }); });
    // Motes of light are drawn up both sides of the machine and meet over it.
    for (let i = many(stage, 150); i > 0; i--) { const side = luck.sign(); mote({ look: luck.chance(.7) ? "dot" : "streak", x: 5 + side * luck.near(11, .08), y: luck.span(-2, 6), z: luck.span(.6, 2), vx: -side * luck.span(0, 3), vy: luck.near(17, .3), vz: 0, size: luck.small(.08, .26), life: luck.span(.7, 1.3), wait: luck.span(0, .9), drag: .5, swirl: .5, long: .05, color: luck.pick(NEON) }); }
    for (let i = many(stage, 26); i > 0; i--) mote({ look: "star", x: luck.span(-7, 17), y: luck.span(-1, 22), z: 1.6, vx: 0, vy: .6, vz: 0, size: luck.small(.4, 1.4), life: luck.span(.4, .9), wait: luck.span(.3, 1.3), color: luck.pick(["#ffffff", ...NEON]) });
  },
};
