import { around, many, midOf } from "@/features/perabel/solo/blocks/arcade/fx/common";
import type { Play } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const COFFEE = ["#5a2f16", "#7a4522", "#3d1f0e"], BEAN = ["#4a2814", "#5d3620", "#3a1e10", "#6d4226"], GOLD = ["#ffd98a", "#fff0c4", "#ffbe62"], SUGAR = ["#ff8fb0", "#8fe0d2", "#ffe08a", "#fff6ea", "#b79cf2"];
/** The bar: roasted beans and a splash of coffee; an empty board is a cup on which a swirl of milk is drawn. */
export const cafe: Play = {
  light: { from: [-.35, .75, .55], sun: 0xffeccd, sky: 0xffdcb0, ground: 0x5a3820 },
  shapes: { bean: 420 },
  sheets: {
    // A crown of coffee that stands up around the place where something fell into it
    crown: { many: 1, order: 3, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float high = sin(3.14159 * pow(u, 0.55)), open = 0.45 + 0.45 * pow(u, 0.6), y = p.y + 0.86; vec4 sum = vec4(0.0);
        for (int i = 0; i < 2; i++) {
          float back = 1.0 - float(i), w = open * (0.72 + 0.28 * clamp(y / 1.2, 0.0, 1.0)), x = p.x / w; if (abs(x) >= 1.0) continue; float a = asin(x) + back * 3.14159, curve = sqrt(1.0 - x * x) * 0.12 * (back * 2.0 - 1.0);
          float fingers = pow(0.5 + 0.5 * cos(a * 9.0 + seed * 20.0 + 0.7 * sin(a * 4.0)), 3.0), luck = blur2(vec2(a * 3.0 + seed * 9.0, 2.0)), top = high * (0.42 + 0.62 * fingers * (0.5 + 0.9 * luck)) + curve, d = top - y, low = y - curve - 0.02;
          float in_ = smoothstep(0.0, 0.02, d) * smoothstep(0.0, 0.02, low), lip = exp(-d * 26.0), gloss = pow(max(0.0, blur2(vec2(a * 6.0, y * 5.0 - age * 5.0)) * 1.3 - 0.2), 6.0) * 2.5, edge = pow(abs(x), 6.0);
          vec3 c = mix(tone, tone2, lip * 0.75 + edge * 0.3) * (0.7 + 0.5 * luck) * (back > 0.5 ? 0.6 : 1.0) + vec3(1.0, 0.9, 0.75) * gloss * (1.0 - back) * 0.7; float cover = in_ * (0.72 + 0.28 * lip); sum = vec4(mix(sum.rgb, c, cover), sum.a + cover * (1.0 - sum.a));
        }
        sum.a *= 1.0 - smoothstep(0.62, 1.0, u); return sum;
      }` },
    // Steam in long, slow ribbons
    steam: { many: 4, order: 2, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float y = p.y * 0.5 + 0.5, x = p.x + sin(y * 5.0 - age * 2.0 + seed * 20.0) * 0.26 * y + sin(y * 11.0 - age * 3.1 + seed * 7.0) * 0.1 * y, w = 0.16 + 0.42 * y, n = cloud2(vec2(x * 2.4 + seed * 30.0, y * 3.2 - age * 1.5)), body = exp(-x * x / (w * w)), a = body * smoothstep(0.34, 0.78, n + 0.18 * body) * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.45, y);
        return vec4(tone * (0.82 + 0.35 * n), a * 0.55 * smoothstep(0.0, 0.25, u) * (1.0 - smoothstep(0.55, 1.0, u)));
      }` },
    // Milk is poured into coffee while it turns, and the jug draws a leaf through it
    latte: { many: 1, order: 3, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float r = length(p); if (r > 1.0) return vec4(0.0); float a = atan(p.y, p.x), grow = smoothstep(0.0, 0.5, u), turn = (1.0 - grow) * 7.0 * (1.15 - r) + age * 0.25, c = cos(turn), s = sin(turn); vec2 q = mat2(c, s, -s, c) * p / 0.86;
        // A leaf: nested bows along a stem, with the cut that the last stroke leaves
        float stem = abs(q.x), along = q.y * 1.06 + 0.06, wide_ = 0.78 * sqrt(max(0.0, 1.0 - along * along)) * (0.72 - 0.34 * along), bow = along + stem * 0.85 + 0.03 * sin(stem * 16.0), lines = smoothstep(-0.1, 0.28, sin(bow * 21.0 + 1.0)), leaf = smoothstep(wide_, wide_ - 0.05, stem) * max(lines, 1.0 - smoothstep(0.0, 0.04, stem)) * (1.0 - smoothstep(0.018, 0.0, abs(stem - 0.03)) * 0.8);
        float arms = smoothstep(-0.15, 0.5, sin(a * 2.0 + r * 9.0 - age * 6.0) + (cloud2(p * 4.0 + age * 0.3) - 0.5) * 1.2), milk = mix(arms, leaf, smoothstep(0.3, 0.62, u)) * smoothstep(0.96, 0.84, r), crema = cloud2(p * 7.0 + vec2(age * 0.2)), rim = smoothstep(0.8, 0.97, r);
        vec3 coffee = mix(tone, vec3(0.78, 0.46, 0.2), 0.35 + 0.5 * crema * rim + 0.3 * rim), color = mix(coffee, tone2 * (0.92 + 0.14 * crema), milk); color += vec3(1.0, 0.92, 0.75) * 0.22 * smoothstep(0.5, 0.0, length(p - vec2(-0.35, 0.45)));
        float gone = smoothstep(0.7, 1.0, u), eaten = smoothstep(gone * 1.3 - 0.25, gone * 1.3, cloud2(p * 9.0 + seed * 9.0) * 0.8 + 0.25 * (1.0 - r) + 0.12); vec3 warm = vec3(1.9, 1.25, 0.5) * exp(-abs(eaten - 0.5) * 7.0) * step(0.01, gone);
        return vec4(color + warm, smoothstep(1.0, 0.965, r) * smoothstep(0.0, 0.1, u) * (gone > 0.0 ? eaten : 1.0) * 0.94);
      }` },
    glow: { light: true, order: 1, paint: /* glsl */ `vec4 paint(vec2 p) { float r = length(p), a = atan(p.y, p.x); return vec4(tone * (exp(-r * r * 3.4) + 0.3 * pow(0.5 + 0.5 * sin(a * 7.0 + age * 0.8), 3.0) * exp(-r * 2.6)), 0.5 * sin(3.14159 * u) * smoothstep(1.0, 0.7, r)); }` },
  },
  four(stage, rows) {
    const { luck, mote, piece, sheet, flash, shock, each } = stage, y = midOf(rows);
    sheet("crown", { x: 5, y: y + 2.3, z: 1.3, w: 15, h: 9, life: .95, wait: .14, tone: "#4a2410", tone2: "#c98a4e" });
    shock(5, y, .45, .12); flash(5, y + 2, "#ffcf96", .7, .5, .12);
    // Beans hop over the bar: heavy, oily, and with a groove that turns past.
    each(rows, 3 * stage.share, (x, at) => piece({ shape: "bean", stuff: "roast", x, y: at, z: luck.span(.4, 1.4), vx: (x - 5) * luck.near(1.5, .5) + luck.bell() * 2.4, vy: luck.near(14, .35), vz: luck.span(1, 8), size: luck.near(.24, .2), life: luck.span(.9, 1.7), wait: .1 + luck.small(0, .2), fall: 34, drag: .25, spin: luck.bell() * 1.9, grown: .2, color: luck.pick(BEAN), floor: { y: -.7, bounce: luck.span(.25, .45), slide: .65, most: 2 } }));
    for (let i = many(stage, 90); i > 0; i--) { const side = luck.bell(), size = luck.small(.05, .24); mote({ look: "drop", x: 5 + side * 2.6, y: y + 1, z: luck.span(1, 2), vx: side * luck.near(4.5, .4), vy: luck.near(13, .35), vz: luck.span(0, 6), size, life: luck.span(.7, 1.3), wait: .16 + luck.small(0, .22), fall: 27, drag: .2, long: .04, grown: .9, color: luck.pick(COFFEE), floor: { y: -.7, bounce: .1, slide: .3, most: 0, hit(at, floor, z, _, when) { if (size > .1) mote({ look: "ink", x: at, y: floor, z, vx: 0, vy: 0, vz: 0, size: size * 1.2, life: .6, wait: when, grown: 1.5, color: "#4a2410", much: .7 }); } } }); }
    for (let i = 0; i < 4; i++) sheet("steam", { x: luck.span(0, 10), y: y + 6 + luck.bell(), z: 1, w: luck.span(5, 8), h: luck.span(11, 15), life: luck.span(1.1, 1.6), wait: .25 + i * .07, tone: "#fff3e4", much: .8 });
    for (let i = many(stage, 24); i > 0; i--) mote({ look: "sprinkle", x: luck.span(0, 10), y: y + 1, z: 1.5, vx: luck.bell() * 6, vy: luck.near(13, .4), vz: 2, size: luck.span(.1, .2), life: luck.span(.7, 1.3), wait: .15, fall: 24, drag: .5, spin: luck.bell() * 9, grown: .9, color: luck.pick(SUGAR) });
  },
  perfect(stage) {
    const { luck, mote, piece, sheet, flash, shock } = stage;
    sheet("glow", { x: 5, y: 10, z: -.5, w: 46, h: 46, life: 2.3, tone: "#ffb860" });
    sheet("latte", { x: 5, y: 11, z: 1, w: 12, h: 12, life: 1.95, wait: .08, tone: "#5a2c12", tone2: "#fff4e2" });
    shock(5, 11, .4, .1); flash(5, 11, "#ffd9a0", 1, 1.6, .05);
    // Gold is stirred around the cup, and rises with the steam.
    around(stage, 230, (a, i) => { const far = luck.span(6, 9.5), fast = luck.near(10, .25); mote({ look: i % 9 ? "dot" : "star", x: 5 + Math.cos(a) * far, y: 11 + Math.sin(a) * far, z: luck.span(.8, 2), vx: -Math.sin(a) * fast - Math.cos(a) * 2, vy: Math.cos(a) * fast - Math.sin(a) * 2, vz: 0, size: i % 9 ? luck.small(.06, .24) : luck.span(.3, .8), life: luck.span(1, 2.1), wait: .1 + a * .12 + luck.small(0, .3), fall: -3, drag: .9, swirl: .6, color: luck.pick(GOLD), cold: "#ff8a2c", rise: .12 }); });
    for (let i = 0; i < 4; i++) sheet("steam", { x: [-3, 1.5, 8.5, 13][i] + luck.bell() * .5, y: 12 + luck.bell(), z: 1.3, w: luck.span(6, 9), h: luck.span(16, 21), life: luck.span(1.7, 2.3), wait: .2 + i * .12, tone: "#fff0d8", much: .7 });
    around(stage, 34, a => piece({ shape: "bean", stuff: "roast", x: 5 + Math.cos(a) * 6.4, y: 11 + Math.sin(a) * 6.4, z: 1, vx: Math.cos(a) * luck.near(5, .3) - Math.sin(a) * 5, vy: Math.sin(a) * luck.near(5, .3) + Math.cos(a) * 5, vz: luck.span(0, 4), size: luck.near(.25, .15), life: luck.span(1.2, 1.9), wait: .15, fall: 7, drag: .9, spin: luck.bell() * 1.1, color: luck.pick(BEAN) }));
  },
};
