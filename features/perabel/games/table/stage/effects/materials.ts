import type * as THREE from "three";

/** What a finish is made of. Its grain, dents and gloss are baked once for each kind. */
export const kinds = ["wood", "stone", "shell", "cloth", "paper", "leather", "metal", "glaze", "plain"] as const;
/** What lies outside and in play rooms. Only places that ask for rich surfaces have these baked. */
export const wildKinds = ["sand", "bark", "rock", "foliage", "fur", "snow", "skin", "brushed", "plaster", "plastic"] as const;
export type Kind = (typeof kinds)[number] | (typeof wildKinds)[number];
export type Surface = {
  kind: Kind;
  /** How deep the grain is, 1 being usual. */
  depth?: number;
  /** How many times larger or finer the grain is. */
  fine?: number;
  /** The grain runs up instead of along the table. */
  upright?: boolean;
  /** Dark lines of the picture are cut into the surface. */
  engraved?: number;
  /** How strongly a level surface mirrors what stands on it, from 0 to 1. */
  mirror?: number;
  /** The colour of light that has passed through it. */
  scatter?: number;
  /** Clear glass, which bends the light where the graphics level allows. */
  clear?: boolean;
};

/** Says what a finish is made of. It is only written down here; `createSurfaces` acts on it if the graphics level allows. */
export function madeOf<M extends THREE.Material>(material: M, kind: Kind, more: Omit<Surface, "kind"> = {}): M {
  material.userData.surface = { kind, ...more } satisfies Surface;
  return material;
}
/** Lets a finish shine beyond its edges. Its alpha goes above 1, which only the glow of the last pass reads. Clear and added light is marked by itself. */
export function glows<M extends THREE.Material>(material: M, strength = 1): M {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>\n#ifdef OPAQUE\ngl_FragColor.a += ${strength.toFixed(2)};\n#endif`);
  };
  material.customProgramCacheKey = () => `glow ${strength.toFixed(2)}`;
  return material;
}
export const surfaceOf = (material: THREE.Material) => material.userData.surface as Surface | undefined;
