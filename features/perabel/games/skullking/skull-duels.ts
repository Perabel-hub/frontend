import { ENTRY_MS, STRIKE_HIT, STRIKE_MS, type Entry, type Strike } from "@/features/perabel/games/table-game/things";

type Card = { card: number; as?: "pirate" | "escape" };
type Kind = "pirate" | "mermaid" | "king" | "flag" | "loot" | "kraken" | "whale" | null;
/** Whom each of them catches, and how that looks. */
const PREY = { pirate: ["mermaid", "net"], king: ["pirate", "claw"], mermaid: ["king", "swirl"] } as const;
const TIGRESS = 66, FLY_MS = 380, BURN_MS = 1250;

export const kindOf = ({ card, as }: Card): Kind => card === TIGRESS ? as === "escape" ? "flag" : "pirate" : card < 56 ? null : card < 61 ? "flag" : card < 66 ? "pirate" : card < 69 ? "mermaid" : card === 69 ? "king" : card < 72 ? "loot" : card === 72 ? "kraken" : "whale";
/** Pirates are slammed down, a mermaid leaps out of the water, the Skull King hangs over the table before he falls, a white flag is waved, a kraken lifts its card out of the sea, and a whale leaps over the table. */
export function entryOf(play: Card): Entry | undefined {
  const kind = kindOf(play);
  return kind === "flag" || kind === "kraken" || kind === "whale" ? kind : kind === "mermaid" ? "splash" : kind === "king" ? "doom" : kind === "pirate" && play.card !== TIGRESS ? "slam" : undefined;
}
/** How long it takes until a card that was just played lies there as what it is. */
export const landing = (play: Card) => play.card === TIGRESS ? BURN_MS : ENTRY_MS[entryOf(play)!] ?? FLY_MS;

/** The sea beast whose will is done: the one that was played last. */
export const beastOf = (trick: Card[]) => trick.findLast((play) => kindOf(play) === "kraken" || kindOf(play) === "whale");

/** The character that leads these cards, as the server decides it. A kraken or a white whale leaves nobody to lead. */
function champion<T extends Card>(trick: T[]): T | undefined {
  const first = (kind: Kind) => trick.find((play) => kindOf(play) === kind);
  if (beastOf(trick)) return undefined;
  return first("king") ? first("mermaid") ?? first("king") : first("pirate") ?? first("mermaid");
}

/** What the characters of a running trick do to each other: who is beaten and cowers, and who catches whom. */
export function duels(trick: Card[], round: number) {
  const shy = new Map<number, number>(), strikes = new Map<number, Strike>();
  /** How many cards were caught by the last one that was played, if any. */
  let struck: Strike["look"] | null = null;
  trick.forEach((play, i) => {
    struck = null;
    const so = trick.slice(0, i + 1), best = champion(so), beast = beastOf(so), washed = !!beast && kindOf(beast) === "whale", lands = landing(play), hits = new Map<number, number>();
    if (best) {
      const [prey, look] = PREY[kindOf(best) as keyof typeof PREY], caught = best === play ? so.filter((one) => kindOf(one) === prey) : kindOf(play) === prey ? [play] : [];
      if (caught.length) {
        struck = look;
        strikes.set(best.card, { id: `${round}/${i}/${best.card}`, on: caught.map(({ card }) => `card-${card}`), look, wait: lands + 80 });
        caught.forEach(({ card }, n) => hits.set(card, lands + 80 + (n + STRIKE_HIT) * STRIKE_MS));
      }
    }
    for (const one of so) {
      const kind = kindOf(one);
      // The whale washes away everything that is not a number.
      if (washed ? one === beast || kind === null : !best || one === best || kind === null || !(kind in PREY)) shy.delete(one.card);
      else if (!shy.has(one.card)) shy.set(one.card, hits.get(one.card) ?? lands + 60);
    }
  });
  return { shy, strikes, struck: struck as Strike["look"] | null };
}
