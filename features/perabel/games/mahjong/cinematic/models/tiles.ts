import * as THREE from "three";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { tileShape, tileSkin } from "@/features/perabel/games/mahjong/cinematic/models/tile";

export type Lying = { at: THREE.Vector3; turn?: [number, number, number] | THREE.Quaternion; size?: number; glow?: number };
/** The tiles of a hand as real things in the world of a film. */
export function createTiles3D(set: Stage, tiles: number[], { glow = "#ffc35a", wide = set.tier.specks < 0.5 ? 256 : 512 }: { glow?: string | string[]; wide?: number } = {}) {
  const shape = tileShape(set.tier.specks < 0.5 ? 5 : 10), made = tiles.map((tile, i) => { const { skin, u } = tileSkin(tile, { wide, glow: Array.isArray(glow) ? glow[i % glow.length] : glow }), mesh = new THREE.Mesh(shape, skin); mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; set.scene.add(mesh); return { mesh, u }; });
  return { made, draw(list: Lying[]) { made.forEach(({ mesh, u }, i) => { const one = list[i]; mesh.visible = !!one; if (!one) return; mesh.position.copy(one.at); mesh.scale.setScalar(one.size ?? 1); if (Array.isArray(one.turn)) mesh.rotation.set(...one.turn); else if (one.turn) mesh.quaternion.copy(one.turn); u.shine.value = one.glow ?? 0; }); }, end() {} };
}
