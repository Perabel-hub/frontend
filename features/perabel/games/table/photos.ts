import { keeper } from "@/features/perabel/shared/keeper";

/** Pictures of players for painting on a canvas. Each address is loaded once and may be read back from the canvas. */
type Photo = { key: string; image: HTMLImageElement | null };
const photos = new Map<string, Photo>(), listeners = new Set<() => void>();
let version = 0, count = 0;
/** The players of the next game are mostly others. */
const hold = keeper(() => photos.clear());

function load(photo: Photo, from: string, failed?: () => void) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.onload = () => {
    photo.image = image;
    version++;
    for (const listener of listeners) listener();
  };
  if (failed) image.onerror = failed;
  image.src = from;
}
/** The picture at this address, or null until it has arrived. */
export function photoAt(url: string): HTMLImageElement | null {
  let photo = photos.get(url);
  if (!photo) {
    photos.set(url, photo = { key: `photo${count++}`, image: null });
    const wanted = photo;
    // The page may have kept a copy that was fetched without leave to read it, so it is asked for once more.
    load(wanted, url, () => {
      void fetch(url, { cache: "reload" }).then(async answer => {
        if (!answer.ok) return;
        const copy = URL.createObjectURL(await answer.blob());
        load(wanted, copy);
        setTimeout(() => URL.revokeObjectURL(copy), 10_000);
      }).catch(() => { /* The usual face stays. */ });
    });
  }
  return photo.image;
}
/** A short name of a picture that has arrived, for things that are compared by what is painted on them. */
export const photoKey = (url: string) => { const photo = photos.get(url); return photo?.image ? photo.key : ""; };
export const photoOf = (key: string) => [...photos.values()].find(photo => photo.key === key)?.image ?? null;
export const photoStore = {
  subscribe(listener: () => void) {
    const release = hold();
    listeners.add(listener);
    return () => { listeners.delete(listener); release(); };
  },
  version: () => version,
};
