import { mahjongArt } from "@/features/perabel/games/mahjong/mahjong-art";
import { faceKey, paintFace, pictureUrl } from "@/features/perabel/games/table-game/paint";
import type { Thing } from "@/features/perabel/games/table-game/things";

/** Small tiles in a line of text. */
export function Tiles({ tiles, name }: { tiles: number[]; name: string }) {
  return <span className="mj-tiles" role="img" aria-label={name}>
    {tiles.map((tile) => {
      const thing: Thing = { id: "", kind: "tile", face: String(tile), x: 0, z: 0, w: 0.6, d: 0.82 };
      return <i key={tile} style={{ backgroundImage: pictureUrl(mahjongArt, faceKey(thing), () => paintFace(mahjongArt, thing)) }} />;
    })}
  </span>;
}
