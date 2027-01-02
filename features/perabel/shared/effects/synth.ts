export type Tone = { type?: OscillatorType; delay?: number; /** From -1 at the left to 1 at the right. */ side?: number };
/** Something that is heard all the time: noise round one pitch, or a plain `hum`. `sway` is how often it swells in a second. */
export type Bed = { hz: number; narrow: number; strength: number; sway: number; hum?: boolean };
/** The compressor lifts everything a little. */
const BUS = .74;
/** Sounds that are made on the spot: tones that glide and noise through a filter, over one bus that keeps many of them together from being too loud. Only open it from a gesture of the player. */
export function createSynth() {
  let level = 1;
  let context: AudioContext | undefined, bus: GainNode | undefined, hall: GainNode | undefined, stage: GainNode | undefined, under: GainNode | undefined, echo: ConvolverNode | undefined, shape = "", hiss: AudioBuffer | undefined;
  /** A second of noise, made once. */
  function noise(audio: AudioContext) {
    if (!hiss) {
      hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return hiss;
  }
  /** The answer of a room: noise that dies away in so many seconds. `bright` is how much of what is high comes back, from 0 to 1. */
  function fill(audio: AudioContext, seconds: number, bright: number) {
    const key = `${seconds} ${bright}`;
    if (!echo || shape === key) return;
    shape = key;
    const long = Math.floor(audio.sampleRate * seconds), room = audio.createBuffer(2, long, audio.sampleRate);
    for (let side = 0; side < 2; side++) {
      const data = room.getChannelData(side); let low = 0;
      for (let i = 0; i < long; i++) { const share = i / long, open = bright * (1 - share * .7); low += (Math.random() * 2 - 1 - low) * open; data[i] = low / Math.sqrt(Math.max(.02, open / (2 - open))) * (1 - share) ** 3; }
    }
    echo.buffer = room;
  }
  function out(audio: AudioContext, gain: AudioNode, side: number, far: number) {
    const last = side && "StereoPannerNode" in window ? gain.connect(new StereoPannerNode(audio, { pan: Math.max(-1, Math.min(1, side)) })) : gain;
    last.connect(stage!);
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
          // What is left above the edge is held back at once, so that many sounds together never crackle.
          const limit = context.createDynamicsCompressor();
          limit.threshold.value = -3; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = .001; limit.release.value = .08;
          bus.connect(press).connect(limit).connect(context.destination);
          stage = context.createGain();
          stage.connect(bus);
          under = context.createGain();
          under.connect(bus);
          echo = context.createConvolver();
          fill(context, .9, 1);
          hall = context.createGain();
          hall.gain.value = .35;
          hall.connect(echo).connect(stage);
        }
        if (context.state === "suspended") void context.resume().catch(() => {});
      } catch { /* Sound is optional on restricted devices. */ }
    },
    /** Makes everything louder or softer, also what is heard right now. */
    loud(next: number) { level = next; if (bus) bus.gain.value = BUS * level; },
    get now() { return context && bus ? context.currentTime : null; },
    get rate() { return context?.sampleRate ?? 48000; },
    /** Sets how long and how bright the room answers. */
    room(seconds: number, bright: number) { if (context) fill(context, seconds, bright); },
    /** A sound of two channels that was worked out elsewhere. */
    keep(left: Float32Array<ArrayBuffer>, right: Float32Array<ArrayBuffer>, rate: number) {
      if (!context) return null;
      const made = context.createBuffer(2, left.length, rate);
      made.copyToChannel(left, 0); made.copyToChannel(right, 1);
      return made;
    },
    /** Plays such a sound, a little higher or lower if `rate` is not 1. Call the answer to let it fade out early. */
    show(buffer: AudioBuffer, strength: number, { delay = 0, side = 0, rate = 1, far = 0 }: { delay?: number; side?: number; rate?: number; far?: number } = {}) {
      if (!context || !bus) return () => {};
      const audio = context, source = new AudioBufferSourceNode(audio, { buffer, playbackRate: rate }), gain = new GainNode(audio, { gain: strength });
      out(audio, source.connect(gain), side, far);
      source.start(audio.currentTime + delay);
      return () => { if (audio.state !== "closed") { gain.gain.setTargetAtTime(0, audio.currentTime, .06); source.stop(audio.currentTime + .4); } };
    },
    /** What goes on quietly all the time steps back for some seconds, so that something great has room. */
    duck(depth: number, seconds: number) {
      if (!context || !under) return;
      const at = context.currentTime;
      under.gain.cancelScheduledValues(at); under.gain.setTargetAtTime(1 - depth, at, .03); under.gain.setTargetAtTime(1, at + seconds, .5);
    },
    /** Every sound that was made here steps back while a recording speaks. */
    aside(depth: number, seconds: number) {
      if (!context || !stage) return;
      const at = context.currentTime;
      stage.gain.cancelScheduledValues(at); stage.gain.setTargetAtTime(1 - depth, at, .04); stage.gain.setTargetAtTime(1, at + seconds, .14);
    },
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
      swell.connect(gain).connect(under ?? bus);
      source.start(); tide.start();
      return () => {
        if (audio.state === "closed") return;
        const end = audio.currentTime;
        gain.gain.cancelScheduledValues(end);
        gain.gain.setTargetAtTime(0, end, .18);
        source.stop(end + 1); tide.stop(end + 1);
      };
    },
    /** Where something that goes on all the time is connected to, if a game makes it by itself. It is as loud as the player wants and steps back with `duck`. */
    beneath() { return context && under ? { audio: context, to: under as AudioNode } : null; },
    dispose() { void context?.close(); context = bus = hall = stage = hiss = under = echo = undefined; shape = ""; },
  };
}
