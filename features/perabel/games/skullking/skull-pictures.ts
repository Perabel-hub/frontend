/** The painted figures in the middle of the special cards. */
export const FIGURES = ["pirate0", "pirate1", "pirate2", "pirate3", "pirate4", "king", "mermaid0", "mermaid1", "tigress"] as const;
export type Figure = typeof FIGURES[number];
const pictures = new Map<Figure, HTMLImageElement>();
/** Longer than this nobody waits for a picture; its card then shows a sign instead. */
const PATIENCE_MS = 8000;

/** Loads the figures before the first card is painted, because a painted card is kept. */
export function loadFigures(): Promise<unknown> {
  if (typeof window === "undefined") return Promise.resolve();
  const all = FIGURES.filter((name) => !pictures.has(name)).map(async (name) => {
    const image = new Image();
    image.src = `/textures/skullking/${name}.webp`;
    await image.decode();
    pictures.set(name, image);
  });
  return Promise.race([Promise.allSettled(all), new Promise((done) => setTimeout(done, PATIENCE_MS))]);
}
export const figure = (name: Figure) => pictures.get(name);
