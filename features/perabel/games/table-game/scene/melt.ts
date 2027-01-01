import * as THREE from "three";
import { paintFace, type Art } from "@/features/perabel/games/table-game/paint";
import { NOISE } from "@/features/perabel/games/table-game/scene/cloth";
import type { Thing } from "@/features/perabel/games/table-game/things";
import { leaf } from "@/features/perabel/games/table/stage/shapes";

const WAIT_MS = 420, MELT_MS = 1150;
export type Melt = ReturnType<typeof createMelt>;

/** The face a card had before: it lies on the new one and burns away from the middle behind a glowing edge. */
export function createMelt(art: Art, thing: Thing, was: NonNullable<Thing["was"]>) {
  const map = new THREE.CanvasTexture(paintFace(art, { ...thing, face: was.face }));
  map.colorSpace = THREE.SRGBColorSpace;
  const gone = { value: 0 }, heat = { value: new THREE.Color(was.tone) };
  const material = new THREE.MeshStandardMaterial({ map, color: 0xdedbd4, roughness: 0.95 });
  // The card below throws the shadow, and no other finish may be laid over this one.
  material.userData.own = true;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { gone, heat });
    shader.fragmentShader = `uniform float gone; uniform vec3 heat;\n${NOISE}\n${shader.fragmentShader}`
      .replace("#include <map_fragment>", `#include <map_fragment>
vec2 card = (vMapUv - 0.5) * vec2(1.0, 1.4);
float left = smoke(vMapUv * vec2(6.0, 8.4)) * 0.62 + length(card) * 0.62 - gone * 1.2 + 0.08;
if (left < 0.0) discard;
float ember = gone > 0.0 ? 1.0 - smoothstep(0.0, 0.11, left) : 0.0;
diffuseColor.rgb *= 1.0 - 0.85 * (gone > 0.0 ? 1.0 - smoothstep(0.05, 0.2, left) : 0.0);`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (heat * 2.4 + vec3(1.0, 0.8, 0.5) * ember * ember * 1.6) * ember;");
  };
  material.customProgramCacheKey = () => "melt";
  const mesh = new THREE.Mesh(leaf(thing.w, thing.d, thing.w * 0.07), material);
  mesh.position.y = 0.006;
  mesh.receiveShadow = true;
  let start: number | null = null;
  return {
    mesh, was: was.face,
    /** `lies` once the card has arrived. True while it is not over. */
    step(now: number, lies: boolean) {
      if (start === null && lies) start = now + WAIT_MS;
      if (start !== null) gone.value = Math.min(1, Math.max(0, (now - start) / MELT_MS));
      return gone.value < 1;
    },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); map.dispose(); material.dispose(); },
  };
}
