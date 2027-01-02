import { around, many, midOf } from "@/features/perabel/solo/blocks/arcade/fx/common";
import type { Play, Stage } from "@/features/perabel/solo/blocks/arcade/fx/fx";

const WATER = ["#eafcff", "#8fe6f5", "#c8f6ff", "#ffffff"], RAIN = ["#ff8a8a", "#ffc46a", "#fff08a", "#8affb0", "#8ad8ff", "#c79aff"];
/** One drop on its way to the sand: where it lands, rings and small drops jump up. */
function drop({ luck, mote, ground, share }: Stage, x: number, y: number, vx: number, vy: number, size: number, wait: number, color = luck.pick(WATER), vz = luck.span(-1, 8)) {
  mote({
    look: "drop", x, y, z: luck.span(.6, 1.8), vx, vy, vz, size, life: luck.span(1.1, 2), wait, fall: 24, drag: .18, long: .035, grown: .8, color,
    floor: { y: ground + .12, bounce: .12, slide: .4, most: 0, hit(at, floor, z, fast, when) {
      if (size < .1 || !luck.chance(.35 + .5 * share)) return;
      mote({ look: "foam", x: at, y: floor, z, vx: 0, vy: 0, vz: 0, size: size * 1.4, life: .5, wait: when, grown: 2.4, color: "#f4fdff", much: .55 });
      for (let i = luck.count(1.6); i > 0; i--) mote({ look: "drop", x: at, y: floor, z, vx: luck.bell() * 2.4, vy: fast * luck.span(.12, .3), vz: luck.bell() * 2, size: size * luck.span(.25, .5), life: .5, wait: when, fall: 24, color });
    } },
  });
}
/** Water: the rows splash up like a wave at a pier, and an empty board calls the large one. */
export const sea: Play = {
  light: { from: [-.35, .75, .55], sun: 0xfff3dc, sky: 0x9fd4ee, ground: 0xc9b184 },
  shapes: {},
  sheets: {
    // A wall of water that rises out of the sea behind the machine: light shines through where it is thin, foam slides down its face, and its crest leans over
    wave: { order: -1, paint: /* glsl */ `
      vec4 paint(vec2 p) {
        vec2 q = p * wide * 0.5; float x = q.x, rise = smoothstep(0.0, 0.36, u), sink = smoothstep(0.52, 1.0, u), high = rise * (1.0 - sink * sink);
        float swell = 0.8 + 0.14 * sin(x * 0.13 + seed * 6.0 + age * 0.6) + 0.07 * sin(x * 0.31 - age * 1.3), lumps = (cloud2(vec2(x * 0.42 + seed * 30.0, age * 1.9)) - 0.5) * (1.3 + 2.2 * smoothstep(0.25, 0.55, u));
        float top = -wide.y * 0.5 + wide.y * 0.94 * swell * high * smoothstep(1.0, 0.55, abs(p.x)) + lumps, deep = top - q.y; if (deep < 0.0) return vec4(0.0);
        float face = deep / max(0.1, top + wide.y * 0.5), pull = age * 7.0 + 3.0 * rise; vec2 flow = vec2(x * 0.55 + 0.35 * sin(deep * 0.5 + x * 0.2), (q.y + pull) * 0.16);
        float veins = cloud2(flow + seed * 9.0), fine = cloud2(vec2(x * 2.1, (q.y + pull * 1.3) * 0.55)), ridged = 1.0 - abs(veins * 2.0 - 1.0), lace = smoothstep(0.72, 0.97, ridged + 0.22 * (fine - 0.5)) * smoothstep(1.1, 0.15, face);
        float tilt = (cloud2(vec2(x * 0.9 + 0.2, (q.y + pull) * 0.34)) - cloud2(vec2(x * 0.9 - 0.2, (q.y + pull) * 0.34))) * 1.6, lip = exp(-deep * 0.95), under = exp(-pow((deep - 2.3) / 1.1, 2.0)) * smoothstep(0.2, 0.5, u);
        vec3 color = mix(vec3(0.16, 0.74, 0.7), vec3(0.01, 0.22, 0.36), smoothstep(0.0, 0.85, face)); color += vec3(0.32, 0.75, 0.52) * exp(-deep * 0.32) * (0.5 + 0.5 * veins); color *= 1.0 + tilt * 0.9 - under * 0.42; color += vec3(0.55, 0.75, 0.9) * pow(clamp(0.5 + tilt, 0.0, 1.0), 6.0) * 0.5;
        float foam = clamp(lace * 0.75 + smoothstep(0.3, 0.95, lip + (fine - 0.5) * 0.7), 0.0, 1.0); color = mix(color, vec3(0.9, 0.98, 1.0) * (0.78 + 0.34 * fine), foam);
        float edge = smoothstep(0.0, 0.25 + 0.5 * fine, deep); return vec4(color, edge * mix(0.84, 0.97, foam) * smoothstep(-1.0, -0.9, p.y) * (1.0 - smoothstep(0.86, 1.0, u)) * smoothstep(1.0, 0.8, abs(p.x)));
      }` },
    rays: { light: true, order: 2, paint: /* glsl */ `
      vec4 paint(vec2 p) { vec2 q = p - vec2(0.75, 0.95); float a = atan(q.y, q.x), r = length(q), beams = pow(blur2(vec2(a * 9.0 + seed * 9.0, age * 0.5)), 2.0) + 0.6 * pow(blur2(vec2(a * 21.0, age * 0.8 + 4.0)), 3.0);
        return vec4(tone * beams, 0.5 * sin(3.14159 * u) * exp(-r * 0.85) * smoothstep(0.0, 0.3, r)); }` },
    rainbow: { light: true, order: 2, paint: /* glsl */ `
      vec4 paint(vec2 p) { vec2 q = p - vec2(0.0, -0.75); float r = (length(q * vec2(1.0, 0.92)) - 1.18) / 0.2, a = atan(q.x, q.y); if (abs(r) > 1.0) return vec4(0.0);
        vec3 hue = clamp(abs(fract(0.44 - r * 0.4 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); float drawn = smoothstep(0.0, 0.25, u * 2.6 - 0.25 - (a / 1.6 + 1.0) * 0.5);
        return vec4(hue, 0.42 * drawn * (1.0 - r * r) * (1.0 - smoothstep(0.65, 1.0, u)) * (0.75 + 0.5 * cloud2(p * 5.0 + age * 0.3))); }` },
  },
  four(stage, rows) {
    const { luck, mote, flash, shock, ground } = stage, y = midOf(rows);
    shock(5, y, .6, .1); flash(5, y + 3, "#dffaff", .5, .5, .1);
    // A crown of water: the sides are thrown out flat, the middle stands up high.
    for (let i = many(stage, 190); i > 0; i--) { const x = luck.span(-.6, 10.6), side = (x - 5) / 5, size = luck.small(.05, .3, 2.2); drop(stage, x, y + luck.span(-1, 1.5), side * luck.near(10, .4) + luck.bell() * 2, luck.near(17 - Math.abs(side) * 6, .35), size, .1 + luck.small(0, .28)); }
    for (let i = many(stage, 26); i > 0; i--) mote({ look: "foam", x: luck.span(-2, 12), y: y + luck.span(0, 4), z: luck.span(1, 2), vx: luck.bell() * 4, vy: luck.span(4, 11), vz: 2, size: luck.small(.2, .8), life: luck.span(.5, 1), wait: luck.span(.15, .45), fall: 17, drag: .8, spin: luck.bell(), grown: 1.5, color: "#f2fdff", much: .8 });
    for (let i = many(stage, 14); i > 0; i--) mote({ look: "smoke", x: luck.span(-3, 13), y: y + luck.span(0, 5), z: 1.4, vx: luck.bell() * 2, vy: luck.span(1, 4), vz: 1, size: luck.span(.7, 1.6), life: luck.span(.8, 1.5), wait: luck.span(.3, .7), drag: 1.4, grown: 2.4, color: "#dff6fb", much: .3, rise: .3 });
    // Water that runs off the lower edge
    for (let i = many(stage, 40); i > 0; i--) drop(stage, luck.span(-.4, 10.4), luck.span(-.9, -.4), luck.bell() * .6, luck.span(-3, 0), luck.small(.05, .16), luck.span(.45, 1.1), undefined, luck.span(0, 2));
    if (ground < -2) for (let i = many(stage, 8); i > 0; i--) mote({ look: "foam", x: luck.span(-3, 13), y: ground + .15, z: luck.span(0, 4), vx: luck.bell(), vy: 0, vz: 0, size: luck.span(.4, .9), life: 1.3, wait: luck.span(.5, .9), grown: 2.2, color: "#eefbff", much: .5, rise: .1 });
  },
  perfect(stage) {
    const { luck, mote, sheet, flash, shock } = stage;
    sheet("rays", { x: 5, y: 12, z: -1, w: 70, h: 46, life: 2.4, tone: "#ffe2a0" });
    sheet("rainbow", { x: 5, y: 8, z: -1.2, w: 42, h: 30, life: 2.3, wait: .35 });
    sheet("wave", { x: 5, y: 9.5, z: -4.5, w: 84, h: 33, life: 1.75, wait: .02 });
    shock(5, 16, .9, .68); flash(5, 16, "#fff0c0", .9, 1.4);
    // Its crest breaks over the machine: spray flies ahead of it, and light breaks in the drops.
    for (let i = many(stage, 330); i > 0; i--) drop(stage, luck.span(-15, 25), luck.near(20, .1), luck.bell() * 5, luck.near(7, .7), luck.small(.05, .3, 2), .42 + luck.small(0, .6, 1.4), luck.chance(.5) ? luck.pick(RAIN) : undefined, luck.span(2, 13));
    for (let i = many(stage, 50); i > 0; i--) mote({ look: luck.chance(.45) ? "foam" : "smoke", x: luck.span(-15, 25), y: luck.near(20, .1), z: luck.span(-1, 2), vx: luck.bell() * 4, vy: luck.near(5, .8), vz: luck.span(1, 6), size: luck.small(.4, 1.7), life: luck.span(.7, 1.4), wait: .4 + luck.span(0, .5), fall: 13, drag: 1, grown: 1.9, color: "#effcff", much: .5, rise: .12 });
    around(stage, 30, a => mote({ look: "star", x: 5 + Math.cos(a) * luck.span(3, 13), y: 10 + Math.sin(a) * luck.span(4, 11), z: 1.6, vx: 0, vy: -.8, vz: 0, size: luck.small(.4, 1.3), life: luck.span(.4, 1), wait: luck.span(.8, 2), color: luck.pick(["#fff0b8", "#ffffff", ...RAIN]) }));
  },
};
