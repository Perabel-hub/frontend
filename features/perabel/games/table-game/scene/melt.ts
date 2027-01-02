import * as THREE from "three";
import { paintFace, type Art } from "@/features/perabel/games/table-game/paint";
import { NOISE } from "@/features/perabel/games/table-game/scene/cloth";
import type { Thing } from "@/features/perabel/games/table-game/things";
import { leaf } from "@/features/perabel/games/table/stage/shapes";

export type Melt = ReturnType<typeof createMelt>;

/** The face a card had before: it lies on the new one and burns away from its edges behind a glowing line. */
export function createMelt(art: Art, thing: Thing, was: NonNullable<Thing["was"]>, laid: number) {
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
vec2 card = abs(vMapUv - 0.5) * 2.0;
float rim = max(card.x + card.y * card.y * 0.18, card.y + card.x * card.x * 0.12), fine = smoke(vMapUv * vec2(21.0, 29.0));
float left = 1.3 - rim * 0.95 + (smoke(vMapUv * vec2(5.0, 7.0)) - 0.5) * 0.62 + (fine - 0.5) * 0.16 - gone * 1.72;
if (gone > 0.0 && left < 0.0) discard;
float ember = gone > 0.0 ? 1.0 - smoothstep(0.0, 0.09, left) : 0.0;
// Paper curls and turns brown and black before it burns.
float char = gone > 0.0 ? 1.0 - smoothstep(0.04, 0.3, left) : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.22, 0.1), char) * (1.0 - 0.9 * smoothstep(0.55, 1.0, char));`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (heat * 2.6 + vec3(1.0, 0.85, 0.6) * ember * ember * 2.4) * ember * (0.55 + 0.9 * fine);");
  };
  material.customProgramCacheKey = () => "melt/edge";
  const mesh = new THREE.Mesh(leaf(thing.w, thing.d, thing.w * 0.07), material);
  mesh.position.y = 0.006;
  mesh.receiveShadow = true;
  return {
    mesh, was: was.face,
    /** True while it is not over. */
    step(now: number) { gone.value = Math.min(1, Math.max(0, (now - laid - was.wait) / was.ms)); return gone.value < 1; },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); map.dispose(); material.dispose(); },
  };
}
