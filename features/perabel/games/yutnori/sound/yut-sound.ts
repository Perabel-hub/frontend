import type { YutState } from "@/features/perabel/games/yutnori/yut-state";
import { yutSettings } from "@/features/perabel/games/yutnori/yut-settings";
import { SOUNDS, type SoundName } from "@/features/perabel/games/yutnori/sound/sound-map";
import { loudness } from "@/features/perabel/shared/use-effects-volume";

export type { SoundName };
type Lane = "effects" | "music" | "air";
/** The music is one piece in three layers of the same length: a quiet melody, the full play, and the drum of the last stretch. */
const LAYERS = ["calm", "play", "late"] as const;
type Loop = (typeof LAYERS)[number] | "air";
const SHEET = "/audio/yutnori/sounds.mp3";
/** Long pieces that go round. Their files hold a quarter of a second more at both ends. */
const LOOPS: Record<Loop, { url: string; seconds: number }> = { calm: { url: "/audio/yutnori/music-calm.mp3", seconds: 64 }, play: { url: "/audio/yutnori/music-play.mp3", seconds: 64 }, late: { url: "/audio/yutnori/music-late.mp3", seconds: 64 }, air: { url: "/audio/yutnori/air.mp3", seconds: 48 } }, EDGE = 0.25;
/** At the usual setting the music stays far behind the sticks and pieces, and the air is hardly noticed. */
const loudOf = (share: number) => (share / 35) ** 1.3 * 0.6;
/** More voices than this are never heard at once; the oldest makes room. */
const VOICES = 14;
/** What is heard so quietly or so often that it must not pile up: at least this many milliseconds lie between two of them. */
const APART: Partial<Record<SoundName, number>> = { pick: 50, drop: 60, turn: 900, clack: 26, floor: 34, bounce: 30, settle: 40, press: 60 };
/** What is over at once when a show is taken back. */
const SHOWS: readonly SoundName[] = ["yut", "mo", "won", "lost", "begin", "streak", "fly", "again", "seal", "branch", "manygrand", "many"];
/** During these the music steps back, for so many seconds. */
const DUCKS: Partial<Record<SoundName, [share: number, seconds: number]>> = { yut: [0.3, 1.3], mo: [0.12, 2.3], won: [0.08, 5], lost: [0.12, 4], begin: [0.5, 1.2], manygrand: [0.4, 0.9] };
/** The quiet ones may not be drowned by chance, and no sound is ever played twice in a row with the same pitch. */
const PITCH = 0.025, GAIN_DB = 1.2;
const fetched = new Map<string, Promise<ArrayBuffer>>();
/** Every file is fetched once for the page. */
function bytes(url: string) {
  let got = fetched.get(url);
  if (!got) { got = fetch(url).then((answer) => { if (!answer.ok) throw new Error(String(answer.status)); return answer.arrayBuffer(); }); got.catch(() => fetched.delete(url)); fetched.set(url, got); }
  return got.then((data) => data.slice(0));
}
export const fetchYutSounds = () => bytes(SHEET).then(() => {}, () => {});

