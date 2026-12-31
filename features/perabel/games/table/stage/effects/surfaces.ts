import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { gathered, gatherUniforms, type Gather } from "@/features/perabel/games/table/stage/effects/gather";
import { kinds, wildKinds, surfaceOf, type Kind } from "@/features/perabel/games/table/stage/effects/materials";
import type { Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

const SIZE = 512;
/** For each kind: units of the table that one picture covers, how steep and how deep its dents are, how much its gloss and colour vary, and how much scratches and dust show on it. */
const looks: Record<Kind, { span: number; steep: number; deep: number; gloss: number; tint: number; wear: number }> = {
  wood: { span: 5, steep: 0.22, deep: 0.035, gloss: 0.4, tint: 0.2, wear: 0.8 },
  stone: { span: 1.6, steep: 0.18, deep: 0.012, gloss: 0.5, tint: 0.35, wear: 0.6 },
  shell: { span: 1.1, steep: 0.1, deep: 0.006, gloss: 0.35, tint: 0.16, wear: 0.6 },
  cloth: { span: 1.5, steep: 0.55, deep: 0.05, gloss: 0.15, tint: 0.22, wear: 0 },
  paper: { span: 2.4, steep: 0.3, deep: 0.008, gloss: 0.15, tint: 0.07, wear: 0.1 },
  leather: { span: 1.5, steep: 0.4, deep: 0.035, gloss: 0.18, tint: 0.2, wear: 0.5 },
  metal: { span: 2.6, steep: 0.3, deep: 0.012, gloss: 0.6, tint: 0.12, wear: 1 },
  glaze: { span: 3, steep: 0.12, deep: 0, gloss: 0.4, tint: 0.05, wear: 0.8 },
  plain: { span: 2, steep: 0.3, deep: 0, gloss: 0.3, tint: 0.1, wear: 0.6 },
  sand: { span: 6, steep: 0.9, deep: 0.03, gloss: 0.2, tint: 0.2, wear: 0 },
  bark: { span: 5, steep: 0.7, deep: 0.08, gloss: 0.25, tint: 0.3, wear: 0 },
  rock: { span: 7, steep: 0.8, deep: 0.05, gloss: 0.3, tint: 0.3, wear: 0 },
  foliage: { span: 3, steep: 0.35, deep: 0, gloss: 0.35, tint: 0.24, wear: 0 },
  fur: { span: 2.4, steep: 0.6, deep: 0.05, gloss: 0.1, tint: 0.3, wear: 0 },
  snow: { span: 4, steep: 0.4, deep: 0.02, gloss: 0.3, tint: 0.06, wear: 0 },
  skin: { span: 5, steep: 0.1, deep: 0, gloss: 0.5, tint: 0.1, wear: 0.15 },
  brushed: { span: 3, steep: 0.14, deep: 0, gloss: 0.7, tint: 0.1, wear: 1 },
  plaster: { span: 6, steep: 0.5, deep: 0.01, gloss: 0.12, tint: 0.12, wear: 0.2 },
  plastic: { span: 0.9, steep: 0.12, deep: 0, gloss: 0.35, tint: 0.05, wear: 0.9 },
};
/** How much one spot of a large rich surface differs from another; woven and moulded things are even. */
const stains: Partial<Record<Kind, number>> = { cloth: .12, plain: .15, glaze: .1, plastic: .1, metal: .3, brushed: .3, skin: .3, paper: .3, leather: .4, rock: 1, bark: 1, foliage: .9, plaster: .9 };
/** What the colour is multiplied with in the hollows and on the heights of rich surfaces. */
const tones: Partial<Record<Kind, [number, number]>> = {
  wood: [0x9a7f70, 0xfffaf0], stone: [0xb4b0b8, 0xfffdf6], cloth: [0xa7a0ae, 0xffffff], leather: [0x9b8f8f, 0xfffaf4], sand: [0xc9ab8c, 0xfffdf4], bark: [0x5d4a44, 0xfff2da],
  rock: [0x77727e, 0xfff8ea], foliage: [0x8ba88c, 0xfaffd8], fur: [0x8a6a5c, 0xfff6e4], snow: [0xb9cdf2, 0xffffff], skin: [0xd8e2ea, 0xffffff], paper: [0xd9cfc6, 0xffffff], plaster: [0xb9aea4, 0xfffcf4],
};
/** The height of each kind at `uv`, from 0 to 1. The grain of wood runs along x. */
const heights: Record<Kind, string> = {
  wood: `float bend = fbmTile(uv, vec2(2.0, 3.0));
    float rings = 0.5 + 0.5 * sin((uv.y * 11.0 + bend * 1.6) * 6.2832);
    float fibre = fbmTile(uv + vec2(0.0, bend * 0.02), vec2(3.0, 90.0));
    float pores = smoothstep(0.62, 0.85, noiseTile(uv * vec2(14.0, 210.0), vec2(14.0, 210.0)));
    return fibre * 0.62 + rings * 0.2 + 0.18 - pores * 0.3;`,
  stone: "return fbmTile(uv, vec2(26.0)) * 0.7 + 0.3 * smoothstep(0.3, 0.7, fbmTile(uv + 0.3, vec2(5.0)));",
  shell: `float bend = fbmTile(uv, vec2(2.0)) * 0.12;
    return 0.5 + 0.32 * sin((uv.y + bend) * 6.2832 * 17.0) * fbmTile(uv + 0.5, vec2(3.0)) + 0.2 * (fbmTile(uv, vec2(4.0, 50.0)) - 0.5);`,
  cloth: `vec2 p = uv * 34.0; float over = mod(floor(p.x) + floor(p.y), 2.0); vec2 f = abs(fract(p) - 0.5) * 2.0;
    float thread = over > 0.5 ? 1.0 - f.y * f.y : 1.0 - f.x * f.x;
    return thread * 0.65 + fbmTile(uv, vec2(40.0)) * 0.35;`,
  paper: "return fbmTile(uv, vec2(22.0, 30.0)) * 0.7 + 0.3 * fbmTile(uv + 0.4, vec2(90.0));",
  leather: "vec2 c = cellsTile(uv * 22.0 + fbmTile(uv, vec2(6.0)) * 0.8, vec2(22.0)); return smoothstep(0.0, 0.4, c.y - c.x) * 0.8 + fbmTile(uv, vec2(60.0)) * 0.2;",
  metal: "float dent = cellsTile(uv * 9.0, vec2(9.0)).x; return dent * dent * 0.6 + 0.35 * fbmTile(uv, vec2(4.0, 120.0));",
  glaze: "return fbmTile(uv, vec2(5.0));",
  plain: "return fbmTile(uv, vec2(18.0));",
  // Ripples of the wind, single grains and small shells
  sand: `float bend = fbmTile(uv, vec2(3.0)); float wave = 0.5 + 0.5 * sin((uv.y * 7.0 + bend * 2.4) * 6.2832);
    float grain = noiseTile(uv * 190.0, vec2(190.0)) * 0.6 + noiseTile(uv * 90.0, vec2(90.0)) * 0.4;
    return wave * 0.24 * smoothstep(0.3, 0.6, fbmTile(uv + 0.4, vec2(2.0))) + grain * 0.36 + fbmTile(uv, vec2(9.0)) * 0.4;`,
  // Long plates with deep cracks between them, along x
  bark: `vec2 bend = vec2(fbmTile(uv, vec2(4.0, 6.0)), fbmTile(uv + 0.3, vec2(4.0, 6.0))) * 1.6;
    vec2 c = cellsTile(uv * vec2(5.0, 17.0) + bend, vec2(5.0, 17.0));
    float plate = smoothstep(0.02, 0.42, c.y - c.x);
    return plate * (0.55 + 0.25 * fbmTile(uv + 0.6, vec2(6.0, 40.0))) + 0.24 * fbmTile(uv, vec2(12.0, 90.0));`,
  rock: `float sum = 0.0, part = 0.5; vec2 cells = vec2(4.0);
    for (int i = 0; i < 5; i++) { sum += (1.0 - abs(noiseTile(uv * cells + float(i) * 7.0 * cells, cells) * 2.0 - 1.0)) * part; cells *= 2.0; part *= 0.5; }
    vec2 c = cellsTile(uv * 6.0 + fbmTile(uv, vec2(5.0)) * 1.5, vec2(6.0));
    return sum * 0.72 + smoothstep(0.0, 0.12, c.y - c.x) * 0.24;`,
  // A rib along x with veins that leave it
  foliage: `float side = abs(fract(uv.y * 3.0) - 0.5), rib = smoothstep(0.03, 0.0, side);
    float vein = abs(fract(uv.x * 9.0 - side * 3.2) - 0.5) * 2.0;
    return 0.62 - smoothstep(0.16, 0.0, vein) * 0.34 - rib * 0.4 + 0.28 * fbmTile(uv, vec2(24.0));`,
  // Tufts, and single hairs that lean with them
  fur: `vec2 bend = vec2(fbmTile(uv, vec2(6.0)), fbmTile(uv + 0.5, vec2(6.0))) * 0.16;
    float hair = noiseTile((uv + bend) * vec2(26.0, 150.0), vec2(26.0, 150.0)) * 0.6 + noiseTile((uv + bend.yx + 0.3) * vec2(60.0, 300.0), vec2(60.0, 300.0)) * 0.4;
    vec2 tuft = cellsTile(uv * 13.0 + bend * 9.0, vec2(13.0));
    return hair * 0.62 + (1.0 - tuft.x) * 0.4;`,
  snow: "return fbmTile(uv, vec2(6.0)) * 0.7 + pow(noiseTile(uv * 160.0, vec2(160.0)), 4.0) * 0.4;",
  skin: "return fbmTile(uv, vec2(3.0, 9.0)) * 0.8 + 0.1 * noiseTile(uv * 70.0, vec2(70.0));",
  brushed: "return noiseTile(uv * vec2(3.0, 420.0), vec2(3.0, 420.0)) * 0.45 + fbmTile(uv, vec2(2.0, 130.0)) * 0.4 + 0.1;",
  plaster: "float lump = fbmTile(uv, vec2(7.0)); return lump * 0.6 + smoothstep(0.45, 0.6, fbmTile(uv + 0.2, vec2(20.0, 26.0))) * 0.25 + noiseTile(uv * 200.0, vec2(200.0)) * 0.12;",
  plastic: "vec2 c = cellsTile(uv * 40.0, vec2(40.0)); return 0.5 + c.x * 0.35;",
};
/** How much each kind widens the lamp when it is seen through from the side. */
const REACH = 0.55;

/** What years of use leave behind: red is scratches, green the smudges of hands and blue specks of dust. */
const wearShader = `varying vec2 at; ${noise}
  void main() {
    float cut = 0.0;
    for (int i = 0; i < 46; i++) {
      vec2 k = hash22(vec2(float(i), 3.0)), turn = hash22(vec2(float(i), 9.0));
      float a = turn.x * 6.2832, half_ = 0.04 + turn.y * turn.y * 0.2;
      vec2 d = fract(at - k + 0.5) - 0.5, way = vec2(cos(a), sin(a));
      float along = dot(d, way), off = abs(dot(d, vec2(-way.y, way.x)) + along * along * (k.x - 0.5) * 1.6);
      cut += smoothstep(0.0016, 0.0004, off) * smoothstep(half_, half_ * 0.3, abs(along)) * (0.3 + 0.7 * k.y);
    }
    float smear = smoothstep(0.42, 0.7, fbmTile(at + fbmTile(at, vec2(4.0)) * 0.15, vec2(3.0, 5.0))), dust = smoothstep(0.16, 0.05, cellsTile(at * 70.0, vec2(70.0)).x) * step(0.7, noiseTile(at * 70.0, vec2(70.0)));
    gl_FragColor = vec4(min(cut, 1.0), smear, dust, 1.0);
  }`;

/** Red and green lean the normal, blue is the gloss and alpha the colour, all of them seamless. */
function bake(renderer: THREE.WebGLRenderer, quad: FullScreenQuad, kind: Kind | null, size = SIZE) {
  const target = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
  });
  const paint = new THREE.ShaderMaterial({
    vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: !kind ? wearShader : `varying vec2 at; ${noise}
      float high(vec2 uv) { ${heights[kind]} }
      void main() {
        float e = 1.0 / ${size}.0, h = high(at);
        vec2 lean = vec2(high(at - vec2(e, 0.0)) - high(at + vec2(e, 0.0)), high(at - vec2(0.0, e)) - high(at + vec2(0.0, e)));
        gl_FragColor = vec4(lean * ${(looks[kind].steep * 4 * size / SIZE).toFixed(2)}, h - 0.5, fbmTile(at + 0.21, vec2(3.0)) * 0.4 + h * 0.6 - 0.5);
      }`,
  });
  quad.material = paint;
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  paint.dispose();
  return target;
}

