import * as THREE from "three";
import { keepOrder, lidSpots, takenPieces, type SceneState } from "@/features/perabel/games/board/scene/scene-state";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import type { Aside } from "@/features/perabel/games/table/stage/desk-places";
import { createPiles } from "@/features/perabel/games/table/stage/models";
import { lathe } from "@/features/perabel/games/table/stage/shapes";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** What lies beside the board. */
export type Sides = {
  aside: Aside;
  /** Puts the things of this player (0 or 1) on the near side. */
  seat: (near: number) => void;
  /** During a capture the last `flying` pieces taken by `captor` are still in the air. */
  show: (state: SceneState, flying?: number, captor?: number) => void;
  /** Where a captured piece is put down, or null when nothing is taken away in this game. */
  taken: (player: number, k: number, count: number) => { to: THREE.Vector3; scale: number } | null;
};
const seat = (player: number, near: number) => (player === near ? 1 : -1);
const supplies = ({ scene }: Stage, { pieces }: BoardLayout) => (count: number) => createPiles(scene, pieces.codes, pieces.parts, count, { rest: pieces.rest });

export function createSides(stage: Stage, layout: BoardLayout): Sides {
  if (layout.game === "othello") return discRacks(stage, layout);
  return layout.placing ? stoneBowls(stage, layout) : takenRows(stage, layout);
}

/** A rack of unused discs for each player. */
function discRacks(stage: Stage, layout: BoardLayout): Sides {
  const { pieces, total, deep, thickness } = layout, { scene } = stage, piles = supplies(stage, layout);
  let near = 0;
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x5a2c17, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const thick = pieces.height("b") * 1.04, length = thick * 32 + 0.3, r = pieces.reach;
  const racks = [0, 1].map(() => {
    const rack = new THREE.Group();
    for (const [w, h, d, x, y, z] of [[length, 0.1, r * 1.7, 0, 0.05, 0], [length, r * 0.8, 0.09, 0, r * 0.4, r * 0.85], [length, r * 0.8, 0.09, 0, r * 0.4, -r * 0.85],
      [0.1, r * 0.8, r * 1.8, length / 2, r * 0.4, 0], [0.1, r * 0.8, r * 1.8, -length / 2, r * 0.4, 0]]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), wood);
      wall.castShadow = wall.receiveShadow = true;
      rack.add(wall);
    }
    scene.add(rack);
    return rack;
  });
  const spare = piles(64), standing = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
  return {
    aside: { reach: 0.85 + r },
    seat(next: number) { near = next; },
    show(state: SceneState) {
      const left = total - state.board.filter(Boolean).length;
      spare.lay([0, 1].flatMap(player => {
        const z = seat(player, near) * (deep / 2 + 0.85);
        racks[player].position.set(0, -thickness, z);
        const count = player ? Math.floor(left / 2) : Math.ceil(left / 2);
        return Array.from({ length: count }, (_, k) => ({ code: "b", pose: { at: new THREE.Vector3((k - 15.5) * thick, -thickness + 0.1 + r, z), turn: standing } }));
      }));
    },
    taken: () => null,
  };
}

/** The pieces each player has taken, in rows. */
function takenRows(stage: Stage, layout: BoardLayout): Sides {
  const { game, cell, across, deep, thickness } = layout, piles = supplies(stage, layout);
  let near = 0;
  const small = 0.82, row = 8, gap = Math.min(across / row, cell * 1.02);
  const captured = piles(16);
  let order: [string[], string[]] = [[], []];
  const spot = (player: number, k: number) => {
    const s = seat(player, near);
    return new THREE.Vector3(s * (k % row - (row - 1) / 2) * gap, -thickness, s * (deep / 2 + 0.72 + Math.floor(k / row) * cell * 0.92));
  };
  return {
    aside: { reach: 0.72 + cell * 1.42 },
    seat(next: number) { near = next; },
    /** During a capture the last piece is still in the air. */
    show(state: SceneState, flying = 0, captor = 0) {
      const next = takenPieces(state.board, game as "chess" | "janggi");
      order = [keepOrder(order[0], next[0]), keepOrder(order[1], next[1])];
      captured.lay(order.flatMap((codes, player) => codes.slice(0, player === captor ? codes.length - flying : undefined)
        .map((code, k) => ({ code, pose: { at: spot(player, k), scale: small } }))));
    },
    taken: (player: number, k: number, count: number) => ({ to: spot(player, order[player].length - count + k), scale: small }),
  };
}

/** A bowl of stones for each player and, in Go, a lid for the prisoners. */
function stoneBowls(stage: Stage, layout: BoardLayout): Sides {
  const { game, pieces, deep, thickness } = layout, { scene } = stage, piles = supplies(stage, layout);
  // The large stones of a small board would not fit a bowl, so they shrink a little inside it.
  const radius = pieces.reach, scale = Math.min(1, 0.25 / radius);
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x5a2c17, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  const bowlShape = lathe([[0, 0], [0.75, 0], [0.82, 0.05], [1.12, 0.4], [1.2, 0.75], [1.1, 1.08], [0.98, 1.2], [0.9, 1.18], [1, 1], [1.05, 0.75], [0.95, 0.4], [0, 0.3]]);
  const lidShape = lathe([[0, 0], [0.7, 0], [0.98, 0.12], [1.08, 0.3], [1.02, 0.32], [0.92, 0.18], [0.66, 0.09], [0, 0.08]]);
  const spots = lidSpots(0.92, radius * scale, pieces.lift * scale);
  const heap = lidSpots(1.02, radius * scale, pieces.lift * scale).slice(0, 60);
  const seats = [0, 1].map(() => {
    const bowl = new THREE.Mesh(bowlShape, lacquer), lid = new THREE.Mesh(lidShape, lacquer);
    // Nothing is captured in Gomoku, so its bowls stand without lids.
    for (const part of game === "go" ? [bowl, lid] : [bowl]) { part.castShadow = part.receiveShadow = true; scene.add(part); }
    return { bowl, lid };
  });
  let captures: readonly number[] | undefined;
  const supply = piles(60), prisoners = piles(spots.length);
  const lidPoint = (player: number, k: number) => {
    const [x, y, z] = spots[Math.min(k, spots.length - 1)];
    return seats[player].lid.position.clone().add(new THREE.Vector3(x, 0.09 + y, z));
  };
  return {
    // The bowl stands at the left, with the lid beside it in Go.
    aside: { reach: 2.75, clear: game === "go" ? 0.28 : -2.2 },
    seat(next: number) {
      for (const player of [0, 1]) {
        const s = seat(player, next), z = s * (deep / 2 + 1.55);
        seats[player].bowl.position.set(s * 3.4, -thickness, z);
        seats[player].lid.position.set(s * 0.8, -thickness, z);
      }
      supply.lay([0, 1].flatMap(player => heap.map(([x, y, z]) =>
        ({ code: player ? "w" : "b", pose: { at: seats[player].bowl.position.clone().add(new THREE.Vector3(x, 0.6 + y * 0.5, z)), scale } }))));
    },
    show(state: SceneState, flying = 0, captor = 0) {
      captures = state.captures;
      prisoners.lay((captures ?? []).flatMap((count, player) =>
        Array.from({ length: Math.min(count - (player === captor ? flying : 0), spots.length) }, (_, k) => ({ code: player ? "b" : "w", pose: { at: lidPoint(player, k), scale } }))));
    },
    taken: (player: number, k: number, count: number) => ({ to: lidPoint(player, (captures?.[player] ?? count) - count + k), scale }),
  };
}
