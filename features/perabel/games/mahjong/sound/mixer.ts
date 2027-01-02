import { mahjongVolumes, USUAL, type MahjongVolumes } from "@/features/perabel/games/mahjong/sound/sound-settings";
import { record, takesOf } from "@/features/perabel/games/mahjong/sound/recipes";
import { RATE } from "@/features/perabel/games/mahjong/sound/tape";

/** Where a sound goes. Each has a level of its own, and one can step back for another. */
export const BUSES = { tile: "tiles", game: "shows", cinema: "shows", ui: "tiles", ambient: "room", music: "music" } as const satisfies Record<string, keyof MahjongVolumes>;
export type Bus = keyof typeof BUSES;
/** In dB. All recordings are equally loud, so this and the level of each cue are all that decides. */
const LEVELS: Record<Bus, number> = { tile: 1, game: 2, cinema: 4, ui: -1, ambient: -18, music: -4 };
type Room = "table" | "hall";
const ROOMS: Record<Room, { seconds: number; hz: number; level: number }> = { table: { seconds: 0.42, hz: 2600, level: 0.5 }, hall: { seconds: 2.7, hz: 2900, level: 0.8 } };
export type Play = { bus?: Bus; /** In dB. */ db?: number; /** In seconds from now. */ delay?: number; pan?: number; rate?: number; /** How much of a room answers, from 0 to 1. */ room?: number; hall?: number; /** Nothing above this pitch: a tile that was put down softly. */ soft?: number; /** Seconds after which it fades. */ long?: number; take?: number };
/** Sounds that were asked for before they had been made. They still begin when they come a little late. */
type Waiting = { key: string; bus: Bus; until: number; begin: () => void };
type Voice = { bus: Bus; end: number; stop: (fade?: number) => void };
const gainOf = (db: number) => 10 ** (db / 20), MOST = 72, LATE = 0.14, human = (size: number) => (Math.random() * 2 - 1) * size;
/** So many seconds of sound are kept. What has not been heard for the longest time is made anew when it is needed. */
const KEPT = 190;
/** A browser makes what it compresses louder by itself. This takes it back. */
const honest = (threshold: number, ratio: number) => gainOf(0.6 * threshold * (1 - 1 / ratio));

