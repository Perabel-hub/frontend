import { quoridorSettings } from "@/features/perabel/games/quoridor/quoridor-settings";
import type { QuoridorState } from "@/features/perabel/games/quoridor/quoridor-state";
import { SOUNDS, type SoundName } from "@/features/perabel/games/quoridor/sound/sound-map";
import { loudness, USUAL_VOLUME } from "@/features/perabel/shared/use-effects-volume";

export type { SoundName };
/** Each has a volume of its own: the moves, what one's own hand does, the end of a match, and the quiet of the room. */
type Lane = "moves" | "hands" | "victory" | "air";
const LANES: Partial<Record<SoundName, Lane>> = { pull: "hands", choose: "hands", turn: "hands", refuse: "hands", pick: "hands", mine: "hands", win: "victory", won: "victory", lose: "victory" };
const SHEET = "/audio/quoridor/sounds.mp3", AIR = { url: "/audio/quoridor/air.mp3", seconds: 40, edge: 0.25 };
/** At the usual setting the room is about a tenth as loud as a pawn that is put down. */
const airOf = (share: number) => (share / 35) ** 1.3 * 0.13;
/** More voices than this are never heard at once; the oldest makes room. */
const VOICES = 10;
/** At least this many milliseconds lie between two of the same. */
const APART: Partial<Record<SoundName, number>> = { choose: 45, refuse: 90, mine: 900, rack: 60, turn: 60 };
/** No sound is ever played twice in a row, nor with the same pitch. */
const PITCH = 0.025, GAIN_DB = 1;
const fetched = new Map<string, Promise<ArrayBuffer>>();
/** Every file is fetched once for the page. */
function bytes(url: string) {
  let got = fetched.get(url);
  if (!got) { got = fetch(url).then((answer) => { if (!answer.ok) throw new Error(String(answer.status)); return answer.arrayBuffer(); }); got.catch(() => fetched.delete(url)); fetched.set(url, got); }
  return got.then((data) => data.slice(0));
}
export const fetchQuoridorSounds = () => bytes(SHEET).then(() => {}, () => {});

