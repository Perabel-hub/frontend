import { useSyncExternalStore } from "react";
import type { Speed } from "@/features/perabel/games/chess/chess-config";

export const TRACKS = ["none", "club", "library", "midnight", "silent"] as const;
export const AMBIENCES = ["none", "fire", "rain"] as const;
export const SPEEDS = ["calm", "usual", "quick"] as const satisfies readonly Speed[];
/** What a player can choose for chess alone. All volumes are in per cent, and the effects also follow the volume that all games share. */
export type ChessSettings = {
  mute: boolean; master: number; pieces: number; special: number;
  track: (typeof TRACKS)[number]; music: number;
  ambience: (typeof AMBIENCES)[number]; surroundings: number;
  /** A soft clock in the last ten seconds, and a sign that it is one's turn. */
  clock: boolean; turn: boolean;
  /** Whether men move at all, and how fast. */
  motion: boolean; speed: Speed;
  particles: boolean; finale: boolean;
  /** Less light that spreads over the board. */
  plain: boolean;
  /** Hints that stand out more, with shapes of their own. */
  strong: boolean;
};
export const DEFAULTS: ChessSettings = { mute: false, master: 100, pieces: 100, special: 100, track: "none", music: 50, ambience: "none", surroundings: 50, clock: true, turn: true, motion: true, speed: "usual", particles: true, finale: true, plain: false, strong: false };
const key = "perabel:chess-settings", listeners = new Set<() => void>();
let settings: ChessSettings | undefined;

/** Whatever was saved, made whole: a value that is missing or makes no sense becomes the usual one. */
export function settingsFrom(saved: unknown): ChessSettings {
  const own = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>, choices: Record<string, readonly string[]> = { track: TRACKS, ambience: AMBIENCES, speed: SPEEDS };
  return Object.fromEntries(Object.entries(DEFAULTS).map(([name, usual]) => {
    const value = own[name], good = typeof value === typeof usual && (typeof value !== "number" || (value >= 0 && value <= 100)) && (!choices[name] || choices[name].includes(value as string));
    return [name, good ? value : usual];
  })) as ChessSettings;
}
export function chessSettings(): ChessSettings {
  if (!settings) {
    let saved: unknown = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* What is usual is used instead. */ }
    settings = settingsFrom(saved);
  }
  return settings;
}
export function setChessSettings(change: Partial<ChessSettings>) {
  settings = { ...chessSettings(), ...change };
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Private browsing keeps it for this visit. */ }
  for (const listener of listeners) listener();
}
export function onChessSettings(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const useChessSettings = () => useSyncExternalStore(onChessSettings, chessSettings, () => DEFAULTS);