/** Brings back the light that the film curve of the last pass turns into the colour a sign should have. */
const untone = /* glsl */ `
uniform float exposure;
vec3 untone(vec3 color) {
  const mat3 into = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 back = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  vec3 v = clamp(inverse(back) * color, 0.0, 0.93);
  vec3 a = 1.0 - 0.983729 * v, b = 0.0245786 - 0.4329510 * v, c = -(0.000090537 + 0.238081 * v);
  return max(inverse(into) * ((-b + sqrt(b * b - 4.0 * a * c)) / (2.0 * a)), 0.0) * 0.6 / exposure;
}`;

const reliefVertex = /* glsl */ `
#ifdef USE_INSTANCING
  mat3 set = mat3(instanceMatrix);
#else
  mat3 set = mat3(1.0);
#endif
vFrameX = normalize(normalMatrix * set * vec3(1.0, 0.0, 0.0));
vFrameY = normalize(normalMatrix * set * vec3(0.0, 1.0, 0.0));
vSpot = position;
vFacing = normal;`;
/** The picture is laid on from three sides, so no shape needs its own unwrapped map. */
const relief = /* glsl */ `
vec3 facing = abs(normalize(vFacing)), spot = vSpot * grainScale;
#ifdef DEEP
  // Seen from the side, what is high hides what is low behind it: the line of sight is followed into the grain.
  vec3 toEye = inFrame(normalize(vViewPosition));
  float into = facing.y > 0.6 ? toEye.y : facing.x > 0.6 ? toEye.x : toEye.z, fine = max(length(dFdx(spot)), length(dFdy(spot)));
  float near = smoothstep(0.012, 0.003, fine);
  if (near > 0.0 && max(facing.x, max(facing.y, facing.z)) > 0.6) {
    vec3 stride = -toEye / max(abs(into), 0.3) * grainDeep * near / 10.0, at3 = spot;
    float before = 0.0, level = 1.0;
    for (int i = 0; i < 10; i++) {
      vec3 g = grainUp ? at3.yxz : at3;
      vec2 on = (grainUp ? facing.yxz : facing).y > 0.6 ? g.xz : (grainUp ? facing.yxz : facing).x > 0.6 ? g.zy : g.xy;
      float under = level - (textureLod(grainMap, on, log2(max(fine * float(textureSize(grainMap, 0).x), 1.0))).b + 0.5);
      if (under <= 0.0) { at3 -= stride * under / min(under - before, -1e-3); break; }
      before = under; at3 += stride; level -= 0.1;
    }
    spot = at3;
  }
#endif
if (grainUp) { facing = facing.yxz; spot = spot.yxz; }
facing = facing * facing * facing * facing;
facing /= facing.x + facing.y + facing.z;
vec4 fromX = texture2D(grainMap, spot.zy), fromY = texture2D(grainMap, spot.xz), fromZ = texture2D(grainMap, spot.xy);
vec3 lean = vec3(0.0, fromX.g, fromX.r) * facing.x + vec3(fromY.r, 0.0, fromY.g) * facing.y + vec3(fromZ.rg, 0.0) * facing.z;
if (grainUp) lean = lean.yxz;
vec2 look = fromX.ba * facing.x + fromY.ba * facing.y + fromZ.ba * facing.z;
float broad = texture2D(grainMap, spot.xz * 0.13 + 0.37).a;
#if defined(ENGRAVED) && defined(USE_MAP)
  vec2 step1 = 1.0 / vec2(textureSize(map, 0));
  vec3 grey = vec3(0.3, 0.5, 0.2);
  float cutX = dot(texture2D(map, CUT_AT - vec2(step1.x, 0.0)).rgb, grey) - dot(texture2D(map, CUT_AT + vec2(step1.x, 0.0)).rgb, grey);
  float cutY = dot(texture2D(map, CUT_AT - vec2(0.0, step1.y)).rgb, grey) - dot(texture2D(map, CUT_AT + vec2(0.0, step1.y)).rgb, grey);
  #ifdef CARVED
    normal = normalize(normal + (carvedX * cutX + carvedY * cutY) * engraved);
  #else
    lean.x += cutX * engraved;
    lean.z -= cutY * engraved;
  #endif
#endif
normal = normalize(normal + (vFrameX * lean.x + vFrameY * lean.y + cross(vFrameX, vFrameY) * lean.z) * grainDepth);
vec3 worn = texture2D(wearMap, (abs(vFacing.y) > 0.6 ? vSpot.xz : abs(vFacing.x) > 0.6 ? vSpot.zy : vSpot.xy) * 0.11).rgb * wear;
normal = normalize(normal + vFrameX * worn.r * 0.05);
roughnessFactor = clamp(roughnessFactor + worn.r * 0.14 + worn.g * 0.13 + worn.b * 0.2, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.47, 0.42), worn.b * 0.1 + worn.r * 0.03);
roughnessFactor = clamp(roughnessFactor * (1.0 + (look.x + broad) * grainGloss), 0.04, 1.0);
diffuseColor.rgb *= 1.0 + (look.y + broad * 0.6) * grainTint;
#ifdef RICH
  // Hollows are dark and keep another colour than the heights, and no two spots of a large thing are alike.
  float height = look.x + 0.5, hollow = smoothstep(0.62, 0.16, height) * min(1.0, grainDepth);
  float patchy = stain * (texture2D(grainMap, spot.xz * 0.043 + spot.y * 0.031 + 0.11).a + texture2D(grainMap, spot.zx * 0.017 + 0.53).a);
  diffuseColor.rgb *= mix(mix(toneLow, toneHigh, smoothstep(0.12, 0.72, height + patchy * 0.4)), vec3(1.0), 0.25) * (1.0 + patchy * grainTint * 0.7);
  diffuseColor.rgb *= 1.0 - hollow * grainTint * 1.3;
  roughnessFactor = clamp(roughnessFactor + hollow * 0.18 + patchy * grainGloss * 0.12, 0.04, 1.0);
#endif`;

