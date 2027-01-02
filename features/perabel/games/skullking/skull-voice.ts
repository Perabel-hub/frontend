import { useEffect, useState } from "react";
import type { Play } from "@/features/perabel/games/skullking/skull-show";
import { tableSound, type SkullSound } from "@/features/perabel/games/skullking/skull-sound";
import { onSettings, soundSettings } from "@/features/perabel/games/skullking/sound/settings";
import { clock } from "@/features/perabel/shared/effects/clock";

type Line = readonly [from: number, length: number];
/** Where "Red one" to "Black fourteen" lie in the recording, by card. */
const NUMBERS: readonly Line[] = [
  [0.0, 0.654], [0.774, 0.685], [1.579, 0.719], [2.417, 0.696], [3.234, 0.722], [4.075, 0.716], [4.911, 0.758], [5.788, 0.649], [6.558, 0.706], [7.384, 0.698], [8.201, 0.734], [9.055, 0.756], [9.931, 0.871], [10.923, 0.871],
  [11.914, 0.646], [12.68, 0.654], [13.454, 0.716], [14.29, 0.688], [15.098, 0.717], [15.935, 0.728], [16.783, 0.764], [17.667, 0.627], [18.414, 0.689], [19.223, 0.693], [20.036, 0.766], [20.922, 0.744], [21.786, 0.872], [22.778, 0.874],
  [23.772, 0.718], [24.61, 0.689], [25.419, 0.763], [26.302, 0.754], [27.176, 0.805], [28.102, 0.821], [29.043, 0.825], [29.988, 0.714], [30.822, 0.718], [31.659, 0.731], [32.511, 0.83], [33.46, 0.842], [34.422, 0.942], [35.484, 0.891],
  [36.495, 0.718], [37.333, 0.703], [38.156, 0.742], [39.019, 0.74], [39.878, 0.767], [40.765, 0.755], [41.64, 0.803], [42.563, 0.701], [43.384, 0.728], [44.232, 0.74], [45.092, 0.819], [46.031, 0.83], [46.982, 0.913], [48.014, 0.913],
];
const SPECIAL: Record<string, Line> = {
  flag: [49.047, 0.77], pirate: [49.937, 0.632], tigress: [50.689, 0.711], "tigress/pirate": [51.519, 0.958], "tigress/escape": [52.597, 1.161],
  mermaid: [53.878, 0.757], king: [54.755, 1.411], loot: [56.286, 0.609], kraken: [57.015, 1.103], whale: [58.238, 0.743],
};
/** What is called out when this card is played. */
export function lineOf({ card, as }: Pick<Play, "card" | "as">): Line {
  if (card < 56) return NUMBERS[card];
  if (card === 66) return SPECIAL[as ? `tigress/${as}` : "tigress"];
  return SPECIAL[card < 61 ? "flag" : card < 66 ? "pirate" : card < 69 ? "mermaid" : card === 69 ? "king" : card < 72 ? "loot" : card === 72 ? "kraken" : "whale"];
}

/** How loud the announcer is beside everything else, in dB, and how long a word is heard at least before another one may take its place. */
const LEVEL = -6, HEARD = 450, BEGIN = 120;
/** What each line needs to be as loud as the usual one, in dB. */
function evenness(words: AudioBuffer) {
  const data = words.getChannelData(0), rate = words.sampleRate, power = [...NUMBERS, ...Object.values(SPECIAL)].map((line): [Line, number] => {
    let sum = 0, count = 0;
    for (let i = Math.round(line[0] * rate), end = Math.min(data.length, Math.round((line[0] + line[1]) * rate)); i < end; i++) if (Math.abs(data[i]) > 0.01) { sum += data[i] ** 2; count++; }
    return [line, 10 * Math.log10(sum / Math.max(1, count) + 1e-9)];
  });
  const usual = power.map(([, db]) => db).sort((a, b) => a - b)[Math.floor(power.length / 2)];
  return new Map(power.map(([line, db]) => [line, Math.max(-4, Math.min(4, usual - db))]));
}
export const isSpecial = ({ card }: Pick<Play, "card">) => card >= 56;
type Table = { ready: () => boolean; yield: (seconds: number) => void; mixer: Pick<SkullSound["mixer"], "emit"> };

/** An announcer who calls out the cards in English. Without the recording the game just stays quieter. */
export function createVoice({ ready, mixer, yield: aside }: Table) {
  let words: AudioBuffer | null = null, even = new Map<Line, number>(), now: { special: boolean; since: number; until: number; quiet: (ms?: number) => void } | null = null;
  const voice = {
    use(recording: AudioBuffer) { words = recording; even = evenness(recording); },
    async load(signal: AbortSignal) {
      try {
        const answer = await fetch("/audio/skullking/cards.mp3", { signal });
        if (answer.ok) voice.use(await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await answer.arrayBuffer()));
      } catch { /* The player left, or the device cannot read it. */ }
    },
    /** Nothing waits in a line: a card is called out now or not at all. Answers whether it is. */
    say(play: Pick<Play, "card" | "as">, lines = soundSettings().lines) {
      const special = isSpecial(play), at = clock.now();
      if (!words || !ready() || lines === "none" || (lines === "special" && !special)) return false;
      if (now && at < now.until) {
        // A number never talks over a name, and many quick numbers do not chop each other into pieces.
        if (!special && (now.special || at - now.since < HEARD)) return false;
        now.quiet();
      }
      const line = lineOf(play), recording = words;
      let end: (ms: number) => void = () => {};
      const forget = clock.after(BEGIN, () => {
        if (!ready()) return;
        aside(line[1]);
        end = mixer.emit(recording, { bus: "voice", db: LEVEL + (even.get(line) ?? 0), from: line[0], length: line[1], rise: 0.008, fall: 0.04, soft: -3 });
      });
      now = { special, since: at, until: at + BEGIN + line[1] * 1000, quiet: (ms = 90) => { forget(); end(ms); now = null; } };
      return true;
    },
    stop() { now?.quiet(); },
  };
  return voice;
}
type Voice = ReturnType<typeof createVoice>;
let speaker: Voice | null = null;
/** Administrators can listen to one line, whatever they have chosen for themselves. */
export function sayAlone(play: Pick<Play, "card" | "as">) { tableSound()?.mixer.unlock(); speaker?.say(play, "all"); }

export function useSkullVoice(sound: SkullSound) {
  const [voice] = useState(() => createVoice(sound));
  useEffect(() => {
    const leave = new AbortController(), stop = onSettings(() => { if (soundSettings().lines === "none") voice.stop(); });
    speaker = voice;
    void voice.load(leave.signal);
    return () => { leave.abort(); stop(); voice.stop(); if (speaker === voice) speaker = null; };
  }, [voice]);
  return voice;
}
