/** A small studio: instruments, drums and effects, all computed. Nothing in it is a recording. */
export const RATE = 44100;
const TAU = Math.PI * 2, STEPS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** "f#4" or "bb3" as the number of a key */
export function key(name) {
  const [, letter, sign, octave] = /^([a-g])([#b]?)(-?\d)$/.exec(name) ?? (() => { throw new Error(`note ${name}`); })();
  return STEPS[letter] + (sign === "#" ? 1 : sign === "b" ? -1 : 0) + (Number(octave) + 1) * 12;
}
export const hertz = midi => 440 * 2 ** ((midi - 69) / 12);
export function dice(seed) { let s = seed | 0; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** A state variable filter; the second output lets high notes through. */
function filter() {
  let a = 0, b = 0;
  return (x, hz, damp = 1.2) => { const g = Math.tan(Math.PI * Math.min(hz, RATE * .45) / RATE), h = (x - (damp + g) * a - b) / (1 + damp * g + g * g), p = g * h + a; a = g * h + p; const l = g * p + b; b = g * p + l; return [l, h, p]; };
}
/** Takes the edge off a jump, so that saws and squares do not whistle. */
const soft = (t, d) => t < d ? (t /= d, t + t - t * t - 1) : t > 1 - d ? (t = (t - 1) / d, t * t + t + t + 1) : 0;
function saw(hz, phase) { let p = phase; return bend => { const d = hz * bend / RATE; p += d; if (p >= 1) p -= 1; return 2 * p - 1 - soft(p, d); }; }
function pulse(hz, wide, phase = 0) { let p = phase; return bend => { const d = hz * bend / RATE; p += d; if (p >= 1) p -= 1; return (p < wide ? 1 : -1) + soft(p, d) - soft((p + 1 - wide) % 1, d) - (2 * wide - 1); }; }

/** Every instrument: (hertz, seconds held, random) → samples. The studio sets how loud they are and where they stand. */
const make = (seconds, at) => { const n = Math.ceil(seconds * RATE), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = at(i / RATE, i); for (let i = 0; i < 220 && i < n; i++) out[n - 1 - i] *= i / 220; return out; };
const held = (t, long, rise, sink) => Math.min(1, t / rise) * (t < long ? 1 : Math.exp(-(t - long) / sink));
/** Parts of a struck body: [how many times as high, seconds until it is faint, how loud] */
const struck = (parts, hit = 0) => (hz, long, r) => {
  const noise = filter(), last = Math.max(...parts.map(p => p[1])), phases = parts.map(() => r() * .4);
  return make(last * 3.2, t => { let v = 0; parts.forEach(([times, fade, loud], i) => { if (hz * times < 17000) v += Math.sin(TAU * (hz * times * t + phases[i])) * loud * Math.exp(-t / fade); }); if (hit && t < .05) v += noise(r() * 2 - 1, Math.min(7000, hz * 5), .8)[2] * hit * Math.exp(-t / .006); return v * Math.min(1, t / .0015); });
};
/** A string: how dull it is, how long it rings, where it is plucked, up to which pitch it speaks, and how loud its loudest sample is. It starts from the even shape of a plucked string, not from noise: noise made one note rasp and the next one three times as loud. */
const string = (dull, ring, pick = .17, tone = 5200, peak = 1) => (hz, long, r) => {
  const size = RATE / hz, n = Math.floor(size - dull * .5 - .5), part = size - dull * .5 - n, line = new Float32Array(n + 2), where = pick * (.92 + r() * .16); let last = 0, at = 0, most = 1e-6;
  for (let k = 1; k * hz < Math.min(tone * 3, RATE * .4); k++) { const loud = Math.sin(Math.PI * k * where) / k / (1 + (k * hz / tone) ** 2), turn = Math.PI * 2 * k / n; for (let i = 0; i < n; i++) line[i] += loud * Math.sin(turn * i); }
  for (let i = 0; i < n; i++) most = Math.max(most, Math.abs(line[i]));
  const keep = 10 ** (-3 / (hz * ring)), damp = 10 ** (-3 / (hz * .09)), loud = peak / most; let before = 0;
  // The finger itself is heard for a moment.
  const finger = filter();
  return make(Math.min(ring, long + .35), t => { const now = line[at], mixed = now + (last - now) * dull * .5; last = now; const a = (1 - part) / (1 + part), y = a * mixed + before; before = mixed - a * y; line[at] = y * (t > long ? damp : keep); at = (at + 1) % n; return (now * loud + (t < .03 ? finger(r() * 2 - 1, Math.min(tone, 1800), 1)[2] * .1 * peak * Math.exp(-t / .005) : 0)) * Math.min(1, t / .0015); });
};
export const instruments = {
  // Plucked
  guitar: string(.55, 3.4, .2, 4200, 1.39), uke: string(.5, 1.3, .24, 4600, 1.3), koto: string(.22, 2.6, .09, 7800, 1.4), harp: string(.6, 3.2, .4, 3600, 1.3), upright: string(.86, 2, .3, 1100, 0.9),
  nylon: string(.72, 2.8, .26, 2600, 1.04), gayageum: string(.5, 2.4, .12, 4200, 1.38), jazz: string(.8, 2.2, .3, 1700, 0.8), contra: string(.9, 2.4, .34, 800, 0.63),
  // Struck
  marimba: struck([[1, .34, 1], [3.93, .08, .3], [9.2, .025, .1]], .5), kalimba: struck([[1, .7, 1], [2.01, .2, .12], [5.9, .07, .2]], .35), vibes: struck([[1, 1.3, 1], [4, .4, .18], [10.1, .05, .05]], .16),
  celesta: struck([[1, .8, 1], [2, .5, .14], [4.01, .25, .22], [8.1, .07, .06]], .18), bell: struck([[1, 1.5, 1], [2.76, .7, .28], [5.4, .3, .12]], .1), steel: struck([[1, .36, 1], [2, .42, .62], [3.01, .2, .26], [4.05, .1, .14], [5.1, .06, .08]], .32),
  /** The same bodies struck with something soft, for what is played for hours */
  mellow: struck([[1, .55, 1], [2, .3, .2], [3.9, .07, .08]], .12), tongue: struck([[1, .9, 1], [2.01, .5, .22], [3.0, .2, .08]], .1),
  /** A drop that falls into a quiet pool */
  droplet: (hz, long, r) => { const s = r(); let p = 0; return make(.9, t => { p += TAU * hz * (1 - .12 * Math.exp(-t / .012)) / RATE; return (Math.sin(p) + .16 * Math.sin(2 * p + s) * Math.exp(-t / .1)) * Math.exp(-t / .24) * Math.min(1, t / .004); }); },
  /** An electric piano */
  rhodes: (hz, long, r) => { const sway = r(); return make(long + .5, t => { const body = Math.exp(-t / 1.5) * held(t, long, .003, .11), tine = Math.exp(-t / .12); return (Math.sin(TAU * hz * t + Math.sin(TAU * hz * t) * (.25 + .75 * Math.exp(-t / .5))) + Math.sin(TAU * hz * 7 * t) * .09 * tine * (hz < 900 ? 1 : 0)) * body * (1 + .06 * Math.sin(TAU * (4.6 * t + sway))); }); },
  /** A felt piano */
  piano: (hz, long, r) => { const parts = [1, 2, 3, 4, 5, 6].map(n => [n * Math.sqrt(1 + .0004 * n * n), 2.6 / (1 + n * .55) * Math.min(1.5, 330 / hz + .35), 1 / n ** 1.5]), hit = filter(); return make(long + .6, t => { let v = 0; for (const [n, fade, loud] of parts) if (hz * n < 12000) v += (Math.sin(TAU * hz * n * t) + Math.sin(TAU * hz * n * 1.0009 * t + 1)) * .5 * loud * Math.exp(-t / fade); return (v + hit(r() * 2 - 1, 900, 1)[0] * .5 * Math.exp(-t / .012)) * held(t, long, .003, .13); }); },
  /** A piano with felt between the hammers and the strings, heard from close by */
  felt: (hz, long, r) => { const parts = [1, 2, 3, 4].map(n => [n * Math.sqrt(1 + .0003 * n * n), 2.2 / (1 + n * .7) * Math.min(1.5, 300 / hz + .4), 1 / n ** 2.1]), hit = filter(); return make(long + .8, t => { let v = 0; for (const [n, fade, loud] of parts) v += (Math.sin(TAU * hz * n * t) + .6 * Math.sin(TAU * hz * n * 1.0011 * t + 1)) * .62 * loud * Math.exp(-t / fade); return (v * Math.min(1, t / .006) + hit(r() * 2 - 1, 420, 1)[0] * .7 * Math.exp(-t / .02)) * held(t, long, .002, .2); }); },
  /** Blown */
  flute: (hz, long, r) => { const air = filter(), s = r(); return make(long + .2, t => { const shake = 1 + .0045 * Math.min(1, Math.max(0, t - .18) / .3) * Math.sin(TAU * (5.2 * t + s)), p = TAU * hz * t * 1 + .0045 * hz / 5.2 * Math.min(1, Math.max(0, t - .18) / .3) * Math.sin(TAU * (5.2 * t + s)); return (Math.sin(p) + .24 * Math.sin(p * 2) + .09 * Math.sin(p * 3) + air(r() * 2 - 1, hz * 2, .35)[2] * (.05 + .25 * Math.exp(-t / .04))) * held(t, long, .035, .06) * (.9 + .1 * shake); }); },
  /** A bamboo flute that slides into its notes and shakes late */
  shakuhachi: (hz, long, r) => { const air = filter(); let p = 0; return make(long + .25, t => { const late = Math.min(1, Math.max(0, t - .35) / .5); p += TAU * hz * (1 - .035 * Math.exp(-t / .05) + .011 * late * Math.sin(TAU * 4.7 * t)) / RATE; return (Math.sin(p) + .38 * Math.sin(p * 2) + .16 * Math.sin(p * 3) + air(r() * 2 - 1, hz * 1.5, .5)[2] * (.13 + .5 * Math.exp(-t / .05))) * held(t, long, .05, .08) * (.85 + .15 * late * Math.sin(TAU * 4.7 * t + 1)); }); },
  /** A reed: melodica or accordion */
  bamboo: (hz, long, r) => { const air = filter(); let p = 0; return make(long + .35, t => { const late = Math.min(1, Math.max(0, t - .4) / .6); p += TAU * hz * (1 - .02 * Math.exp(-t / .06) + .006 * late * Math.sin(TAU * 4.4 * t)) / RATE; return (Math.sin(p) + .2 * Math.sin(p * 2) + .05 * Math.sin(p * 3) + air(r() * 2 - 1, hz * 1.2, .7)[2] * (.07 + .2 * Math.exp(-t / .06))) * held(t, long, .07, .13) * (.9 + .1 * late * Math.sin(TAU * 4.4 * t + 1)); }); },
  reed: (hz, long, r) => { const a = pulse(hz, .28, r()), b = pulse(hz * 1.0035, .34, r()), f = filter(); return make(long + .15, t => f(a(1) * .6 + b(1) * .5, Math.min(5200, 900 + hz * 3.2), 1)[0] * held(t, long, .03, .045) * (.94 + .06 * Math.sin(TAU * 5.4 * t))); },
  /** Saws beside each other: a pad, strings, a lead and short chords */
  pad: (hz, long, r) => { const all = [-.0065, -.0025, .0025, .0065].map(d => saw(hz * (1 + d), r())), f = filter(), s = r(); return make(long + 1.1, t => f(all.reduce((v, o) => v + o(1), 0) * .3, Math.min(5000, 420 + hz * 1.6) * (1 + .3 * Math.sin(TAU * (.13 * t + s))), 1.3)[0] * held(t, long, Math.min(.4, long * .4), .3)); },
  strings: (hz, long, r) => { const all = [-.005, 0, .005].map(d => saw(hz * (1 + d), r())), f = filter(), s = r(); return make(long + .6, t => { const shake = 1 + .003 * Math.min(1, t / .5) * Math.sin(TAU * (5.5 * t + s)); return f(all.reduce((v, o) => v + o(shake), 0) * .33, Math.min(6000, 700 + hz * 2.6), 1.2)[0] * held(t, long, Math.min(.12, long * .3), .16); }); },
  /** Warm analogue voices: a lead without an edge, short chords, a round pluck, and a slow cloud */
  warmlead: (hz, long, r) => { const a = saw(hz * 1.0025, r()), b = saw(hz * .9975, r()), c = pulse(hz, .42, r()), f = filter(); return make(long + .3, t => { const shake = 1 + .0035 * Math.min(1, Math.max(0, t - .25) / .35) * Math.sin(TAU * 5.1 * t); return f(a(shake) * .36 + b(shake) * .36 + c(shake) * .2, Math.min(3600, 500 + hz * (1.5 + 1.2 * Math.exp(-t / .22))), 1.2)[0] * held(t, long, .018, .11) * 1.25; }); },
  key: (hz, long, r) => { const a = saw(hz * 1.003, r()), b = saw(hz * .997, r()), f = filter(); return make(long + .25, t => f((a(1) + b(1)) * .45, 380 + Math.min(2300, hz * 4) * Math.exp(-t / .16), 1)[0] * held(t, long, .005, .09) * (.55 + .45 * Math.exp(-t / .4))); },
  dot: (hz, long, r) => { const a = saw(hz, r()), f = filter(); return make(Math.max(long, .1) + .35, t => (f(a(1) * .55, 220 + Math.min(2600, hz * 3.4) * Math.exp(-t / .07), 1)[0] + Math.sin(TAU * hz * t) * .35) * Math.exp(-t / .2) * Math.min(1, t / .003)); },
  cloud: (hz, long, r) => { const all = [-.007, -.003, .002, .006].map(d => saw(hz * (1 + d), r())), f = filter(), s = r(); return make(long + 1.6, t => f(all.reduce((v, o) => v + o(1), 0) * .3, Math.min(2600, 300 + hz * 1.1) * (1 + .35 * Math.sin(TAU * (.09 * t + s))), 1.5)[0] * held(t, long, Math.min(.9, long * .45), .5)); },
  /** A muted guitar string that is only brushed */
  cut: (hz, long, r) => { const body = string(.5, .22, .2, 3000)(hz, .07, r), f = filter(); return body.map((v, i) => { const t = i / RATE; return (v + f(r() * 2 - 1, 1900, 1)[2] * .3 * Math.exp(-t / .012)) * Math.exp(-t / .07); }); },
  lead: (hz, long, r) => { const a = saw(hz * 1.003, r()), b = saw(hz * .997, r()), c = pulse(hz * .5, .5, r()), f = filter(); return make(long + .25, t => { const shake = 1 + .005 * Math.min(1, Math.max(0, t - .2) / .3) * Math.sin(TAU * 5.6 * t); return f(a(shake) * .45 + b(shake) * .45 + c(shake) * .25, Math.min(6500, hz * (2.4 + 2.6 * Math.exp(-t / .2))), .9)[0] * held(t, long, .008, .07); }); },
  stab: (hz, long, r) => { const a = saw(hz * 1.004, r()), b = saw(hz * .996, r()), f = filter(); return make(long + .2, t => f((a(1) + b(1)) * .45, 500 + Math.min(4200, hz * 7) * Math.exp(-t / .13), .8)[0] * held(t, long, .003, .05)); },
  pluck: (hz, long, r) => { const a = saw(hz * 1.002, r()), b = pulse(hz * .999, .5, r()), f = filter(); return make(Math.max(long, .12) + .3, t => f(a(1) * .5 + b(1) * .35, 260 + Math.min(5200, hz * 6) * Math.exp(-t / .09), .75)[0] * Math.exp(-t / .22) * held(t, Math.max(long, .12), .002, .06)); },
  glass: (hz, long, r) => { const s = r(); return make(long + 1.4, t => (Math.sin(TAU * hz * t + .8 * Math.exp(-t / .6) * Math.sin(TAU * hz * 3.5 * t)) + .35 * Math.sin(TAU * hz * 2.002 * t + s)) * .8 * held(t, long, .012, .45) * Math.exp(-t / 2.4)); },
  choir: (hz, long, r) => { const all = [-.004, .0035].map(d => saw(hz * (1 + d), r())), f = [filter(), filter()], s = r(); return make(long + 1, t => { const x = all.reduce((v, o) => v + o(1 + .003 * Math.sin(TAU * (4.8 * t + s))), 0) * .5; return (f[0](x, 620, .35)[2] * .5 + f[1](x, 1060, .3)[2] * .32 + Math.sin(TAU * hz * t) * .25) * held(t, long, Math.min(.35, long * .4), .28); }); },
  // Low
  bass: (hz, long, r) => { const a = saw(hz, r()), f = filter(); return make(long + .1, t => Math.tanh((f(a(1) * .6, 180 + 900 * Math.exp(-t / .1), .8)[0] + Math.sin(TAU * hz * t) * .75) * 1.3) * held(t, long, .004, .03)); },
  /** A bass that is played with the thumb: it speaks, then it is round */
  funk: (hz, long, r) => { const a = saw(hz, r()), b = pulse(hz, .4, r()), f = filter(); return make(long + .08, t => Math.tanh((f(a(1) * .5 + b(1) * .25, 150 + 1250 * Math.exp(-t / .055), .75)[0] + Math.sin(TAU * hz * t) * .7) * 1.25) * held(t, long, .003, .025) * (.72 + .28 * Math.exp(-t / .18))); },
  sub: (hz, long) => make(long + .2, t => (Math.sin(TAU * hz * t) + .32 * Math.sin(TAU * hz * 2 * t) + .1 * Math.sin(TAU * hz * 3 * t)) * .82 * held(t, long, .012, .08) * Math.exp(-t / 2.4)),
  round: (hz, long) => make(long + .15, t => Math.tanh((Math.sin(TAU * hz * t) + .25 * Math.sin(TAU * hz * 2 * t) * Math.exp(-t / .25)) * 1.2) * Math.exp(-t / 1.4) * held(t, long, .006, .05)),
  // A chip that knows squares, a stepped triangle and nothing else
  chip: (hz, long) => { const a = pulse(hz, .25); return make(long + .03, t => Math.round(a(1 + (t > .22 ? .006 * Math.sin(TAU * 6 * t) : 0)) * held(t, long * .94, .002, .012) * (.55 + .45 * Math.exp(-t / .16)) * 15) / 15); },
  chip2: (hz, long) => { const a = pulse(hz, .5); return make(long + .02, t => a(1) * .7 * Math.exp(-t / .13) * held(t, long * .9, .002, .01)); },
  // The same chip, heard through a good amplifier: no edge, a little warmth
  warmchip: (hz, long, r) => { const a = pulse(hz, .25), b = pulse(hz * 1.002, .5, r()), f = filter(); return make(long + .08, t => f(a(1 + (t > .24 ? .004 * Math.sin(TAU * 5.6 * t) : 0)) * .55 + b(1) * .3, Math.min(3400, 700 + hz * 2.6), 1.1)[0] * held(t, long * .94, .004, .03) * (.55 + .45 * Math.exp(-t / .2)) * 1.3); },
  fm: (hz, long, r) => { const s = r() * .3; return make(long + .4, t => Math.sin(TAU * hz * t + (1.3 * Math.exp(-t / .12) + .2) * Math.sin(TAU * hz * 2 * t + s)) * held(t, long, .003, .12) * Math.exp(-t / .8)); },
  tri: (hz, long) => make(long + .02, t => { const p = hz * t % 1; return Math.round((1 - 4 * Math.abs(p - .5)) * 7.5) / 7.5 * held(t, long * .92, .002, .008); }),
};
const noise = (long, hz, band, damp, fade, rise = .0008) => r => { const f = filter(); return make(long, t => f(r() * 2 - 1, hz, damp)[band] * Math.min(1, t / rise) * Math.exp(-t / fade)); };
const beat = (from, to, slide, fade, click = 0) => r => { let p = 0; return make(fade * 5, t => { p += TAU * (to + (from - to) * Math.exp(-t / slide)) / RATE; return Math.tanh(Math.sin(p) * 1.5) * .85 * Math.exp(-t / fade) * Math.min(1, t / .001) + (click ? (r() * 2 - 1) * click * Math.exp(-t / .002) : 0); }); };
const both = (...all) => r => { const made = all.map(([f, loud]) => [f(r), loud]), out = new Float32Array(Math.max(...made.map(([m]) => m.length))); for (const [m, loud] of made) m.forEach((v, i) => { out[i] += v * loud; }); return out; };
/** Later noise, for hands that do not clap at once */
const wait = (f, seconds) => r => { const m = f(r), n = Math.round(seconds * RATE), out = new Float32Array(m.length + n); out.set(m, n); return out; };
const clap = noise(.03, 1500, 2, .6, .008);
export const drums = {
  kick: beat(165, 47, .032, .13, .2), thud: beat(110, 52, .03, .09, .05), chipkick: beat(320, 50, .03, .05),
  snare: both([beat(260, 180, .02, .05), .6], [noise(.3, 2600, 2, .8, .075), .9]), clap: both([clap, .8], [wait(clap, .011), .8], [wait(noise(.3, 1500, 2, .7, .07), .022), 1]),
  rim: both([beat(900, 820, .01, .014), .7], [noise(.04, 2400, 2, .5, .006), .5]), brush: noise(.28, 3600, 2, 1.1, .07, .018), swish: noise(.4, 3000, 2, 1.2, .12, .09),
  hat: noise(.09, 7600, 1, 1, .02), open: noise(.4, 7200, 1, 1, .1),
  // Softer hands: nothing in them hurts after an hour
  softkick: beat(125, 50, .026, .11, .05), softsnare: both([beat(210, 165, .02, .045), .55], [noise(.24, 1900, 2, .9, .055), .7]), softhat: noise(.07, 5600, 2, .9, .016), softopen: noise(.26, 5200, 2, 1, .07), snap: both([noise(.05, 1900, 2, .45, .009), .9], [wait(noise(.05, 1700, 2, .5, .012), .009), .6]),
  tick: beat(1500, 1420, .008, .012), deepwood: beat(430, 395, .01, .05), tabla: beat(190, 250, .05, .12, .04), tambour: both([beat(150, 88, .03, .16, .03), 1], [noise(.08, 700, 0, 1, .02), .4]),
  ride: both([noise(.6, 7800, 1, 1, .14), .35], [struck([[1, .22, .3], [1.47, .2, .25], [2.09, .16, .2]]).bind(null, 3100, 0), .25]), shaker: noise(.1, 6400, 2, .9, .026, .014),
  taiko: both([beat(120, 62, .05, .3, .12), 1], [noise(.12, 420, 0, 1, .03), .8]), small: both([beat(330, 210, .02, .09, .1), .8], [noise(.05, 1400, 2, .7, .01), .4]), block: both([beat(1020, 980, .01, .022), .7], [beat(1560, 1540, .01, .012), .3]), conga: beat(310, 245, .015, .1, .06), bongo: beat(520, 420, .012, .06, .06),
  sleigh: r => { const f = filter(); return make(.24, t => f(r() * 2 - 1, 7200, .25)[2] * .8 * Math.exp(-t / .055) * Math.min(1, t / .004) + [5130, 6210, 7340].reduce((v, hz) => v + Math.sin(TAU * hz * t), 0) * .08 * Math.exp(-t / .05)); },
  chiphat: r => { let v = 0, n = 0; return make(.045, t => { if (n++ % 4 === 0) v = r() > .5 ? .5 : -.5; return v * Math.exp(-t / .012); }); }, chipsnare: r => { let v = 0, n = 0; return make(.16, t => { if (n++ % 7 === 0) v = r() > .5 ? .7 : -.7; return v * Math.exp(-t / .045); }); },
  crash: noise(2.4, 5200, 1, 1, .6), drop: beat(420, 1100, .05, .05), wave: r => { const f = filter(); return make(5, t => f(r() * 2 - 1, 380 + 900 * Math.sin(Math.PI * t / 5) ** 2, 1.2)[0] * Math.sin(Math.PI * t / 5) ** 2); },
};

/** A hall: eight echoes that feed each other, darker every time around */
function hall(left, right, seconds, dark) {
  const sizes = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map(n => Math.round(n * 1.55)), lines = sizes.map(n => new Float32Array(n)), low = new Float32Array(8), k = 1 - Math.exp(-TAU * dark / RATE), keep = sizes.map(n => 10 ** (-3 * n / RATE / seconds)), n = left.length, out = [new Float32Array(n), new Float32Array(n)], early = Math.round(.018 * RATE);
  for (let i = 0; i < n; i++) {
    let sum = 0, l = 0, r = 0; const v = [];
    for (let j = 0; j < 8; j++) { low[j] += (lines[j][i % sizes[j]] - low[j]) * k; v[j] = low[j] * keep[j]; sum += v[j]; if (j % 2) r += v[j] * (j % 4 > 1 ? -1 : 1); else l += v[j] * (j % 4 > 1 ? -1 : 1); }
    const a = i < early ? 0 : left[i - early], b = i < early ? 0 : right[i - early];
    for (let j = 0; j < 8; j++) lines[j][i % sizes[j]] = v[j] - sum * .25 + (j % 2 ? b : a) * .35;
    out[0][i] = l; out[1][i] = r;
  }
  return out;
}
/** How loud it is to an ear, as broadcasters measure it (ITU-R BS.1770), in LUFS */
export function loudness(sides) {
  const stage = (f0, q, gain) => { const k = Math.tan(Math.PI * f0 / RATE), vh = 10 ** (gain / 20), vb = vh ** .4996667741545416, a0 = 1 + k / q + k * k; return gain ? [(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0] : [1, -2, 1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0]; };
  const stages = [stage(1681.974450955533, .7071752369554196, 3.999843853973347), stage(38.13547087602444, .5003270373238773, 0)], hop = Math.round(RATE * .1), blocks = new Float64Array(Math.floor(sides[0].length / hop));
  for (const side of sides) { const z = stages.map(() => [0, 0]); for (let i = 0; i < blocks.length * hop; i++) { let v = side[i]; stages.forEach(([b0, b1, b2, a1, a2], n) => { const y = b0 * v + z[n][0]; z[n][0] = b1 * v - a1 * y + z[n][1]; z[n][1] = b2 * v - a2 * y; v = y; }); blocks[Math.floor(i / hop)] += v * v / hop; } }
  const wide = []; for (let i = 0; i + 4 <= blocks.length; i++) wide.push((blocks[i] + blocks[i + 1] + blocks[i + 2] + blocks[i + 3]) / 4);
  const db = v => -.691 + 10 * Math.log10(v), mean = all => all.reduce((a, b) => a + b, 0) / all.length, open = wide.filter(v => db(v) > -70), edge = db(mean(open)) - 10;
  return db(mean(open.filter(v => db(v) > edge)));
}
/** Puts a song together. Whatever rings on after its end is heard at its beginning, so it goes round without a seam. */
export function studio({ bpm, bars, swing = 0, seed = 1, room = [1.8, 4200], echo = 3, human = .004 }) {
  const step = 60 / bpm / 4, long = Math.round(bars * 16 * step * RATE), tail = 9 * RATE, r = dice(seed), buses = new Map(), cache = new Map();
  const bus = name => { if (!buses.has(name)) buses.set(name, [new Float32Array(long + tail), new Float32Array(long + tail)]); return buses.get(name); };
  const second = at => (at + (Math.floor(at) % 2 ? swing : 0)) * step;
  /** `at` and `steps` in sixteenths of a bar */
  function put(name, samples, at, loud, { side = 0, room: far = .2, echo: again = 0 } = {}) {
    const from = Math.max(0, Math.round((second(at) + (r() - .5) * human) * RATE)), [l, rr] = bus(name), wet = bus("~hall"), back = bus("~echo"), a = Math.cos((side + 1) * Math.PI / 4) * 1.414 * loud, b = Math.sin((side + 1) * Math.PI / 4) * 1.414 * loud, end = Math.min(samples.length, l.length - from);
    for (let i = 0; i < end; i++) { const x = samples[i], j = from + i; l[j] += x * a; rr[j] += x * b; if (far) { wet[0][j] += x * a * far; wet[1][j] += x * b * far; } if (again) { back[0][j] += x * a * again; back[1][j] += x * b * again; } }
  }
  const note = (name, midi, at, steps, loud = .2, how = {}) => put(how.bus ?? name, instruments[name](hertz(midi), steps * step * (how.gate ?? .95), r), at, loud * (1 + (r() - .5) * .12), how);
  const hit = (name, at, loud = .3, how = {}) => { const id = `${name}${Math.floor(r() * 3)}`; if (!cache.has(id)) cache.set(id, drums[name](r)); put(how.bus ?? "drums", cache.get(id), at, loud * (1 + (r() - .5) * .14), { room: .08, ...how }); };
  const swept = new Map();
  /** Opens or closes what an instrument sounds like over the bars: [[bar, hertz], …], a straight line in octaves between them */
  const sweep = (name, points) => swept.set(name, points);
  function mix({ pump = [], under = [], depth = .5, warm = 0, lufs = -18, shape = {} } = {}) {
    // Every instrument keeps to its own range, so that they do not stand in each other's way
    for (const [name, both] of buses) {
      const { low = 0, high = 0, gain = 1, bite = 0 } = shape[name] ?? {}, points = swept.get(name);
      if (!low && !high && gain === 1 && !bite && !points) continue;
      for (const side of both) { const a = filter(), b = filter(), c = filter(); let hz = 20000, next = 0;
        for (let i = 0; i < side.length; i++) { let v = side[i]; if (low) v = a(v, low, 1.4)[1]; if (high) v = b(v, high, 1.4)[0];
          if (points) { if (i % 64 === 0) { const bar = i / RATE / (step * 16) % bars; while (next && points[next][0] > bar) next = 0; while (next < points.length - 2 && points[next + 1][0] <= bar) next++; const [from, x] = points[next], [to, y] = points[next + 1]; hz = x * (y / x) ** Math.max(0, Math.min(1, (bar - from) / (to - from))); } v = c(v, hz, 1.3)[0]; }
          side[i] = (bite ? Math.tanh(v * (1 + bite * 4)) / (1 + bite * 2) : v) * gain; } }
    }
    // What is low stays dry, or the hall would boom
    for (const side of bus("~hall")) { const cut = filter(); for (let i = 0; i < side.length; i++) side[i] = cut(side[i], 210, 1.4)[1]; }
    const back = bus("~echo"), delay = Math.round(echo * step * RATE), f = [filter(), filter()];
    for (let i = delay; i < long + tail; i++) { const a = f[0](back[1][i - delay], 2600, 1.4)[0] * .42, b = f[1](back[0][i - delay], 2600, 1.4)[0] * .42; back[0][i] += a; back[1][i] += b; }
    // Only the repeats are heard, not the first time
    const late = [new Float32Array(long + tail), new Float32Array(long + tail)]; for (let i = delay; i < long + tail; i++) { late[0][i] = back[1][i - delay] * .5; late[1][i] = back[0][i - delay] * .5; }
    const wet = bus("~hall"); for (let c = 0; c < 2; c++) for (let i = 0; i < long + tail; i++) wet[c][i] += late[c][i] * .25;
    const ring = hall(wet[0], wet[1], ...room), total = [new Float32Array(long + tail), new Float32Array(long + tail)], dip = new Float32Array(long + tail).fill(1);
    // What lies under the kick makes room for it
    for (const at of pump) { const from = Math.round(second(at) * RATE); for (let i = 0; i < .3 * RATE; i++) dip[from + i] = Math.min(dip[from + i], 1 - depth * Math.exp(-i / RATE / .09)); }
    for (const [name, both] of [...buses, ["~late", late], ["~ring", ring]]) { if (name === "~hall" || name === "~echo") continue; const gives = under.includes(name) || name === "~ring"; for (let c = 0; c < 2; c++) for (let i = 0; i < long + tail; i++) total[c][i] += both[c][i] * (gives ? dip[i] : 1); }
    const song = total.map(all => { const out = all.slice(0, long); for (let i = long; i < all.length; i++) out[i - long] += all[i]; return out; });
    // Even, without rumble, and a little warm: the same loudness for every song
    for (let c = 0; c < 2; c++) { const cut = filter(), shelf = filter(); for (let i = -RATE; i < long; i++) { const x = song[c][(i + long) % long], y = cut(x, 32, 1.4)[1], z = warm ? y - shelf(y, 5200, 1.4)[1] * warm : y; if (i >= 0) song[c][i] = z; } }
    if (lufs === null) return song;
    const gain = 10 ** ((lufs - loudness(song)) / 20); let hold = 1; const top = .76, ahead = 220;
    for (let i = 0; i < long; i++) { song[0][i] *= gain; song[1][i] *= gain; }
    const need = new Float32Array(long + ahead); for (let i = 0; i < long; i++) need[i] = Math.min(1, top / Math.max(top, Math.abs(song[0][i]), Math.abs(song[1][i])));
    for (let i = 0; i < ahead; i++) need[long + i] = need[i];
    for (let i = 0; i < long; i++) { const want = need[i + ahead]; hold = want < hold ? want : hold + (1 - hold) * .00015; }
    const smooth = new Float32Array(long); let s = hold; for (let i = 0; i < long; i++) { const want = need[i + ahead]; hold = want < hold ? want : Math.min(1, hold + (1 - hold) * .00015); s += (hold - s) * .02; smooth[i] = s; }
    for (let c = 0; c < 2; c++) for (let i = 0; i < long; i++) song[c][i] = Math.max(-.8, Math.min(.8, song[c][i] * smooth[i]));
    return song;
  }
  return { note, hit, mix, sweep, r, bars, step, bpm, swing };
}