const inFrame = "vec3 inFrame(vec3 way) { return vec3(dot(way, vFrameX), dot(way, vFrameY), dot(way, cross(vFrameX, vFrameY))); }";
/** Dark lines of the picture lie below its surface. The line of sight is followed down to them, so that their walls hide and show with the view. */
const carving = /* glsl */ `
vec2 carvedUv = vMapUv; float carvedDark = 1.0;
vec3 carvedX, carvedY;
{
  // How the picture lies on the surface, whichever way that faces
  vec3 toEye = normalize(vViewPosition), px = -dFdx(vViewPosition), py = -dFdy(vViewPosition), n = normalize(cross(px, py));
  vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv);
  vec3 over = cross(py, n), side = cross(n, px);
  float area = dot(px, over);
  carvedX = over * ux.x + side * uy.x; carvedY = over * ux.y + side * uy.y;
  if (abs(area) > 1e-14) {
    carvedX /= area; carvedY /= area;
    vec3 slide = -toEye / max(abs(dot(toEye, n)), 0.3) * carveDeep / 14.0;
    vec2 stride = vec2(dot(carvedX, slide), dot(carvedY, slide));
    float level = 0.0;
    for (int i = 0; i < 14; i++) {
      float deep = 1.0 - smoothstep(0.2, 0.5, dot(textureGrad(map, carvedUv, ux, uy).rgb, vec3(0.3, 0.5, 0.2)));
      if (level >= deep) break;
      carvedUv += stride; level += 1.0 / 14.0;
    }
    carvedDark = 1.0 - 0.3 * level;
  }
  carvedX = normalize(carvedX + 1e-6); carvedY = normalize(carvedY + 1e-6);
}
vec4 sampledDiffuseColor = texture2D(map, carvedUv);
sampledDiffuseColor.rgb *= carvedDark;
diffuseColor *= sampledDiffuseColor;`;

