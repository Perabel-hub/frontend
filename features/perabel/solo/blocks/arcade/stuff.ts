import * as THREE from "three";
import { madeOf, type Kind, type Surface } from "@/features/perabel/games/table/stage/effects/materials";
import { matte } from "@/features/perabel/games/table/stage/shapes";

type Looks = Pick<THREE.MeshLambertMaterialParameters, "map" | "side" | "vertexColors" | "emissive" | "emissiveMap" | "emissiveIntensity" | "flatShading">;
/** Finishes for the places around the board. With `detailed` they take light like the real thing, with grain, dents and gloss
 *  that `createSurfaces` lays on; otherwise they are plain colours, which a phone draws without effort. */
export const createStuff = (detailed: boolean) =>
  (kind: Kind, color: number, roughness: number, looks: Looks & { metalness?: number } = {}, surface: Omit<Surface, "kind"> = {}): THREE.Material => {
    const { metalness, ...plain } = looks;
    return detailed ? madeOf(new THREE.MeshStandardMaterial({ color, roughness, metalness: metalness ?? 0, ...plain }), kind, surface) : matte(color, plain);
  };
export type Stuff = ReturnType<typeof createStuff>;
