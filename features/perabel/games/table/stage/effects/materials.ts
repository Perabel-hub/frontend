import type * as THREE from "three";

/** What a finish is made of. Its grain, dents and gloss are baked once for each kind. */
export const kinds = ["wood", "stone", "shell", "cloth", "paper", "leather", "metal", "glaze", "plain"] as const;
export type Kind = (typeof kinds)[number];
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
};

/** Says what a finish is made of. It is only written down here; `createSurfaces` acts on it if the graphics level allows. */
export function madeOf<M extends THREE.Material>(material: M, kind: Kind, more: Omit<Surface, "kind"> = {}): M {
  material.userData.surface = { kind, ...more } satisfies Surface;
  return material;
}
export const surfaceOf = (material: THREE.Material) => material.userData.surface as Surface | undefined;
