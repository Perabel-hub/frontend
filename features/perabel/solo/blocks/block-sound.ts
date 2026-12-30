import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";

/** Short synthesized strikes. Only open the audio device from a user gesture. */
export function createSound() {
  let context: AudioContext | undefined;
  let lastTick = -1;
  return {
    unlock(volume: number) {
      if (!volume || !window.AudioContext) return;
      try {
        context ??= new AudioContext({ latencyHint: "interactive" });
        if (context.state === "suspended") void context.resume().catch(() => {});
      } catch { /* Audio is optional on restricted devices. */ }
    },
    play(action: BlockAction | "land" | "over", volume: number, cleared = 0) {
      const audio = context;
      if (!audio || !volume) return;
      const now = audio.currentTime;
      function strike(hz: number, end: number, duration: number, strength: number, type: OscillatorType = "sine", delay = 0) {
        const at = now + delay;
        const osc = audio!.createOscillator(), gain = audio!.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(hz, at);
        osc.frequency.exponentialRampToValueAtTime(end, at + duration * .72);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(strength * volume / 100, at + .003);
        gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
        osc.connect(gain).connect(audio!.destination);
        osc.start(at);
        osc.stop(at + duration);
      }
      if (action === "drop" || action === "land") {
        const hard = action === "drop";
        strike(215, 48, hard ? .23 : .14, hard ? .58 : .29);
        strike(930, 190, .065, hard ? .23 : .12, "triangle");
        strike(336, 170, .09, .11, "triangle", .032);
        if (cleared) {
          strike(510 + cleared * 110, 1380, .24, .19, "triangle", .04);
          strike(1650, 1630, .3 + cleared * .07, .095, "sine", .07);
        }
      } else if (action === "over") strike(315, 64, .56, .23, "triangle");
      else if (action === "hold") strike(380, 980, .17, .16);
      else if (action === "turn" || action === "counter" || action === "flip") {
        strike(720, action === "counter" ? 390 : action === "flip" ? 1220 : 920, .088, .14, "triangle");
      } else if (now - lastTick > .048) {
        lastTick = now;
        strike(action === "down" ? 340 : 520, 210, .04, .095, "triangle");
      }
    },
    dispose() {
      void context?.close();
      context = undefined;
    },
  };
}
