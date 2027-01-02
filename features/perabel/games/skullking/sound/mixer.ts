import { BUSES, type Bus } from "@/features/perabel/games/skullking/sound/scores";
import { strengths } from "@/features/perabel/games/skullking/sound/settings";

type Lane = { /** Steps back while something else has to be heard. */ duck: GainNode; /** What the player has chosen. */ level: GainNode; /** An administrator listens to some of them alone. */ solo: GainNode; depth: number; until: number };
type Desk = { audio: AudioContext; lanes: Record<Bus, Lane>; deep: BiquadFilterNode; shrill: BiquadFilterNode; end: GainNode };
/** A whole mix has to stay this far below the edge, so that no loudspeaker crackles. */
const CEILING = 0.84, KNEE = 0.6;
const loud = (db: number) => 10 ** (db / 20);
/** Gives back what the browser lifts by itself after each of the two compressors. */
const EVEN_PRESS = loud(-2.83), EVEN_LIMIT = loud(-2.61);
/** How much softer the deep and the shrill are in the calm sound, in dB. */
const CALM = { deep: -6, shrill: -5 };
/** Straight up to the knee, then it bends and never reaches the edge. */
const bend = () => Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, a = Math.abs(x); return a <= KNEE ? x : Math.sign(x) * (KNEE + (CEILING - KNEE) * Math.tanh((a - KNEE) / (CEILING - KNEE))); });

/** Builds the way from the buses to the loudspeaker. It also works for a context that only calculates. */
export function wire(audio: BaseAudioContext) {
  const end = new GainNode(audio), limit = new DynamicsCompressorNode(audio, { threshold: -6, knee: 4, ratio: 14, attack: 0.002, release: 0.12 }), last = new GainNode(audio, { gain: EVEN_LIMIT }), edge = new WaveShaperNode(audio, { curve: bend(), oversample: "2x" });
  limit.connect(last).connect(edge).connect(end).connect(audio.destination);
  // One soft hand on everything but the voice and the alerts. It hardly moves for a single sound.
  const deep = new BiquadFilterNode(audio, { type: "lowshelf", frequency: 130 }), shrill = new BiquadFilterNode(audio, { type: "highshelf", frequency: 4200 }), press = new DynamicsCompressorNode(audio, { threshold: -20, knee: 18, ratio: 2, attack: 0.012, release: 0.22 });
  deep.connect(shrill).connect(press).connect(new GainNode(audio, { gain: EVEN_PRESS })).connect(limit);
  const lanes = {} as Record<Bus, Lane>;
  for (const bus of BUSES) {
    const duck = new GainNode(audio), level = new GainNode(audio), solo = new GainNode(audio);
    duck.connect(level).connect(solo).connect(bus === "voice" || bus === "alert" ? limit : deep);
    lanes[bus] = { duck, level, solo, depth: 0, until: 0 };
  }
  return { lanes, deep, shrill, end };
}

