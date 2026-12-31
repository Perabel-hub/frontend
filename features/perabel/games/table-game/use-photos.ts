import { useEffect, useSyncExternalStore } from "react";
import { photoAt, photoKey, photoStore } from "@/features/perabel/games/table/photos";

/** The keys of these pictures for a `PlateText`, empty until each one has arrived. */
export function usePhotos(urls: string[]) {
  useSyncExternalStore(photoStore.subscribe, photoStore.version, () => 0);
  const wanted = urls.join("\n");
  useEffect(() => { for (const url of wanted.split("\n")) if (url) photoAt(url); }, [wanted]);
  return urls.map(photoKey);
}
