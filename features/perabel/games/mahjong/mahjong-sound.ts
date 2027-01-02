import { useEffect, useRef, useState } from "react";
import { changes, type MahjongCue, type TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";
import { filmCues } from "@/features/perabel/games/mahjong/cinematic/audio/films";
import type { Cue } from "@/features/perabel/games/mahjong/sound/cue";
import { createMixer, type Bus } from "@/features/perabel/games/mahjong/sound/mixer";
import { createMusic } from "@/features/perabel/games/mahjong/sound/music";
import { SCORES, yakuCues } from "@/features/perabel/games/mahjong/sound/score";
import { mahjongVolumes, onMahjongVolumes } from "@/features/perabel/games/mahjong/sound/sound-settings";
import { DEAL_DORA, DORA_LATE } from "@/features/perabel/games/mahjong/timeline";
import { clock } from "@/features/perabel/shared/effects/clock";
import { loudness, onVolume } from "@/features/perabel/shared/use-effects-volume";

export type MahjongScore = keyof typeof SCORES;
export const scoreNames = Object.keys(SCORES) as MahjongScore[];
export const scoreOfYaku = (name: string) => `yaku_${name}` in SCORES ? `yaku_${name}` as MahjongScore : null;
export const scoreOfTier = (tier: string) => tier === "헤아림 역만" ? "tier_역만" : `tier_${tier}` in SCORES ? `tier_${tier}` as MahjongScore : null;
/** Where a seat is heard: the one on the left at the left, the one on the right at the right, and the one across a little softer. */
const PLACE = [0, 3.4, 0, -3.4], loudAt = (seat: number) => seat === 2 ? 0.82 : 1;

/** What one thing that has happened on the table sounds like. */
export function scoreOfEvent(event: TableEvent): { name: MahjongScore; x?: number; loud?: number; wait?: number; duck?: number }[] {
  const from = (seat: number) => ({ x: PLACE[seat], loud: loudAt(seat) });
  switch (event.type) {
    case "round": return [{ name: event.again || event.moved !== null ? "round" : "start" }, { name: "shuffle" }, { name: "deal" }, ...(event.wind ? [{ name: "south" as const }] : []), { name: "dora", wait: DEAL_DORA * 1000 }];
    case "draw": return [event.seat ? { name: "pickUp", x: PLACE[event.seat], loud: 0.55 } : { name: "ownPickUp" }];
    case "discard": return [{ name: event.drawn ? "drawnDiscard" : "discard", ...from(event.seat) }];
    case "call": return [{ name: event.call, ...from(event.seat) }];
    case "riichi": return [{ name: event.double ? "doubleRiichi" : "riichi", ...from(event.seat), duck: 2 }];
    case "stick": return [{ name: "stick", ...from(event.seat) }];
    case "dora": return [{ name: "dora", wait: DORA_LATE * 1000 }];
    case "turn": return event.seat ? [] : [{ name: "ownTurn" }];
    case "low": return event.left === 0 ? [{ name: "lastTile" }] : event.left <= 6 ? [{ name: "heart" }] : [];
    case "tenpai": return [{ name: event.furiten ? "furiten" : "ready" }];
    case "furiten": return [{ name: "furiten" }];
    case "end": return [{ name: event.end.kind === "ron" ? event.end.again ? "ronAgain" : "ron" : event.end.kind === "tsumo" ? "tsumo" : event.end.kind === "nine" ? "nine" : "drawn", ...(event.end.kind === "ron" ? { x: PLACE[event.end.from] * 0.6 } : {}), duck: 2.4 }];
  }
}
type How = { /** The place on the table from which it comes. */ x?: number; /** In milliseconds. */ wait?: number; loud?: number; bus?: Bus; /** In seconds: whoever comes in late hears what is left. */ from?: number; /** How much faster the show runs. */ rate?: number };
const named = (cues: readonly Cue[]) => cues.map(([, name]) => name);

export function createMahjongSound(mixer = createMixer()) {
  const running = new Set<() => void>(), music = createMusic(mixer);
  const sound = {
    mixer, music,
    /** Plays a score in the time of the shows. Whatever has not been heard yet can be taken back. */
    play(score: MahjongScore | readonly Cue[], { x = 0, wait = 0, loud = 1, bus: usual = "game", from = 0, rate = 1 }: How = {}) {
      const cues = typeof score === "string" ? SCORES[score] as readonly Cue[] : score, more = 20 * Math.log10(loud), side = x / 9;
      mixer.warm(named(cues)); let left = 0;
      const stops = cues.flatMap(([at, name, db = 0, { bus = usual, pan = 0, ...how } = {}]) => {
        const late = at - from; if (late < -0.02) return []; left++;
        return [clock.after(wait + late * 1000 / rate, () => { mixer.play(name, { ...how, bus, db: db + more, pan: pan + side }); if (!--left) running.delete(stop); })];
      });
      const stop = () => { for (const end of stops) end(); running.delete(stop); };
      if (left) running.add(stop);
      return stop;
    },
    /** The picture of a hand that is great in all of these ways. The music of the room is silent until it is over. */
    film(names: readonly string[], yaku: { han: number }[], ms: number, from = 0, rate = 1) { mixer.duck("music", -60, ms / 1000 / (clock.rate || 1), { down: 0.9, up: 3 }); mixer.duck("ambient", -14, ms / 1000 / (clock.rate || 1)); return sound.play(filmCues(names, yaku), { bus: "cinema", from, rate }); },
    yaku(name: string, han: number, index: number) { return sound.play(yakuCues(name, han, index)); },
    /** Has all of this made before it is heard. */
    prepare(names: readonly string[], yaku: { han: number }[]) { if (names.length) mixer.warm(named(filmCues(names, yaku))); },
    duck(seconds: number, db = -7) { mixer.duck("music", db, seconds); },
    stop() { for (const end of [...running]) end(); mixer.hush(["cinema", "game"], 0.3); mixer.back("music", 2); mixer.back("ambient"); },
    dispose() { for (const end of [...running]) end(); music.stop(); mixer.dispose(); },
  };
  return sound;
}
export type MahjongSound = ReturnType<typeof createMahjongSound>;
/** The table on the screen. Administrators can hear one of its sounds alone, and the settings let an example be heard. */
let heard: MahjongSound | null = null;
export const openMahjongSound = () => heard;
export function hearAlone(name: MahjongScore) { heard?.stop(); heard?.mixer.unlock(); heard?.play(name, name in SCORES && !name.startsWith("yaku_") && !name.startsWith("tier_") && SCORES[name].some(([at]) => at > 7) ? { bus: "cinema" } : {}); }
/** What is heard within the first minute of a hand. */
const FIRST = ["ownPickUp", "discard", "drawnDiscard", "sort", "choose", "ownTurn", "shuffle", "deal", "dora", "chi", "pon", "riichi", "ron", "tsumo"] as const;

export function useMahjongSound(): MahjongSound {
  const [sound] = useState(() => createMahjongSound());
  useEffect(() => {
    heard = sound; const { mixer, music } = sound;
    const follow = () => { mixer.follow(); const { music: loud, room } = mahjongVolumes(); if (mixer.now !== null) if (loud || room) music.start(); else music.stop(); }, all = () => mixer.loud(loudness());
    const unlock = () => { const first = mixer.now === null; mixer.unlock(); if (first && mixer.now !== null) { mixer.warm([...new Set(FIRST.flatMap((name) => named(SCORES[name])))]); follow(); } };
    const hide = () => mixer.sleep(document.hidden), stops = [onVolume(all), onMahjongVolumes(follow)]; all();
    addEventListener("pointerdown", unlock); addEventListener("keydown", unlock); document.addEventListener("visibilitychange", hide);
    return () => { for (const stop of stops) stop(); removeEventListener("pointerdown", unlock); removeEventListener("keydown", unlock); document.removeEventListener("visibilitychange", hide); sound.dispose(); if (heard === sound) heard = null; };
  }, [sound]);
  return sound;
}
/** Lets everything that happens on the table be heard, once. What had happened before the viewer came is not played. */
export function useTableScore(sound: MahjongSound, cue: MahjongCue) {
  const last = useRef<MahjongCue | null>(null), declared = !cue.over && cue.seats.some(({ discards }) => discards.some(({ riichi }) => riichi));
  useEffect(() => { sound.music.tension(declared ? 1 : 0); }, [sound, declared]);
  useEffect(() => {
    const before = last.current; last.current = cue;
    if (!before || before === cue) return;
    const events = changes(before, cue);
    if (events.some(({ type }) => type === "round" || type === "end")) sound.stop();
    // A tile that is called or declared with has its sound in that show already.
    const loud = events.some(({ type }) => type === "riichi" || type === "call");
    for (const event of events) for (const { name, duck, ...how } of scoreOfEvent(event)) {
      if (loud && (event.type === "turn" || event.type === "discard")) continue;
      sound.play(name, how); if (duck) sound.duck(duck);
    }
  }, [sound, cue]);
}
