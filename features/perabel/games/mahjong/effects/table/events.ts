import type { Meld } from "@/features/perabel/games/mahjong/mahjong-types";

export type CueSeat = { discards: { tile: number; drawn: boolean; riichi?: boolean; called?: boolean }[]; melds: Meld[]; riichi: boolean; count: number };
/** What the shows on the table know of the game: what everybody sees, and the player's own waits. Seats are counted from the one at the bottom. */
export type MahjongCue = {
  /** Changes with every hand that is dealt, and with every game. */
  round: string; over: boolean;
  /** Whose turn it is. */
  turn: number; acts: boolean;
  wind: number; dealer: number; honba: number; left: number; indicators: number[]; last: { seat: number; tile: number } | null;
  seats: CueSeat[];
  /** Only the player's own hand is ever judged. */
  own: { waits: number; furiten: boolean; drawn: number | null } | null;
  /** The moment of the end of a hand that is shown now. */
  end: { id: string; kind: "ron" | "tsumo" | "draw" | "nine"; seat: number; from: number; tile: number | null; again: number } | null;
  /** The words that are written over the table, in the language of the player. */
  words: { round: string; chi: string; pon: string; kan: string; ron: string; tsumo: string; draw: string; nine: string };
};
export type CallName = "chi" | "pon" | "kan" | "ankan" | "kakan";
export type TableEvent =
  | { type: "round"; again: boolean; moved: number | null; wind: boolean }
  | { type: "draw"; seat: number; rinshan: boolean }
  | { type: "discard"; seat: number; tile: number; drawn: boolean }
  | { type: "riichi"; seat: number; tile: number; double: boolean }
  | { type: "call"; call: CallName; seat: number; from: number; tiles: number[]; tile: number | null }
  | { type: "stick"; seat: number }
  | { type: "dora"; index: number }
  | { type: "turn"; seat: number }
  | { type: "low"; left: number }
  | { type: "tenpai"; furiten: boolean }
  | { type: "furiten" }
  | { type: "end"; end: NonNullable<MahjongCue["end"]> };

const same = (one: Meld, other: Meld) => one.type === other.type && one.tiles.length === other.tiles.length && one.tiles.every((tile) => other.tiles.includes(tile));
const calls = ({ seats }: MahjongCue) => seats.reduce((sum, { melds }) => sum + melds.length, 0);
/** Declared with the first tile of a seat while nobody has called anything. */
export const isDouble = (cue: MahjongCue, seat: number) => cue.seats[seat].discards[0]?.riichi === true && cue.seats[seat].discards.length === 1 && calls(cue) === 0;

/** A hand that nobody has played in yet. One that is joined later is not dealt again. */
export const isDealt = ({ over, seats }: Pick<MahjongCue, "over" | "seats">) => !over && seats.every(({ discards, melds }) => !discards.length && !melds.length);

/**
 * What has happened between two states of the game, in the order in which it is shown.
 * A fourth tile that is added to a triplet can still be robbed, so that kan is only told of once its indicator has been turned.
 */
export function changes(before: MahjongCue, now: MahjongCue): TableEvent[] {
  const list: TableEvent[] = [];
  if (before.round !== now.round) {
    if (isDealt(now)) list.push({ type: "round", again: now.honba > before.honba && now.dealer === before.dealer, moved: now.dealer === before.dealer ? null : before.dealer, wind: now.wind !== before.wind });
  } else {
    let quad = false;
    now.seats.forEach((seat, at) => {
      const old = before.seats[at];
      for (const meld of seat.melds) {
        if (meld.type === "kakan" || old.melds.some((one) => same(one, meld))) continue;
        quad ||= meld.type !== "chi" && meld.type !== "pon";
        list.push({ type: "call", call: meld.type, seat: at, from: meld.type === "ankan" ? at : before.last?.seat ?? at, tiles: meld.tiles, tile: meld.called ?? null });
      }
    });
    if (now.indicators.length > before.indicators.length) {
      if (!quad) now.seats.forEach(({ melds }, at) => {
        const fourth = before.last?.tile ?? now.last?.tile, met = melds.filter(({ type }) => type === "kakan"), meld = met.find(({ tiles }) => fourth !== undefined && tiles.includes(fourth)) ?? met.find((one) => !before.seats[at].melds.some((old) => same(old, one)));
        if (meld) list.push({ type: "call", call: "kakan", seat: at, from: at, tiles: meld.tiles, tile: meld.tiles.at(-1) ?? null });
      });
      list.push({ type: "dora", index: now.indicators.length - 1 });
    }
    now.seats.forEach((seat, at) => {
      const thrown = seat.discards.length > before.seats[at].discards.length ? seat.discards.at(-1)! : null;
      if (thrown) list.push(thrown.riichi ? { type: "riichi", seat: at, tile: thrown.tile, double: isDouble(now, at) } : { type: "discard", seat: at, tile: thrown.tile, drawn: thrown.drawn });
      if (seat.riichi && !before.seats[at].riichi) list.push({ type: "stick", seat: at });
    });
    if (now.left < before.left && !now.over) { list.push({ type: "draw", seat: now.turn, rinshan: now.indicators.length > before.indicators.length }); if (now.left <= 12) list.push({ type: "low", left: now.left }); }
    if (now.turn !== before.turn && !now.over) list.push({ type: "turn", seat: now.turn });
  }
  const own = now.own, old = before.round === now.round ? before.own : null;
  if (own?.waits && !now.over) { if (!old?.waits) list.push({ type: "tenpai", furiten: own.furiten }); else if (own.furiten && !old.furiten) list.push({ type: "furiten" }); }
  if (now.end && now.end.id !== before.end?.id) list.push({ type: "end", end: now.end });
  return list;
}
