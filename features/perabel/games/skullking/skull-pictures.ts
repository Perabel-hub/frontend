import { keeper } from "@/features/perabel/shared/keeper";

/** The paintings of the cards, each with its frame. */
const PICTURES = ["mermaid", "pirate0", "pirate1", "pirate2", "pirate3", "pirate4", "tigress", "king", "flag", "loot", "kraken", "whale", "suit0", "suit1", "suit2", "suit3"] as const;
export type Picture = typeof PICTURES[number];
const loaded = new Map<Picture, HTMLImageElement>();
/** Longer than this nobody waits for a picture; its card then shows a sign instead. */
const PATIENCE_MS = 8000;

/** Whoever paints cards holds the paintings. */
export const holdPictures = keeper(() => loaded.clear());
export const picturesReady = () => loaded.size === PICTURES.length;
/** Loads the paintings before the first card is painted, because a painted card is kept. */
export function loadPictures(): Promise<unknown> {
  if (typeof window === "undefined") return Promise.resolve();
  const all = PICTURES.filter((name) => !loaded.has(name)).map(async (name) => {
    const image = new Image();
    image.src = `/textures/skullking/${name}.webp`;
    await image.decode();
    loaded.set(name, image);
  });
  const release = holdPictures();
  return Promise.race([Promise.allSettled(all), new Promise((done) => setTimeout(done, PATIENCE_MS))]).finally(release);
}
export const picture = (name: Picture) => loaded.get(name);
