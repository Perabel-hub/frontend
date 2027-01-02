import { around, many, midOf, TAU } from "@/features/perabel/solo/blocks/arcade/fx/common";
import type { Full, Play, Stage } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const STONE = ["#8a7a6c", "#6f655e", "#9a8570", "#5c5350", "#a08c7c"], ROCKS = ["rock1", "rock2"] as const;
const STAR = ["#dff2ff", "#8fb8ff", "#c79bff", "#ffd9a0", "#ffffff"];
/** How a block breaks. Each is a set of pieces by their place in the cell and their size. */
const PATTERNS = [
  [[-.2, .1, .42], [.24, -.1, .34], [.1, .34, .2], [-.1, -.36, .22], [.38, .3, .14]],
  [[0, 0, .46], [-.36, .3, .2], [.36, .32, .18], [.34, -.34, .22], [-.36, -.3, .17]],
  [[-.26, -.2, .36], [.26, .22, .36], [-.3, .32, .2], [.32, -.3, .2]],
  [[-.3, 0, .3], [.05, .26, .3], [.3, -.05, .27], [-.02, -.3, .27], [0, 0, .16], [.4, .4, .12]],
  [[.12, .08, .5], [-.38, -.06, .18], [-.3, .38, .16], [.1, -.42, .18]],
] as const;
/** When the stone gives way, in seconds after the landing. */
export const BREAK = .2;
/** One hot fragment: it cools as it turns away, and loses dust and sparks on its way. */
function fragment(stage: Stage, x: number, y: number, size: number, vx: number, vy: number, vz: number, wait: number, color: string, life: number, heat: number) {
  const { luck, mote, piece } = stage;
  piece({ shape: size > .3 ? luck.pick(ROCKS) : "rock3", stuff: "stone", x, y, z: luck.span(.2, .9), vx, vy, vz, size, life, wait, drag: luck.span(.25, .7), spin: luck.bell() * (.9 - Math.min(.7, size * .6)), heat, color });
  // Its trail starts where it will be then.
  if (size > .2 && luck.chance(.75 * Math.min(1, stage.share + .2))) for (let i = 1, all = luck.count(2.6 * stage.share + .6); i <= all; i++) {
    const t = i * luck.span(.05, .11), way = 1 - t * .2;
    mote({ look: luck.chance(.5) ? "ember" : "smoke", x: x + vx * t * way, y: y + vy * t * way, z: 1, vx: vx * .18, vy: vy * .18, vz: 0, size: size * luck.span(.3, .7), life: luck.span(.3, .7), wait: wait + t, drag: 1.4, grown: i % 2 ? .3 : 1.8, color: i % 2 ? "#ffb45c" : "#8a7668", cold: i % 2 ? "#7a1206" : "#4a4450", much: i % 2 ? 1 : .35 });
  }
}
/** Rows of stone crack, light comes out, and they fly apart without any weight. */
function shatter(stage: Stage, rows: readonly Full[], strength: number) {
  const { luck, mote, sheet, flash } = stage, y = midOf(rows), full = stage.share;
  rows.forEach((row, cut) => {
    const wait = cut * .035;
    sheet("cracks", { x: 5, y: row.y + .5, z: .62, w: 10, h: 1, life: BREAK + .08, wait, tone: "#ff7a1c", tone2: "#fff0d0" });
    flash(5, row.y, "#ff9a40", .25 + strength * .5, .3, wait + BREAK * .8);
  });
  stage.each(rows, 1, (_, at, color, column, cut) => {
    const cell = Math.floor(at) , wait = BREAK + cut * .035 + Math.abs(column - 4.5) * .008 + luck.small(0, .05), away = (column - 4.5) / 4.5, pattern = luck.pick(PATTERNS), turn = luck.span(0, TAU);
    pattern.forEach(([a, b, size], i) => {
      if (i > 1 && !luck.chance(.25 + full * .75)) return;
      const px = a * Math.cos(turn) - b * Math.sin(turn), py = a * Math.sin(turn) + b * Math.cos(turn), fast = luck.small(2, 9, 1.4) * (.7 + strength) / (.6 + size);
      fragment(stage, column + .5 + px, cell + .5 + py, size * luck.near(1, .18), px * fast * 2.2 + away * luck.near(4, .5), py * fast * 2 + (cell + .5 - y) * luck.near(1.6, .5) + luck.bell() * 1.6, luck.span(1, 9) * (.6 + strength), wait, luck.chance(.45) ? color : luck.pick(STONE), luck.span(.7, 1.1) + strength * .5, luck.span(.6, 1));
    });
    for (let i = luck.count((1.4 + strength * 2.4) * full); i > 0; i--) { const a = luck.span(0, TAU), fast = luck.small(4, 22); mote({ look: "streak", x: column + luck.any(), y: cell + luck.any(), z: 1, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, vz: luck.span(0, 6), size: luck.small(.04, .11), life: luck.small(.2, .8), wait, drag: 1.6, long: .08, color: "#fff0c8", cold: "#ff3a08" }); }
    if (luck.chance(.5 * full)) mote({ look: "smoke", x: column + luck.any(), y: cell + luck.any(), z: 1, vx: away * 3 + luck.bell(), vy: luck.bell() * 1.6, vz: 1, size: luck.small(.3, .8), life: luck.span(.5, 1.1), wait, drag: 1.3, grown: 2.3, spin: .3, color: luck.pick(["#a08d7c", "#7c7078", "#b89a78"]), much: .34, rise: .1 });
  });
}
export const space: Play = {
  light: { from: [-.45, .6, .66], sun: 0xfff6ea, sky: 0x3b4a86, ground: 0x2a2436 },
  shapes: { rock0: 24, rock1: 260, rock2: 260, rock3: 420 },
  sheets: {
    cracks: { many: 5, light: true, order: 3, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        vec2 q = p * wide * 0.5 + seed * 37.0; float a = 9.0, b = 9.0; vec2 i = floor(q * 2.1), f = fract(q * 2.1);
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(x, y), o = vec2(hash1(i + g), hash1(i + g + 17.0)), d = g + o - f; float s = dot(d, d); if (s < a) { b = a; a = s; } else b = min(b, s); }
        float split = sqrt(b) - sqrt(a) + (blur2(q * 9.0) - 0.5) * 0.06, grown = smoothstep(0.0, 0.75, u), reach = smoothstep(0.0, 0.3, grown * 1.5 - hash1(i) * 0.5);
        float line = 1.0 - smoothstep(0.0, 0.03 + 0.17 * grown * grown, split), lit = smoothstep(0.55, 1.0, u); return vec4(mix(tone, tone2, line * grown) * (1.0 + 1.3 * lit), line * reach * 0.85 + lit * 0.16 * (1.0 - smoothstep(0.9, 1.0, u)));
      }` },
    // A star collapses, shines up and throws off its shell
    nova: { light: true, order: 2, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float r = length(p), a = atan(p.y, p.x), late = smoothstep(0.14, 1.0, u), front = pow(late, 0.55) * 0.92, n = cloud2(vec2(a * 2.2 + seed * 9.0, r * 5.0 - age * 1.2)) , n2 = cloud2(p * 7.0 + seed * 20.0 - p * late * 3.0);
        float seam = abs(fract(a / 6.2832 + 0.5) - 0.5); n = mix(cloud2(p * 4.0 + seed * 9.0), n, smoothstep(0.0, 0.08, seam));
        float pull = (1.0 - smoothstep(0.1, 0.17, u)) * smoothstep(0.0, 0.1, u) * exp(-abs(r - (0.16 - u)) * 40.0) * 0.8, core = exp(-r * r * (60.0 + 900.0 * late)) * (1.0 - late) * (1.0 - late) * 1.3 + 0.011 / (r + 0.03) * (1.0 - smoothstep(0.1, 0.7, late));
        float shell = exp(-pow((r - front * (0.82 + 0.3 * n)) / (0.035 + 0.07 * late), 2.0)) * (0.35 + 1.1 * n2), gas = smoothstep(front, front * 0.35, r) * smoothstep(0.35, 0.8, n2 * 0.7 + n * 0.5) * 0.5, rays = pow(0.5 + 0.5 * sin(a * 9.0 + n * 6.0 + seed * 9.0), 14.0) * exp(-r * 4.0) * (1.0 - smoothstep(0.0, 0.5, late));
        vec3 color = mix(vec3(1.0, 0.96, 0.9), mix(tone, tone2, smoothstep(0.25, 0.75, n)), smoothstep(0.0, 0.25, late)) * (shell + gas) + vec3(1.0, 0.94, 0.85) * (core + rays) + tone2 * pull;
        return vec4(color * step(0.1, u + pull), (1.0 - smoothstep(0.5, 1.0, u)) * (1.0 - smoothstep(0.86, 1.0, r)));
      }` },
    halo: { light: true, many: 4, order: 3, paint: /* glsl */ `
      vec4 paint(vec2 p) { float r = length(p), a = atan(p.y, p.x), front = 0.1 + 0.84 * (1.0 - pow(1.0 - u, 2.4)), w = 0.012 + 0.05 * u, d = r - front, line = exp(-d * d / (w * w)) + 0.35 * smoothstep(-0.3, 0.0, d) * step(d, 0.0);
        float flow = 0.55 + 0.45 * sin(a * 5.0 - age * 15.0 + seed * 20.0) * sin(a * 3.0 + age * 9.0); return vec4(mix(tone, tone2, flow) * (0.5 + flow), line * (1.0 - smoothstep(0.4, 1.0, u))); }` },
  },
  clear: shatter,
  four(stage, rows) {
    const { luck, mote, piece, sheet, flash, shock, part } = stage, y = midOf(rows), hit = part ? .1 : .24;
    // One great stone comes in from behind the player, burning, and breaks on the rows.
    const from = { x: 5 + luck.sign() * 11, y: y + 15, z: 15 }, pace = { vx: (5 - from.x) / hit, vy: (y - from.y) / hit, vz: (2 - from.z) / hit };
    piece({ shape: "rock0", stuff: "stone", ...from, ...pace, size: 1.9, life: hit, spin: 1.2, heat: 1, grown: 1, color: "#8a6a54" });
    for (let i = many(stage, 46); i > 0; i--) { const t = luck.span(0, hit); mote({ look: luck.chance(.6) ? "flame" : "ember", x: from.x + pace.vx * t + luck.bell() * .8, y: from.y + pace.vy * t + luck.bell() * .8, z: from.z + pace.vz * t, vx: pace.vx * .06, vy: pace.vy * .06, vz: 0, size: luck.small(.3, 1.3), life: luck.span(.25, .6), wait: t, drag: 2, grown: .5, color: "#ffb050", cold: "#8a1a04" }); }
    shock(5, y, 1.2, hit); sheet("halo", { x: 5, y, w: 30, h: 30, life: .9, wait: hit, tone: "#ffb36a", tone2: "#fff2dc" }); sheet("halo", { x: 5, y, w: 36, h: 36, life: 1.1, wait: hit + .07, tilt: -1.15, yaw: .3, tone: "#6aa8ff", tone2: "#ffd0a0" });
    flash(5, y, "#ffc27a", 1.5, .55, hit);
    // It parts into two halves that turn away slowly, and everything between them and dust.
    const way = luck.span(-.5, .5);
    for (const side of [-1, 1]) piece({ shape: "rock0", stuff: "stone", x: 5 + side * .9, y, z: 2, vx: side * Math.cos(way) * 7, vy: Math.sin(way) * side * 7 + 2, vz: 3, size: luck.span(1.1, 1.5), life: 1.7, wait: hit, drag: .7, spin: side * luck.span(.14, .3), heat: 1, color: "#8a6a54" });
    around(stage, 20, a => { const fast = luck.near(11, .4); fragment(stage, 5 + Math.cos(a), y + Math.sin(a), luck.small(.3, .8), Math.cos(a) * fast, Math.sin(a) * fast, luck.span(0, 9), hit + luck.small(0, .06), luck.pick(STONE), luck.span(1, 1.7), 1); });
    around(stage, 150, a => { const fast = luck.small(8, 38, 1.5); mote({ look: "streak", x: 5 + Math.cos(a) * .8, y: y + Math.sin(a) * .8, z: 2, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, vz: luck.span(-2, 9), size: luck.small(.05, .16), life: luck.small(.3, 1.2), wait: hit, drag: 1.7, long: .07, color: "#fff2d0", cold: "#ff3a06" }); });
    around(stage, 26, a => mote({ look: "smoke", x: 5 + Math.cos(a) * 1.5, y: y + Math.sin(a) * 1.5, z: 1.4, vx: Math.cos(a) * luck.near(8, .4), vy: Math.sin(a) * luck.near(8, .4), vz: 1, size: luck.span(.6, 1.4), life: luck.span(.8, 1.5), wait: hit, drag: 2, grown: 2.6, spin: luck.bell() * .4, color: luck.pick(["#b09478", "#80727c"]), much: .32 }));
  },
  perfect(stage) {
    const { luck, mote, sheet, flash, shock } = stage, x = 5, y = 10;
    sheet("nova", { x, y, z: -.6, w: 48, h: 48, life: 2.1, tone: "#ff9a5c", tone2: "#6f8cff" });
    // Everything is drawn into the middle first.
    around(stage, 90, a => { const far = luck.span(7, 15), t = .26; mote({ look: "streak", x: x + Math.cos(a) * far, y: y + Math.sin(a) * far, z: 1, vx: -Math.cos(a + .25) * far / t, vy: -Math.sin(a + .25) * far / t, vz: 0, size: luck.small(.05, .14), life: t, long: .03, color: luck.pick(STAR), rise: .4 }); });
    shock(x, y, 1.3, .28); shock(x, y, .7, .5); flash(x, y, "#ffffff", 1.8, .7, .26); flash(x, y, "#7f9cff", .9, 1.1, .7);
    sheet("halo", { x, y, w: 42, h: 42, life: 1.3, wait: .3, tilt: 1.2, yaw: .35, tone: "#ffd08a", tone2: "#ffffff" });
    sheet("halo", { x, y, w: 48, h: 48, life: 1.5, wait: .42, tilt: -.95, yaw: -.5, tone: "#7fb0ff", tone2: "#e0c8ff" });
    sheet("halo", { x, y, w: 56, h: 56, life: 1.7, wait: .56, tilt: 1.35, yaw: .9, tone: "#c08aff", tone2: "#9fe0ff" });
    // Star dust leaves on two arms, as in a galaxy.
    for (let i = many(stage, 420); i > 0; i--) { const arm = luck.sign() > 0 ? 0 : Math.PI, far = luck.small(0, 1, 1.3), a = arm + far * 3.4 + luck.bell() * .3, fast = 5 + far * 19; mote({ look: luck.weigh([["dot", 6], ["star", 2], ["streak", 1]] as const), x: x + Math.cos(a) * .6, y: y + Math.sin(a) * .6, z: luck.span(.5, 1.5), vx: Math.cos(a) * fast - Math.sin(a) * 6, vy: (Math.sin(a) * fast + Math.cos(a) * 6) * .9, vz: luck.span(-3, 5), size: luck.small(.07, .5, 3), life: luck.span(.9, 2.2), wait: .28 + luck.small(0, .12), drag: 1.5, swirl: .4, long: .02, color: luck.pick(STAR), cold: luck.pick(["#5c6cff", "#a04cff", "#ff8a4c"]) }); }
    around(stage, 24, a => { const fast = luck.near(13, .35); fragment(stage, x + Math.cos(a), y + Math.sin(a), luck.small(.12, .5), Math.cos(a) * fast, Math.sin(a) * fast, luck.span(0, 8), .3, luck.pick(STONE), luck.span(1, 1.8), 1); });
  },
};
