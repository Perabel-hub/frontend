import * as THREE from "three";
import { paintGround, type Art } from "@/features/perabel/games/table-game/paint";
import { ACROSS, type Cloth } from "@/features/perabel/games/table-game/things";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { leaf } from "@/features/perabel/games/table/stage/shapes";
import { clock } from "@/features/perabel/shared/effects/clock";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

const WASH_MS = 1150;
/** Soft noise for edges that run like water or smoulder like paper. */
export const NOISE = `
float speck(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(speck(i), speck(i + vec2(1.0, 0.0)), f.x), mix(speck(i + vec2(0.0, 1.0)), speck(i + vec2(1.0, 1.0)), f.x), f.y); }
float smoke(vec2 p) { return cloud(p) * 0.55 + cloud(p * 2.3 + 7.1) * 0.3 + cloud(p * 5.1 + 3.7) * 0.15; }`;
/** The new colour runs out from one point of the table, behind a bright edge. */
const SPREADING = `#include <map_fragment>
float washEdge = 0.0;
if (wash > 0.0) {
  vec2 washAt = (vMapUv - washFrom) * washSize;
  float front = wash * (washFar + 2.6) - length(washAt) - smoke(washAt * 0.8 + 3.0) * 2.2;
  vec4 under = texture2D(map, vMapUv), over = texture2D(washMap, vMapUv);
  diffuseColor.rgb = mix(diffuseColor.rgb, over.rgb * diffuse, smoothstep(0.0, 0.55, front));
  washEdge = smoothstep(-0.12, 0.16, front) * (1.0 - smoothstep(0.2, 1.3, front)) * (1.0 - wash * 0.6);
}`;

/** The cloth on the table. For a game whose art `washes`, its colour can change while the game goes on. */
export function createCloth({ own, anisotropy, compact, reducedMotion }: Stage, art: Art, ground: string, deep: number) {
  const pictures = new Map<string, THREE.Texture>();
  function picture(name: string) {
    let made = pictures.get(name);
    if (!made) {
      pictures.set(name, made = new THREE.CanvasTexture(paintGround(art, name, deep, compact ? 1 : 1.8)));
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = anisotropy;
      // Nothing of this is seen. It only lets the table throw the picture away with everything else.
      const kept = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: made }));
      kept.visible = false;
      mesh.add(kept);
    }
    return made;
  }
  const mesh = new THREE.Mesh(leaf(ACROSS, deep, 0.12));
  const material = madeOf(new THREE.MeshStandardMaterial({ map: picture(ground), roughness: 0.9 }), "cloth", { depth: 0.8 });
  const uniforms = { washMap: { value: material.map }, wash: { value: 0 }, washFar: { value: 1 }, washFrom: { value: new THREE.Vector2(0.5, 0.5) }, washSize: { value: new THREE.Vector2(ACROSS, deep) } };
  if (art.washes) {
    material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = `uniform sampler2D washMap; uniform float wash, washFar; uniform vec2 washFrom, washSize;\n${NOISE}\n${shader.fragmentShader}`
        .replace("#include <map_fragment>", SPREADING)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb * 1.5 + vec3(0.5, 0.36, 0.14)) * washEdge;");
    };
    material.customProgramCacheKey = () => "wash";
  }
  mesh.material = material;
  mesh.position.y = 0.002;
  mesh.receiveShadow = true;
  own([material]);
  let lies = ground, wanted: Cloth = { name: ground }, next: string | null = null, start = 0;
  function done(name: string) {
    lies = name;
    next = null;
    material.map = picture(name);
    uniforms.wash.value = 0;
  }
  function begin() {
    if (next !== null || wanted.name === lies) return;
    const [x, z] = wanted.from ?? [0, 0];
    next = wanted.name;
    start = clock.now();
    uniforms.washMap.value = picture(next);
    uniforms.washFrom.value.set(x / ACROSS + 0.5, 0.5 - z / deep);
    uniforms.washFar.value = Math.hypot(ACROSS / 2 + Math.abs(x), deep / 2 + Math.abs(z));
  }
  return {
    mesh,
    lay(cloth: Cloth = { name: ground }, now: boolean) {
      if (!art.washes) return;
      wanted = cloth;
      if (now || reducedMotion) done(cloth.name); else begin();
    },
    step(now: number) {
      if (next === null) return false;
      const t = Math.min(1, Math.max(0.001, (now - start) / WASH_MS));
      uniforms.wash.value = t * (1.5 - 0.5 * t);
      if (t === 1) { done(next); begin(); }
      return true;
    },
  };
}
