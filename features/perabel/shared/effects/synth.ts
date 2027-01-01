export type Tone = { type?: OscillatorType; delay?: number; /** From -1 at the left to 1 at the right. */ side?: number };
/** Something that is heard all the time: noise round one pitch, or a plain `hum`. `sway` is how often it swells in a second. */
export type Bed = { hz: number; narrow: number; strength: number; sway: number; hum?: boolean };
/** The compressor lifts everything a little. */
const BUS = .74;
/** Sounds that are made on the spot: tones that glide and noise through a filter, over one bus that keeps many of them together from being too loud. Only open it from a gesture of the player. */
export function createSynth() {
  let level = 1;
  let context: AudioContext | undefined, bus: GainNode | undefined, hall: GainNode | undefined, hiss: AudioBuffer | undefined;
  /** A second of noise, made once. */
  function noise(audio: AudioContext) {
    if (!hiss) {
      hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return hiss;
  }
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
          bus.gain.value = BUS * level;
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
    /** Makes everything louder or softer, also what is heard right now. */
    loud(next: number) { level = next; if (bus) bus.gain.value = BUS * level; },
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
      const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
      source.buffer = noise(context);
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
    /** A part of a recording. Call the answer to cut it short. */
    clip(buffer: AudioBuffer, from: number, length: number, strength: number, delay = 0) {
      if (!context || !bus) return () => {};
      const audio = context, at = audio.currentTime + delay, source = new AudioBufferSourceNode(audio, { buffer }), gain = new GainNode(audio, { gain: strength });
      source.connect(gain).connect(bus);
      source.start(at, from, length);
      return () => { if (audio.state !== "closed") { gain.gain.setTargetAtTime(0, audio.currentTime, .02); source.stop(audio.currentTime + .1); } };
    },
    /** Air or a hum that goes on, and swells and falls by itself. Call the answer to let it fade away. */
    linger({ hz, narrow, strength, sway, hum }: Bed) {
      if (!context || !bus) return () => {};
      const audio = context, at = audio.currentTime, gain = audio.createGain(), swell = audio.createGain(), tide = audio.createOscillator(), reach = audio.createGain();
      let source: OscillatorNode | AudioBufferSourceNode;
      if (hum) { source = new OscillatorNode(audio, { frequency: hz }); source.connect(swell); }
      else {
        // Longer than a second, so that the ear does not hear it come round.
        const long = 7 * audio.sampleRate, buffer = audio.createBuffer(1, long, audio.sampleRate), data = buffer.getChannelData(0);
        for (let i = 0; i < long; i++) data[i] = Math.random() * 2 - 1;
        source = new AudioBufferSourceNode(audio, { buffer, loop: true });
        source.connect(new BiquadFilterNode(audio, { type: "bandpass", frequency: hz, Q: narrow })).connect(swell);
      }
      swell.gain.value = .6; reach.gain.value = .4; tide.frequency.value = sway;
      tide.connect(reach).connect(swell.gain);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(strength, at + 1.6);
      swell.connect(gain).connect(bus);
      source.start(); tide.start();
      return () => {
        if (audio.state === "closed") return;
        const end = audio.currentTime;
        gain.gain.cancelScheduledValues(end);
        gain.gain.setTargetAtTime(0, end, .18);
        source.stop(end + 1); tide.stop(end + 1);
      };
    },
    dispose() { void context?.close(); context = bus = hall = hiss = undefined; },
  };
}
