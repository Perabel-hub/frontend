import { beastOf, kindOf, landing } from "@/features/perabel/games/skullking/skull-duels";
import type { Play, WonTrick } from "@/features/perabel/games/skullking/skull-show";
import { leadSuit } from "@/features/perabel/games/skullking/skull-places";
import type { Prize, Rim, Scene, Spot } from "@/features/perabel/games/skullking/effects/scenes";

type Told = Scene & { id: string; fresh?: boolean };
type Lies = (seat: number) => Spot;
const BLACK = 3, suitOf = (card: number) => card < 56 ? Math.floor(card / 14) : null;
export const isFourteen = (card: number) => card < 56 && card % 14 === 13;

/** The number that leads these cards as long as nobody else is there, as the server decides it. */
export function leader(trick: Play[]): Play | null {
  const suit = leadSuit(trick), numbers = trick.filter(({ card }) => card < 56);
  if (!numbers.length || trick.some((play) => !["flag", "loot", null].includes(kindOf(play)))) return null;
  const worth = ({ card }: Play) => card % 14 + (suitOf(card) === BLACK ? 100 : suitOf(card) === suit ? 50 : 0);
  return numbers.reduce((best, play) => worth(play) > worth(best) ? play : best);
}
/** What the card that was played last does to the others, apart from the fights of the characters. */
export function aftermath(trick: Play[], lies: Lies, w: number, id: string): Told[] {
  const newest = trick.at(-1);
  if (!newest) return [];
  const before = trick.slice(0, -1), kind = kindOf(newest), by = lies(newest.seat), told: Told[] = [];
  if (kind === "kraken" || kind === "whale") {
    const other = beastOf(before) as Play | undefined;
    if (other && kindOf(other) !== kind) told.push({ kind: "rival", id: `${id}/rival`, last: kind, at: lies(other.seat), w });
    const at = before.flatMap((play) => { const who = kindOf(play); return who === "kraken" || who === "whale" || (who === null && suitOf(play.card) !== BLACK) ? [] : [{ at: lies(play.seat), who }]; });
    if (kind === "whale" && at.length) told.push({ kind: "washed", id: `${id}/washed`, by, at, w, wait: landing(newest) - 200 });
  } else if (suitOf(newest.card) === BLACK) {
    const led = leader(before);
    if (led && suitOf(led.card) !== BLACK && leader(trick) === newest) told.push({ kind: "cut", id: `${id}/cut`, at: lies(led.seat), w, by, wait: landing(newest) });
  }
  return told;
}
/** From whom the points of a bonus come. */
export function prizeOf({ card }: WonTrick["bonus"][number], from: Spot): Prize {
  const kind = kindOf({ card });
  return { from, kind: isFourteen(card) ? suitOf(card) === BLACK ? "black" : "fourteen" : kind === "mermaid" || kind === "king" ? kind : "pirate" };
}
/** Cards that bring points shine as long as they lie there, and so does the number that wins after a whale. */
export function rimsOf(trick: Play[], w: number, silver?: number): Rim[] {
  return trick.flatMap(({ card }): Rim[] => card === silver ? [{ card, w, look: "silver" }] : isFourteen(card) ? [{ card, w, look: suitOf(card) === BLACK ? "black" : "gold" }] : []);
}
/** Who shares a bonus because of a loot card: everybody whose loot was taken by somebody else, together with the one who took it. */
export const pactsOf = (trick: Play[], winner: number): [number, number][] => trick.flatMap((play): [number, number][] => kindOf(play) === "loot" && play.seat !== winner ? [[play.seat, winner]] : []);
