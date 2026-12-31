import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { kinds, surfaceOf, type Kind } from "@/features/perabel/games/table/stage/effects/materials";
import type { Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { noise, screenVertex } from "@/features/perabel/games/table/stage/effects/noise";

const SIZE = 512;
/** For each kind: units of the table that one picture covers, how steep its dents are, and how much its gloss and colour vary. */
const looks: Record<Kind, { span: number; steep: number; gloss: number; tint: number }> = {
  wood: { span: 5, steep: 0.22, gloss: 0.4, tint: 0.2 },
  stone: { span: 1.6, steep: 0.18, gloss: 0.5, tint: 0.35 },
  shell: { span: 1.1, steep: 0.1, gloss: 0.35, tint: 0.16 },
  cloth: { span: 1.5, steep: 0.55, gloss: 0.15, tint: 0.22 },
  paper: { span: 2.4, steep: 0.3, gloss: 0.15, tint: 0.07 },
  leather: { span: 1.5, steep: 0.4, gloss: 0.18, tint: 0.2 },
  metal: { span: 2.6, steep: 0.3, gloss: 0.6, tint: 0.12 },
  glaze: { span: 3, steep: 0.12, gloss: 0.4, tint: 0.05 },
  plain: { span: 2, steep: 0.3, gloss: 0.3, tint: 0.1 },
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
};
/** How much each kind widens the lamp when it is seen through from the side. */
const REACH = 0.55;

/** Red and green lean the normal, blue is the gloss and alpha the colour, all of them seamless. */
function bake(renderer: THREE.WebGLRenderer, quad: FullScreenQuad, kind: Kind) {
  const { steep } = looks[kind];
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
  });
  const paint = new THREE.ShaderMaterial({
    vertexShader: screenVertex, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: `varying vec2 at; ${noise}
      float high(vec2 uv) { ${heights[kind]} }
      void main() {
        float e = 1.0 / ${SIZE}.0, h = high(at);
        vec2 lean = vec2(high(at - vec2(e, 0.0)) - high(at + vec2(e, 0.0)), high(at - vec2(0.0, e)) - high(at + vec2(0.0, e)));
        gl_FragColor = vec4(lean * ${(steep * 4).toFixed(2)}, h - 0.5, fbmTile(at + 0.21, vec2(3.0)) * 0.4 + h * 0.6 - 0.5);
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
  lean.x += (dot(texture2D(map, vMapUv - vec2(step1.x, 0.0)).rgb, grey) - dot(texture2D(map, vMapUv + vec2(step1.x, 0.0)).rgb, grey)) * engraved;
  lean.z -= (dot(texture2D(map, vMapUv - vec2(0.0, step1.y)).rgb, grey) - dot(texture2D(map, vMapUv + vec2(0.0, step1.y)).rgb, grey)) * engraved;
#endif
normal = normalize(normal + (vFrameX * lean.x + vFrameY * lean.y + cross(vFrameX, vFrameY) * lean.z) * grainDepth);
roughnessFactor = clamp(roughnessFactor * (1.0 + (look.x + broad) * grainGloss), 0.04, 1.0);
diffuseColor.rgb *= 1.0 + (look.y + broad * 0.6) * grainTint;`;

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
  outgoingLight = outgoingLight * (1.0 - min(1.0, glossy) * seen.a) + seen.rgb * glossy;
}`;

/** Gives every finish on the table what the graphics level allows: baked relief, soft shadows, light under the skin and mirrored lacquer. */
export function createSurfaces(renderer: THREE.WebGLRenderer, graphics: Graphics, mirrors: Mirrors | null, picture: { exposure: { value: number } } | null) {
  const maps = new Map<Kind, THREE.WebGLRenderTarget>(), known = new WeakSet<THREE.Material>();
  const lampSpread = { value: new THREE.Vector3(1, 1, 2) };
  const quad = new FullScreenQuad();
  if (graphics.textures) for (const kind of kinds) maps.set(kind, bake(renderer, quad, kind));
  quad.dispose();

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
    if (!grained && !mirror && !lit && !soft) return;
    // The side that faces the lamp throws the shadow, so it starts right where a thing touches the table.
    if (soft && material.side === THREE.FrontSide) material.shadowSide = THREE.FrontSide;
    material.onBeforeCompile = shader => {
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
        fragment = `uniform sampler2D grainMap; uniform float grainScale, grainDepth, grainGloss, grainTint, engraved; uniform bool grainUp;\n${cut ? "#define ENGRAVED" : ""}\n${fragment}`
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${relief}`);
      }
      if (soft) {
        shader.uniforms.lampSpread = lampSpread;
        fragment = fragment.replace("#include <shadowmap_pars_fragment>", `#include <shadowmap_pars_fragment>\n${softShadow}`)
          .replace("#include <lights_fragment_begin>", `${shadowSlope}\n${THREE.ShaderChunk.lights_fragment_begin.replace("getShadow( spotShadowMap", "softShadow( spotShadowMap")}`);
      }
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
      shader.vertexShader = vertex;
      shader.fragmentShader = fragment;
    };
    const key = ["surface", grained, cut, soft, lit, !!mirror].join();
    material.customProgramCacheKey = () => key;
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
          else if (material instanceof THREE.MeshStandardMaterial) dress(material, object);
        }
      });
    },
    /** `size` is the radius of the lamp: the larger it is, the softer its shadows. */
    light({ shadow, angle }: THREE.SpotLight, size: number) {
      lampSpread.value.set(size / (2 * Math.tan(angle)), shadow.camera.near, shadow.camera.far);
    },
    dispose() { for (const map of maps.values()) map.dispose(); },
  };
}
