import { around, many, midOf, TAU } from "@/features/perabel/solo/blocks/arcade/fx/common";
import type { Play } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const MAPLE = ["#e2572e", "#c93a1e", "#ffae3d", "#8f1d25"], BLOSSOM = ["#ffd3e0", "#ffe6ee", "#ffb9d0", "#fff4f7"], FIRE = ["#ffd98a", "#ff9a3c"];
/** The blade: quick strokes, ink and leaves for four rows; one mighty cut, a circle of ink and cherry blossom for an empty board. */
export const dojo: Play = {
  light: { from: [-.3, .7, .65], sun: 0xffe6c4, sky: 0xffc9a0, ground: 0x4a2a20 },
  shapes: { splinter: 160 },
  sheets: {
    // The light of a blade: a thin crescent that is gone before one has seen it
    slash: { light: true, many: 4, order: 6, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float head = smoothstep(0.0, 0.28, u) * 2.4 - 1.2, back = smoothstep(0.18, 0.9, u) * 2.4 - 1.2, y = p.y - 0.34 * (1.0 - p.x * p.x) + 0.17, body = (1.0 - p.x * p.x) * smoothstep(back, back + 0.7, p.x) * smoothstep(head, head - 0.06, p.x), w = 0.012 + 0.13 * body;
        float under = smoothstep(-w, -w * 0.1, y) * (1.0 - smoothstep(0.0, 0.012, y)), edge = exp(-abs(y) * 120.0), wisps = 0.55 + 0.6 * blur2(vec2(p.x * 3.0 - age * 6.0, y * 60.0 + seed * 20.0));
        return vec4(mix(tone, vec3(1.9), edge) * (under * wisps + edge * 1.5) + tone * 0.12 * exp(-abs(y) * 14.0), body * (1.0 - u * u));
      }` },
    // A stroke of a wide brush that runs dry
    brush: { many: 3, order: 3, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float drawn = smoothstep(0.0, 0.3, u) * 2.3 - 1.15, y = p.y - 0.3 * (1.0 - p.x * p.x) + 0.15 + 0.05 * sin(p.x * 3.0 + seed * 9.0), hairs = blur2(vec2(p.x * 2.2 + seed * 10.0, y * 70.0 + seed * 40.0)), dry = smoothstep(-0.6, 1.0, p.x) + 0.7 * smoothstep(0.25, 1.0, u), w = 0.24 * (0.55 + 0.45 * sin(1.2 + p.x * 1.4)) + (blur2(vec2(p.x * 7.0, seed * 30.0 + step(0.0, y) * 9.0)) - 0.5) * 0.1;
        float a = smoothstep(w, w - 0.05, abs(y)) * smoothstep(dry * 0.75 - 0.25, dry * 0.75, hairs + 0.16) * step(p.x, drawn) * smoothstep(1.0, 0.86, abs(p.x)); return vec4(mix(tone, tone2, 0.5 * hairs), a * 0.86 * (1.0 - smoothstep(0.55, 1.0, u)));
      }` },
    // The circle that is painted in one breath
    enso: { many: 1, order: 3, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float r = length(p), a = fract(atan(p.x, p.y) / 6.2832 + 0.58), drawn = smoothstep(0.02, 0.42, u) * 0.95, w = 0.115 * (1.0 - 0.72 * a) + 0.02, d = r - 0.72 - 0.035 * sin(a * 9.0) - 0.06 * a, hairs = blur2(vec2(a * 9.0 + seed * 10.0, d * 120.0)), dry = smoothstep(0.35, 1.0, a) * 0.85 + 0.6 * smoothstep(0.5, 1.0, u), rough = (blur2(vec2(a * 46.0, seed * 30.0 + step(0.0, d) * 9.0)) - 0.5) * 0.035;
        float ink = smoothstep(w + rough, w + rough - 0.018, abs(d)) * smoothstep(dry - 0.34, dry, hairs + 0.22) * step(a, drawn), wet = exp(-abs(a - drawn) * 60.0) * ink; return vec4(mix(tone, tone2, 0.45 * hairs + wet), ink * 0.92 * (1.0 - smoothstep(0.68, 1.0, u)));
      }` },
    ring: { light: true, many: 2, order: 5, paint: /* glsl */ `
      vec4 paint(vec2 p) { float r = length(p), front = 0.05 + 0.9 * (1.0 - pow(1.0 - u, 3.0)), d = r - front, a = atan(p.y, p.x), wind = 0.4 + 0.9 * blur2(vec2(a * 14.0, r * 3.0 - age * 2.0)); return vec4(tone * (exp(-d * d * 2600.0) * 1.5 + smoothstep(-0.34, 0.0, d) * step(d, 0.0) * wind * 0.4), 1.0 - smoothstep(0.35, 1.0, u)); }` },
  },
  four(stage, rows) {
    const { luck, mote, piece, sheet, flash, shock, each } = stage, y = midOf(rows);
    // Three strokes, each from another side
    ([[.32, .03], [-.42, .14], [.06, .27]] as const).forEach(([turn, wait], i) => {
      const t = turn + luck.bell() * .05; sheet("brush", { x: 5, y: y + (i - 1) * .5, w: 23, h: 9, life: 1, wait: wait + .03, turn: t + (i % 2 ? Math.PI : 0), tone: "#140a0c", tone2: "#4a1a1c" });
      sheet("slash", { x: 5, y: y + (i - 1) * .5, z: 1.5, w: 27, h: 12, life: .42, wait, turn: t + (i % 2 ? Math.PI : 0), tone: "#ffd08a" }); flash(5, y, "#ffe2b0", .6, .16, wait + .04);
      for (let j = many(stage, 24); j > 0; j--) { const s = luck.span(-9, 9), side = luck.sign(); mote({ look: "streak", x: 5 + Math.cos(t) * s, y: y + Math.sin(t) * s, z: 1.5, vx: (i % 2 ? -1 : 1) * Math.cos(t) * luck.near(18, .4) - Math.sin(t) * side * 4, vy: Math.sin(t) * 12 + Math.cos(t) * side * luck.span(1, 7), vz: luck.span(0, 4), size: luck.small(.04, .1), life: luck.small(.18, .6), wait: wait + (s + 9) / 18 * .1, fall: 20, drag: 1.5, long: .07, color: luck.pick(FIRE), cold: "#b02a08" }); }
      for (let j = many(stage, 9); j > 0; j--) { const s = luck.span(-7, 10), size = luck.small(.08, .55); mote({ look: "ink", x: 5 + Math.cos(t) * s, y: y + Math.sin(t) * s, z: 1, vx: Math.cos(t) * luck.near(7, .5), vy: luck.bell() * 4 + 2, vz: 1, size, life: luck.span(.4, .8), wait: wait + .1, fall: 13, drag: 2.5, grown: 1.15, color: "#1c0d10", much: .9 }); }
    });
    shock(5, y, .5, .28);
    each(rows, .9 * stage.share, (x, at) => mote({ look: "leaf", x, y: at, z: 1.2, vx: luck.bell() * 8, vy: luck.near(9, .5), vz: luck.span(0, 5), size: luck.small(.24, .6, 1.3), life: luck.span(1, 2), wait: .1 + luck.small(0, .3), fall: luck.span(4, 8), drag: luck.span(1.1, 1.9), swirl: luck.span(.8, 2), spin: luck.bell() * 4, grown: .9, color: luck.pick(MAPLE) }));
    for (let i = many(stage, 46); i > 0; i--) piece({ shape: "splinter", stuff: "wood", x: luck.span(0, 10), y: y + luck.bell() * 1.4, z: 1, vx: luck.bell() * 9, vy: luck.near(9, .5), vz: luck.span(1, 8), size: luck.small(.12, .42), life: luck.span(.7, 1.3), wait: .08 + luck.span(0, .2), fall: 30, drag: .4, spin: luck.bell() * 2, color: luck.pick(["#a8763c", "#7c4a24", "#c79455"]) });
  },
  perfect(stage) {
    const { luck, mote, sheet, flash, shock } = stage, t = .5;
    sheet("slash", { x: 5, y: 10, z: 2, w: 50, h: 19, life: .62, wait: .05, turn: t, tone: "#fff0c8" });
    sheet("enso", { x: 5, y: 10, z: .8, w: 21, h: 21, life: 2, wait: .2, tone: "#120809", tone2: "#6a1a1e" });
    sheet("ring", { x: 5, y: 10, w: 46, h: 46, life: 1.1, wait: .14, tone: "#ffe0a8" }); sheet("ring", { x: 5, y: 10, w: 36, h: 36, life: 1.3, wait: .3, tone: "#ffb9cc" });
    shock(5, 10, 1.2, .14); flash(5, 10, "#fff2d8", 1.4, .32, .08); flash(5, 12, "#ffc4d6", .7, 1.2, .4);
    for (let i = many(stage, 70); i > 0; i--) { const s = luck.span(-16, 16), side = luck.sign(); mote({ look: "streak", x: 5 + Math.cos(t) * s, y: 10 + Math.sin(t) * s, z: 2, vx: Math.cos(t) * luck.near(26, .4) - Math.sin(t) * side * 6, vy: Math.sin(t) * 24 + Math.cos(t) * side * luck.span(1, 11), vz: 0, size: luck.small(.05, .13), life: luck.small(.2, .8), wait: .06 + (s + 16) / 32 * .12, fall: 16, drag: 1.4, long: .07, color: luck.pick(FIRE), cold: "#c03010" }); }
    // The wind of the blow carries blossom outwards in a ring, and then it sinks.
    around(stage, 170, a => { const fast = luck.near(15, .35); mote({ look: "petal", x: 5 + Math.cos(a) * 2, y: 10 + Math.sin(a) * 2, z: luck.span(.8, 2), vx: Math.cos(a) * fast - Math.sin(a) * 9, vy: Math.sin(a) * fast + Math.cos(a) * 9, vz: luck.span(0, 4), size: luck.small(.24, .6, 1.3), life: luck.span(1.3, 2.8), wait: .16 + luck.small(0, .2), fall: luck.span(1.5, 3.6), drag: luck.span(1.1, 1.8), swirl: luck.span(.8, 2), spin: luck.bell() * 3.4, grown: .95, color: luck.pick(BLOSSOM) }); });
    for (let i = many(stage, 60); i > 0; i--) mote({ look: "petal", x: luck.span(-8, 15), y: luck.span(18, 25), z: luck.span(.8, 2.4), vx: luck.span(1, 4), vy: luck.span(-4, -1), vz: 0, size: luck.small(.26, .62, 1.3), life: luck.span(1.5, 2.4), wait: luck.span(.3, 1), fall: 2.2, drag: .8, swirl: luck.span(1, 2.4), spin: luck.bell() * 3, grown: 1, color: luck.pick(BLOSSOM), rise: .08 });
    around(stage, 20, a => mote({ look: "ink", x: 5 + Math.cos(a) * 7.6, y: 10 + Math.sin(a) * 7.6, z: 1, vx: Math.cos(a) * luck.span(2, 9), vy: Math.sin(a) * luck.span(2, 9), vz: 0, size: luck.small(.07, .4), life: luck.span(.5, 1.1), wait: .25 + a / TAU * .5, drag: 3, fall: 5, grown: 1.1, color: "#1a0b0e", much: .9 }));
  },
};
