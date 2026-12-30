function strike(audio: AudioContext, notes: number[][]) {
  if (audio.state !== "running" || document.hidden) return;
  const now = audio.currentTime;
  for (const [hz, volume, decay] of notes) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + decay);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + decay);
  }
}
// A short hard click and the slower resonance of the wooden board.
export const tap = (audio: AudioContext, white: boolean) =>
  strike(audio, [[580, .08, .11], [1480, .085, .048], [3250, .04, .019]].map(([hz, ...rest]) => [hz * (white ? 1.08 : 1), ...rest]));
/** A button on the table that is pressed down. */
export const click = (audio: AudioContext) => strike(audio, [[950, .05, .03], [2600, .035, .014]]);
