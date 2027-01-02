import { many, midOf, TAU } from "@/features/perabel/solo/blocks/arcade/fx/common";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import { strayAt } from "@/features/perabel/solo/blocks/arcade/fx/motes";
import type { Full, Play, Stage } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const AIR = ["#d6fffa", "#c8f4ff", "#ffffff", "#bdf0e6"], PLANKTON = ["#5affd8", "#6ad4ff", "#b6ff9e"];
/**
 * A bubble of air in water. A large one rises fast and sways, a small one slowly and nearly straight; where a large one ends it has come apart into
 * smaller ones, and the smallest dissolve.
 */
export function bubble(stage: Stage, x: number, y: number, size: number, wait: number, push: [number, number] = [0, 0], depth = 0) {
  const { luck, mote } = stage, own = luck.any(), life = luck.near(size > .3 ? 1.15 : .75 + size * 2.4, .22), rise = 3 + 17 * Math.sqrt(size), drag = 2.1, sway = .16 + size * 1.1, z = luck.span(.7, 1.9);
  mote({ look: "bubble", x, y, z, vx: push[0], vy: push[1], vz: luck.span(0, 1), size, life, wait, fall: -rise * drag * .55, drag, swirl: sway, grown: size > .25 ? 1.14 : size < .08 ? .2 : 1.25, luck: own, much: size < .08 ? .7 : 1, rise: .04, color: luck.pick(AIR) });
  if (size < .3 || depth > 1) return;
  // It is known already where it will be when it splits.
  const end = life * .8;
  if (wait + end > 2.3) return;
  const slow = Math.exp(-drag * end), way = (1 - slow) / drag, down = (end - way) / drag, [sx, sy] = strayAt(end, own);
  const parts = luck.count(2 + 3 * stage.share);
  for (let i = 0; i < parts; i++) bubble(stage, x + push[0] * way + sx * sway + luck.bell() * size * .5, y + push[1] * way + rise * drag * .55 * down + sy * sway + luck.bell() * size * .4, size * luck.span(.18, .46), wait + end + luck.span(0, .08), [luck.bell() * 1.6, rise * .4], depth + 1);
}
/** Rows seethe and go up as bubbles of every size. */
function seethe(stage: Stage, rows: readonly Full[], strength: number) {
  const { luck, mote, each, share } = stage;
  each(rows, (2.2 + strength * 3) * share, (x, y, _, column) => bubble(stage, x, y, luck.small(.05, .3 + strength * .34, 2.1), .1 + Math.abs(column - 4.5) * .026 + luck.small(0, .34), [luck.bell() * (1.5 + strength * 3), luck.bell() * 1.2]));
  each(rows, .5 * share, (x, y) => mote({ look: "dot", x, y, z: 1, vx: luck.bell() * 4, vy: luck.bell() * 3, vz: 1, size: luck.small(.06, .2), life: luck.span(.6, 1.4), wait: luck.span(.05, .3), drag: 2.4, swirl: .9, color: luck.pick(PLANKTON) }));
}
export const deep: Play = {
  light: { from: [-.2, .9, .4], sun: 0xc8fbff, sky: 0x4fc0d8, ground: 0x0c3a4c },
  shapes: {},
  clear: seethe,
  sheets: {
    // A wave under water bends the light: a bright front with a net of light behind it
    surge: { light: true, many: 3, order: 2, paint: /* glsl */ `
      float net(vec2 q, float t) { float sum = 0.0; for (int i = 0; i < 3; i++) { float k = float(i); q += vec2(sin(q.y * 1.3 + t + k * 1.7), cos(q.x * 1.1 - t * 0.8 + k * 2.3)) * 0.62; sum += 1.0 / (abs(sin(q.x * 1.5 + k) * cos(q.y * 1.4)) * 9.0 + 0.28); } return pow(sum / 3.0 * 0.42, 1.6); }
      vec4 paint(vec2 p) {
        vec2 q = p * wide * 0.5; float r = length(p * vec2(1.0, 1.08)) + 0.09 * (cloud2(p * 2.4 + vec2(seed * 9.0, -age * 1.2)) - 0.5), front = 1.0 - pow(1.0 - u, 2.2), d = r - front * 0.92, line = exp(-pow(d / (0.02 + 0.03 * u), 2.0)), second = exp(-pow((r - front * 0.74) / 0.02, 2.0)) * 0.5, behind = smoothstep(-0.55, -0.02, d) * step(d, 0.02);
        return vec4(tone * (line + second) * 0.5 * (0.35 + 0.9 * cloud2(p * 5.0 - age)) + tone2 * net(q * 0.9, age * 3.0) * behind * 0.75, (1.0 - smoothstep(0.35, 1.0, u)) * 0.85);
      }` },
    // Light falls in from the surface and plays through the water
    shafts: { light: true, order: 1, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float y = p.y * 0.5 + 0.5, x = p.x * (0.72 + 0.4 * y) + 0.16 * (1.0 - y), t = age * 0.55 + seed * 20.0, beams = pow(blur2(vec2(x * 7.0 + t, t * 0.6)), 2.4) * 1.5 + 0.8 * pow(blur2(vec2(x * 17.0 - t * 1.3, t + 5.0)), 3.0);
        float dust = 0.85 + 0.3 * blur2(p * vec2(14.0, 9.0) + vec2(0.0, age)); return vec4(mix(tone2, tone, y) * beams * dust, 0.62 * sin(3.14159 * pow(u, 0.7)) * pow(y, 0.8) * smoothstep(1.0, 0.6, abs(p.x)));
      }` },
    // The heart of a column of air that tears upwards
    column: { order: 2, many: 1, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float y = p.y * 0.5 + 0.5, head = smoothstep(0.0, 0.5, u) * 1.15, late = smoothstep(0.5, 1.0, u), wave = (blur2(vec2(y * 7.0 - age * 9.0, seed * 9.0)) - 0.5) * 0.3 * (0.3 + y), w = (0.16 + 0.3 * y + 0.16 * smoothstep(head - 0.25, head, y)) * (1.0 - 0.6 * late), x = (p.x - wave) / w, in_ = 1.0 - x * x;
        if (in_ <= 0.0 || y > head) return vec4(0.0);
        float n = cloud2(vec2(x * 2.6, y * 9.0 - age * 13.0) + seed * 30.0), fine = cloud2(vec2(x * 7.0, y * 22.0 - age * 26.0)), c = smoothstep(0.45, 0.85, n * 0.65 + fine * 0.5 + 0.2 * abs(x)); vec3 color = mix(tone2, tone, c) * (0.75 + 0.5 * n) + vec3(0.6, 0.9, 0.9) * pow(fine, 5.0) * 2.0;
        return vec4(color, (0.16 + 0.55 * c) * sqrt(in_) * smoothstep(head, head - 0.12, y) * (1.0 - late) * smoothstep(0.0, 0.05, y));
      }` },
  },
  four(stage, rows) {
    const { luck, mote, sheet, flash, shock } = stage, y = midOf(rows);
    sheet("surge", { x: 5, y, w: 40, h: 36, life: 1.25, wait: .12, tone: "#d8fff8", tone2: "#4fe0e0" });
    shock(5, y, 1, .12); shock(5, y, .45, .34); flash(5, y, "#9ffff0", .9, .7, .1);
    for (let i = many(stage, 210); i > 0; i--) { const x = luck.span(-.5, 10.5), side = (x - 5) / 5; bubble(stage, x, y + luck.bell() * 1.6, luck.small(.06, .8, 2.1), .1 + luck.small(0, .5), [side * luck.near(8, .5), luck.bell() * 4]); }
    // Sand and plankton are carried out with the wave.
    for (let i = many(stage, 90); i > 0; i--) { const a = luck.span(0, TAU), fast = luck.near(11, .4); mote({ look: "dot", x: 5 + Math.cos(a) * 3, y: y + Math.sin(a) * 2, z: 1, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, vz: 0, size: luck.small(.05, .2), life: luck.span(.8, 1.7), wait: .12, drag: 1.5, swirl: 1, color: luck.pick(PLANKTON), cold: "#2a6cff" }); }
    for (let i = many(stage, 10); i > 0; i--) mote({ look: "smoke", x: luck.span(-3, 13), y: luck.span(-1, 1), z: 1, vx: luck.bell() * 5, vy: luck.span(.5, 2), vz: 0, size: luck.span(.8, 1.6), life: luck.span(1, 1.7), wait: .2, drag: 1.6, grown: 2, color: "#7fb9a8", much: .26, rise: .2 });
  },
  perfect(stage) {
    const { luck, mote, sheet, flash, shock } = stage, far = createLuck(7);
    sheet("shafts", { x: 5, y: 13, z: -.8, w: 46, h: 40, life: 2.6, tone: "#e8fff6", tone2: "#39c6d6" });
    sheet("column", { x: 5, y: 10, z: .3, w: 15, h: 30, life: 1.5, tone: "#effffb", tone2: "#58cfd8" });
    sheet("surge", { x: 5, y: 1, w: 44, h: 40, life: 1.7, wait: .15, tone: "#fff6d0", tone2: "#4fe0e0" });
    shock(5, 2, .9, .1); flash(5, 20, "#e8fff0", 1.2, 1.6, .15);
    // A column of air breaks out of the ground: first the large caps, then everything that comes after them.
    for (let i = many(stage, 26); i > 0; i--) bubble(stage, 5 + luck.bell() * 2.2, luck.span(-3, 2), far.span(.55, 1.15), luck.small(0, .7), [luck.bell() * 2.4, luck.span(8, 15)]);
    for (let i = many(stage, 330); i > 0; i--) { const wait = luck.small(0, 1.2, 1.3); bubble(stage, 5 + luck.bell() * 2.3, luck.span(-3, 1), luck.small(.06, .62, 2), wait, [luck.bell() * 3.4, luck.near(13, .35)], 1); }
    for (let i = many(stage, 120); i > 0; i--) { const side = luck.sign(); mote({ look: luck.chance(.8) ? "dot" : "star", x: 5 + side * luck.span(3, 12), y: luck.span(-1, 20), z: 1, vx: -side * 2, vy: luck.span(1, 5), vz: 0, size: luck.small(.05, .3), life: luck.span(1, 2.2), wait: luck.span(.1, 1), drag: .5, swirl: 1.3, color: luck.pick([...PLANKTON, "#fff6d0"]), rise: .2 }); }
  },
};
