import { useEffect, useState } from "react";
import type { Play } from "@/features/perabel/games/skullking/skull-show";
import type { TableSound } from "@/features/perabel/games/table-game/table-sound";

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

/** An announcer who calls out every card in English. Without the recording the game just stays quieter. */
function createVoice(sound: TableSound) {
  let words: AudioBuffer | null = null, hush = () => {};
  return {
    async load(signal: AbortSignal) {
      try {
        const answer = await fetch("/audio/skullking/cards.mp3", { signal });
        if (answer.ok) words = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await answer.arrayBuffer());
      } catch { /* The player left, or the device cannot read it. */ }
    },
    say(play: Play) {
      if (!words || !sound.ready()) return;
      // The next card is not talked over.
      hush();
      hush = sound.synth.clip(words, ...lineOf(play), 0.9, 0.12);
    },
  };
}
export function useSkullVoice(sound: TableSound) {
  const [voice] = useState(() => createVoice(sound));
  useEffect(() => { const leave = new AbortController(); void voice.load(leave.signal); return () => leave.abort(); }, [voice]);
  return voice;
}
