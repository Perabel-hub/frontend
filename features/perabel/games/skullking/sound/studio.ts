import type { FoleyBox } from "@/features/perabel/games/skullking/sound/foley";
import { FOLEY, type Piece } from "@/features/perabel/games/skullking/sound/foley-map";

export type Room = "cabin" | "clear" | "deep";
type Common = {
  /** When it begins, in milliseconds. */ at: number; ms: number; /** How loud, in dB. */ db: number; /** How long it takes until it is whole, and until it has gone. */ attack: number; release: number;
  lp?: number; hp?: number; pan: number; /** How much of the room answers, in dB. */ wet?: number;
};
export type Layer = Common & ({ kind: "piece"; name: Piece; rate: number; from: number } | { kind: "air"; path: readonly [number, number, number]; narrow: number } | { kind: "ring"; hz: number; end: number; parts: readonly [times: number, much: number, long: number][]; sway: number });
type More = Partial<Omit<Common, "db" | "ms">> & { /** Only an ornament. The calm sound leaves it out. */ spare?: boolean; /** A blow, which the calm sound softens. */ hit?: boolean };

/** How long each room goes on, how dark it is, and how much of it there is at most in the calm sound. */
const ROOMS: Record<Room, { seconds: number; hz: number }> = { cabin: { seconds: 0.22, hz: 3200 }, clear: { seconds: 0.85, hz: 3800 }, deep: { seconds: 1.05, hz: 1100 } };
const WARM = [[1, 1, 1], [2, 0.22, 0.6], [3.01, 0.07, 0.35]] as const, BRASS = [[1, 1, 1], [2.02, 0.34, 0.55], [2.98, 0.16, 0.38], [4.1, 0.05, 0.22]] as const, VOICE = [[1, 1, 1], [2, 0.75, 1], [3, 0.42, 1], [4, 0.16, 1]] as const;

/**
 * What a recipe is written with. It only lists layers, so that how long a sound is and what it is made of is known before anything is heard.
 * `take` tells apart the variants of one sound: each one is made of other recordings, a little higher or lower and louder or softer.
 */
export function createDesk(take: number, { calm = false, step = 0 } = {}) {
  const layers: Layer[] = [], some = (low: number, high: number) => low + Math.random() * (high - low);
  function add(layer: Record<string, unknown> & { ms: number; db: number }, { spare, hit, at = 0, attack = 3, release, pan = 0, lp, hp, wet }: More) {
    if (calm && spare) return;
    layers.push({ ...layer, pan, hp, attack: calm && hit ? attack + 5 : attack, release: release ?? Math.min(layer.ms * 0.5, 140), lp: lp && lp * some(0.95, 1.05), at: Math.max(0, spare ? at + some(-10, 10) : at),
      db: layer.db + some(-0.8, 0.8) - (calm && hit ? 4 : 0), wet: wet === undefined ? undefined : wet - (calm ? 9 : 0) } as Layer);
  }
  return {
    layers, take, step, some,
    /** One of these recordings, another one in each take. */
    of: <Name,>(names: readonly Name[], further = 0) => names[(take + further) % names.length],
    lay(name: Piece, db: number, { rate = 1, from = 0, ms, ...more }: More & { rate?: number; from?: number; ms?: number } = {}) {
      const pace = rate * some(0.97, 1.03), whole = (FOLEY[name][1] * 1000 - from) / pace;
      add({ kind: "piece", name, rate: pace, from, ms: Math.min(ms ?? whole, whole), db }, more);
    },
    /** Air or water that moves: soft noise whose pitch goes from the first over the second to the third. */
    air(ms: number, path: readonly [number, number, number], db: number, { narrow = 0.8, ...more }: More & { narrow?: number } = {}) { add({ kind: "air", ms, path, narrow, db }, { attack: ms * 0.35, release: ms * 0.6, ...more }); },
    /** What a piece of wood or brass still sings after a touch. */
    ring(hz: number, ms: number, db: number, { brass, ...more }: More & { brass?: boolean } = {}) { add({ kind: "ring", hz, end: hz, parts: brass ? BRASS : WARM, sway: 0, ms, db }, { attack: 10, release: ms, ...more }); },
    /** A huge, calm voice far away. */
    moan(hz: number, end: number, ms: number, db: number, more: More = {}) { add({ kind: "ring", hz, end, parts: VOICE, sway: 0.012, ms, db }, { attack: ms * 0.3, release: ms * 0.5, lp: 900, ...more }); },
  };
}
export type Desk = ReturnType<typeof createDesk>;
export const lengthOf = (layers: Layer[], room: Room) => Math.max(0, ...layers.map(({ at, ms, wet }) => at + ms + (wet === undefined ? 0 : ROOMS[room].seconds * 1000)));

const halls = new Map<Room, AudioBuffer>();
/** How a room answers: a few walls close by, then a tail that gets darker. */
function hall(audio: BaseAudioContext, room: Room) {
  let made = halls.get(room);
  if (!made) {
    const { seconds, hz } = ROOMS[room], rate = audio.sampleRate, long = Math.round(seconds * rate);
    made = audio.createBuffer(2, long, rate);
    for (let side = 0; side < 2; side++) {
      const data = made.getChannelData(side); let a = 0, b = 0;
      for (let i = 0; i < long; i++) { const share = i / long, open = 1 - Math.exp(-2 * Math.PI * hz * (1 - share * 0.6) / rate); a += ((Math.random() * 2 - 1) - a) * open; b += (a - b) * open; data[i] = b * (1 - share) ** 2.6 * Math.min(1, i / (rate * 0.006)); }
      for (const [ms, much] of [[7, 0.5], [12, 0.38], [19, 0.28], [28, 0.18]]) { const at = Math.round((ms + side * 1.3) * rate / 1000); for (let i = 0; i < 40; i++) data[at + i] += much * 0.2 * Math.sin(Math.PI * i / 40) ** 2; }
    }
    halls.set(room, made);
  }
  return made;
}
const RATE = 44100, loud = (db: number) => 10 ** (db / 20);

