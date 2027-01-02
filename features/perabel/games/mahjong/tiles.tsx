import { mahjongArt } from "@/features/perabel/games/mahjong/mahjong-art";
import { faceKey, paintFace, pictureUrl } from "@/features/perabel/games/table-game/paint";
import type { Thing } from "@/features/perabel/games/table-game/things";

/** Small tiles in a line of text. */
const pictureOf = (tile: number) => { const thing: Thing = { id: "", kind: "tile", face: String(tile), x: 0, z: 0, w: 0.6, d: 0.82 }; return pictureUrl(mahjongArt, faceKey(thing), () => paintFace(mahjongArt, thing)); };
/** Paints the pictures of these tiles one at a time, so that a whole hand does not hold back the picture it appears in. Returns how to stop. */
export function paintTiles(tiles: number[]) {
  const left = [...new Set(tiles)]; let wait = setTimeout(function next() { const tile = left.pop(); if (tile === undefined) return; pictureOf(tile); wait = setTimeout(next, 34); }, 250);
  return () => clearTimeout(wait);
}
export function Tiles({ tiles, name }: { tiles: number[]; name: string }) {
  return <span className="mj-tiles" role="img" aria-label={name}>
    {tiles.map((tile) => <i key={tile} style={{ backgroundImage: pictureOf(tile) }} />)}
  </span>;
}
