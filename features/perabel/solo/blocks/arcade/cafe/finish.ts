import * as THREE from "three";
import { lathe, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import type { Kind, Surface } from "@/features/perabel/games/table/stage/effects/materials";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { brickwork } from "@/features/perabel/solo/blocks/arcade/street/town";

type Looks = NonNullable<Parameters<ReturnType<typeof createStuff>>[3]>;
type Own = Looks & { color?: number; rough?: number; surface?: Omit<Surface, "kind">; /** Changes `tone` and may set `bumps`, a height in the units of the room, and `gloss`, which is added to the roughness. `p` is the place, `g` the grain of the piece. */ look?: string; head?: string; uniforms?: Record<string, THREE.IUniform>; plain?: boolean };

/** Finishes for the café. The sun from the street falls on all of them, past the houses, the leaves of the trees and the bars of the windows, and so its light lies on the floor, on a cup and on the brass alike. */
export function createIndoors(outdoors: Outdoors, detailed: boolean, hung: readonly Place3[]) {
  const stuff = createStuff(detailed), warm = { value: 0 }, lampAt = { value: hung.slice(0, 5).map(([x, y, z]) => new THREE.Vector3(x, y - 1, z)) };
  /** The lamps of the room alone light it when it is evening outside, and glow up for three rows. The board keeps its own light. */
  const lamplight = /* glsl */ `if (night + warm > 0.0) { float near_ = 0.0; for (int i = 0; i < 5; i++) { vec3 d = lampAt[i] - vPlace; near_ += 1.0 / (1.0 + dot(d, d) * 0.0032); } near_ = min(near_, 1.2); gl_FragColor.rgb *= mix(vec3(1.0), vec3(0.17, 0.17, 0.25) + vec3(0.95, 0.66, 0.38) * near_, night) * (1.0 + vec3(0.9, 0.58, 0.26) * warm * near_ * 0.6); }`;
  const make = (key: string, kind: Kind, { color = 0xffffff, rough = .6, surface, look = "", head = "", uniforms = {}, plain = false, ...looks }: Own = {}) => {
    // Without a baked grain: what has a look of its own needs no other.
    const made = stuff(kind === "plain" ? "bare" as Kind : kind, color, rough, { vertexColors: !plain, ...looks }, surface);
    made.userData.grained = true; made.userData.drawn = !!(looks.map || looks.emissiveMap || uniforms.ring);
    return patched(made, `indoors ${key} ${detailed}`, {
      uniforms: { ...outdoors.uniforms, warm, lampAt, ...uniforms },
      air: looks.emissive ? "gl_FragColor.rgb *= 1.0 + 0.9 * max(night, warm);" : lamplight,
      vertexHead: "attribute vec4 grain; varying vec4 vGrain; varying vec2 vOwnUv;", move: "vGrain = grain; vOwnUv = uv;",
      head: `varying vec4 vGrain; varying vec2 vOwnUv; ${outdoors.head} uniform float warm; uniform vec3 lampAt[5]; ${head} float lookBumps = 0.0, lookGloss = 0.0;`,
      color: look ? `{ vec3 p = vPlace, tone = diffuseColor.rgb; vec4 g = vGrain; float bumps = 0.0, gloss = 0.0, dotSize = length(fwidth(p)); ${look}\n diffuseColor.rgb = max(tone, 0.0); lookBumps = bumps; lookGloss = gloss; }` : "",
      rough: look && detailed ? "roughnessFactor = clamp(roughnessFactor + lookGloss, 0.05, 1.0);" : "",
      normal: look && detailed ? /* glsl */ `{ vec3 n = inverseTransformDirection(normal, viewMatrix), dx = dFdx(vPlace), dy = dFdy(vPlace), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 bent = abs(det) * n - sign(det) * (dFdx(lookBumps) * r1 + dFdy(lookBumps) * r2); if (dot(bent, bent) > 1e-12) normal = normalize((viewMatrix * vec4(normalize(bent), 0.0)).xyz); }` : "",
      light: /* glsl */ `{ vec3 sn = inverseTransformDirection(normal, viewMatrix); float facing = dot(sn, sunWay); if (facing > 0.0) { float lit = sunAt(vPlace + sn * 0.3, ${detailed ? 8 : 2}) * (1.0 + 0.8 * flare); totalEmissiveRadiance += diffuseColor.rgb * sunTone * 1.7 * facing * lit;
        ${detailed ? "vec3 half_ = normalize(sunWay + normalize(cameraPosition - vPlace)); float smooth_ = 1.0 - roughnessFactor; totalEmissiveRadiance += mix(vec3(0.05), diffuseColor.rgb, metalnessFactor) * sunTone * pow(max(dot(sn, half_), 0.0), 6.0 + 340.0 * smooth_ * smooth_ * smooth_) * smooth_ * 2.4 * lit;" : ""} } }`,
    });
  };
  return {
    make, warm,
    /** Bricks that have been plastered, painted and laid bare again over two hundred years */
    brick: make("brick", "plain", { rough: .9, head: brickwork, look: /* glsl */ `
      vec2 q = vec2(p.x + p.z * 0.9, p.y + 0.12 * (noise3(vec3(p.x * 0.06, 1.0, 2.0)) - 0.5)); vec4 b = bricksAt(q, vec2(4.9, 1.72), 0.3); float fine = noise3(p * 2.6), mid = noise3(p * 0.42), broad = noise3(p * 0.055 + 3.0), seen = smoothstep(0.9, 0.3, dotSize);
      vec3 clay = mix(vec3(0.27, 0.105, 0.065), vec3(0.47, 0.215, 0.135), b.y); clay = mix(clay, vec3(0.34, 0.235, 0.175), step(0.86, b.w)); clay = mix(clay, vec3(0.15, 0.085, 0.07), step(b.w, 0.1) * 0.8); clay *= 0.72 + 0.42 * fine + 0.2 * mid;
      vec3 joint = vec3(0.34, 0.285, 0.225) * (0.55 + 0.5 * fine); tone *= mix(joint * 0.62, clay, mix(0.82, b.x, seen));
      // Old paint that has faded away, and plaster that is left in places, with a broken edge
      float paint = smoothstep(0.50, 0.74, broad * 0.75 + mid * 0.3 + fine * 0.08) * (0.35 + 0.65 * smoothstep(0.3, 0.6, fine)); tone = mix(tone, vec3(0.66, 0.57, 0.45) * (0.75 + 0.3 * fine), paint * 0.42 * b.x);
      float high = smoothstep(14.0, 46.0, p.y) * 0.10 + smoothstep(-20.0, -40.0, p.y) * 0.05, left = broad * 0.8 + mid * 0.16 + fine * 0.03 + high, coat = smoothstep(0.655, 0.668, left); vec3 lime = vec3(0.70, 0.60, 0.47) * (0.78 + 0.22 * mid + 0.12 * fine); float crack = smoothstep(0.022, 0.0, abs(noise3(p * 0.23 + 9.0) - 0.5)) * smoothstep(0.4, 0.6, noise3(p * 0.11)); lime *= 1.0 - 0.55 * crack; tone = mix(tone, lime, coat);
      // Dust in the corners and soot under the ceiling
      float corner = smoothstep(9.0, 0.0, 86.0 - abs(p.x)) + smoothstep(8.0, 0.0, 46.0 - p.y) + 0.6 * smoothstep(10.0, 0.0, p.y + 40.0); tone *= 1.0 - 0.38 * clamp(corner, 0.0, 1.0);
      bumps = mix((b.x * 0.34 + (fine - 0.5) * 0.12 * b.x + (b.w - 0.5) * 0.16 * b.x) * seen, 0.55 - crack * 0.14 + fine * 0.03, coat); gloss = (b.y - 0.5) * 0.16 + 0.05;` }),
    plaster: make("plaster", "plain", { rough: .94, look: /* glsl */ `
      float fine = noise3(p * 1.9), mid = noise3(p * 0.28), broad = noise3(p * 0.045); tone *= 0.84 + 0.16 * broad + 0.08 * fine; float run = noise3(vec3(p.x * 0.5, p.y * 0.05, p.z * 0.5)); tone *= 1.0 - 0.16 * smoothstep(0.55, 0.85, run);
      float crack = smoothstep(0.016, 0.0, abs(noise3(p * 0.14 + 4.0) + 0.08 * (fine - 0.5) - 0.5)) * smoothstep(0.52, 0.62, noise3(p * 0.06 + 20.0)); float off = smoothstep(0.80, 0.81, broad * 0.5 + mid * 0.45 + fine * 0.05); tone = mix(tone, vec3(0.42, 0.25, 0.17) * (0.7 + 0.6 * fine), off); tone *= 1.0 - 0.34 * crack;
      float corner = smoothstep(9.0, 0.0, p.z + 58.0) + smoothstep(8.0, 0.0, 46.0 - p.y); tone *= 1.0 - 0.3 * clamp(corner, 0.0, 1.0); bumps = mid * 0.5 + fine * 0.05 - off * 0.5 - crack * 0.12;` }),
    /** Boards of oak: each has its own colour, length and grain, with gaps, nails, knots and the scratches of a hundred years of chairs */
    floor: make("floor", "plain", { rough: .5, look: /* glsl */ `
      float wide = 4.3, row = floor(p.x / wide), fx = fract(p.x / wide) * wide, own = hash12(vec2(row, 5.0)), z = p.z + own * 60.0, n = floor(z / 46.0), fz = fract(z / 46.0) * 46.0, id = hash12(vec2(row, n) + 13.0), seen = smoothstep(1.1, 0.25, dotSize);
      float gap = min(min(fx, wide - fx), min(fz, 46.0 - fz) * 1.4) + (noise3(vec3(p.xz * 1.6, 2.0)) - 0.5) * 0.10; vec2 knot = vec2(wide * (0.25 + 0.5 * fract(id * 7.1)), 46.0 * fract(id * 3.3)), to = vec2(fx, fz) - knot; float near = length(to * vec2(1.0, 0.45)), ring = exp(-near * near * 1.3) * step(0.45, fract(id * 5.7));
      float line = noise3(vec3((fx + ring * 1.4) * 5.5 + noise3(vec3(p.x, p.z * 0.06, id * 9.0)) * 3.2, p.z * 0.11, id * 31.0)), pore = noise3(vec3(fx * 17.0, p.z * 0.5, id * 17.0)); vec3 wood = mix(vec3(0.20, 0.105, 0.052), vec3(0.42, 0.245, 0.125), 0.3 + 0.5 * line) * (0.72 + 0.5 * id) * (0.84 + 0.26 * pore); wood = mix(wood, vec3(0.10, 0.05, 0.028), smoothstep(0.35, 0.9, ring));
      float worn = smoothstep(0.42, 0.72, noise3(vec3(p.xz * 0.045, 7.0)) + 0.1 * line); wood = mix(wood, wood * 1.28 + vec3(0.035, 0.028, 0.02), worn); float scratch = smoothstep(0.03, 0.0, abs(noise3(vec3(p.x * 0.9 + p.z * 0.24, p.z * 0.10 - p.x * 0.05, 11.0)) - 0.5)) * smoothstep(0.55, 0.7, noise3(vec3(p.xz * 0.12, 5.0))); wood += scratch * 0.05;
      vec2 nail = vec2(min(abs(fx - 0.8), abs(fx - wide + 0.8)), min(abs(fz - 1.1), abs(fz - 44.9))); float head = smoothstep(0.24, 0.16, length(nail)); wood = mix(wood, vec3(0.07, 0.065, 0.06), head * 0.8 * seen); float open = smoothstep(0.13, 0.03, gap); tone *= wood * mix(1.0, 0.16, open * seen);
      bumps = (-open * 0.16 + line * 0.025 - scratch * 0.02 + (id - 0.5) * 0.03) * seen; gloss = worn * 0.24 - (1.0 - worn) * 0.16 + pore * 0.1 + open * 0.4;` }),
    /** Walnut, oiled and handled */
    walnut: make("walnut", "plain", { rough: .46, look: /* glsl */ `float w = noise3(vec3(g.y * 1.1 + g.w * 20.0, g.z * 1.1, g.x * 0.07)), line = noise3(vec3((g.y + w * 1.5) * 5.0, (g.z + w) * 5.0, g.x * 0.12 + g.w * 9.0)), pore = noise3(vec3(g.y * 21.0, g.z * 21.0, g.x * 0.9)); tone *= (0.58 + 0.55 * line + 0.28 * w) * (0.86 + 0.2 * pore); bumps = line * 0.02 + pore * 0.012; gloss = pore * 0.12 + 0.1 * (noise3(p * 0.4) - 0.5);` }),
    /** Wood under paint that has come off where hands and trays have touched it */
    painted: make("painted", "plain", { rough: .5, look: /* glsl */ `float line = noise3(vec3(g.y * 4.0, g.z * 4.0, g.x * 0.12)), fine = noise3(p * 2.8), spot = noise3(p * 0.36); tone *= 0.84 + 0.13 * line + 0.1 * spot; float off = smoothstep(0.80, 0.82, spot * 0.55 + fine * 0.45); tone = mix(tone, vec3(0.30, 0.18, 0.10) * (0.7 + 0.5 * line), off * 0.85); bumps = line * 0.02 - off * 0.06; gloss = off * 0.3;` }),
    china: make("china", "plain", { rough: .16, side: THREE.DoubleSide, look: "tone *= 0.95 + 0.07 * noise3(p * 0.9);" }),
    /** Steel with a fine brushed grain, with the prints of fingers and drops that have dried */
    steel: make("steel", "brushed", { rough: .26, metalness: .95, surface: { fine: .8, depth: .8 }, look: "float smear = smoothstep(0.56, 0.74, noise3(p * 0.55)), dot_ = smoothstep(0.76, 0.84, noise3(p * 2.4)) * smoothstep(0.5, 0.7, noise3(p * 0.4 + 4.0)); tone *= 0.93 + 0.08 * noise3(p * 0.3) - 0.05 * dot_; gloss = smear * 0.13 + dot_ * 0.16;" }),
    chrome: make("chrome", "metal", { rough: .1, metalness: 1, surface: { depth: .25 }, look: "gloss = smoothstep(0.55, 0.8, noise3(p * 0.8)) * 0.12;" }),
    brass: make("brass", "metal", { rough: .27, metalness: .95, surface: { depth: .6 }, look: "float old = smoothstep(0.45, 0.8, noise3(p * 1.1)); tone = mix(tone, tone * vec3(0.58, 0.48, 0.36), old * 0.7); gloss = old * 0.24;" }),
    iron: make("iron", "metal", { rough: .5, metalness: .6 }),
    leather: make("leather", "leather", { rough: .48, surface: { depth: 1.2 }, look: "float worn = smoothstep(0.5, 0.78, noise3(p * 0.5)); tone *= 0.86 + 0.3 * worn; gloss = -worn * 0.1;" }),
    cloth: make("cloth", "cloth", { rough: .95, side: THREE.DoubleSide, surface: { depth: 1.5 } }),
    clay: make("clay", "stone", { rough: .88, look: "float salt = smoothstep(0.55, 0.8, noise3(p * 0.9)); tone = mix(tone, vec3(0.72, 0.64, 0.55), salt * 0.3);" }),
    marble: make("marble", "plain", { rough: .22, look: "float w = noise3(p * 0.3), v = abs(noise3(p * 0.42 + w * 1.6) - 0.5), u = abs(noise3(p * 1.1 + w * 2.0 + 5.0) - 0.5); tone *= 0.97 - 0.34 * smoothstep(0.05, 0.0, v) - 0.14 * smoothstep(0.04, 0.0, u);" }),
    paper: make("paper", "paper", { rough: .9, side: THREE.DoubleSide, surface: { depth: .5 } }),
    /** Crust out of the oven. The colour comes with the shape; butter makes it shine in places. */
    crust: make("crust", "paper", { rough: .42, surface: { fine: 2.2, depth: 1, scatter: 0xffb060 }, look: "float fine = noise3(p * 6.0), flake = noise3(vec3(p.x * 9.0, p.y * 3.0, p.z * 9.0)); tone *= 0.82 + 0.3 * fine; bumps = flake * 0.045 + fine * 0.02; gloss = 0.25 * (noise3(p * 1.5) - 0.55);" }),
    sponge: make("sponge", "paper", { rough: .95, surface: { fine: 2, depth: 1.6, scatter: 0xffc890 }, look: "float hole = smoothstep(0.62, 0.72, noise3(p * 4.2)); tone *= 0.9 + 0.2 * noise3(p * 2.0) - 0.34 * hole; bumps = -hole * 0.12;" }),
    cream: make("cream", "glaze", { rough: .42, surface: { depth: .6, scatter: 0xffe6c0 } }),
    sweet: make("sweet", "glaze", { rough: .13, surface: { depth: .5, scatter: 0xff4030 } }),
    bean: make("bean", "glaze", { rough: .32, surface: { depth: .8 } }),
    leaf: make("leaf", "foliage", { rough: .42, side: THREE.DoubleSide, surface: { depth: .6, scatter: 0x9fd04a } }),
    soil: make("soil", "rock", { rough: 1, surface: { fine: 3 } }),
    glow: make("glow", "glaze", { color: 0xffdf9a, rough: .3, emissive: 0xffb45e, emissiveIntensity: 2.2, plain: true }),
    /** Glass shows itself by its edges, by what it mirrors, and by what hands have left on it. */
    glass: glass(outdoors, .1, lampAt), pane: glass(outdoors, .035, lampAt),
  };
}
export type Indoors = ReturnType<typeof createIndoors>;

function glass(outdoors: Outdoors, body: number, lampAt: { value: THREE.Vector3[] }) {
  const made = new THREE.ShaderMaterial({
    uniforms: { ...outdoors.uniforms, lampAt }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec3 here, up; void main() { vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; up = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: /* glsl */ `varying vec3 here, up; uniform vec3 lampAt[5]; ${outdoors.head}
      void main() { vec3 n = normalize(up), eye = normalize(cameraPosition - here); if (dot(n, eye) < 0.0) n = -n; n = normalize(n + (vec3(noise3(here * 0.35), noise3(here * 0.35 + 7.0), noise3(here * 0.35 + 13.0)) - 0.5) * 0.05); float edge = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
        vec3 way = reflect(-eye, n); float bars = smoothstep(0.1, 0.24, abs(fract(way.y * 1.6 + 0.2) - 0.5)) * smoothstep(0.06, 0.16, abs(fract(atan(way.x, way.z) * 1.4) - 0.5)), window_ = smoothstep(-0.1, 0.1, -way.x) * smoothstep(-0.15, 0.0, way.y) * smoothstep(0.75, 0.55, way.y) * bars; float smear = smoothstep(0.52, 0.8, noise3(here * 0.5) * 0.8 + noise3(here * vec3(1.0, 4.0, 1.0)) * 0.3);
        vec3 light = vec3(0.95, 0.97, 1.0) * window_ * (0.12 + 0.9 * edge) + vec3(0.9, 0.95, 0.94) * edge * 0.42 + sunTone * 0.05 * smear * sunAt(here, 2) + vec3(0.8, 0.86, 0.84) * ${body.toFixed(3)} * 0.5; light *= 1.0 - 0.72 * night; if (night > 0.0) for (int i = 0; i < 5; i++) { vec3 to = lampAt[i] - here; float along = dot(to, way), miss = length(to - way * along); light += vec3(1.0, 0.64, 0.30) * night * step(0.0, along) * (1.5 * exp(-miss * miss * 0.10) + 0.12 * exp(-miss * miss * 0.006)); } float cover = clamp(${body.toFixed(3)} + edge * 0.4 + smear * 0.02, 0.0, 0.8); gl_FragColor = vec4(light, cover * 0.45); gl_FragColor.rgb /= max(gl_FragColor.a, 0.12); gl_FragColor.a = max(gl_FragColor.a, 0.02); #include <tonemapping_fragment>
      }`.replace("#include", "\n#include"),
  });
  made.userData.own = true;
  return made;
}
/** A cup with a foot, a thin lip and a handle; a saucer with a ring for it; what they look like from inside is part of the shape. */
export const cupShape = (r: number, h: number) => lathe([[0, 0], [r * .55, 0], [r * .58, h * .05], [r * .5, h * .1], [r * .66, h * .2], [r * .9, h * .55], [r, h], [r * .985, h * 1.015], [r * .94, h], [r * .84, h * .56], [r * .6, h * .24], [0, h * .18]], 40);
export const saucerShape = (r: number) => lathe([[0, 0], [r * .5, 0], [r * .55, r * .05], [r * .9, r * .15], [r, r * .2], [r * .98, r * .225], [r * .6, r * .1], [r * .42, r * .075], [r * .38, r * .1], [0, r * .09]], 44);
export type Spot = { at: Place3; turn?: number };
