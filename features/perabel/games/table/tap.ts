import { loudness } from "@/features/perabel/shared/use-effects-volume";

// A short hard click and the slower resonance of the wooden board.
export function tap(audio: AudioContext, white: boolean) {
  const level = loudness();
  if (!level || audio.state !== "running" || document.hidden) return;
  const now = audio.currentTime;
  for (const [hz, volume, decay] of [[580, .08, .11], [1480, .085, .048], [3250, .04, .019]]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = hz * (white ? 1.08 : 1);
    gain.gain.setValueAtTime(volume * level, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + decay);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + decay);
  }
}
