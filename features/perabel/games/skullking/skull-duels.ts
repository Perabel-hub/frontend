import { ENTRY_MS, SIREN_HIT, SIREN_MS, STRIKE_HIT, STRIKE_MS, type Entry } from "@/features/perabel/games/skullking/effects/timings";
import type { Strike } from "@/features/perabel/games/table-game/things";

type Card = { card: number; as?: "pirate" | "escape" };
export type Kind = "pirate" | "mermaid" | "king" | "flag" | "loot" | "kraken" | "whale" | null;
/** Whom each of them catches, and how that looks. */
const PREY = { pirate: ["mermaid", "net"], king: ["pirate", "claw"], mermaid: ["king", "swirl"] } as const;
const TIGRESS = 66;

export const kindOf = ({ card, as }: Card): Kind => card === TIGRESS ? as === "escape" ? "flag" : "pirate" : card < 56 ? null : card < 61 ? "flag" : card < 66 ? "pirate" : card < 69 ? "mermaid" : card === 69 ? "king" : card < 72 ? "loot" : card === 72 ? "kraken" : "whale";
/** Pirates are slammed down, a mermaid leaps out of the water, the Skull King rises out of an abyss before he falls, a white flag is waved, a chest opens, a kraken lifts its card out of the sea, and a whale leaps over the table. The Tigress burns until she is what she wants to be. */
export function entryOf(play: Card): Entry {
  const kind = kindOf(play);
  if (play.card === TIGRESS) return kind === "flag" ? "furl" : "burn";
  return ({ flag: "flag", kraken: "kraken", whale: "whale", mermaid: "splash", king: "abyss", pirate: "slam", loot: "chest", number: "number" } as const)[kind ?? "number"];
}
/** How long it takes until a card that was just played lies there as what it is. */
export const landing = (play: Card): number => ENTRY_MS[entryOf(play)];

/** The sea beast whose will is done: the one that was played last. */
export const beastOf = (trick: Card[]) => trick.findLast((play) => kindOf(play) === "kraken" || kindOf(play) === "whale");

/** All three kinds of characters lie here, so the mermaid takes them all, whoever came first. */
export const showdown = (trick: Card[]) => !beastOf(trick) && (["king", "pirate", "mermaid"] as const).every((kind) => trick.some((play) => kindOf(play) === kind));

/** The character that leads these cards, as the server decides it. A kraken or a white whale leaves nobody to lead. */
function champion<T extends Card>(trick: T[]): T | undefined {
  const first = (kind: Kind) => trick.find((play) => kindOf(play) === kind);
  if (beastOf(trick)) return undefined;
  return first("king") ? first("mermaid") ?? first("king") : first("pirate") ?? first("mermaid");
}

/** What the characters of a running trick do to each other: who is beaten and cowers, and who catches whom. */
export function duels(trick: Card[], round: number) {
  const shy = new Map<number, number>(), strikes = new Map<number, Strike>();
  /** How the last card that was played made somebody catch others, if it did, and when everything it set off is over. */
  let struck: Strike["look"] | null = null, settled = 0;
  trick.forEach((play, i) => {
    struck = null;
    settled = landing(play);
    const so = trick.slice(0, i + 1), best = champion(so), beast = beastOf(so), washed = !!beast && kindOf(beast) === "whale", lands = landing(play), hits = new Map<number, number>();
    if (best && showdown(so) && !showdown(trick.slice(0, i))) {
      const caught = so.filter((one) => kindOf(one) === "king" || kindOf(one) === "pirate");
      struck = "siren";
      settled = lands + 80 + SIREN_MS;
      strikes.set(best.card, { id: `${round}/${i}/${best.card}`, on: caught.map(({ card }) => `card-${card}`), look: struck, wait: lands + 80 });
      for (const { card } of caught) hits.set(card, lands + 80 + SIREN_HIT);
    } else if (best) {
      const [prey, look] = PREY[kindOf(best) as keyof typeof PREY], caught = best === play ? so.filter((one) => kindOf(one) === prey) : kindOf(play) === prey ? [play] : [];
      if (caught.length) {
        struck = look;
        settled = lands + 80 + caught.length * STRIKE_MS;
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
  return { shy, strikes, struck: struck as Strike["look"] | null, settled };
}
