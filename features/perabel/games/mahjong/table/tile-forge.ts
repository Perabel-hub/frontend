import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TILE, tileShape, tileSkin } from "@/features/perabel/games/mahjong/cinematic/models/tile";
import type { Forge } from "@/features/perabel/games/table-game/theatre";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { leaf } from "@/features/perabel/games/table/stage/shapes";

/** How thick a tile of the table is against its width. */
const THICK = 0.64;
/** The tile of the films, laid down for the table: its face looks up and it is `w` wide and `d` deep. It remembers how it was made, for its finish. */
export function lyingTile(w: number, d: number, round: number, fine: number) {
  const shape = tileShape(round, fine);
  shape.setAttribute("was", shape.getAttribute("position").clone()); shape.setAttribute("faced", shape.getAttribute("normal").clone());
  return shape.scale(w, d / TILE.high, w * THICK / TILE.thick).rotateX(-Math.PI / 2);
}
/** Tiles of resin and bamboo with cut signs, and riichi sticks of bone. Every tile has a grain of its own. */
export const forge: Forge = ({ compact, graphics, own }) => {
  const shapes = new Map<string, THREE.BufferGeometry>(), skins = new Map<string, THREE.Material>(), wide = compact ? 192 : 256, plain = !graphics.textures;
  const shape = (key: string, make: () => THREE.BufferGeometry) => { let made = shapes.get(key); if (!made) shapes.set(key, made = make()); return made; };
  const skin = (key: string, make: () => THREE.Material) => { let made = skins.get(key); if (!made) { skins.set(key, made = make()); own([made]); } return made; };
  return ({ kind, id, face = "back", w, d, dim }) => {
    if (kind === "tile") {
      const geometry = shape(`${w}/${d}`, () => lyingTile(w, d, compact ? 2 : graphics.lens ? 6 : 4, compact ? 2 : 4));
      const material = skin(`${face}${dim ? "/dim" : ""}`, () => { const made = tileSkin(face === "back" ? -1 : parseInt(face), { lying: true, plain, wide, mark: face.endsWith("*") ? "dora" : "table", own: face === "back" ? 3 : parseInt(face) * 7.31 % 10 }).skin; if (dim) made.color.set(0x85837c); return made; });
      return [{ geometry, material }];
    }
    if (id.startsWith("stick-")) {
      const low = -0.075, high = 0.09;
      return [
        { geometry: shape("stick", () => new RoundedBoxGeometry(w, high, d, compact ? 2 : 4, 0.035).translate(0, low, 0)), material: skin("stick", () => madeOf(new THREE.MeshStandardMaterial({ color: "#efe6d0", roughness: 0.38 }), "shell", { scatter: 0xffa070 })) },
        { geometry: shape("stick/dot", () => leaf(0.085, 0.085, 0.042).translate(0, low + high / 2 + 0.002, 0)), material: skin("stick/dot", () => new THREE.MeshStandardMaterial({ color: "#a8150d", roughness: 0.45 })) },
      ];
    }
    return null;
  };
};
