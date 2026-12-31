export type Tone = { type?: OscillatorType; delay?: number; /** From -1 at the left to 1 at the right. */ side?: number };
/** Sounds that are made on the spot: tones that glide and noise through a filter, over one bus that keeps many of them together from being too loud. Only open it from a gesture of the player. */
export function createSynth() {
  let context: AudioContext | undefined, bus: GainNode | undefined, hall: GainNode | undefined, hiss: AudioBuffer | undefined;
  function out(audio: AudioContext, gain: AudioNode, side: number, far: number) {
    const last = side && "StereoPannerNode" in window ? gain.connect(new StereoPannerNode(audio, { pan: Math.max(-1, Math.min(1, side)) })) : gain;
    last.connect(bus!);
    if (far) { const send = audio.createGain(); send.gain.value = far; last.connect(send).connect(hall!); }
  }
  return {
    unlock() {
      try {
        if (!context) {
          context = new AudioContext({ latencyHint: "interactive" });
          const press = context.createDynamicsCompressor();
          press.threshold.value = -10; press.knee.value = 6; press.ratio.value = 6; press.attack.value = .002; press.release.value = .16;
          bus = context.createGain();
          // The compressor lifts everything a little.
          bus.gain.value = .74;
          bus.connect(press).connect(context.destination);
          // A short room: noise that dies away
          const long = Math.floor(context.sampleRate * .9), room = context.createBuffer(2, long, context.sampleRate), echo = context.createConvolver();
          for (let side = 0; side < 2; side++) { const data = room.getChannelData(side); for (let i = 0; i < long; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / long) ** 3; }
          echo.buffer = room;
          hall = context.createGain();
          hall.gain.value = .35;
          hall.connect(echo).connect(bus);
        }
        if (context.state === "suspended") void context.resume().catch(() => {});
      } catch { /* Sound is optional on restricted devices. */ }
    },
    get now() { return context && bus ? context.currentTime : null; },
    /** A tone that glides from one pitch to another. `far` is how much of the room is heard. */
    strike(hz: number, end: number, duration: number, strength: number, { type = "sine", delay = 0, side = 0 }: Tone = {}, far = 0) {
      if (!context || !bus) return;
      const at = context.currentTime + delay, osc = context.createOscillator(), gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, at);
      osc.frequency.exponentialRampToValueAtTime(end, at + duration * .72);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(strength, at + .003);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      out(context, osc.connect(gain), side, far);
      osc.start(at);
      osc.stop(at + duration);
    },
    /** Noise through a filter that opens from one pitch to the next and dies away. */
    rush(duration: number, [from, peak, end]: readonly [number, number, number], strength: number, narrow: number, { delay = 0, side = 0 }: Tone = {}, far = 0) {
      if (!context || !bus) return;
      const at = Math.max(context.currentTime, context.currentTime + delay);
      if (!hiss) {
        hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
      source.buffer = hiss;
      source.loop = true;
      filter.type = "bandpass";
      filter.Q.value = narrow;
      filter.frequency.setValueAtTime(from, at);
      filter.frequency.exponentialRampToValueAtTime(peak, at + duration * .35);
      filter.frequency.exponentialRampToValueAtTime(end, at + duration);
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(strength, at + duration * .22);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      out(context, source.connect(filter).connect(gain), side, far);
      source.start(at, Math.random());
      source.stop(at + duration);
    },
    dispose() { void context?.close(); context = bus = hall = hiss = undefined; },
  };
}