/** Everything that mahjong lets be heard runs over this desk. It is silent until the player has touched the page. */
export function createMixer(open: () => BaseAudioContext = () => new AudioContext({ latencyHint: "interactive" })) {
  let audio: BaseAudioContext | undefined, master: GainNode | undefined, buses: Record<Bus, { own: GainNode; step: GainNode }> | undefined, rooms: Record<Room, Partial<Record<Bus, GainNode>>> | undefined, voices: Voice[] = [], all = 1;
  const tapes = new Map<string, AudioBuffer>(), last = new Map<string, number>(), wanted = new Set<string>(); let waiting: Waiting[] = [], busy: ReturnType<typeof setTimeout> | undefined, closed = false, held = 0, maker: Worker | null | undefined;
  const volume = (bus: Bus) => { const name = BUSES[bus], share = mahjongVolumes()[name] / USUAL[name]; return gainOf(LEVELS[bus]) * share ** 1.5 * (bus === "music" || bus === "ambient" ? 1 : all); };
  function keep(key: string, left: Float32Array<ArrayBuffer>, right: Float32Array<ArrayBuffer>) {
    wanted.delete(key); if (!audio || tapes.has(key)) return;
    const tape = audio.createBuffer(2, left.length, RATE); tape.copyToChannel(left, 0); tape.copyToChannel(right, 1); tapes.set(key, tape); held += tape.duration;
    for (const [old, { duration }] of tapes) { if (held <= KEPT || old === key) break; tapes.delete(old); held -= duration; }
    const due = waiting.filter((one) => one.key === key); if (due.length) { waiting = waiting.filter((one) => one.key !== key); for (const { until, begin } of due) if (audio.currentTime <= until) begin(); }
  }
  function make(key: string) { const [name, take] = key.split("#"), { left, right } = record(name, Number(take)); keep(key, left, right); }
  /** Without a helper sounds are made between two pictures, a few milliseconds at a time. */
  function work() { busy = undefined; const until = performance.now() + 5; for (const key of wanted) { make(key); if (performance.now() > until) break; } if (wanted.size && !closed) busy = setTimeout(work, 24); }
  function ask(key: string) {
    if (tapes.has(key) || wanted.has(key)) return; wanted.add(key); if (!audio) return;
    if (maker === undefined) try {
      maker = new Worker(new URL("./maker.ts", import.meta.url), { type: "module" }); maker.onmessage = ({ data }) => keep(data.key, data.left, data.right);
      maker.onerror = () => { maker?.terminate(); maker = null; busy ??= setTimeout(work, 0); };
    } catch { maker = null; }
    if (maker) maker.postMessage(key); else busy ??= setTimeout(work, 24);
  }
  const mixer = {
    unlock() {
      try {
        if (!audio) {
          closed = false; const own = audio = open(), glue = new DynamicsCompressorNode(own, { threshold: -14, knee: 10, ratio: 2.5, attack: 0.006, release: 0.22 }), edge = new DynamicsCompressorNode(own, { threshold: -2.5, knee: 0, ratio: 20, attack: 0.001, release: 0.09 });
          // What lies below a loudspeaker's reach only takes away its breath.
          const floor = new BiquadFilterNode(own, { type: "highpass", frequency: 32, Q: 0.6 }), air = new BiquadFilterNode(own, { type: "highshelf", frequency: 6500, gain: -3 });
          master = new GainNode(own, { gain: 1 }); master.connect(floor).connect(air).connect(glue).connect(new GainNode(own, { gain: honest(-14, 2.5) })).connect(edge).connect(new GainNode(own, { gain: honest(-2.5, 20) })).connect(own.destination);
          buses = Object.fromEntries((Object.keys(BUSES) as Bus[]).map((bus) => { const level = new GainNode(own, { gain: volume(bus) }), step = new GainNode(own, { gain: 1 }); step.connect(level).connect(master!); return [bus, { own: level, step }]; })) as typeof buses;
          rooms = { table: {}, hall: {} };
          for (const room of ["table", "hall"] as const) {
            const { seconds, hz, level } = ROOMS[room], long = Math.round(own.sampleRate * seconds), answer = own.createBuffer(2, long, own.sampleRate);
            for (let side = 0; side < 2; side++) { const data = answer.getChannelData(side); let a = 0, b = 0; for (let i = 0; i < long; i++) { const x = i / long, open = 1 - Math.exp(-2 * Math.PI * hz * (1 - x * 0.75) / own.sampleRate); a += (Math.random() * 2 - 1 - a) * open; b += (a - b) * open; data[i] = b * 10 ** (-3 * x) * Math.min(1, i / (own.sampleRate * 0.012)) * (1 - x); } }
            // The music and the shows have a room each, so that either can fade with what stands in it.
            for (const bus of room === "table" ? ["tile"] as const : ["cinema", "music"] as const) { const send = new GainNode(own, { gain: level }); send.connect(new ConvolverNode(own, { buffer: answer })).connect(buses![bus].step); rooms[room][bus] = send; }
          }
          const before = [...wanted]; wanted.clear(); before.forEach(ask);
        }
        if (audio instanceof AudioContext && audio.state === "suspended") void audio.resume().catch(() => {});
      } catch { /* Sound is optional on restricted devices. */ }
    },
    get now() { return audio && buses ? audio.currentTime : null; },
    get voices() { const now = audio?.currentTime ?? 0; return voices.filter(({ end }) => end > now).length; },
    /** Makes all of it at once, for a measurement. */
    async ready(names: readonly string[]) { for (const name of names) for (let take = 0; take < takesOf(name); take++) { const key = `${name}#${take}`; if (!tapes.has(key)) make(key); } },
    /** Has these sounds made before they are needed. */
    warm(names: readonly string[]) {
      for (const name of names) for (let take = 0; take < takesOf(name); take++) ask(`${name}#${take}`);
    },
    play(name: string, { bus = "game", db = 0, delay = 0, pan = 0, rate = 1, room = 0, hall = 0, soft, long, take }: Play = {}) {
      if (!audio || !buses || audio.state === "closed" || document.hidden) return;
      // Never the same recording twice in a row
      const takes = takesOf(name), before = last.get(name) ?? -1, chosen = take ?? (takes > 1 ? (before + 1 + Math.floor(Math.random() * (takes - 1)) + takes) % takes : 0); last.set(name, chosen);
      const key = `${name}#${chosen}`, due = audio.currentTime + Math.max(0, delay), buffer = tapes.get(key);
      // The touch of a tile is short and has to answer at once. Everything else may be made beside the page.
      if (!buffer) { const begin = () => mixer.play(name, { bus, db, delay: due - audio!.currentTime, pan, rate, room, hall, soft, long, take: chosen }); if (bus === "tile" || bus === "ui") { make(key); begin(); } else { waiting.push({ key, bus, until: due + LATE, begin }); ask(key); } return; }
      tapes.delete(key); tapes.set(key, buffer); if (bus === "tile") { rate *= 1 + human(0.02); db += human(1); }
      const now = audio.currentTime; voices = voices.filter(({ end }) => end > now); if (voices.length >= MOST) { const first = voices.find((voice) => voice.bus !== "music" && voice.bus !== "ambient"); if (!first) return; first.stop(0.03); voices.splice(voices.indexOf(first), 1); }
      const at = Math.max(now, due), source = new AudioBufferSourceNode(audio, { buffer, playbackRate: rate }), gain = new GainNode(audio, { gain: gainOf(db) }); let end: AudioNode = source.connect(gain);
      if (soft) end = end.connect(new BiquadFilterNode(audio, { type: "lowpass", frequency: soft, Q: 0.4 }));
      if (pan) end = end.connect(new StereoPannerNode(audio, { pan: Math.max(-0.8, Math.min(0.8, pan)) }));
      end.connect(buses[bus].step); if (room && rooms!.table.tile) end.connect(new GainNode(audio, { gain: room })).connect(rooms!.table.tile); const wide = rooms!.hall[bus === "music" ? "music" : "cinema"]; if (hall && wide) end.connect(new GainNode(audio, { gain: hall * (bus === "music" || bus === "cinema" ? 1 : gainOf(LEVELS[bus])) })).connect(wide);
      source.start(at); if (long) { gain.gain.setTargetAtTime(0, at + long, 0.12); source.stop(at + long + 0.7); }
      const own = audio, voice: Voice = { bus, end: at + Math.min(buffer.duration / rate, long ? long + 0.7 : Infinity), stop(fade = 0.1) { if (own.state === "closed") return; gain.gain.cancelScheduledValues(0); gain.gain.setTargetAtTime(0, own.currentTime, fade / 3); try { source.stop(own.currentTime + fade * 1.6); } catch { /* It is over already. */ } } };
      voices.push(voice);
    },
    /** Lets one bus step back to so many dB and come back after so many seconds, both of them gently. */
    duck(bus: Bus, db: number, seconds: number, { down = 0.5, up = 1.4 } = {}) { if (!audio || !buses) return; const { gain } = buses[bus].step, now = audio.currentTime; gain.cancelScheduledValues(now); gain.setTargetAtTime(gainOf(db), now, down / 3); gain.setTargetAtTime(1, now + seconds, up / 3); },
    back(bus: Bus, up = 1.2) { if (!audio || !buses) return; const { gain } = buses[bus].step, now = audio.currentTime; gain.cancelScheduledValues(now); gain.setTargetAtTime(1, now, up / 3); },
    /** Ends everything on these buses. */
    hush(which: readonly Bus[], fade = 0.25) { for (const voice of voices) if (which.includes(voice.bus)) voice.stop(fade); voices = voices.filter(({ bus }) => !which.includes(bus)); waiting = waiting.filter(({ bus }) => !which.includes(bus)); },
    /** How loud the effects of all games are. */
    loud(share: number) { all = share; mixer.follow(); },
    follow() { if (!audio || !buses) return; for (const bus of Object.keys(BUSES) as Bus[]) buses[bus].own.gain.setTargetAtTime(volume(bus), audio.currentTime, 0.04); },
    sleep(on: boolean) { if (!(audio instanceof AudioContext) || audio.state === "closed") return; void (on ? audio.suspend() : audio.resume()).catch(() => {}); },
    /** Gives everything back. The next touch opens the desk again. */
    dispose() { closed = true; clearTimeout(busy); maker?.terminate(); maker = undefined; wanted.clear(); held = 0; waiting = []; tapes.clear(); voices = []; const own = audio; audio = buses = rooms = master = undefined; if (own instanceof AudioContext) void own.close().catch(() => {}); },
  };
  return mixer;
}
export type Mixer = ReturnType<typeof createMixer>;
