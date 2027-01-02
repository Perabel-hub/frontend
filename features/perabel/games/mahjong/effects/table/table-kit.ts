import * as THREE from "three";
import type { Kit } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { TileSet } from "@/features/perabel/games/mahjong/effects/engine/tiles";
import type { MahjongCue } from "@/features/perabel/games/mahjong/effects/table/events";
import type { Theatre } from "@/features/perabel/games/table-game/theatre";

/** What a show on the table is drawn with. Places are those of the table: x to the right, y up, z to the player. */
export type TableKit = Kit & {
  theatre: Theatre; tiles: TileSet;
  cue: () => MahjongCue;
  rich: boolean;
  /** How dark the table gets, and where a round place of it stays light. */
  dark: (much: number, at?: THREE.Vector3, wide?: number, tone?: string) => void;
  lamp: (at: THREE.Vector3, tone: string, strength: number) => void;
  /** Everything that flies stands still for so many seconds. Only the picture stops. */
  stop: (seconds: number) => void;
  /** Moves a thing of the table from its place. It has to be told for every picture. */
  move: (id: string, off: THREE.Vector3, turn?: THREE.Quaternion, size?: number) => void;
  /** Takes a thing of the table to this place, whatever it does by itself. The turn comes on top of its own. */
  carry: (id: string, at: THREE.Vector3, turn?: THREE.Quaternion, size?: number) => void;
  /** Where the last tile was taken from the wall, and before which seat that is. */
  wall: (rinshan?: boolean) => { seat: number; at: THREE.Vector3 };
  /** For this picture: how much of the deal is over, and how far the wall has come up out of the table. */
  deal: (dealt: number, risen: number) => void;
  /** Whether this tile is still on its way to the river. */
  flies: (tile: number) => boolean;
  /** Where a thing is seen now. */
  now: (id: string) => THREE.Vector3;
  /** Where a thing lies, or where it would be expected. */
  place: (id: string, or: THREE.Vector3) => THREE.Vector3;
  /** Where it will lie when it has arrived. */
  goal: (id: string, or: THREE.Vector3) => THREE.Vector3;
};
/** Seconds since it began. It ends by itself after `length`, or at once when something newer takes its `kind`. */
export type TableShow = { length: number; draw: (t: number) => void; kind?: string; end?: () => void };
export type MakeShow<Told> = (kit: TableKit, told: Told) => TableShow;

/** How high the cloth is, and a tile that lies on it. */
export const FELT = 0.03, TILE = 0.3;
const up = new THREE.Vector3(0, 1, 0);
/** A place as it is seen by the seat that is so many seats to the right. */
export const spot = (seat: number, x: number, z: number, y = FELT) => { const [px, pz] = [[x, z], [z, -x], [-x, -z], [-z, x]][seat]; return new THREE.Vector3(px, y, pz); };
/** Turns something that lies or stands before the player at the bottom to that seat. */
export const turned = (seat: number, more = 0) => new THREE.Quaternion().setFromAxisAngle(up, seat * Math.PI / 2 + more);
export const flat = (seat = 0, more = 0) => turned(seat, more).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