/** Works the layers out once, away from the page, so that later a single buffer is all that plays. */
export async function render(layers: Layer[], room: Room, foley: FoleyBox): Promise<AudioBuffer | null> {
  const ms = lengthOf(layers, room);
  if (!ms) return null;
  const wide = layers.some(({ pan, wet }) => pan || wet !== undefined), audio = new OfflineAudioContext(wide ? 2 : 1, Math.ceil((ms + 20) * RATE / 1000), RATE), out = new GainNode(audio);
  out.connect(audio.destination);
  let send: ConvolverNode | null = null;
  for (const layer of layers) {
    const from = layer.at / 1000, long = layer.ms / 1000, end = from + long, gain = new GainNode(audio, { gain: 0 }), much = loud(layer.db), attack = Math.min(layer.attack / 1000, long * 0.6), release = Math.min(layer.release / 1000, long - attack);
    let head: AudioNode;
    if (layer.kind === "piece") {
      const { buffer, from: start, length } = foley.piece(audio, layer.name), source = new AudioBufferSourceNode(audio, { buffer, playbackRate: layer.rate });
      source.start(from, start + layer.from / 1000, Math.min(length - layer.from / 1000, long * layer.rate));
      head = source;
    } else if (layer.kind === "air") {
      const source = new AudioBufferSourceNode(audio, { buffer: foley.hiss(audio), loop: true }), filter = new BiquadFilterNode(audio, { type: "bandpass", Q: layer.narrow }), [a, b, c] = layer.path;
      filter.frequency.setValueAtTime(a, from); filter.frequency.exponentialRampToValueAtTime(b, from + long * 0.42); filter.frequency.exponentialRampToValueAtTime(c, end);
      source.start(from, Math.random()); source.stop(end);
      // About as loud as a recording, however narrow it is.
      const even = new GainNode(audio, { gain: 1.15 * Math.sqrt(Math.max(0.5, layer.narrow)) });
      source.connect(filter).connect(even); head = even;
    } else {
      const sum = new GainNode(audio, { gain: 0.16 });
      for (const [times, part, share] of layer.parts) {
        const tone = new OscillatorNode(audio, { frequency: layer.hz * times }), own = new GainNode(audio, { gain: part });
        tone.frequency.setValueAtTime(layer.hz * times, from);
        if (layer.end !== layer.hz) { tone.frequency.exponentialRampToValueAtTime(Math.max(layer.hz, layer.end) * times, from + long * 0.45); tone.frequency.exponentialRampToValueAtTime(layer.end * times, end); }
        if (layer.sway) { const sway = new OscillatorNode(audio, { frequency: 3.1 }), reach = new GainNode(audio, { gain: layer.hz * times * layer.sway }); sway.connect(reach).connect(tone.frequency); sway.start(from); sway.stop(end); }
        if (share < 1) own.gain.setTargetAtTime(0, from + attack, long * share / 3);
        tone.connect(own).connect(sum); tone.start(from); tone.stop(end);
      }
      head = sum;
    }
    if (layer.hp) head = head.connect(new BiquadFilterNode(audio, { type: "highpass", frequency: layer.hp, Q: 0.6 }));
    if (layer.lp) head = head.connect(new BiquadFilterNode(audio, { type: "lowpass", frequency: layer.lp, Q: 0.6 }));
    // It rises and falls along half a cosine, so that neither end is ever heard as a click.
    const curve = (up: boolean) => Float32Array.from({ length: 24 }, (_, i) => much * Math.sin((up ? i : 23 - i) / 23 * Math.PI / 2) ** 2);
    if (attack > 0) gain.gain.setValueCurveAtTime(curve(true), from, attack * 0.99);
    if (layer.kind === "ring" && !layer.sway) { gain.gain.setValueAtTime(much, from + attack); gain.gain.setTargetAtTime(0, from + attack, (long - attack) / 7); }
    else if (release > 0) gain.gain.setValueCurveAtTime(curve(false), end - release, release * 0.99);
    let last: AudioNode = head.connect(gain);
    if (layer.pan) last = last.connect(new StereoPannerNode(audio, { pan: layer.pan }));
    last.connect(out);
    if (layer.wet !== undefined) {
      if (!send) { send = new ConvolverNode(audio, { buffer: hall(audio, room) }); send.connect(audio.destination); }
      last.connect(new GainNode(audio, { gain: loud(layer.wet) * 2.4 })).connect(send);
    }
  }
  const made = await audio.startRendering();
  return tidy(made);
}
/** Cuts off what nobody hears any more, so that little memory is held. */
function tidy(made: AudioBuffer) {
  const sides = Array.from({ length: made.numberOfChannels }, (_, i) => made.getChannelData(i));
  let end = made.length - 1;
  while (end > 400 && sides.every((data) => Math.abs(data[end]) < 0.0004)) end--;
  const long = Math.min(made.length, end + 400);
  const own = new AudioBuffer({ length: long, numberOfChannels: sides.length, sampleRate: made.sampleRate });
  sides.forEach((data, i) => { const kept = data.slice(0, long); for (let n = 0; n < 400; n++) kept[long - 1 - n] *= n / 400; own.copyToChannel(kept, i); });
  return own;
}
