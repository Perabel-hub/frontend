import { many, midOf, TAU } from "@/features/perabel/solo/blocks/arcade/fx/common";
import type { Full, Play, Stage } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const COIN = ["#ffd23f", "#fff2b8", "#ff9a3c"], BRIGHT = ["#ff4f6a", "#ffd23f", "#5cff8a", "#4fd8ff", "#ff8af0", "#ffffff"];
/** When the blinking rows fall apart, in seconds after the landing. */
export const CRUMBLE = .29;
/** Every block falls apart into dots, each with a way of its own: no two clears look the same. */
function crumble(stage: Stage, rows: readonly Full[], strength: number) {
  const { luck, mote, each, share } = stage, lean = luck.bell() * 1.6;
  each(rows, 4.5 * Math.min(1, share + .2) + strength * 2.5, (x, y, color, column) => {
    const kind = luck.weigh([["pixel", 10], ["bar", 2.5], ["cross", 1.1 + strength], ["pixelight", 1.2]] as const), heavy = luck.chance(.28), fast = luck.small(1.5, 15, 1.5) * (.75 + strength * .5), a = luck.span(0, TAU);
    mote({
      look: kind, x, y, z: luck.span(.5, 1.3), vx: Math.cos(a) * fast * .7 + (column - 4.5) * luck.near(.6, .8) + lean, vy: Math.sin(a) * fast * .6 + luck.near(5, .6), vz: luck.span(0, 5),
      size: kind === "bar" ? luck.span(.14, .32) : kind === "cross" ? luck.span(.2, .42) : luck.small(.06, .22, 1.7), life: luck.small(.28, 1.25, 1.5) * (.8 + strength * .5), wait: CRUMBLE + luck.small(0, .13),
      fall: heavy ? luck.span(30, 46) : luck.span(12, 28), drag: luck.chance(.3) ? luck.span(.8, 2.4) : .1, spin: kind === "bar" ? luck.pick([-6, -3, 3, 6]) : 0, grown: luck.pick([.5, 1, 1]), much: luck.span(.75, 1),
      color: luck.chance(.12) ? "#ffffff" : color, cold: luck.chance(.2) ? luck.pick(BRIGHT) : color, blink: luck.chance(.16) ? luck.span(7, 15) : 0,
      floor: { y: luck.span(-.9, -.75), bounce: luck.span(.25, .62), slide: luck.span(.5, .85), most: luck.chance(.6) ? 2 : 0 },
    });
  });
  // A few leave an image of themselves behind.
  each(rows, .16 * share, (x, y, color) => { const vx = luck.bell() * 7, vy = luck.span(6, 15); for (let i = 0; i < 4; i++) mote({ look: "pixel", x, y, z: .9, vx, vy, vz: 2, size: .2 - i * .03, life: .8, wait: CRUMBLE + i * .05, fall: 26, color, much: 1 - i * .24, grown: 1 }); });
}
/** The few colours an explosion had then. */
const PALETTE = "vec3 heat(float h) { return h > 0.82 ? vec3(1.5, 1.5, 1.3) : h > 0.62 ? vec3(1.5, 1.1, 0.3) : h > 0.42 ? vec3(1.3, 0.55, 0.12) : h > 0.24 ? vec3(0.85, 0.16, 0.12) : vec3(0.28, 0.1, 0.2); }";
export const retro: Play = {
  light: { from: [-.3, .7, .65], sun: 0xffe2b8, sky: 0xb7b0ff, ground: 0x6a4630 },
  shapes: { voxel: 260 },
  clear: crumble,
  sheets: {
    boom: { many: 5, order: 5, paint: /* glsl */ `
      ${PALETTE}
      vec4 paint(vec2 p) {
        float cells = 30.0, step_ = floor(u * 11.0) / 11.0; vec2 c = (floor((p * 0.5 + 0.5) * cells) + 0.5) / cells * 2.0 - 1.0; float r = length(c), a = atan(c.y, c.x), n = hash1(floor((p * 0.5 + 0.5) * cells) + seed * 90.0 + floor(age * 12.0)), lobes = 0.2 * sin(a * 7.0 + seed * 30.0) + 0.13 * sin(a * 4.0 + seed * 70.0);
        float size = (0.25 + 0.72 * pow(step_, 0.5)) * (1.0 + lobes * 0.7), hole = max(0.0, step_ * 1.5 - 0.5) * (1.0 + lobes); if (r > size || r < hole) return vec4(0.0);
        float h = 1.15 - r / size * 0.75 - step_ * 0.75 + (n - 0.5) * 0.32; if (h < 0.12 || n < (step_ - 0.55) * 1.8) return vec4(0.0);
        return vec4(heat(h), 1.0);
      }` },
    // The screen keeps the picture for a moment: lines roll over it, and its three colours lie side by side
    crt: { light: true, order: 4, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float line = 0.55 + 0.45 * step(0.5, fract(p.y * 62.0)), roll = exp(-abs(fract(p.y * 0.5 - u * 2.3) - 0.5) * 11.0), tear = step(0.93, hash1(vec2(floor(p.y * 26.0), floor(age * 20.0) + seed * 9.0))), late = 1.0 - u;
        vec2 e = smoothstep(0.0, 0.05, 1.0 - abs(p)); vec3 c = vec3(0.0); for (int i = 0; i < 3; i++) { float s = (float(i) - 1.0) * 0.045 * late * late + tear * 0.05, x = abs(p.x - s), bar = smoothstep(0.03, 0.0, abs(x - 0.97)) + smoothstep(0.025, 0.0, abs(abs(p.y + s * 0.6) - 0.98)); c[i] = bar * 1.3; }
        c += vec3(0.5, 0.9, 0.35) * (roll * 0.34 + tear * 0.22 + 0.1 * late) * line; return vec4(c * (0.6 + 0.4 * line), e.x * e.y * late * (0.85 + 0.15 * sin(age * 70.0)));
      }` },
    fire: { light: true, many: 7, order: 5, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        float cells = 44.0; vec2 c = (floor((p * 0.5 + 0.5) * cells) + 0.5) / cells * 2.0 - 1.0; c.y += u * u * 0.28; float r = length(c), a = atan(c.y, c.x), spokes = 12.0 + floor(seed * 3.0) * 4.0, near = abs(fract(a / 6.2832 * spokes + 0.5) - 0.5) / spokes * 6.2832 * r, front = 0.94 * (1.0 - pow(1.0 - min(1.0, u * 1.5), 2.5)), back = front * smoothstep(0.15, 0.85, u);
        float on = step(near, 0.026) * step(back, r) * step(r, front), ring = step(abs(r - front * 0.55), 0.024) * step(0.5, fract(a / 6.2832 * spokes * 0.5)) * step(0.2, u), tip = step(abs(r - front), 0.045) * step(near, 0.05), twinkle = step(0.3 + u * 0.6, hash1(floor((p * 0.5 + 0.5) * cells) + floor(age * 14.0)));
        return vec4(mix(tone, vec3(1.0), tip * 0.8) * (on * 0.9 + tip) + tone2 * ring, step(0.5, on + ring + tip) * (u > 0.55 ? twinkle : 1.0));
      }` },
    // The cup of the winner, drawn with sixteen dots across
    cup: { many: 1, order: 6, paint: /* glsl */ `
      int rowOf(int y) { return y == 0 ? 4080 : y == 1 ? 8184 : y == 2 ? 32766 : y == 3 ? 45045 : y == 4 ? 45045 : y == 5 ? 45045 : y == 6 ? 26598 : y == 7 ? 16380 : y == 8 ? 4080 : y == 9 ? 2016 : y == 10 ? 960 : y == 11 ? 384 : y == 12 ? 384 : y == 13 ? 960 : y == 14 ? 4080 : 4080; }
      vec4 paint(vec2 p) {
        ivec2 c = ivec2(floor((p * vec2(0.5, -0.5) + 0.5) * 16.0)); if (c.x < 0 || c.x > 15 || c.y < 0 || c.y > 15) return vec4(0.0); int row = rowOf(c.y); if (((row >> c.x) & 1) == 0) return vec4(0.0);
        bool left = ((row >> max(0, c.x - 1)) & 1) == 0 || c.x == 0, right = c.x == 15 || ((row >> (c.x + 1)) & 1) == 0; float shine = step(abs(float(c.x) - float(c.y) * 0.6 - (fract(age * 0.9) * 40.0 - 12.0)), 1.1);
        vec3 gold = right ? vec3(0.62, 0.3, 0.06) : left ? vec3(1.5, 1.2, 0.5) : c.x < 6 ? vec3(1.3, 0.95, 0.25) : c.x < 11 ? vec3(1.1, 0.7, 0.12) : vec3(0.85, 0.47, 0.08); return vec4(mix(gold, vec3(1.8, 1.7, 1.4), shine), u > 0.82 ? step(0.5, fract(age * 12.0)) : 1.0);
      }` },
  },
  four(stage, rows) {
    const { luck, mote, piece, sheet, flash, shock } = stage, y = midOf(rows);
    sheet("crt", { x: 5, y: 10, w: 10, h: 20, life: .9, wait: .05 });
    sheet("boom", { x: 5, y, w: 15, h: 15, life: .62, wait: CRUMBLE - .05 });
    for (let i = 0; i < 4; i++) sheet("boom", { x: luck.span(0, 10), y: y + luck.bell() * 2.5, z: 1.1, w: luck.span(4, 8), h: luck.span(5, 7), life: luck.span(.35, .55), wait: CRUMBLE + .06 + i * .09 });
    shock(5, y, .5, CRUMBLE); flash(5, y, "#ffb04a", 1, .35, CRUMBLE);
    // Solid dots tumble out of the screen and jump on the ledge, and coins spring up on both sides.
    for (let i = many(stage, 90); i > 0; i--) piece({ shape: "voxel", stuff: "plastic", x: luck.span(0, 10), y: y + luck.span(-2, 2), z: 1, vx: luck.bell() * 9, vy: luck.near(13, .5), vz: luck.span(1, 9), size: luck.small(.09, .28), life: luck.span(.8, 1.6), wait: CRUMBLE + luck.small(0, .15), fall: luck.span(30, 44), drag: .2, spin: luck.bell() * 1.6, color: luck.pick(BRIGHT), floor: { y: -.85, bounce: luck.span(.3, .6), slide: .7, most: 2 } });
    for (let i = many(stage, 60); i > 0; i--) { const side = luck.sign(); mote({ look: luck.weigh([["pixel", 5], ["cross", 2]] as const), x: side > 0 ? 10.3 : -.3, y: luck.span(0, 2), z: 1, vx: side * luck.small(1, 9), vy: luck.near(23, .3), vz: luck.span(1, 4), size: luck.small(.1, .34), life: luck.span(.8, 1.5), wait: CRUMBLE + luck.span(0, .4), fall: luck.span(28, 40), blink: luck.chance(.3) ? 12 : 0, grown: 1, color: luck.pick(COIN), floor: { y: -.85, bounce: .5, slide: .7, most: 1 } }); }
  },
  perfect(stage) {
    const { luck, mote, sheet, flash, shock } = stage;
    sheet("cup", { x: 5, y: 16.9, z: 1.4, w: 5.4, h: 5.4, life: 1.7, wait: .25 });
    sheet("crt", { x: 5, y: 10, w: 10, h: 20, life: 1.5 });
    shock(5, 10, .5, .1);
    // One rocket after the other, never at the same place or pace
    for (let i = 0; i < 7; i++) {
      const x = [-3.5, 13.5, 1.5, 8.8, -1, 11, 5][i] + luck.bell() * .7, top = luck.span(9, 19), wait = .08 + i * .17 + luck.span(0, .07), rise = luck.span(.24, .36), color = BRIGHT[(i + Math.floor(luck.any() * 2)) % 5];
      for (let j = 0; j < 5; j++) mote({ look: "pixelight", x, y: 0, z: 1, vx: 0, vy: top / rise, vz: 0, size: .16 - j * .02, life: rise, wait: wait + j * .022, grown: 1, color: "#fff2b8", much: 1 - j * .18 });
      const size = luck.span(8, 13); sheet("fire", { x, y: top, z: 1.1, w: size, h: size, life: luck.span(.75, 1.05), wait: wait + rise, tone: color, tone2: luck.pick(BRIGHT) });
      flash(x, top, color, .8, .35, wait + rise);
      for (let j = many(stage, 22); j > 0; j--) { const a = luck.span(0, TAU), fast = luck.small(2, 11); mote({ look: luck.pick(["pixel", "cross", "pixelight"] as const), x, y: top, z: 1.2, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, vz: 0, size: luck.small(.08, .24), life: luck.span(.6, 1.4), wait: wait + rise, fall: luck.span(6, 16), drag: luck.span(.4, 1.6), blink: luck.chance(.5) ? luck.span(6, 14) : 0, grown: 1, color: luck.pick([color, "#ffffff", "#ffd23f"]), floor: { y: -.85, bounce: .4, slide: .7, most: 1 } }); }
    }
    for (let i = many(stage, 70); i > 0; i--) mote({ look: luck.weigh([["pixel", 4], ["cross", 2], ["bar", 1]] as const), x: luck.span(-6, 16), y: luck.span(20, 26), z: luck.span(.8, 2), vx: luck.bell(), vy: luck.span(-7, -2), vz: 0, size: luck.small(.1, .3), life: luck.span(1.2, 2.2), wait: luck.span(.3, 1.1), fall: luck.span(3, 9), spin: luck.pick([0, 3, -3]), grown: 1, color: luck.pick([...COIN, ...BRIGHT]) });
  },
};
