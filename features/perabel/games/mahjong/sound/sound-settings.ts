import { useSyncExternalStore } from "react";

/** How loud each part of mahjong is, in per cent. Everything but the music and the room also follows the volume of effects that all games share. */
export type MahjongVolumes = { tiles: number; shows: number; music: number; room: number };
export const USUAL: MahjongVolumes = { tiles: 100, shows: 100, music: 50, room: 50 };
const key = "perabel:mahjong-sound", listeners = new Set<() => void>();
let volumes: MahjongVolumes | undefined;
/** Whatever was saved, made whole. */
export function volumesFrom(saved: unknown): MahjongVolumes {
  const own = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(USUAL).map(([name, usual]) => { const value = own[name]; return [name, typeof value === "number" && value >= 0 && value <= 100 ? value : usual]; })) as MahjongVolumes;
}
export function mahjongVolumes() {
  if (!volumes) { let saved: unknown = null; try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* The usual volumes are used instead. */ } volumes = volumesFrom(saved); }
  return volumes;
}
export function setMahjongVolumes(change: Partial<MahjongVolumes>) {
  volumes = { ...mahjongVolumes(), ...change };
  try { localStorage.setItem(key, JSON.stringify(volumes)); } catch { /* Private browsing keeps them for this visit. */ }
  for (const listener of listeners) listener();
}
export function onMahjongVolumes(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const useMahjongVolumes = () => useSyncExternalStore(onMahjongVolumes, mahjongVolumes, () => USUAL);
