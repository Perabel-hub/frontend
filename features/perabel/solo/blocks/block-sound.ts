import { meets } from "@/features/perabel/solo/blocks/arcade/kata";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** Short synthesized strikes. Only open the audio device from a user gesture. */
export function createSound() {
  let context: AudioContext | undefined;
  let lastTick = -1;
  /** One second of noise, from which every rush is cut. */
  let hiss: AudioBuffer | undefined;
  return {
    unlock(volume: number) {
      if (!volume || !window.AudioContext) return;
      try {
        context ??= new AudioContext({ latencyHint: "interactive" });
        if (context.state === "suspended") void context.resume().catch(() => {});
      } catch { /* Audio is optional on restricted devices. */ }
    },
    play(action: BlockAction | "land" | "over" | "twist" | "spin" | "combo" | "perfect", volume: number, cleared = 0, theme: Theme = "arcade") {
      const audio = context;
      if (!audio || !volume) return;
      const now = audio.currentTime, wet = theme === "sea" || theme === "deep", sword = theme === "dojo", chip = theme === "retro", cream = theme === "cafe", warm = theme === "lodge";
      function strike(hz: number, end: number, duration: number, strength: number, type: OscillatorType = "sine", delay = 0) {
        const at = now + delay;
        const osc = audio!.createOscillator(), gain = audio!.createGain();
        osc.type = chip ? "square" : type;
        osc.frequency.setValueAtTime(hz, at);
        osc.frequency.exponentialRampToValueAtTime(end, at + duration * .72);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(strength * (chip ? .4 : 1) * volume / 100, at + .003);
        gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
        osc.connect(gain).connect(audio!.destination);
        osc.start(at);
        osc.stop(at + duration);
      }
      /** Noise through a filter that opens from one pitch to the next and dies away. */
      function rush(duration: number, [from, peak, end]: readonly [number, number, number], strength: number, narrow: number, delay = 0) {
        const at = now + delay;
        if (!hiss) {
          hiss = audio!.createBuffer(1, audio!.sampleRate, audio!.sampleRate);
          const data = hiss.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        const source = audio!.createBufferSource(), filter = audio!.createBiquadFilter(), gain = audio!.createGain();
        source.buffer = hiss;
        source.loop = true;
        filter.type = "bandpass";
        filter.Q.value = narrow;
        filter.frequency.setValueAtTime(from, at);
        filter.frequency.exponentialRampToValueAtTime(peak, at + duration * .35);
        filter.frequency.exponentialRampToValueAtTime(end, at + duration);
        gain.gain.setValueAtTime(.0001, at);
        gain.gain.exponentialRampToValueAtTime(strength * volume / 100, at + duration * .22);
        gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
        source.connect(filter).connect(gain).connect(audio!.destination);
        source.start(at, Math.random());
        source.stop(at + duration);
      }
      /** A blade: the air it parts, the ring of its steel, and the wood that gives way. */
      function slash(delay: number) {
        rush(.17, [1500, 7200, 2600], .5, 1.1, delay - .04);
        for (const [hz, long, strength] of [[2310, .5, .06], [3740, .42, .045], [5930, .3, .03]]) strike(hz, hz * .995, long, strength, "sine", delay);
        strike(520, 130, .07, .2, "triangle", delay + .012);
      }
      if (action === "twist") {
        strike(880, 1320, .13, .2, "triangle");
        strike(1320, 1980, .16, .13, "sine", .05);
      } else if (action === "spin") {
        [523, 659, 784, 1047, 1319].slice(0, 3 + Math.min(2, cleared)).forEach((hz, at) => strike(hz, hz * 1.02, .3, .2, "triangle", .03 + at * .055));
      } else if (action === "combo") {
        // Every further clear is one step higher.
        const hz = 440 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][Math.min(9, cleared - 2)] / 12);
        [1, 1.5, 2].forEach((part, at) => strike(hz * part, hz * part * 1.01, .22, .17 - at * .04, "triangle", .05 + at * .05));
      } else if (action === "perfect") {
        [523, 659, 784, 1047, 1319, 1568].forEach((hz, at) => strike(hz, hz * 1.005, .5 + at * .06, .2, "triangle", .04 + at * .08));
        for (const hz of [523, 784, 1047, 1319]) strike(hz, hz * .998, 1.3, .1, "sine", .56);
      } else if (action === "drop" || action === "land") {
        const hard = action === "drop";
        strike(215, 48, hard ? .23 : .14, hard ? .58 : .29);
        strike(930, 190, .065, hard ? .23 : .12, "triangle");
        // Jelly wobbles after it has landed.
        if (cream) strike(190, 120, .16, .2, "sine", .02);
        else if (wet) { strike(150, 330, .13, .24, "sine", .03); strike(290, 175, .16, .13, "sine", .13); } else strike(336, 170, .09, .11, "triangle", .032);
        if (cleared && theme === "sea") {
          // It gushes down, and breaks on the plank and on the sand a moment later.
          rush(1.05 + cleared * .1, [420, 2300, 520], .6, .45);
          rush(.95 + cleared * .1, [900, 5200, 1300], .3, .35, .22);
          // Four rows call a great wave: it rolls in, breaks and hisses back over the sand.
          if (cleared > 3) {
            rush(2.6, [70, 260, 120], 1.1, .5, .3);
            rush(2.1, [500, 3400, 700], .55, .35, 1.7);
            rush(2.4, [2600, 5200, 3000], .16, .4, 2.6);
          }
          for (let i = 0; i < 6; i++) strike(380 + i * 137 % 520, 720 + i * 211 % 700, .07, .05, "sine", .4 + i * .09);
        } else if (cleared && wet) rush(.42 + cleared * .07, [520, 2800, 380], .62, .6);
        else if (cleared && cream) {
          rush(.36, [240, 620, 180], .55, .7, .08);
          [523, 659, 784, 1047].slice(0, 1 + cleared).forEach((hz, at) => strike(hz, hz * 1.004, .42, .13, "sine", .1 + at * .07));
        } else if (cleared && warm) {
          // Ice on a hot stove
          rush(.95, [5200, 7400, 2600], .26, .5);
          rush(.7, [700, 1500, 300], .3, .6, .1);
          strike(880, 1320, .5, .07, "sine", .16);
        }
        else if (cleared && sword) for (let cut = 0; cut < cleared; cut++) slash(meets(cut) / 1000);
        else if (cleared && theme === "space") {
          // Rock cracks and bursts, and meteors rush by.
          rush(.3, [900, 2600, 700], .28, .8);
          strike(150, 32, .9, .5, "sine", .1);
          rush(1, [420, 700, 60], .75, .5, .1);
          for (let i = 0; i < 1 + cleared; i++) rush(.6, [3800, 2200, 500], .1, 2.4, .2 + i * .16);
          strike(510 + cleared * 110, 1380, .3, .12, "triangle", .04);
        } else if (cleared) {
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
      context = hiss = undefined;
    },
  };
}
