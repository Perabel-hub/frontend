import { FOLEY, type Piece } from "@/features/perabel/games/skullking/sound/foley-map";

/** The recording starts with a short mark at this moment. Some decoders put a little silence in front of it. */
const MARK = 0.04, RATE = 44100;
export type Foley = { buffer: AudioBuffer; from: number; length: number };
/** How each material sounds when its recording could not be loaded: noise round this pitch that dies away. */
const ROUGHLY: [start: RegExp, hz: number, narrow: number][] = [[/^(slide|tap|shove|fan|riffle|flip|rub)/, 1900, 0.5], [/^(token|board|thud|creak|hinge)/, 420, 2.5], [/^(leather|belt|cloth)/, 700, 0.6], [/^(coin|disc|purse|latch|click|pot|scrape)/, 1700, 5], [/./, 620, 0.8]];

/** The recorded materials: paper, wood, leather, cloth, brass and water. */
export function createFoley() {
  let sheet: AudioBuffer | null = null, shift = 0, noise: AudioBuffer | null = null;
  const poor = new Map<Piece, Foley>();
  /** One second of noise in which the deep is as strong as the high. */
  function hiss(audio: BaseAudioContext) {
    if (!noise) {
      noise = audio.createBuffer(1, RATE * 2, RATE);
      const data = noise.getChannelData(0); let a = 0, b = 0, c = 0;
      for (let i = 0; i < data.length; i++) { const white = Math.random() * 2 - 1; a = 0.99765 * a + white * 0.099046; b = 0.963 * b + white * 0.2965164; c = 0.57 * c + white * 1.0526913; data[i] = (a + b + c + white * 0.1848) * 0.16; }
    }
    return noise;
  }
  /** Something to hear in place of a recording. */
  function roughly(audio: BaseAudioContext, name: Piece): Foley {
    let made = poor.get(name);
    if (!made) {
      const length = FOLEY[name][1], [, hz, narrow] = ROUGHLY.find(([start]) => start.test(name))!, buffer = audio.createBuffer(1, Math.ceil(length * RATE), RATE), data = buffer.getChannelData(0);
      const w = 2 * Math.PI * hz / RATE, a = Math.sin(w) / (2 * narrow); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, sum = 0;
      for (let i = 0; i < data.length; i++) { const x = Math.random() * 2 - 1, y = (a * (x - x2) + 2 * Math.cos(w) * y1 - (1 - a) * y2) / (1 + a); x2 = x1; x1 = x; y2 = y1; y1 = y; data[i] = y * Math.exp(-5 * i / data.length) * Math.min(1, i / 130); sum += data[i] ** 2; }
      const much = 0.05 / Math.sqrt(sum / data.length);
      for (let i = 0; i < data.length; i++) data[i] *= much;
      poor.set(name, made = { buffer, from: 0, length });
    }
    return made;
  }
  return {
    async load(signal: AbortSignal) {
      if (sheet) return;
      try {
        const answer = await fetch("/audio/skullking/foley.mp3", { signal });
        if (!answer.ok) return;
        const heard = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await answer.arrayBuffer()), data = heard.getChannelData(0), end = Math.round(0.095 * RATE);
        const mark = data.subarray(0, end).findIndex((v) => Math.abs(v) > 0.3);
        shift = mark < 0 ? 0 : mark / heard.sampleRate - MARK;
        sheet = heard;
      } catch { /* The player left, or the device cannot read it. */ }
    },
    hiss,
    piece(audio: BaseAudioContext, name: Piece): Foley {
      return sheet ? { buffer: sheet, from: FOLEY[name][0] + shift, length: FOLEY[name][1] } : roughly(audio, name);
    },
    drop() { sheet = noise = null; poor.clear(); },
  };
}
export type FoleyBox = ReturnType<typeof createFoley>;
