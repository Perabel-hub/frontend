import * as THREE from "three";
import type { Fighter } from "@/features/perabel/games/table-game/theatre";

const pivot = new THREE.Vector3();
/** A frame around each of these cards, so that they can be moved while every card keeps its own place. */
export function createFrames(fighters: Fighter[]) {
  const frames = new Map<Fighter, THREE.Group>();
  for (const one of fighters) { const frame = new THREE.Group(); one.holder.parent?.add(frame); frame.add(one.holder); frames.set(one, frame); }
  return {
    /** Moves a card by so much, and turns it around itself. */
    shift(one: Fighter, by: THREE.Vector3, turn: THREE.Quaternion) {
      const frame = frames.get(one)!;
      frame.quaternion.copy(turn);
      frame.position.copy(one.holder.position).sub(pivot.copy(one.holder.position).applyQuaternion(turn)).add(by);
    },
    rest(one: Fighter) { const frame = frames.get(one)!; frame.position.set(0, 0, 0); frame.quaternion.identity(); },
    /** Where the middle of a card is seen now. */
    seen(one: Fighter, to: THREE.Vector3) { const frame = frames.get(one)!; return to.copy(one.holder.position).applyQuaternion(frame.quaternion).add(frame.position); },
    involves: (holder: THREE.Object3D) => fighters.some((one) => one.holder === holder),
    dispose() { for (const [{ holder }, frame] of frames) { if (holder.parent === frame) frame.parent?.add(holder); frame.removeFromParent(); } },
  };
}
export type Frames = ReturnType<typeof createFrames>;