/** Percentage-closer soft shadows: how far the thing that blocks the lamp is away decides how wide its edge is. */
const softShadow = /* glsl */ `
uniform vec3 lampSpread;
vec2 shadowSlope = vec2(0.0);
float lampDepth(float z) { return lampSpread.y * lampSpread.z / (lampSpread.z - z * (lampSpread.z - lampSpread.y)); }
vec2 disk(int i, int n, float turn) { float a = float(i) * 2.39996323 + turn; return vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / float(n)); }
float softShadow(sampler2D shadowMap, vec2 size, float strength, float bias, float radius, vec4 coord) {
  coord.xyz /= coord.w;
  if (any(lessThan(coord.xy, vec2(0.0))) || any(greaterThan(coord.xy, vec2(1.0))) || coord.z > 1.0) return 1.0;
  float here = lampDepth(coord.z) - 0.035, turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * PI2;
  float reach = lampSpread.x * 5.0 / ((here - 5.0) * here), sum = 0.0, count = 0.0;
  for (int i = 0; i < 14; i++) {
    // Closer together in the middle, so that small things are not missed.
    vec2 o = disk(i, 14, turn) * reach * sqrt((float(i) + 0.5) / 14.0);
    float there = lampDepth(textureLod(shadowMap, coord.xy + o, 0.0).r);
    if (there < here + min(0.0, dot(o, shadowSlope))) { sum += there; count += 1.0; }
  }
  if (count < 0.5) return 1.0;
  float block = sum / count, wide = max(lampSpread.x * (here - block) / (block * here), 1.3 / size.x), lit = 0.0;
  for (int i = 0; i < 28; i++) {
    vec2 o = disk(i, 28, turn) * wide;
    lit += step(here + dot(o, shadowSlope) - 0.02, lampDepth(textureLod(shadowMap, coord.xy + o, 0.0).r));
  }
  return mix(1.0, lit / 28.0, strength);
}`;
/** The slope of the lit surface as the lamp sees it, so that a wide edge does not shade the surface itself. */
const shadowSlope = /* glsl */ `
#if NUM_SPOT_LIGHT_COORDS > 0
{
  vec3 c = vec3(vSpotLightCoord[0].xy / vSpotLightCoord[0].w, lampDepth(vSpotLightCoord[0].z / vSpotLightCoord[0].w)), a = dFdx(c), b = dFdy(c);
  float area = a.x * b.y - a.y * b.x;
  if (abs(area) > 1e-12) shadowSlope = clamp(vec2(b.y * a.z - a.y * b.z, a.x * b.z - b.x * a.z) / area, vec2(-30.0), vec2(30.0));
}
#endif`;
/** Light wraps around the edge into the shade and shines through from behind, reddest where it went furthest. */
const scatter = /* glsl */ `
#if NUM_SPOT_LIGHTS > 0
{
  IncidentLight under;
  getSpotLightInfo(spotLights[0], geometryPosition, under);
  float facingLamp = dot(geometryNormal, under.direction);
  vec3 wrap = scatterColor * ${REACH}, soft = max((facingLamp + wrap) / ((1.0 + wrap) * (1.0 + wrap)), 0.0) - max(facingLamp, 0.0);
  float through = pow(saturate(dot(geometryViewDir, -normalize(under.direction + geometryNormal * 0.4))), 3.0);
  reflectedLight.directDiffuse += under.color * BRDF_Lambert(material.diffuseColor) * (max(soft, 0.0) + scatterColor * (through * 0.5 + 0.02));
}
#endif`;
const mirrored = /* glsl */ `
if (normalize(vFacing).y > 0.9) {
  vec2 seenAt = vMirror.xy / vMirror.w + normal.xy * 0.012 - vFrameY.xy * 0.012;
  vec4 seen = textureLod(mirrorMap, seenAt, 0.3 + roughnessFactor * 3.0);
  float edge = 1.0 - saturate(dot(geometryViewDir, vFrameY)), glossy = mirrorStrength * mirrorOn * (1.0 + 3.0 * edge * edge * edge);
  outgoingLight = outgoingLight * (1.0 - min(1.0, glossy) * saturate(seen.a)) + clamp(seen.rgb, 0.0, 6.0) * glossy;
}`;

