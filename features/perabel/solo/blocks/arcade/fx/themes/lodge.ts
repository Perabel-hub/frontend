import { many, midOf } from "@/features/perabel/solo/blocks/arcade/fx/common";
import type { Play, Stage } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const FIRE = ["#ffd98a", "#ffb04a", "#ff8a2c"], SNOW = ["#ffffff", "#d8ecff"];
/** An ember: bright yellow when it leaves the fire, then red, then dark. It is carried by hot air and sinks when it is cold. */
function ember({ luck, mote }: Stage, x: number, y: number, vx: number, vy: number, wait: number, life = luck.span(.7, 2)) {
  mote({ look: luck.chance(.8) ? "ember" : "streak", x, y, z: luck.span(.8, 2), vx, vy, vz: luck.span(0, 2), size: luck.small(.06, .26), life, wait, fall: luck.span(-7, -1), drag: luck.span(.7, 1.4), swirl: luck.span(.5, 1.9), long: .03, grown: .35, color: luck.pick(FIRE), cold: "#5a0c04" });
}
/** The fireplace: logs burst into flames and embers, and an empty board makes the whole hearth blaze up. */
export const lodge: Play = {
  light: { from: [-.25, .55, .8], sun: 0xffd9a8, sky: 0x8a9cc8, ground: 0xa04a18 },
  shapes: { coal: 200, log: 24 },
  sheets: {
    // Fire, as noise that runs upwards and eats itself
    blaze: { light: true, many: 3, order: -1, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        vec2 q = p * wide * 0.5; float y = p.y * 0.5 + 0.5, n0 = cloud2(q * 0.4 + vec2(seed * 11.0, -age * 3.0)), high = sin(3.14159 * pow(u, 0.6)), t = age * 2.6; vec2 bend = vec2(cloud2(vec2(q.x * 0.35, q.y * 0.3 - t) + seed * 20.0) - 0.5, 0.0) * (1.0 + 3.0 * y);
        float n = cloud2(vec2(q.x * 0.62 + bend.x * 2.4, q.y * 0.26 - t * 1.25) + seed * 30.0), fine = cloud2(vec2(q.x * 1.7 + bend.x * 3.0, q.y * 0.7 - t * 2.3)), tongues = 0.55 + 0.75 * blur2(vec2(q.x * 0.55 + seed * 9.0, t * 0.5)), side = smoothstep(1.0, 0.45, abs(p.x) + (n0 - 0.5) * 0.3);
        float h = high * tongues * side - y + (n - 0.5) * 0.85 + (fine - 0.5) * 0.3, a = smoothstep(0.0, 0.32, h), hot = smoothstep(0.1, 1.25, h * (0.55 + 0.9 * fine));
        vec3 color = mix(vec3(0.75, 0.1, 0.015), mix(vec3(1.5, 0.5, 0.06), vec3(1.7, 1.25, 0.5), smoothstep(0.4, 1.0, hot)), smoothstep(0.0, 0.5, hot)); color = mix(color, vec3(0.25, 0.4, 1.2), exp(-y * 14.0) * 0.4);
        return vec4(color * (0.3 + 0.95 * fine * fine + 0.25 * n) * mix(0.3, 1.25, smoothstep(0.0, 0.5, y)), a * 0.72 * smoothstep(0.0, 0.2, y + (n0 - 0.5) * 0.12) * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.7, 1.0, u)));
      }` },
    // Warm light that goes out into the room
    warmth: { light: true, many: 2, order: 1, paint: /* glsl */ `vec4 paint(vec2 p) { float r = length(p - vec2(0.0, -0.45)), front = 1.35 * (1.0 - pow(1.0 - u, 1.8)), d = r - front; return vec4(tone * (exp(-d * d * 42.0) * 0.55 + exp(-r * 2.2) * 0.75), 0.6 * (1.0 - smoothstep(0.35, 1.0, u)) * smoothstep(1.0, 0.75, max(abs(p.x), abs(p.y))) * (0.92 + 0.08 * sin(age * 31.0))); }` },
  },
  four(stage, rows) {
    const { luck, mote, piece, sheet, flash, shock, each } = stage, y = midOf(rows);
    sheet("blaze", { x: 5, y: y + 3.6, z: 1, w: 15, h: 12, life: 1, wait: .1, much: .8 });
    shock(5, y, .45, .1); flash(5, y, "#ff9a3c", 1.2, .5, .08); flash(4, y + 2, "#ffb85c", .8, .5, .5);
    // Glowing wood breaks out of the rows, jumps on the sill and goes dark.
    each(rows, 1.7 * stage.share, (x, at) => piece({ shape: "coal", stuff: "coal", x, y: at, z: luck.span(.4, 1.5), vx: (x - 5) * luck.near(1.7, .5) + luck.bell() * 3, vy: luck.near(11, .45), vz: luck.span(1, 8), size: luck.small(.1, .38, 1.8), life: luck.span(.9, 1.8), wait: .1 + luck.small(0, .2), fall: 30, drag: .3, spin: luck.bell() * 1.3, heat: 1, color: "#3a2c26", floor: { y: -.75, bounce: .32, slide: .6, most: 2, hit(px, py, _, fast, when, vx) { for (let i = luck.count(Math.min(2.2, fast * .12) * stage.share); i > 0; i--) ember(stage, px, py, vx * .4 + luck.bell() * 2, luck.span(2, 6), when, luck.span(.3, .8)); } } }));
    for (let i = many(stage, 5); i > 0; i--) piece({ shape: "log", stuff: "wood", x: luck.span(1, 9), y, z: 2, vx: luck.bell() * 6, vy: luck.near(12, .25), vz: luck.span(2, 6), size: luck.span(.7, 1.05), life: 1.6, wait: .12, fall: 27, drag: .2, spin: luck.bell() * .7, heat: 1, color: "#5a3a22" });
    for (let i = many(stage, 130); i > 0; i--) ember(stage, luck.span(-.5, 10.5), y + luck.bell() * 1.5, luck.bell() * 5, luck.near(9, .5), luck.small(.08, .7));
    for (let i = many(stage, 12); i > 0; i--) mote({ look: "smoke", x: luck.span(0, 10), y: y + luck.span(2, 5), z: .8, vx: luck.bell(), vy: luck.span(3, 7), vz: 0, size: luck.span(.7, 1.3), life: luck.span(.9, 1.6), wait: luck.span(.4, .8), drag: .8, grown: 2.4, color: "#6a5a58", much: .24, rise: .3 });
  },
  perfect(stage) {
    const { luck, mote, sheet, flash, shock } = stage;
    sheet("warmth", { x: 5, y: 10, z: -.4, w: 56, h: 44, life: 2.2, tone: "#ff9a40" }); sheet("warmth", { x: 5, y: 10, z: -.4, w: 50, h: 40, life: 1.9, wait: .45, tone: "#ffcf80", much: .7 });
    sheet("blaze", { x: 5, y: 6, z: -3, w: 34, h: 24, life: 1.8, wait: .02 }); sheet("blaze", { x: -4, y: 4, z: 1.5, w: 10, h: 15, life: 1.5, wait: .25, much: .8 }); sheet("blaze", { x: 14, y: 4, z: 1.5, w: 10, h: 15, life: 1.5, wait: .32, much: .8 });
    shock(5, 2, .7, .06); flash(5, 3, "#ffae50", 1.5, 1.2, .04); flash(5, 8, "#ffcf90", 1, 1.1, .8);
    // Sparks wind up over the fire in two turning threads.
    for (let i = many(stage, 260); i > 0; i--) { const u = luck.any(), a = u * 9 + (i % 2) * Math.PI; ember(stage, 5 + Math.cos(a) * (3 + u * 5), -1 + u * 5, -Math.sin(a) * 9, luck.near(15, .3), .05 + u * .8 + luck.small(0, .3), luck.span(1, 2.3)); }
    for (let i = many(stage, 26); i > 0; i--) mote({ look: "flame", x: 5 + luck.bell() * 5, y: luck.span(-1, 4), z: 1.6, vx: luck.bell() * 1.5, vy: luck.near(11, .3), vz: 0, size: luck.small(.4, 1.5), life: luck.span(.4, .9), wait: luck.span(0, .9), fall: -4, drag: .8, grown: .5, color: "#ffb04a" });
    // Snow that came in through the door melts in the warm light.
    for (let i = many(stage, 46); i > 0; i--) mote({ look: "flake", x: luck.span(-8, 18), y: luck.span(14, 24), z: luck.span(.8, 2), vx: luck.bell(), vy: luck.span(-3, -1), vz: 0, size: luck.small(.16, .42), life: luck.span(1.2, 2.2), wait: luck.span(.2, 1), fall: 1.2, drag: .8, swirl: 1.4, spin: luck.bell() * 1.6, grown: .2, color: luck.pick(SNOW), cold: "#ffcf90", rise: .1 });
  },
};