/** The sounds of one match: one sheet with several variants of each, an own way for music and air, and a soft edge at the end. */
export function createYutSound() {
  type Desk = { audio: AudioContext; lanes: Record<Lane, GainNode>; dips: Record<"music" | "air", GainNode>; end: GainNode };
  let desk: Desk | null = null, sheet: AudioBuffer | null = null, shift = 0, gone = false, loading = false, closed = false, seed = 1, before: YutState | null = null;
  const layers: Record<(typeof LAYERS)[number], number> = { calm: 1, play: 0, late: 0 };
  const voices: { name: SoundName; source: AudioBufferSourceNode; gain: GainNode; at: number }[] = [], lastOf = new Map<SoundName, { variant: number; at: number }>(), loops: Partial<Record<Loop, { source: AudioBufferSourceNode; fade: GainNode }>> = {};
  /** When the first layer began; the others join it at the same place of the piece. */
  let began = 0;
  const random = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
  const to = (param: AudioParam, value: number, slow = 0.06) => { const now = desk!.audio.currentTime; param.cancelScheduledValues(now); param.setTargetAtTime(value, now, slow); };

  async function load({ audio }: Desk) {
    if (loading || sheet) return;
    loading = true;
    try {
      const made = await audio.decodeAudioData(await bytes(SHEET)), head = made.getChannelData(0);
      // A short mark at 0.04 s tells how much silence this decoder puts in front.
      let mark = 0; for (let i = 0; i < made.sampleRate * 0.095; i++) if (head[i] > head[mark]) mark = i;
      shift = mark / made.sampleRate - 0.04 - 11 / 44100; sheet = made;
    } catch { /* The game is played without sound. */ } finally { loading = false; }
  }
  const starting = new Set<string>();
  /** Starts what goes round, but only for somebody who wants to hear it. */
  async function loop(name: Loop) {
    const own = desk; if (!own || loops[name] || starting.has(name) || !yutSettings()[name === "air" ? "air" : "music"]) return;
    starting.add(name);
    try {
      const { url, seconds } = LOOPS[name], buffer = await own.audio.decodeAudioData(await bytes(url));
      if (gone || desk !== own || loops[name]) return;
      // The decoder may have added some silence in front; the loop lies well inside what was written.
      const extra = Math.max(0, buffer.duration - seconds - EDGE * 2), source = new AudioBufferSourceNode(own.audio, { buffer, loop: true, loopStart: EDGE + Math.min(extra, 0.06), loopEnd: EDGE + Math.min(extra, 0.06) + seconds }), fade = new GainNode(own.audio, { gain: 0 });
      source.connect(fade).connect(own.dips[name === "air" ? "air" : "music"]); fade.gain.setTargetAtTime(name === "air" ? 1 : layers[name], own.audio.currentTime, 1.6);
      const at = own.audio.currentTime + 0.06; if (name !== "air" && !began) began = at; source.start(at, source.loopStart + (name === "air" ? 0 : (at - began) % seconds)); loops[name] = { source, fade };
    } catch { /* It stays quiet. */ } finally { starting.delete(name); }
  }
  function follow() {
    if (!desk) return;
    const { music, air } = yutSettings();
    to(desk.lanes.effects.gain, loudness()); to(desk.lanes.music.gain, loudOf(music)); to(desk.lanes.air.gain, loudOf(air));
    void loop("calm"); void loop("play"); void loop("late"); void loop("air");
  }
  /** Takes the music or the air back for a while. */
  function dip(name: "music" | "air", share: number, seconds: number) { if (!desk) return; const { gain } = desk.dips[name], now = desk.audio.currentTime; gain.cancelScheduledValues(now); gain.setTargetAtTime(share, now, 0.12); if (seconds > 0) gain.setTargetAtTime(closed ? 0.3 : 1, now + seconds, 0.7); }
  function end(voice: (typeof voices)[number], ms: number) { if (!desk) return; const now = desk.audio.currentTime; voice.gain.gain.cancelScheduledValues(now); voice.gain.gain.setTargetAtTime(0, now, ms / 4000); voice.source.stop(now + ms / 1000); voices.splice(voices.indexOf(voice), 1); }

  const sound = {
    unlock() {
      if (gone) return;
      try {
        if (!desk) {
          const audio = new AudioContext({ latencyHint: "interactive" }), end_ = new GainNode(audio), lanes = { effects: new GainNode(audio, { gain: loudness() }), music: new GainNode(audio, { gain: 0 }), air: new GainNode(audio, { gain: 0 }) }, dips = { music: new GainNode(audio), air: new GainNode(audio) };
          // Everything meets in one soft limiter, so that four sticks at once never crackle.
          const limit = new DynamicsCompressorNode(audio, { threshold: -7, knee: 6, ratio: 12, attack: 0.002, release: 0.14 }), even = new GainNode(audio, { gain: 0.74 });
          lanes.effects.connect(limit); dips.music.connect(lanes.music).connect(limit); dips.air.connect(lanes.air).connect(limit); limit.connect(even).connect(end_).connect(audio.destination);
          desk = { audio, lanes, dips, end: end_ };
          void load(desk); follow();
        }
        if (desk.audio.state !== "running" && !document.hidden) void desk.audio.resume().catch(() => {});
      } catch { /* Sound is optional on restricted devices. */ }
    },
    follow,
    /** `delay` in milliseconds, `side` from -1 at the left to 1 at the right, `loud` as a share of how it was made. */
    play(name: SoundName, { delay = 0, side = 0, loud = 1 }: { delay?: number; side?: number; loud?: number } = {}) {
      if (!desk || !sheet || desk.audio.state !== "running" || document.hidden) return;
      const { audio, lanes } = desk, now = audio.currentTime, list = SOUNDS[name], last = lastOf.get(name);
      if (last && (now - last.at) * 1000 < (APART[name] ?? 14)) return;
      let variant = Math.floor(random() * list.length); if (variant === last?.variant) variant = (variant + 1) % list.length;
      lastOf.set(name, { variant, at: now });
      const [from, long] = list[variant], tuned = long > 1.1 ? 0 : PITCH, rate = 1 + (random() * 2 - 1) * tuned, source = new AudioBufferSourceNode(audio, { buffer: sheet, playbackRate: rate }), gain = new GainNode(audio, { gain: loud * 10 ** ((random() * 2 - 1) * GAIN_DB / 20) });
      source.connect(gain).connect(new StereoPannerNode(audio, { pan: Math.max(-0.5, Math.min(0.5, side * 0.42)) })).connect(lanes.effects);
      while (voices.length >= VOICES) end(voices[0], 30);
      const voice = { name, source, gain, at: now }; voices.push(voice);
      source.onended = () => { const i = voices.indexOf(voice); if (i >= 0) voices.splice(i, 1); gain.disconnect(); };
      source.start(now + delay / 1000, from + shift, long);
      const duck = DUCKS[name]; if (duck) { dip("music", duck[0], duck[1]); }
    },
    /** What belongs to a show stops, or the air falls silent for some seconds; a number below 0 gives it back. */
    hush(what: "shows" | "ambience", seconds = 0) {
      if (!desk) return;
      if (what === "shows") { for (const voice of [...voices]) if (SHOWS.includes(voice.name)) end(voice, 70); dip("music", closed ? 0.3 : 1, 0); }
      else dip("air", seconds < 0 ? 1 : 0.15, Math.max(0, seconds));
    },
    /** What is heard from the match itself: whose turn it is, and how far the match has come. */
    scene(next: YutState) {
      const last = before; before = next; closed = next.phase === "finished";
      if (!last || last.run !== next.run) { if (desk) dip("music", closed ? 0.3 : 1, 0); }
      else if (next.phase === "playing" && next.canThrow && !last.canThrow && last.turn !== next.turn) sound.play("turn", { delay: 260 });
      // The drum joins once somebody has only one piece left to bring home.
      const near = next.pieces.some((side) => side.filter((at) => at !== 99).length <= 1), want = { calm: 1, play: !closed && next.thrown > 0 ? 1 : 0, late: !closed && near ? 1 : 0 };
      for (const name of LAYERS) if (want[name] !== layers[name]) { layers[name] = want[name]; const fade = loops[name]?.fade; if (fade) to(fade.gain, want[name], 1.3); }
    },
    /** A short buzz of the phone, for whoever wants it. */
    buzz(pattern: number | number[]) { if (yutSettings().buzz && !document.hidden) try { navigator.vibrate?.(pattern); } catch { /* Not every device can. */ } },
    /** A page that nobody sees needs no sound. */
    rest() { if (!desk) return; if (document.hidden) void desk.audio.suspend().catch(() => {}); else void desk.audio.resume().catch(() => {}); },
    /** Where an administrator can measure what leaves. */
    meter() { if (!desk) return null; const meter = new AnalyserNode(desk.audio, { fftSize: 2048 }); desk.end.connect(meter); return meter; },
    get voices() { return voices.length; },
    dispose() { gone = true; const own = desk; desk = null; voices.length = 0; if (own) { own.end.gain.setTargetAtTime(0, own.audio.currentTime, 0.03); setTimeout(() => void own.audio.close().catch(() => {}), 160); } sheet = null; },
  };
  return sound;
}
export type YutSound = ReturnType<typeof createYutSound>;