/** The sounds of one match: one sheet with several variants of each, an own way for every kind, and a soft edge at the end. */
export function createQuoridorSound() {
  type Desk = { audio: AudioContext; lanes: Record<Lane, GainNode>; end: GainNode };
  let desk: Desk | null = null, sheet: AudioBuffer | null = null, shift = 0, gone = false, loading = false, muted = false, closed = false, seed = 1, air: "none" | "coming" | "there" = "none";
  const voices: { source: AudioBufferSourceNode; gain: GainNode }[] = [], lastOf = new Map<SoundName, { variant: number; at: number }>();
  const random = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
  const to = (param: AudioParam, value: number, slow = 0.06) => { const now = desk!.audio.currentTime; param.cancelScheduledValues(now); param.setTargetAtTime(value, now, slow); };

  async function load({ audio }: Desk) {
    if (loading || sheet) return;
    loading = true;
    try {
      const made = await audio.decodeAudioData(await bytes(SHEET)), head = made.getChannelData(0);
      // A short mark at 0.04 s tells how much silence this decoder puts in front.
      let mark = 0; for (let i = 0; i < made.sampleRate * 0.095; i++) if (head[i] > head[mark]) mark = i;
      shift = mark / made.sampleRate - 0.04 - 11 / 44100; if (!gone) sheet = made;
    } catch { /* The game is played without sound. */ } finally { loading = false; }
  }
  /** The room is only fetched for somebody who wants to hear it. */
  async function breathe() {
    const own = desk; if (!own || air !== "none" || !quoridorSettings().air) return;
    air = "coming";
    try {
      const buffer = await own.audio.decodeAudioData(await bytes(AIR.url)); if (gone || desk !== own) return;
      // The decoder may have added some silence in front; the loop lies well inside what was written.
      const from = AIR.edge + Math.min(Math.max(0, buffer.duration - AIR.seconds - AIR.edge * 2), 0.06), source = new AudioBufferSourceNode(own.audio, { buffer, loop: true, loopStart: from, loopEnd: from + AIR.seconds }), fade = new GainNode(own.audio, { gain: 0 });
      source.connect(fade).connect(own.lanes.air); fade.gain.setTargetAtTime(1, own.audio.currentTime, 1.6); source.start(0, from); air = "there";
    } catch { air = "none"; }
  }
  function follow() {
    if (!desk) return;
    const { hands, victory, air: room } = quoridorSettings(), { lanes } = desk, on = muted ? 0 : 1;
    to(lanes.moves.gain, loudness() * on); to(lanes.hands.gain, hands / USUAL_VOLUME * on); to(lanes.victory.gain, victory / USUAL_VOLUME * on); to(lanes.air.gain, airOf(room) * on * (closed ? 0.4 : 1), closed ? 0.8 : 0.1);
    void breathe();
  }
  function end(voice: (typeof voices)[number], ms: number) { if (!desk) return; const now = desk.audio.currentTime; voice.gain.gain.cancelScheduledValues(now); voice.gain.gain.setTargetAtTime(0, now, ms / 4000); voice.source.stop(now + ms / 1000); voices.splice(voices.indexOf(voice), 1); }

  return {
    unlock() {
      if (gone) return;
      try {
        if (!desk) {
          const audio = new AudioContext({ latencyHint: "interactive" }), lane = () => new GainNode(audio, { gain: 0 }), lanes = { moves: lane(), hands: lane(), victory: lane(), air: lane() }, out = new GainNode(audio);
          // Everything meets in one soft limiter, so that several pieces of wood at once never crackle.
          const limit = new DynamicsCompressorNode(audio, { threshold: -8, knee: 8, ratio: 8, attack: 0.003, release: 0.12 }), even = new GainNode(audio, { gain: 0.8 });
          for (const each of Object.values(lanes)) each.connect(limit);
          limit.connect(even).connect(out).connect(audio.destination);
          desk = { audio, lanes, end: out };
          void load(desk); follow();
        }
        if (desk.audio.state !== "running" && !document.hidden) void desk.audio.resume().catch(() => {});
      } catch { /* Sound is optional on restricted devices. */ }
    },
    follow,
    /** `delay` in milliseconds, `side` from -1 at the left to 1 at the right, `loud` as a share of how it was made. */
    play(name: SoundName, { delay = 0, side = 0, loud = 1 }: { delay?: number; side?: number; loud?: number } = {}) {
      if (!desk || !sheet || muted || desk.audio.state !== "running" || document.hidden) return;
      const { audio, lanes } = desk, now = audio.currentTime, list = SOUNDS[name], last = lastOf.get(name);
      if (last && (now - last.at) * 1000 < (APART[name] ?? 20)) return;
      let variant = Math.floor(random() * list.length); if (variant === last?.variant) variant = (variant + 1 + Math.floor(random() * (list.length - 1))) % list.length;
      if (variant === last?.variant && list.length > 1) variant = (variant + 1) % list.length;
      lastOf.set(name, { variant, at: now });
      // What is tuned stays in tune.
      const [from, long] = list[variant], rate = long > 1.1 ? 1 : 1 + (random() * 2 - 1) * PITCH, source = new AudioBufferSourceNode(audio, { buffer: sheet, playbackRate: rate }), gain = new GainNode(audio, { gain: loud * 10 ** ((random() * 2 - 1) * GAIN_DB / 20) }), pan = new StereoPannerNode(audio, { pan: Math.max(-0.35, Math.min(0.35, side * 0.35)) });
      source.connect(gain).connect(pan).connect(lanes[LANES[name] ?? "moves"]);
      while (voices.length >= VOICES) end(voices[0], 30);
      const voice = { source, gain }; voices.push(voice);
      source.onended = () => { const i = voices.indexOf(voice); if (i >= 0) voices.splice(i, 1); gain.disconnect(); pan.disconnect(); };
      source.start(now + delay / 1000, Math.max(0, from + shift), long);
    },
    /** Whatever still sounds makes way, because its show was taken back or another match has begun. */
    hush() { for (const voice of [...voices]) end(voice, 60); },
    /** After the end of a match the room steps back. */
    scene({ ending }: Pick<QuoridorState, "ending">) { if (closed === !!ending) return; closed = !!ending; follow(); },
    /** For a show that is looked at without its sounds. */
    mute(on: boolean) { if (muted === on) return; muted = on; follow(); },
    /** A page that nobody sees needs no sound. What had been asked for meanwhile is not made up for. */
    rest() { if (!desk) return; if (document.hidden) { for (const voice of [...voices]) end(voice, 20); void desk.audio.suspend().catch(() => {}); } else void desk.audio.resume().catch(() => {}); },
    /** Where an administrator can measure what leaves. */
    meter() { if (!desk) return null; const meter = new AnalyserNode(desk.audio, { fftSize: 2048 }); desk.end.connect(meter); return meter; },
    get voices() { return voices.length; },
    dispose() { gone = true; const own = desk; desk = null; voices.length = 0; if (own) { own.end.gain.setTargetAtTime(0, own.audio.currentTime, 0.03); setTimeout(() => void own.audio.close().catch(() => {}), 160); } sheet = null; },
  };
}
export type QuoridorSound = ReturnType<typeof createQuoridorSound>;
