import type * as THREE from "three";
import type { Strike, Thing } from "@/features/perabel/games/table-game/things";
import type { Part } from "@/features/perabel/games/table/stage/models";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** What a show of one game may do with the table. Places are those on the table, also while it is shaken. */
export type Theatre = {
  stage: Stage;
  /** The table itself. Whatever a show puts here moves along with it. */
  whole: THREE.Group;
  /** Where a thing is now and how it is turned, and whether it is still on its way. */
  lies(id: string): { at: THREE.Vector3; turn: THREE.Quaternion; moving: boolean; /** Where it will lie when it has arrived. */ goal: THREE.Vector3 } | null;
  /** Moves a thing away from where it lies, for the eye only. Without a pose it lies there again. */
  hold(id: string, pose: { off: THREE.Vector3; turn: THREE.Quaternion; size: number } | null): void;
  /** Leaves a thing here for good. What is still in the air or leans comes down flat. It stays there as long as it is at `rest`. */
  lay(id: string, pose: { at: THREE.Vector3; turn: THREE.Quaternion }): void;
  /** Where a place on the page beside the table is, or null while the picture has no room for the page. */
  page(x: number, z: number, to: THREE.Vector3): THREE.Vector3 | null;
};
/** A card that takes part in a fight. It may still be on its way to where it will lie. */
export type Fighter = { holder: THREE.Object3D; w: number; at: THREE.Vector3 };
/** Something that is just being laid: where it comes from, where it will lie, and when it sets out. */
export type Comer = { thing: Thing; holder: THREE.Object3D; from: THREE.Vector3; at: THREE.Vector3; turn: THREE.Quaternion; start: number };
/** Moves something to its place in a way of its own. It says "land" once, in the moment when it lies there, and "over" when it is not needed any more. */
export type Arrival = { step(now: number): "way" | "land" | "after" | "over"; /** It has come down and may be taken away. */ readonly lies: boolean; dispose(): void };
/** Moves cards while they fight. It returns whether it still goes on. */
export type Fight = { step(now: number): boolean; involves(holder: THREE.Object3D): boolean; dispose(): void };
export type Play = {
  /** Plain data from the game. What the first one tells of is over already. */
  update(cue: unknown, first: boolean): void;
  /** Returns whether anything still moves. */
  step(now: number): boolean;
  /** A way of its own for a thing with an `entry`. Without one it just flies to its place. */
  arrive?(comer: Comer): Arrival | null;
  /** What it looks like when a card goes for others. `land` lets the table be heard. */
  fight?(strike: Strike, by: Fighter, prey: Fighter[], start: number, land: () => void): Fight | null;
  /** How the whole table is moved and how large it is seen. */
  view: { x: number; y: number; z: number; scale: number };
  dispose(): void;
};
/** Makes the things of one game in its own way. Without parts a thing looks as it does in every other game. */
export type Forge = (stage: Stage) => (thing: Thing) => Part[] | null;
/** Loads the shows of a game together with its table. It has to be the same function all the time. */
export type LoadTheatre = () => Promise<{ openTheatre: (theatre: Theatre) => Play; forge?: Forge }>;
