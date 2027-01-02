/** Where a sound goes: blocks under the hand, rewards, menus, or the air of the place. Each has its own level, so that one can step back for another. */
export type Bus = "play" | "reward" | "menu" | "air";
/** What is most important is heard whatever happens: 1 for a great success or the end, 2 for a block that is dropped, 3 for rows that go, 4 for what the place does, 5 for its air. */
export type Rank = 1 | 2 | 3 | 4 | 5;
type Options = { bus?: Bus; rank?: Rank; delay?: number; side?: number; rate?: number; /** How much of the room is heard */ far?: number; /** Seconds after which it fades */ long?: number; /** Only so many of a kind at once */ kind?: string; most?: number };
type Voice = { end: number; rank: Rank; kind: string; stop: () => void };
const levels: Record<Bus, number> = { play: 1, reward: 1, menu: .9, air: 1 }, MOST = 28;

/** Plays tapes over a few buses. Only open it from a gesture of the player. */
export function createDesk() {
  let context: AudioContext | undefined, echo: ConvolverNode | undefined, hall: GainNode | undefined, buses: Record<Bus, GainNode> | undefined, shape = "", voices: Voice[] = [];
  /** The answer of a room: noise that dies away in so many seconds. `bright` is how much of what is high comes back, from 0 to 1. */
  function room(seconds: number, bright: number) {
    const key = `${seconds} ${bright}`;
    if (!context || !echo || shape === key) return;
    shape = key;
    const long = Math.floor(context.sampleRate * seconds), answer = context.createBuffer(2, long, context.sampleRate);
    for (let side = 0; side < 2; side++) {
      const data = answer.getChannelData(side); let low = 0;
      for (let i = 0; i < long; i++) { const share = i / long, open = bright * (1 - share * .7); low += (Math.random() * 2 - 1 - low) * open; data[i] = low / Math.sqrt(Math.max(.02, open / (2 - open))) * (1 - share) ** 3; }
    }
    echo.buffer = answer;
  }
  /** Makes room for one more: what is over goes first, then the least important, the oldest of them first. */
  function admit(kind: string, most: number, rank: Rank) {
    const now = context!.currentTime; voices = voices.filter(voice => voice.end > now);
    const same = voices.filter(voice => voice.kind === kind);
    if (same.length >= most) { same[0].stop(); voices.splice(voices.indexOf(same[0]), 1); }
    if (voices.length < MOST) return true;
    const least = voices.reduce((a, b) => (b.rank > a.rank ? b : a));
    if (least.rank < rank) return false;
    least.stop(); voices.splice(voices.indexOf(least), 1);
    return true;
  }
  return {
    unlock() {
      try {
        if (!context) {
          const audio = context = new AudioContext({ latencyHint: "interactive" });
          // Two edges: one that holds many sounds together, and one that nothing passes, so that it never crackles.
          const press = new DynamicsCompressorNode(audio, { threshold: -10, knee: 8, ratio: 4, attack: .003, release: .16 }), limit = new DynamicsCompressorNode(audio, { threshold: -3, knee: 0, ratio: 20, attack: .001, release: .08 });
          press.connect(limit).connect(audio.destination);
          buses = Object.fromEntries((Object.keys(levels) as Bus[]).map(name => { const bus = new GainNode(audio, { gain: levels[name] }); bus.connect(press); return [name, bus]; })) as Record<Bus, GainNode>;
          echo = audio.createConvolver(); hall = new GainNode(audio, { gain: .32 });
          hall.connect(echo).connect(press); room(.9, .6);
        }
        if (context.state === "suspended") void context.resume().catch(() => {});
      } catch { /* Sound is optional on restricted devices. */ }
    },
    get now() { return context && buses ? context.currentTime : null; },
    room,
    keep(left: Float32Array<ArrayBuffer>, right: Float32Array<ArrayBuffer>, rate: number) {
      if (!context) return null;
      const made = context.createBuffer(2, left.length, rate);
      made.copyToChannel(left, 0); made.copyToChannel(right, 1);
      return made;
    },
    play(buffer: AudioBuffer | null, strength: number, { bus = "play", rank = 3, delay = 0, side = 0, rate = 1, far = 0, long, kind = "", most = MOST }: Options = {}) {
      if (!context || !buses || !buffer || strength <= 0 || !admit(kind, most, rank)) return;
      const audio = context, at = audio.currentTime + delay, source = new AudioBufferSourceNode(audio, { buffer, playbackRate: rate }), gain = new GainNode(audio, { gain: strength });
      const last = side && "StereoPannerNode" in window ? source.connect(gain).connect(new StereoPannerNode(audio, { pan: Math.max(-1, Math.min(1, side)) })) : source.connect(gain);
      last.connect(buses[bus]);
      if (far) last.connect(new GainNode(audio, { gain: far })).connect(hall!);
      source.start(at);
      if (long) { gain.gain.setTargetAtTime(0, at + long, .05); source.stop(at + long + .4); }
      voices.push({ kind, rank, end: at + Math.min(buffer.duration / rate, long ? long + .2 : 1e3), stop() { if (audio.state !== "closed") { gain.gain.cancelScheduledValues(0); gain.gain.setTargetAtTime(0, audio.currentTime, .025); source.stop(audio.currentTime + .2); } } });
    },
    /** Something that goes on until the answer is called. */
    loop(buffer: AudioBuffer | null, strength: number, bus: Bus, { rise = .03, fall = .05, side = 0 } = {}) {
      if (!context || !buses || !buffer) return null;
      const audio = context, source = new AudioBufferSourceNode(audio, { buffer, loop: true }), gain = new GainNode(audio, { gain: 0 });
      source.connect(gain).connect(new StereoPannerNode(audio, { pan: side })).connect(buses[bus]);
      gain.gain.setTargetAtTime(strength, audio.currentTime, rise);
      source.start(0, Math.random() * buffer.duration);
      return () => { if (audio.state === "closed") return; gain.gain.cancelScheduledValues(0); gain.gain.setTargetAtTime(0, audio.currentTime, fall); source.stop(audio.currentTime + fall * 6); };
    },
    /** A bus steps back for some seconds, so that something more important has room. */
    duck(bus: Bus, decibels: number, seconds: number) {
      if (!context || !buses) return;
      const now = context.currentTime, { gain } = buses[bus];
      gain.cancelScheduledValues(now); gain.setTargetAtTime(levels[bus] * 10 ** (-decibels / 20), now, .03); gain.setTargetAtTime(levels[bus], now + seconds, .4);
    },
    dispose() { void context?.close().catch(() => {}); context = echo = hall = buses = undefined; shape = ""; voices = []; },
  };
}