/** The sound desk of Skull King: one context, a bus for each kind of sound, and one careful way out. Only open it from a gesture of the player. */
export function createMixer() {
  let desk: Desk | null = null, calm = false;
  const playing = new Set<(ms: number) => void>();
  /** Nothing jumps, so that a change is never heard as a click. */
  const turn = (param: AudioParam, to: number, slow = 0.03) => { const at = desk!.audio.currentTime; param.cancelScheduledValues(at); param.setTargetAtTime(to, at, slow); };
  function follow() {
    if (!desk) return;
    const { effects, voice, alert } = strengths();
    for (const bus of BUSES) turn(desk.lanes[bus].level.gain, bus === "voice" ? voice : bus === "alert" ? alert : effects);
    turn(desk.deep.gain, calm ? CALM.deep : 0); turn(desk.shrill.gain, calm ? CALM.shrill : 0);
  }
  const mixer = {
    unlock() {
      try {
        if (!desk) {
          const audio = new AudioContext({ latencyHint: "interactive" });
          desk = { audio, ...wire(audio) };
          const { effects, voice, alert } = strengths();
          for (const bus of BUSES) desk.lanes[bus].level.gain.value = bus === "voice" ? voice : bus === "alert" ? alert : effects;
          if (calm) { desk.deep.gain.value = CALM.deep; desk.shrill.gain.value = CALM.shrill; }
        }
        if (desk.audio.state !== "running" && !document.hidden) void desk.audio.resume().catch(() => {});
      } catch { /* Sound is optional on restricted devices. */ }
    },
    /** Somebody listens: the page is seen and a gesture has opened the sound. */
    ready: () => desk !== null && desk.audio.state === "running" && !document.hidden,
    follow,
    calm(on: boolean) { if (on !== calm) { calm = on; follow(); } },
    /** Plays something that was worked out before. Call the answer to let it fade away early. */
    emit(buffer: AudioBuffer, { bus, db = 0, pan = 0, from = 0, length, rise = 0, fall = 0, soft, ended }: { bus: Bus; db?: number; pan?: number; from?: number; length?: number; /** In seconds. */ rise?: number; fall?: number; /** Takes hissing out of a voice, in dB. */ soft?: number; ended?: () => void }) {
      if (!desk) return () => {};
      const { audio, lanes } = desk, at = audio.currentTime, source = new AudioBufferSourceNode(audio, { buffer }), gain = new GainNode(audio, { gain: rise ? 0 : loud(db) }), long = length ?? buffer.duration - from;
      if (rise) { gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(loud(db), at + rise); }
      if (fall) { gain.gain.setValueAtTime(loud(db), at + long - fall); gain.gain.linearRampToValueAtTime(0, at + long); }
      let last: AudioNode = source;
      if (soft) last = last.connect(new BiquadFilterNode(audio, { type: "highshelf", frequency: 5200, gain: soft }));
      last = last.connect(gain);
      if (pan) last = last.connect(new StereoPannerNode(audio, { pan }));
      last.connect(lanes[bus].duck);
      const stop = (ms: number) => {
        if (!playing.delete(stop) || audio.state === "closed") return;
        const now = audio.currentTime;
        gain.gain.cancelScheduledValues(now); gain.gain.setTargetAtTime(0, now, ms / 4000);
        source.stop(now + ms / 1000 + 0.02);
      };
      playing.add(stop);
      source.onended = () => { playing.delete(stop); last.disconnect(); ended?.(); };
      source.start(at, from, long);
      return stop;
    },
    /** These buses step back a few dB for some seconds. Two reasons at once do not add up. */
    duck(buses: readonly Bus[], depth: number, seconds: number) {
      if (!desk) return;
      const at = desk.audio.currentTime;
      for (const bus of buses) {
        const lane = desk.lanes[bus], still = lane.until > at;
        lane.depth = still ? Math.max(lane.depth, depth) : depth; lane.until = Math.max(still ? lane.until : 0, at + seconds);
        lane.duck.gain.cancelScheduledValues(at); lane.duck.gain.setTargetAtTime(loud(-lane.depth), at, 0.05); lane.duck.gain.setTargetAtTime(1, lane.until, 0.16);
      }
    },
    /** Everything that is heard fades away. */
    hush(ms = 120) { for (const stop of [...playing]) stop(ms); },
    /** A page that nobody sees needs no sound, and nothing is made up for when it is seen again. */
    rest() { mixer.hush(60); const { audio } = desk ?? {}; if (audio) setTimeout(() => { if (document.hidden && audio.state === "running") void audio.suspend().catch(() => {}); }, 120); },
    /** Only these are heard, or all of them again. */
    solo(only: Bus | null) { if (desk) for (const bus of BUSES) turn(desk.lanes[bus].solo.gain, !only || bus === only ? 1 : 0); },
    /** One loudspeaker, as in most telephones. */
    mono(on: boolean) { if (desk) { desk.end.channelCount = on ? 1 : 2; desk.end.channelCountMode = on ? "explicit" : "max"; } },
    /** Where an administrator can measure what leaves. */
    meter() { if (!desk) return null; const meter = new AnalyserNode(desk.audio, { fftSize: 2048 }); desk.end.connect(meter); return meter; },
    dispose() { mixer.hush(30); const { audio } = desk ?? {}; desk = null; if (audio) setTimeout(() => void audio.close().catch(() => {}), 80); },
  };
  return mixer;
}
export type Mixer = ReturnType<typeof createMixer>;