/** The baked pictures of every kind of finish. Places that share a renderer share them as well. */
export function createSurfaceMaps(renderer: THREE.WebGLRenderer, graphics: Graphics, rich = false) {
  const maps = new Map<Kind, THREE.WebGLRenderTarget>(), quad = new FullScreenQuad();
  if (graphics.textures) for (const kind of rich ? [...kinds, ...wildKinds] : kinds) maps.set(kind, bake(renderer, quad, kind, rich && graphics.depth ? 1024 : SIZE));
  const wear = graphics.depth ? bake(renderer, quad, null) : null;
  quad.dispose();
  return { maps, wear, rich, dispose() { wear?.dispose(); for (const map of maps.values()) map.dispose(); } };
}
export type SurfaceMaps = ReturnType<typeof createSurfaceMaps>;

/** Gives every finish on the table what the graphics level allows: baked relief, soft shadows, light under the skin and mirrored lacquer. */
export function createSurfaces(renderer: THREE.WebGLRenderer, graphics: Graphics, mirrors: Mirrors | null, picture: { exposure: { value: number } } | null, gather: Gather | null = null, shared?: SurfaceMaps) {
  const baked = shared ?? createSurfaceMaps(renderer, graphics), { maps, wear, rich } = baked, known = new WeakSet<THREE.Material>();
  const lampSpread = { value: new THREE.Vector3(1, 1, 2) };

  function sign(material: THREE.Material) {
    if (!picture) return;
    material.onBeforeCompile = shader => {
      shader.uniforms.exposure = picture.exposure;
      shader.fragmentShader = shader.fragmentShader.replace("void main() {", `${untone}\nvoid main() {`)
        .replace("#include <tonemapping_fragment>", "gl_FragColor.rgb = untone(gl_FragColor.rgb);");
    };
    material.customProgramCacheKey = () => "sign";
  }
  function dress(material: THREE.MeshStandardMaterial, mesh: THREE.Mesh) {
    const made = surfaceOf(material), map = made && maps.get(made.kind), solid = !material.transparent || material.opacity === 1;
    const glass = !solid && !material.map;
    const grained = !!map && !glass, mirror = made?.mirror && mirrors ? mirrors.reflect(mesh) : null;
    const lit = graphics.subsurface && !!made?.scatter, soft = graphics.softShadows, cut = grained && !!made.engraved && !!material.map;
    const carved = cut && graphics.lens, deep = grained && graphics.lens && looks[made.kind].deep > 0;
    /** What the finish itself does to its shader. */
    const own = material.userData.first as THREE.Material["onBeforeCompile"] | undefined;
    if (!grained && !mirror && !lit && !soft && !gather) return;
    // The side that faces the lamp throws the shadow, so it starts right where a thing touches the table.
    if (soft && material.side === THREE.FrontSide) material.shadowSide = THREE.FrontSide;
    material.onBeforeCompile = (shader, at) => {
      own?.(shader, at);
      let { vertexShader: vertex, fragmentShader: fragment } = shader;
      const set = (name: string, value: unknown) => { shader.uniforms[name] = { value }; };
      if (grained || mirror) {
        const given = "varying vec3 vFrameX, vFrameY, vSpot, vFacing;";
        vertex = `${given}\n${mirror ? "uniform mat4 mirrorMatrix; varying vec4 vMirror;" : ""}\n${vertex}`.replace("#include <begin_vertex>", `#include <begin_vertex>\n${reliefVertex}`);
        fragment = `${given}\n${fragment}`;
      }
      if (grained) {
        const look = looks[made.kind];
        set("grainMap", map.texture);
        set("grainScale", (made.fine ?? 1) / look.span);
        set("grainDepth", made.depth ?? 1);
        set("grainGloss", look.gloss);
        set("grainTint", look.tint);
        set("grainUp", !!made.upright);
        set("engraved", made.engraved ?? 0);
        set("grainDeep", look.deep * (made.depth ?? 1) / look.span);
        set("wearMap", wear?.texture ?? null);
        set("wear", wear ? look.wear : 0);
        const [low, high] = tones[made.kind] ?? [0xd8d8dc, 0xffffff];
        if (rich) { set("stain", stains[made.kind] ?? .5); set("toneLow", new THREE.Color(low)); set("toneHigh", new THREE.Color(high)); }
        set("carveDeep", (made.engraved ?? 0) * 0.13);
        fragment = `uniform sampler2D grainMap; uniform float grainScale, grainDepth, grainGloss, grainTint, engraved, grainDeep, wear, carveDeep; uniform bool grainUp; uniform sampler2D wearMap;\n${rich ? "#define RICH\nuniform vec3 toneLow, toneHigh; uniform float stain;" : ""}\n${cut ? "#define ENGRAVED" : ""}\n${deep ? "#define DEEP" : ""}\n${carved ? "#define CARVED" : ""}\n#define CUT_AT ${carved ? "carvedUv" : "vMapUv"}\n${fragment}`
          .replace("void main() {", `${inFrame}\nvoid main() {`)
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${relief}`)
          .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoatRoughness = min(1.0, material.clearcoatRoughness + worn.r * 0.2 + worn.g * 0.16 + worn.b * 0.2);\n#endif");
        if (carved) fragment = fragment.replace("#include <map_fragment>", carving);
      }
      let lights = THREE.ShaderChunk.lights_fragment_begin;
      if (gather) {
        Object.assign(shader.uniforms, gather.uniforms);
        lights = gathered.begin(lights);
        fragment = fragment.replace("#include <envmap_physical_pars_fragment>", `${gatherUniforms}\n${gathered.mirror}`).replace("#include <lights_fragment_maps>", gathered.maps);
      }
      if (soft) {
        shader.uniforms.lampSpread = lampSpread;
        fragment = fragment.replace("#include <shadowmap_pars_fragment>", `#include <shadowmap_pars_fragment>\n${softShadow}`)
          .replace("#include <lights_fragment_begin>", `${shadowSlope}\n#include <lights_fragment_begin>`);
        lights = lights.replace("getShadow( spotShadowMap", "softShadow( spotShadowMap");
      }
      fragment = fragment.replace("#include <lights_fragment_begin>", lights);
      if (lit) {
        set("scatterColor", new THREE.Color(made.scatter));
        fragment = `uniform vec3 scatterColor;\n${fragment}`.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${scatter}`);
      }
      if (mirror) {
        Object.assign(shader.uniforms, mirror.uniforms);
        set("mirrorStrength", made!.mirror);
        vertex = vertex.replace("#include <project_vertex>", "#include <project_vertex>\nvMirror = mirrorMatrix * modelMatrix * vec4(transformed, 1.0);");
        fragment = `uniform sampler2D mirrorMap; uniform float mirrorStrength, mirrorOn; varying vec4 vMirror;\n${fragment}`.replace("#include <opaque_fragment>", `${mirrored}\n#include <opaque_fragment>`);
      }
      // One point without a number would spread through every blur and every collected light.
      fragment = fragment.replace("#include <opaque_fragment>", "#include <opaque_fragment>\nif (!(dot(gl_FragColor.rgb, vec3(1.0)) < 200.0)) gl_FragColor.rgb = vec3(0.0);");
      shader.vertexShader = vertex;
      shader.fragmentShader = fragment;
    };
    const key = ["surface", grained, cut, soft, lit, !!mirror, deep, carved, own ? material.customProgramCacheKey() : ""].join();
    material.customProgramCacheKey = () => key;
  }

  /** Clear glass bends what is seen through it. */
  function bend(material: THREE.MeshPhysicalMaterial) {
    Object.assign(material, { transmission: 1, opacity: 1, transparent: false, thickness: 0.35, ior: 1.5, roughness: Math.min(material.roughness, 0.06), attenuationColor: material.color.clone(), attenuationDistance: 1.2 });
    material.needsUpdate = true;
  }

  return {
    /** Looks after finishes that have come into the scene since the last picture. */
    prepare(scene: THREE.Object3D) {
      scene.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        for (const material of [object.material].flat() as THREE.Material[]) {
          // Some finishes come with a shader of their own.
          if (known.has(material) || material.userData.own) continue;
          known.add(material);
          if (!material.toneMapped) sign(material);
          else if (material instanceof THREE.MeshStandardMaterial) {
            dress(material, object);
            if (graphics.lens && material instanceof THREE.MeshPhysicalMaterial && surfaceOf(material)?.clear) bend(material);
          }
        }
      });
    },
    /** `size` is the radius of the lamp: the larger it is, the softer its shadows. */
    light({ shadow, angle }: THREE.SpotLight, size: number) {
      lampSpread.value.set(size / (2 * Math.tan(angle)), shadow.camera.near, shadow.camera.far);
    },
    dispose() { if (!shared) baked.dispose(); },
  };
}
