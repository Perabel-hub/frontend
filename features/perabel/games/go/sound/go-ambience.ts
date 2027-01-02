/** The places whose air may be heard under a match, and how they are called in the menu. Silence is usual. */
export const AMBIENCES = ["off", "house", "bamboo", "rain", "mountain"] as const;
export type AmbienceName = (typeof AMBIENCES)[number];
export const ambienceNames: Record<AmbienceName, string> = { off: "끄기", house: "조용한 기원", bamboo: "대나무 정원", rain: "비 오는 한옥", mountain: "산속의 기원" };

type Layer = {
  /** So many seconds until it comes round. Those of one place never come round together. */
  seconds: number;
  /** What is left of the noise, between two pitches, and how deep it is: 0 is white, 1 is brown. */
  low: number; high: number; deep: number;
  strength: number; side: number;
  /** How far and how often it swells. */
  swell: number; sway: number;
  /** Fine grains in the noise, as of leaves or drops, so many in a second. They are far too soft and close to be single blows. */
  grains?: number;
};
const places: Record<Exclude<AmbienceName, "off">, Layer[]> = {
  house: [{ seconds: 11, low: 90, high: 420, deep: 0.9, strength: 0.9, side: 0, swell: 0.15, sway: 0.05 }, { seconds: 7, low: 500, high: 1500, deep: 0.5, strength: 0.22, side: 0.3, swell: 0.3, sway: 0.031 }],
  bamboo: [{ seconds: 13, low: 260, high: 900, deep: 0.6, strength: 0.6, side: -0.3, swell: 0.55, sway: 0.07 }, { seconds: 9, low: 1400, high: 4200, deep: 0.3, strength: 0.34, side: 0.35, swell: 0.8, sway: 0.11, grains: 260 }, { seconds: 7, low: 700, high: 2200, deep: 0.2, strength: 0.16, side: 0.55, swell: 0.25, sway: 0.043, grains: 90 }],
  rain: [{ seconds: 13, low: 420, high: 5200, deep: 0.35, strength: 0.7, side: 0, swell: 0.16, sway: 0.04 }, { seconds: 11, low: 900, high: 3400, deep: 0.2, strength: 0.42, side: -0.4, swell: 0.3, sway: 0.063, grains: 420 }, { seconds: 7, low: 160, high: 500, deep: 0.8, strength: 0.4, side: 0.25, swell: 0.2, sway: 0.027 }],
  mountain: [{ seconds: 13, low: 110, high: 520, deep: 0.85, strength: 0.85, side: -0.2, swell: 0.6, sway: 0.053 }, { seconds: 11, low: 600, high: 1900, deep: 0.45, strength: 0.28, side: 0.35, swell: 0.7, sway: 0.083 }],
};
/** How loud all layers of a place are together: about 28 dB under a stone that is put down. */
export const AIR_LOUD = 0.0031;
const RATE = 24000, SEAM = 1.5, CROSS = 1.8;

/** One layer as a loop without a seam. */
export function layerSamples({ seconds, low, high, deep, grains = 0 }: Layer, seed = 1): Float32Array<ArrayBuffer> {
  let n = seed * 7919 + 13;
  const random = () => (n = n * 16807 % 2147483647) / 2147483647, long = Math.floor(seconds * RATE), seam = Math.floor(SEAM * RATE), raw = new Float32Array(long + seam);
  const a = 1 - Math.exp(-2 * Math.PI * high / RATE), b = 1 - Math.exp(-2 * Math.PI * low / RATE);
  let brown = 0, l1 = 0, l2 = 0, h1 = 0, h2 = 0, grain = 1;
  for (let i = 0; i < raw.length; i++) {
    const white = random() * 2 - 1;
    brown += (white - brown) * 0.06;
    let value = white * (1 - deep) * 0.4 + brown * deep * 2.2;
    if (grains) { if (random() < grains / RATE) grain += 0.5 + random(); grain *= 0.9985; value *= 0.35 + Math.min(2, grain) * 0.5; }
    l1 += (value - l1) * a; l2 += (l1 - l2) * a;
    h1 += (l2 - h1) * b; h2 += (l2 - h1 - h2) * b;
    raw[i] = l2 - h1 - h2;
  }
  const out = raw.slice(0, long);
  // The end runs over into the beginning, just as loud all the way.
  for (let i = 0; i < seam; i++) { const t = i / seam * Math.PI / 2; out[i] = raw[i] * Math.sin(t) + raw[long + i] * Math.cos(t); }
  let sum = 0;
  for (const value of out) sum += value * value;
  const by = 1 / Math.sqrt(sum / long);
  for (let i = 0; i < long; i++) out[i] *= by;
  return out;
}

/** Plays the air of one place after the other. Each layer is made once, when its place is first chosen. */
export function createAmbience(audio: AudioContext, to: AudioNode) {
  const made = new Map<string, AudioBuffer[]>();
  let now: { name: string; stop: () => void } | null = null;
  function start(name: keyof typeof places) {
    let buffers = made.get(name);
    if (!buffers) {
      buffers = places[name].map((layer, k) => { const data = layerSamples(layer, k + name.length * 10), buffer = audio.createBuffer(1, data.length, RATE); buffer.copyToChannel(data, 0); return buffer; });
      made.set(name, buffers);
    }
    const whole = new GainNode(audio, { gain: 0 }), nodes: AudioScheduledSourceNode[] = [], at = audio.currentTime;
    places[name].forEach(({ strength, side, swell, sway }, k) => {
      const source = new AudioBufferSourceNode(audio, { buffer: buffers[k], loop: true }), gain = new GainNode(audio, { gain: strength }), tide = new OscillatorNode(audio, { frequency: sway }), reach = new GainNode(audio, { gain: strength * swell * 0.6 });
      tide.connect(reach).connect(gain.gain);
      source.connect(gain);
      ("StereoPannerNode" in window ? gain.connect(new StereoPannerNode(audio, { pan: side })) : gain).connect(whole);
      source.start(at, Math.random() * buffers[k].duration); tide.start(at);
      nodes.push(source, tide);
    });
    whole.connect(to);
    // Two places that change over are together as loud as one.
    const up = Float32Array.from({ length: 24 }, (_, i) => Math.sin(i / 23 * Math.PI / 2) * AIR_LOUD);
    whole.gain.setValueCurveAtTime(up, at, CROSS);
    return () => {
      if (audio.state === "closed") return;
      const end = audio.currentTime, from = whole.gain.value;
      whole.gain.cancelScheduledValues(0);
      whole.gain.setValueAtTime(from, end);
      whole.gain.setValueCurveAtTime(Float32Array.from({ length: 24 }, (_, i) => Math.cos(i / 23 * Math.PI / 2) * from), end + 0.005, CROSS);
      for (const node of nodes) node.stop(end + CROSS + 0.1);
      nodes[0].onended = () => whole.disconnect();
    };
  }
  return {
    play(name: string) {
      if (name === (now?.name ?? "off")) return;
      now?.stop();
      now = name in places ? { name, stop: start(name as keyof typeof places) } : null;
    },
    get name() { return now?.name ?? "off"; },
    dispose() { now?.stop(); now = null; made.clear(); },
  };
}
export type Ambience = ReturnType<typeof createAmbience>;
