import * as THREE from "three";
import { BLOCK_COLORS, COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Screen } from "@/features/perabel/shared/effects/screen";
import { createDebris, type Daylight, type Piece } from "@/features/perabel/solo/blocks/arcade/fx/debris";
import { createLuck, type Luck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import { createMotes, type Mote } from "@/features/perabel/solo/blocks/arcade/fx/motes";
import type { Shape } from "@/features/perabel/solo/blocks/arcade/fx/shapes";
import { createSheets, type Sheet, type Showing } from "@/features/perabel/solo/blocks/arcade/fx/sheets";
import { arcade } from "@/features/perabel/solo/blocks/arcade/fx/themes/arcade";
import { cafe } from "@/features/perabel/solo/blocks/arcade/fx/themes/cafe";
import { deep } from "@/features/perabel/solo/blocks/arcade/fx/themes/deep";
import { dojo } from "@/features/perabel/solo/blocks/arcade/fx/themes/dojo";
import { lodge } from "@/features/perabel/solo/blocks/arcade/fx/themes/lodge";
import { retro } from "@/features/perabel/solo/blocks/arcade/fx/themes/retro";
import { sea } from "@/features/perabel/solo/blocks/arcade/fx/themes/sea";
import { space } from "@/features/perabel/solo/blocks/arcade/fx/themes/space";

/** A full row: its height over the lower edge of the board, and the blocks in it. */
export type Full = { y: number; cells: readonly number[] };
/** What a show is made with. Places count in cells from the lower left corner of the board; z comes towards the player. */
export type Stage = {
  luck: Luck;
  /** How many small things the device can take just now, from 0 to 1, times how strong the show is. */
  share: number;
  /** The ground of the place, seen from the lower edge of the board. */
  ground: number;
  mote: (mote: Mote) => void;
  piece: (piece: Piece) => void;
  sheet: (name: string, showing: Showing) => void;
  /** Light that falls on the machine and on what stands around it, for a moment. */
  flash: (x: number, y: number, color: string, much: number, life: number, wait?: number) => void;
  /** A shock that bends the whole picture. */
  shock: (x: number, y: number, much: number, wait?: number) => void;
  /** Calls `make` for every block of these rows, `many` times on average. */
  each: (rows: readonly Full[], many: number, make: (x: number, y: number, color: string, column: number, cut: number) => void) => void;
  /** The same show is already part of a larger one, which shakes the picture itself. */
  part: boolean;
};
/** What a place does with full rows. One to three rows use `clear`; four rows and an empty board have shows of their own. */
export type Play = {
  light: Daylight;
  shapes: Partial<Record<Shape, number>>;
  sheets: Record<string, Sheet>;
  clear?: (stage: Stage, rows: readonly Full[], strength: number) => void;
  four: (stage: Stage, rows: readonly Full[]) => void;
  perfect: (stage: Stage, rows: readonly Full[]) => void;
};
const plays: Record<Theme, Play> = { arcade, sea, dojo, space, retro, cafe, deep, lodge };
/** How strong the show of so many rows is. Four rows and an empty board stand clearly above the others. */
const STRENGTH = [0, .2, .35, .55, .8];

type Options = {
  theme: Theme;
  area: { x: number; y: number };
  /** The ground in the room of the machine, below the lower edge of the board. */
  ground: number;
  most: number;
  share: () => number;
  screen: Screen;
  project: (x: number, y: number) => { x: number; y: number };
};
/** Everything that flies, flashes and breaks around the board. */
export function createFx(parent: THREE.Object3D, { theme, area, ground, most, share, screen, project }: Options) {
  const own = plays[theme], dotted = theme === "retro", left = area.x - COLUMNS / 2, low = area.y - ROWS / 2, quiet = { ...area, w: COLUMNS / 2, h: ROWS / 2 };
  const motes = createMotes(parent, { most, quiet, dotted }), sheets = createSheets(parent, own.sheets, quiet);
  const debris = createDebris(parent, Object.fromEntries(Object.entries(own.shapes).map(([name, many]) => [name, Math.max(4, Math.ceil(many * Math.min(1, most / 3000)))])), own.light, dotted);
  const lamp = new THREE.PointLight(0xffffff, 0, 70, 1.6), flashes: { at: THREE.Vector3; color: THREE.Color; much: number; life: number; age: number }[] = [];
  lamp.position.set(area.x, area.y, 4);
  parent.add(lamp);
  const luck = createLuck();
  const mote = (one: Mote) => motes.add({ ...one, x: left + one.x, y: low + one.y, floor: one.floor && lift(one.floor) });
  const piece = (one: Piece) => debris.add({ ...one, x: left + one.x, y: low + one.y, floor: one.floor && lift(one.floor) });
  const lift = (floor: NonNullable<Mote["floor"]>) => ({ ...floor, y: low + floor.y, hit: floor.hit && ((x: number, y: number, z: number, fast: number, at: number, vx: number) => floor.hit!(x - left, y - low, z, fast, at, vx)) });
  const stage = (strength = 1, part = false): Stage => ({
    luck, share: share() * strength, ground: ground - low, part, mote, piece,
    sheet: (name, showing) => sheets.show(name, { ...showing, x: left + showing.x, y: low + showing.y }),
    flash(x, y, color, much, life, wait = 0) { if (flashes.length < 12) flashes.push({ at: new THREE.Vector3(left + x, low + y, 5), color: new THREE.Color(color), much, life, age: -wait }); },
    shock(x, y, much, wait = 0) { if (!part) screen.wave(project(left + x, low + y), much, wait); },
    each(rows, many, make) { rows.forEach(({ y, cells }, cut) => cells.forEach((kind, column) => { if (kind) for (let i = luck.count(many); i > 0; i--) make(column + luck.any(), y + luck.any(), BLOCK_COLORS[kind - 1], column, cut); })); },
  });
  return {
    /** A single mote, by its place in the room of the machine. */
    add: (one: Mote) => motes.add(one),
    /** Rows leave the board. Returns whether the place has a show of its own for them. */
    clear(rows: readonly Full[], perfect: boolean) {
      if (perfect) {
        own.perfect(stage(), rows);
        // Four rows at once join in, without a second shock.
        if (rows.length > 3) own.four(stage(.4, true), rows);
      } else if (rows.length > 3) own.four(stage(), rows);
      if (own.clear && rows.length) own.clear(stage(perfect ? .45 : rows.length > 3 ? .6 : 1), rows, STRENGTH[Math.min(4, rows.length)]);
    },
    /** The board is empty, or the goal of a race is reached. */
    grand(rows: readonly Full[] = []) { own.perfect(stage(), rows); },
    step(seconds: number) {
      let most = 0;
      for (let i = flashes.length - 1; i >= 0; i--) {
        const flash = flashes[i];
        flash.age += seconds;
        if (flash.age >= flash.life) { flashes.splice(i, 1); continue; }
        if (flash.age < 0) continue;
        const u = flash.age / flash.life, much = flash.much * Math.min(1, u * 14) * (1 - u) ** 2;
        if (much > most) { most = much; lamp.position.copy(flash.at); lamp.color.copy(flash.color); }
      }
      lamp.intensity = most * 330;
      return [motes.step(seconds), debris.step(seconds), sheets.step(seconds)].some(Boolean) || flashes.length > 0;
    },
    clearAll() { motes.clear(); debris.clear(); sheets.clear(); flashes.length = 0; lamp.intensity = 0; },
    warm(on: boolean) { motes.warm(on); debris.warm(on); sheets.warm(on); },
  };
}
export type Fx = ReturnType<typeof createFx>;
