import { createTape, type Mode, type Recorder, type Tape, type Timbre } from "@/features/perabel/games/mahjong/sound/tape";

/** How a sound is made. `takes` tells how many recordings of it there are; `param` is the number behind its name, such as the pitch of a string. */
type Recipe = { seconds: number | ((param: number) => number); takes?: number; loud?: number; make: (tape: Recorder, param: number, take: number) => void };
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

// --- Tiles: a block of hard resin as large as the last joint of a thumb. It hits another one, or a mat of wool over a wooden table.
/** The block itself. Which of its tones are strong depends on where it is hit, and the mat takes them away at once. */
const BLOCK: Mode[] = [[1120, 1, 0.085], [1680, 0.85, 0.07], [2350, 0.62, 0.055], [3080, 0.36, 0.04], [3950, 0.14, 0.026]];
/** The table top below the mat. */
const TOP: Mode[] = [[205, 0.4, 0.12], [318, 0.7, 0.11], [462, 0.7, 0.1], [655, 0.6, 0.08], [880, 0.45, 0.065]];
const struck = ({ some }: Recorder, modes: readonly Mode[], size: number, strong: number, long = 1, bright = 1): Mode[] => modes.map(([tone, much, time], i) => [tone * size * some(0.985, 1.015), much * strong * some(0.6, 1.25) * bright ** i, time * long * some(0.85, 1.15)]);
type Hit = { hard?: number; mat?: number; top?: number; block?: number; size?: number };
/** 1. the touch, 2. the body, 3. the cloth, and the walls of the room are added to the whole later. */
function land(tape: Recorder, at: number, much = 1, { hard = 0.6, mat = 1, top = 1, block = 1, size = tape.some(0.965, 1.035) }: Hit = {}, pan = 0) {
  const { some } = tape;
  tape.hiss(at, 0.007 + 0.004 * (1 - hard), [2600, 3300, 1700], { much: much * 0.5 * hard, narrow: 0.7, attack: 0.15, fall: 2, pan });
  tape.ring(at, struck(tape, BLOCK, size, 0.62 * block, 1, 0.72 + hard * 0.34), { much, touch: 0.62 - hard * 0.3, pan });
  // The far edge of the tile comes down a moment after the near one.
  tape.ring(at + some(0.004, 0.011), struck(tape, BLOCK, size * 1.04, 0.24 * block, 0.8, 0.8), { much, touch: 0.5, pan });
  if (top) tape.ring(at, struck(tape, TOP, some(0.94, 1.06), 0.17 * top), { much, touch: 1.5 - hard * 0.6, pan });
  if (mat) tape.hiss(at + 0.002, some(0.07, 0.11), [1100, 700, 380], { much: much * 0.5 * mat, narrow: 0.6, attack: 0.08, fall: 2.2, pan });
}
/** Two tiles touch each other: shorter and clearer than on the mat, without its edge. */
function touch(tape: Recorder, at: number, much = 1, pan = 0) { const { some } = tape, size = some(0.94, 1.1); tape.ring(at, struck(tape, [[1480, 1, 0.045], [2190, 0.8, 0.036], [3050, 0.4, 0.026], [4100, 0.12, 0.016]], size, 0.62, 1, 0.86), { much, touch: some(0.3, 0.48), pan }); tape.ring(at, [[some(560, 760), 0.2, 0.04]], { much, touch: 1.4, pan }); }
/** A tile is drawn over the cloth. */
const rub = (tape: Recorder, at: number, time: number, much = 1, pan = 0) => { tape.hiss(at, time, [700, 1500, 900], { much: much * 0.5, narrow: 0.7, attack: 0.35, fall: 1.4, gust: 0.5, often: 40, pan }); tape.hiss(at, time, [300, 520, 320], { much: much * 0.4, narrow: 0.8, attack: 0.4, pan }); };

// --- What instruments are made of
const SILK: Timbre = [1, 0.62, 0.48, 0.3, 0.24, 0.15, 0.12, 0.08, 0.06, 0.045, 0.03, 0.02], DARK: Timbre = [1, 0.5, 0.3, 0.16, 0.1, 0.05, 0.03], REED: Timbre = [1, 0.34, 0.2, 0.07, 0.04, 0.015], HORN: Timbre = [1, 0.8, 0.55, 0.3, 0.16, 0.08, 0.04];
/** Voices on an open "ah": what lies near the tones of the mouth is strong, whatever the pitch. */
const mouth = (pitch: number, tones: readonly (readonly [number, number, number])[] = [[640, 1, 130], [1080, 0.5, 160], [2500, 0.12, 260]]): Timbre => Array.from({ length: 24 }, (_, n) => { const at = pitch * (n + 1); return (0.1 + tones.reduce((sum, [hz, much, wide]) => sum + much * Math.exp(-(((at - hz) / wide) ** 2)), 0)) / (1 + n * 0.1); });
/** The chest of something very large. */
const chest = (pitch: number, open: number): Timbre => mouth(pitch, [[190 * open, 1, 110], [420 * open, 0.75, 130], [820 * open, 0.3, 200]]).map((much, n) => much / (1 + n * 0.06));
const stones = (tape: Recorder, count: number, at: number, time: number, [low, high]: readonly [number, number], much = 1, thick = 1) => tape.many(count, at, time, (t) => { const { some } = tape, size = some(0, 1) ** 2, tone = high - (high - low) * size; tape.ring(t, [[tone, 1, 0.03 + size * 0.05], [tone * 1.53, 0.5, 0.025 + size * 0.03], [tone * 2.31, 0.24, 0.016]], { much: much * (0.25 + size * 0.75) * some(0.4, 1), touch: 1.2 + size * 2, pan: some(-0.8, 0.8) }); tape.hiss(t, 0.02 + size * 0.05, [tone * 1.4, tone, tone * 0.6], { much: much * 0.35 * size, narrow: 0.7, attack: 0.05, pan: some(-0.8, 0.8) }); }, thick);

export const RECIPES: Record<string, Recipe> = {
  // The table
  river: { seconds: 0.24, takes: 12, make(tape) { land(tape, 0.003, 1, { hard: tape.some(0.5, 0.75) }); tape.walls(0.07); } },
  hand: { seconds: 0.2, takes: 12, make(tape) { land(tape, 0.003, 1, { hard: 0.3, top: 0.75, block: 0.7, mat: 1.3 }); if (tape.luck.next() > 0.35) touch(tape, tape.some(0.02, 0.05), 0.16); tape.walls(0.06); } },
  wall: { seconds: 0.18, takes: 8, make(tape) { touch(tape, 0.003, 1); tape.ring(0.003, struck(tape, TOP, 1, 0.07), { touch: 1.6 }); if (tape.luck.next() > 0.5) touch(tape, tape.some(0.03, 0.06), 0.3); tape.walls(0.06); } },
  heavy: { seconds: 0.34, takes: 6, make(tape) { land(tape, 0.003, 1, { hard: 0.9, top: 1.8, size: 0.93 }); tape.ring(0.003, [[128, 0.3, 0.18], [186, 0.3, 0.15]], { touch: 3 }); tape.hiss(0.01, 0.16, [700, 360, 200], { much: 0.3, attack: 0.08, fall: 2 }); tape.walls(0.09, [9, 46]); } },
  pull: { seconds: 0.2, takes: 6, make(tape) { rub(tape, 0, tape.some(0.14, 0.19)); touch(tape, 0.012, 0.3); tape.pass({ high: 3600 }); } },
  sort: { seconds: 0.5, takes: 5, make(tape) { const count = 5 + Math.floor(tape.luck.next() * 3); rub(tape, 0, 0.34, 0.5); tape.many(count, 0.03, 0.34, (at, i, x) => { touch(tape, at, tape.some(0.35, 0.7), x - 0.5); if (i % 2) land(tape, at + 0.01, 0.3, { hard: 0.3 }, x - 0.5); }); tape.walls(0.05); } },
  shuffle: { seconds: 2.3, takes: 3, make(tape) {
    // Hands that move in circles: the noise of many tiles swells and sinks three times.
    const { some } = tape; tape.hiss(0, 2.1, [620, 900, 560], { much: 0.28, wide: true, gust: 0.7, often: 7, attack: 0.2, fall: 1 });
    tape.many(150, 0.02, 1.95, (at) => { const turn = 0.35 + 0.65 * Math.sin(at * 5.2) ** 2, soft = Math.min(1, at * 5) * Math.min(1, (2.15 - at) * 2.4); if (some(0, 1) < turn + 0.15) { const pan = Math.sin(at * 5.2 + some(-0.9, 0.9)) * 0.7; if (some(0, 1) > 0.25) touch(tape, at, some(0.12, 0.6) * soft, pan); else land(tape, at, some(0.15, 0.5) * soft, { hard: 0.35 }, pan); } }); tape.walls(0.08);
  } },
  stack: { seconds: 0.42, takes: 4, make(tape) { rub(tape, 0, 0.14, 0.5); tape.many(3, 0.1, 0.07, (at, i) => touch(tape, at, 0.5 + i * 0.1, (i - 1) * 0.25)); land(tape, 0.19, 0.8, { hard: 0.45, top: 1.2 }); tape.walls(0.07); } },
  flip: { seconds: 0.5, takes: 4, make(tape) { rub(tape, 0, 0.13, 0.7); tape.hiss(0.1, 0.13, [500, 1100, 700], { much: 0.14, narrow: 0.9 }); land(tape, 0.235, 1, { hard: 0.55 }); touch(tape, 0.252, 0.3); tape.walls(0.07); } },
  stick: { seconds: 0.85, takes: 3, make(tape) {
    // A thin stick of bone slides, rolls over once and lies still.
    tape.hiss(0, 0.52, [900, 1900, 1100], { much: 0.34, narrow: 1.2, attack: 0.25, fall: 1.3, gust: 0.6, often: 30 }); tape.hiss(0, 0.5, [380, 640, 400], { much: 0.2, attack: 0.3 });
    for (const [at, much] of [[0.004, 0.45], [0.53, 1], [0.6, 0.42], [0.645, 0.18]]) tape.ring(at, struck(tape, [[1420, 1, 0.045], [2260, 0.5, 0.032], [3350, 0.22, 0.02]], 1, 0.6), { much, touch: 0.8 }); tape.ring(0.53, struck(tape, TOP, 1.1, 0.1), { touch: 1.6 }); tape.walls(0.06);
  } },
  sticks: { seconds: 0.3, takes: 6, make(tape) { rub(tape, 0, 0.1, 0.25); tape.many(2, 0.03, 0.07, (at, i) => tape.ring(at, struck(tape, [[1540, 1, 0.04], [2420, 0.45, 0.028], [3500, 0.16, 0.018]], tape.some(0.95, 1.1), 0.6), { much: i ? 0.5 : 1, touch: 0.8, pan: i * 0.3 - 0.15 })); tape.walls(0.05); } },
  dice: { seconds: 1.1, takes: 2, make(tape) { const { some } = tape; let at = 0.01, gap = 0.09; for (let i = 0; i < 9; i++) { for (const pan of [-0.2, 0.25]) { tape.ring(at + some(0, 0.02), struck(tape, [[2150, 1, 0.022], [3080, 0.5, 0.016], [960, 0.4, 0.03]], some(0.92, 1.1), 0.6), { much: 0.9 ** (i * 2), touch: 0.4, pan }); tape.ring(at, struck(tape, TOP, 1.15, 0.12), { much: 0.86 ** (i * 2), touch: 1.8, pan }); } at += gap * some(0.8, 1.1); gap *= i < 3 ? 1 : 1.1; } tape.walls(0.08); } },
  ready: { seconds: 0.34, takes: 2, make(tape) { tape.ring(0, [[587, 1, 0.16], [1172, 0.3, 0.09], [1630, 0.14, 0.05], [294, 0.4, 0.12]], { touch: 1.6 }); tape.walls(0.08); } },
  // A hollow stalk and a wooden fish of a temple
  bamboo: { seconds: 0.5, takes: 5, make(tape, size) { const k = (size || 60) / 60; tape.ring(0, [[410 * k, 1, 0.13], [655 * k, 0.8, 0.1], [1130 * k, 0.45, 0.06], [1890 * k, 0.18, 0.035]].map(([tone, much, long]) => [tone * tape.some(0.97, 1.03), much, long] as const), { touch: 1.3 }); tape.hiss(0, 0.03, [1700, 1100, 600], { much: 0.2, attack: 0.05 }); tape.walls(0.16, [12, 70]); } },
  block: { seconds: 0.4, takes: 2, make(tape, size) { const k = (size || 60) / 60; tape.ring(0, [[390 * k, 1, 0.14], [640 * k, 0.6, 0.1], [1080 * k, 0.24, 0.05]], { touch: 1.4 }); tape.walls(0.12, [12, 60]); } },

  // Drums. All of them have enough above 200 Hz for the small loudspeaker of a phone.
  taiko: { seconds: 1.9, takes: 3, make(tape, size) { const k = (size || 60) / 60; tape.drum(0, 74 * k, { long: 1.4, slap: 1.1, much: 0.8, drop: 0.5 }); tape.drum(0, 148 * k, { long: 0.7, much: 0.5, slap: 0 }); tape.ring(0, [[262 * k, 1, 0.24], [395 * k, 0.9, 0.18], [610 * k, 0.6, 0.12], [880 * k, 0.3, 0.07]], { touch: 1.5 }); tape.walls(0.2, [18, 90], 1100); } },
  tap: { seconds: 0.6, takes: 3, make(tape, size) { const k = (size || 60) / 60; tape.drum(0, 168 * k, { long: 0.34, slap: 0.35, drop: 0.24 }); tape.ring(0, [[370 * k, 0.6, 0.13], [520 * k, 0.5, 0.1], [820 * k, 0.3, 0.06]], { touch: 1.3 }); tape.walls(0.12, [14, 60], 1500); } },
  heart: { seconds: 0.9, make(tape) { for (const [at, much] of [[0, 1], [0.26, 0.7]]) { tape.drum(at, 62, { much, long: 0.34, slap: 0.05, drop: 0.3 }); tape.ring(at, [[142, 0.8, 0.16], [226, 0.6, 0.12], [340, 0.3, 0.08]], { much, touch: 3.4 }); } } },

  // Strings that are plucked, struck or bowed
  koto: { seconds: (n) => n < 55 ? 3.4 : 2.7, takes: 2, make(tape, note) { const tone = hz(note); tape.pluck(0, tone, note < 55 ? 3.2 : 2.5, { bright: 0.46, where: 0.13, bend: 0.16 }); tape.ring(0, [[215, 0.07, 0.09], [405, 0.05, 0.07]], { touch: 2 }); tape.pass({ high: 7000, low: 60 }); } },
  lute: { seconds: 1.8, takes: 2, make(tape, note) { tape.pluck(0, hz(note), 1.5, { bright: 0.62, where: 0.21, bend: 0.3 }); tape.ring(0, [[310, 0.12, 0.07], [690, 0.07, 0.04]], { touch: 1.4 }); tape.pass({ high: 6000, low: 70 }); } },
  piano: { seconds: (n) => n < 55 ? 4.6 : 3.6, make(tape, note) {
    // A hammer with soft felt: three strings that are not quite in tune, whose tones are a little too wide.
    const tone = hz(note), long = note < 55 ? 5.4 : 4.2 - (note - 55) * 0.05, modes: Mode[] = []; for (let n = 1; n <= 11; n++) { const own = tone * n * Math.sqrt(1 + 0.00035 * n * n), much = Math.exp(-(n - 1) * (0.55 + (note - 40) * 0.012)) * Math.abs(Math.sin(n * Math.PI * 0.12)) * 2.6; if (own < 7000) modes.push([own * 0.9996, much, long / (1 + n * 0.32)], [own * 1.0005, much * 0.7, long * 1.3 / (1 + n * 0.32)]); }
    tape.ring(0, modes, { touch: 3.4, pan: (note - 62) / 60 }); tape.ring(0, [[98, 0.05, 0.1], [174, 0.06, 0.08]], { touch: 5 }); tape.hiss(0, 0.03, [500, 320, 200], { much: 0.05, attack: 0.1 });
  } },
  strings: { seconds: 4.6, make(tape, note) { const tone = hz(note); tape.hold(0, tone, 4.6, note < 50 ? DARK : SILK, { voices: 6, apart: 11, vibrato: 11, beat: 5.3, attack: 0.9, release: 1.5, spread: 0.7 }); tape.hiss(0, 4.5, [tone * 3, tone * 3.2, tone * 3], { much: 0.018, wide: true, attack: 0.3 }); tape.pass({ high: note < 50 ? 1700 : 3600, low: 45 }); } },
  swell: { seconds: 2.6, make(tape, note) { tape.hold(0, hz(note), 2.6, SILK, { voices: 6, apart: 12, vibrato: 10, beat: 5.6, attack: 2, release: 0.5, spread: 0.7 }); tape.pass({ high: 4200, low: 45 }); } },
  tremble: { seconds: 3, make(tape, note) { for (let i = 0; i < 40; i++) tape.hold(i * 0.072, hz(note), 0.1, DARK, { voices: 3, apart: 12, attack: 0.03, release: 0.05, much: Math.sin(Math.PI * (i + 1) / 42) * tape.some(0.8, 1), spread: 0.5 }); tape.pass({ high: 1800, low: 45 }); } },
  horn: { seconds: 3.4, make(tape, note) { const tone = hz(note); tape.hold(0, tone, 3.4, HORN, { voices: 4, apart: 9, vibrato: 4, beat: 4.6, attack: 0.42, release: 1.3, spread: 0.5 }); tape.hold(0, tone / 2, 3.4, DARK, { voices: 2, apart: 6, much: 0.5, attack: 0.5, release: 1.4 }); tape.pass({ high: 1900, low: 45 }); } },
  choir: { seconds: 4.4, make(tape, note) { const tone = hz(note); tape.hold(0, tone, 4.4, mouth(tone), { voices: 8, apart: 16, vibrato: 16, beat: 5, attack: 1, release: 1.6, spread: 0.9 }); tape.hiss(0, 4.2, [640, 700, 600], { much: 0.05, narrow: 2, wide: true, attack: 0.35 }); tape.pass({ high: 3200, low: 80 }); } },
  // A flute of bamboo: the tone begins a little low, and breath is always part of it.
  flute: { seconds: 3, make(tape, note) { const tone = hz(note); tape.hold(0, tone, 2.9, REED, { vibrato: 24, beat: 4.7, attack: 0.16, release: 0.9, bend: [[0, 0.962], [0.07, 1], [1, 0.998]], swell: 0.35 }); tape.hiss(0, 2.8, [tone * 2, tone * 2.1, tone * 2], { much: 0.11, narrow: 2.4, attack: 0.05, fall: 1 }); tape.hiss(0, 0.16, [1400, 1900, 1200], { much: 0.16, attack: 0.2 }); tape.pass({ high: 5200, low: 120 }); } },
  trill: { seconds: 1.1, takes: 2, make(tape, note) { tape.hold(0, hz(note), 1, REED, { attack: 0.05, release: 0.4, bend: [[0, 1], [0.12, 1.122], [0.22, 1], [0.33, 1.122], [0.45, 1], [1, 0.99]] }); tape.hiss(0, 0.9, [hz(note) * 2, hz(note) * 2, hz(note) * 2], { much: 0.1, narrow: 2, attack: 0.1 }); tape.pass({ high: 5000 }); } },

  // Bells. Their partials are those of bronze, and the lowest one goes on for long.
  bell: { seconds: 5, make(tape, note) { const tone = hz(note); tape.ring(0, [[tone * 0.5, 0.5, 5.5], [tone, 1, 4.6], [tone * 1.006, 0.5, 4.6], [tone * 1.19, 0.34, 3], [tone * 1.5, 0.26, 2.4], [tone * 2.01, 0.3, 2], [tone * 2.66, 0.13, 1.1], [tone * 3.4, 0.07, 0.6]], { touch: 2 }); tape.pass({ high: 3600 }); } },
  rin: { seconds: 3.4, make(tape, note) { const tone = hz(note); tape.ring(0, [[tone, 1, 3.6], [tone * 1.003, 0.6, 3.6], [tone * 2.74, 0.26, 1.5], [tone * 5.2, 0.05, 0.5]], { touch: 1.6 }); tape.pass({ high: 6000 }); } },
  jade: { seconds: 1.5, takes: 2, make(tape, note) { const tone = hz(note); tape.ring(0, [[tone, 1, 0.9], [tone * 2.57, 0.3, 0.34], [tone * 4.1, 0.08, 0.14]], { touch: 1 }); tape.walls(0.2, [15, 90], 3000); } },
  dust: { seconds: 2.2, takes: 2, make(tape) { const { some } = tape; tape.many(34, 0, 1.6, (at, i, x) => tape.ring(at, [[some(1500, 3600), 1, some(0.1, 0.3)]], { much: some(0.1, 0.5) * (1 - x * 0.7), touch: 0.9, pan: some(-0.9, 0.9) }), 1.5); tape.hiss(0, 1.9, [3600, 2600, 1800], { much: 0.12, wide: true, attack: 0.1, fall: 2 }); tape.pass({ high: 5200 }); } },

  // Air
  wind: { seconds: 6, takes: 2, make(tape, high) { const k = (high || 60) / 60; tape.hiss(0, 6, [240 * k, 430 * k, 260 * k], { narrow: 1.3, wide: true, attack: 0.35, fall: 1, gust: 0.75, often: 1.3 }); tape.hiss(0.3, 5.6, [620 * k, 980 * k, 560 * k], { much: 0.42, narrow: 2.6, wide: true, attack: 0.4, fall: 1.1, gust: 0.9, often: 1 }); } },
  gale: { seconds: 5, takes: 2, make(tape) { tape.hiss(0, 5, [300, 760, 340], { narrow: 1.2, wide: true, attack: 0.3, fall: 1.1, gust: 0.8, often: 2.4 }); tape.hiss(0.2, 4.6, [900, 1900, 1000], { much: 0.34, narrow: 1.8, wide: true, attack: 0.35, gust: 0.9, often: 3 }); tape.hiss(0, 5, [110, 190, 120], { much: 0.7, narrow: 0.8, wide: true, attack: 0.3, gust: 0.5, often: 1.5 }); } },
  rush: { seconds: 1.5, takes: 3, make(tape) { tape.hiss(0, 1.45, [260, 1250, 420], { narrow: 0.9, wide: true, attack: 0.42, fall: 1.7 }); tape.hiss(0.05, 1.3, [140, 420, 160], { much: 0.6, wide: true, attack: 0.45, fall: 1.6 }); tape.pass({ high: 3400 }); } },
  gather: { seconds: 1.5, takes: 2, make(tape) { tape.hiss(0, 1.45, [180, 640, 2100], { narrow: 1, wide: true, attack: 0.9, fall: 1.2 }); tape.hold(0, 73, 1.45, DARK, { voices: 3, apart: 14, attack: 1.2, release: 0.12, much: 0.34, bend: [[0, 1], [1, 1.5]] }); } },
  cloud: { seconds: 3, takes: 2, make(tape) { tape.hiss(0, 3, [180, 420, 240], { narrow: 0.7, wide: true, attack: 0.4, fall: 1.4 }); tape.hiss(0.2, 2.6, [700, 1400, 600], { much: 0.2, narrow: 0.8, wide: true, attack: 0.5, fall: 1.4 }); tape.pass({ high: 3000 }); } },
  wing: { seconds: 1, takes: 4, make(tape) { const { some } = tape; tape.hiss(0, 0.62, [190, 620 * some(0.9, 1.1), 210], { narrow: 1, attack: 0.5, fall: 1.5, wide: true }); tape.many(14, 0.12, 0.34, (at) => tape.hiss(at, some(0.03, 0.07), [900, 1700, 700], { much: 0.16, pan: some(-0.6, 0.6) })); tape.hiss(0.28, 0.5, [420, 260, 150], { much: 0.5, attack: 0.15, fall: 2 }); tape.pass({ high: 3400 }); } },
  cloth: { seconds: 1.2, takes: 3, make(tape) { const { some } = tape; tape.many(5, 0, 0.8, (at) => { tape.hiss(at, some(0.1, 0.22), [420, some(900, 1500), 380], { much: some(0.4, 1), narrow: 0.8, attack: 0.25, pan: some(-0.5, 0.5) }); tape.hiss(at + 0.03, 0.05, [240, 180, 120], { much: 0.5, attack: 0.2 }); }); tape.pass({ high: 3200 }); } },
  leaves: { seconds: 3, takes: 2, make(tape) { const { some } = tape; tape.hiss(0, 3, [1500, 2600, 1700], { much: 0.22, narrow: 0.7, wide: true, attack: 0.35, gust: 0.8, often: 4 }); tape.many(90, 0, 2.7, (at, i, x) => tape.hiss(at, some(0.012, 0.045), [some(1400, 3400), 1900, 1100], { much: some(0.1, 0.6) * Math.sin(Math.PI * Math.min(1, x + 0.08)), narrow: 1.4, attack: 0.1, pan: some(-0.9, 0.9) })); tape.pass({ high: 5200 }); } },
  // Far birds: short soft whistles, each with a turn of its own
  birds: { seconds: 2.6, takes: 2, make(tape) { const { some } = tape; for (const [from, pan, tone] of [[0.1, -0.6, 2050], [1.25, 0.5, 1720]] as const) for (let i = 0; i < 4; i++) tape.hold(from + i * some(0.15, 0.22), tone * some(0.92, 1.1), 0.15, [1, 0.06], { much: some(0.4, 1), attack: 0.04, release: 0.08, pan, bend: [[0, 0.9], [0.4, some(1.08, 1.25)], [1, 0.95]] }); tape.walls(0.3, [40, 190], 2000); tape.pass({ high: 3400 }); } },

  // Earth and stone
  rumble: { seconds: 4, takes: 2, make(tape) { tape.hiss(0, 4, [70, 120, 60], { narrow: 0.7, wide: true, attack: 0.35, fall: 1.1, gust: 0.5, often: 9 }); tape.hiss(0, 4, [210, 340, 190], { much: 0.6, narrow: 0.8, wide: true, attack: 0.35, fall: 1.2, gust: 0.8, often: 14 }); stones(tape, 26, 0.3, 3, [130, 420], 0.3); tape.pass({ high: 1800 }); } },
  thud: { seconds: 1.5, takes: 3, make(tape, size) { const k = (size || 60) / 60; tape.ring(0, [[62 * k, 0.6, 0.6], [103 * k, 0.8, 0.48], [172 * k, 1, 0.36], [284 * k, 0.95, 0.27], [450 * k, 0.75, 0.19], [690 * k, 0.4, 0.12]], { touch: 2 }); tape.hiss(0, 0.5, [620 * k, 300 * k, 120], { much: 1.1, attack: 0.03, fall: 2.6, wide: true }); stones(tape, 12, 0.06, 0.9, [260, 900], 0.3, 1.6); tape.walls(0.25, [20, 120], 1000); } },
  grind: { seconds: 1.9, takes: 3, make(tape) {
    // Stone on stone sticks and slips, many times a second.
    const { some } = tape; tape.hiss(0, 1.85, [240, 420, 260], { much: 0.8, narrow: 1.1, wide: true, attack: 0.15, fall: 0.7, gust: 0.9, often: 26 }); tape.hiss(0, 1.8, [800, 1150, 700], { much: 0.28, narrow: 1.3, wide: true, attack: 0.2, fall: 0.8, gust: 1, often: 34 }); tape.many(46, 0, 1.7, (at) => tape.ring(at, [[some(90, 180), 1, 0.06], [some(280, 560), 0.5, 0.04]], { much: some(0.1, 0.4), touch: 4, pan: some(-0.4, 0.4) }));
  } },
  crack: { seconds: 1, takes: 4, make(tape) { const { some } = tape; tape.hiss(0, 0.05, [1900, 1200, 500], { attack: 0.03, fall: 2, much: 0.9 }); tape.ring(0, [[240, 0.8, 0.13], [395, 0.7, 0.1], [710, 0.5, 0.07], [1260, 0.25, 0.04]], { touch: 1.2 }); stones(tape, 9, 0.02, 0.2, [300, 1300], 0.6, 1.4); stones(tape, 14, 0.15, 0.7, [500, 2200], 0.2, 1.3); tape.pass({ low: some(50, 60), high: 5200 }); tape.walls(0.2, [14, 80], 1700); } },
  gravel: { seconds: 2, takes: 3, make(tape) { stones(tape, 80, 0, 1.7, [420, 2600], 0.8, 1.5); tape.hiss(0, 1.8, [900, 600, 380], { much: 0.16, wide: true, attack: 0.08, fall: 1.8 }); tape.pass({ high: 4600 }); } },
  lock: { seconds: 0.9, takes: 3, make(tape) { const { some } = tape; for (const [at, much] of [[0, 0.5], [0.13, 1]]) { tape.ring(at, [[176, 0.8, 0.22], [391, 0.9, 0.3], [648, 0.6, 0.24], [1013, 0.36, 0.17], [1570, 0.18, 0.1]].map(([tone, strong, long]) => [tone * some(0.98, 1.02), strong, long] as const), { much, touch: 1.7 }); tape.hiss(at, 0.05, [900, 600, 300], { much: much * 0.5, attack: 0.05 }); } tape.walls(0.25, [18, 110], 1400); } },

  // Ice and glass
  frost: { seconds: 2.6, takes: 2, make(tape) { const { some } = tape; tape.many(110, 0, 2.3, (at, i, x) => tape.ring(at, [[some(1500, 3900), 1, some(0.012, 0.05)]], { much: some(0.05, 0.5) * (0.4 + x), touch: 0.8, pan: some(-0.9, 0.9) })); tape.hiss(0, 2.5, [1500, 2600, 3000], { much: 0.1, narrow: 1.1, wide: true, attack: 0.5, gust: 0.7, often: 12 }); tape.pass({ high: 5000 }); } },
  icebreak: { seconds: 2.4, takes: 2, make(tape) { const { some } = tape; tape.ring(0, [[92, 0.4, 0.7], [158, 0.6, 0.5], [283, 0.8, 0.36], [541, 0.7, 0.24], [930, 0.4, 0.14]], { touch: 1.4 }); tape.hold(0, 410, 0.5, DARK, { much: 0.18, attack: 0.01, release: 0.4, bend: [[0, 1], [0.3, 0.5], [1, 0.34]] }); tape.hiss(0, 0.12, [2300, 1500, 700], { attack: 0.03, fall: 2, much: 0.6 }); tape.many(30, 0.05, 1.7, (at, i, x) => { const tone = some(900, 3300); tape.ring(at, [[tone, 1, 0.12], [tone * 2.3, 0.2, 0.05]], { much: some(0.08, 0.4) * (1 - x * 0.6), touch: 0.9, pan: some(-0.8, 0.8) }); }, 1.6); tape.walls(0.3, [25, 160], 1900); tape.pass({ high: 5600 }); } },
  crystal: { seconds: 2.4, takes: 2, make(tape, note) { const tone = hz(note); tape.ring(0, [[tone, 1, 1.9], [tone * 1.004, 0.5, 1.9], [tone * 2.32, 0.24, 0.8], [tone * 3.9, 0.06, 0.3]], { touch: 1.2 }); tape.walls(0.25, [20, 130], 3200); } },

  // Water
  drop: { seconds: 0.7, takes: 5, make(tape) { const tone = tape.some(620, 980); tape.hold(0.004, tone, 0.14, [1, 0.05], { attack: 0.004, release: 0.12, bend: [[0, 0.72], [1, 1.5]] }); tape.hold(0.05, tone * 1.3, 0.09, [1], { much: 0.35, attack: 0.004, release: 0.08, bend: [[0, 0.8], [1, 1.5]] }); tape.hiss(0, 0.03, [1500, 2200, 1200], { much: 0.14, attack: 0.1 }); tape.walls(0.34, [30, 170], 2200); } },
  ripple: { seconds: 3, takes: 2, make(tape) { const { some } = tape; tape.hiss(0, 3, [320, 620, 330], { much: 0.5, wide: true, attack: 0.35, gust: 0.7, often: 3 }); tape.many(26, 0, 2.6, (at) => tape.hold(at, some(320, 900), some(0.05, 0.12), [1], { much: some(0.05, 0.28), attack: 0.02, release: 0.05, bend: [[0, 0.8], [1, 1.35]], pan: some(-0.8, 0.8) })); } },
  wave: { seconds: 3.2, takes: 2, make(tape) { const { some } = tape; tape.hiss(0, 3.1, [200, 900, 260], { narrow: 0.6, wide: true, attack: 0.28, fall: 1.8 }); tape.hiss(0.3, 2.6, [1100, 2200, 800], { much: 0.4, narrow: 0.7, wide: true, attack: 0.2, fall: 2 }); tape.ring(0.5, [[76, 0.9, 0.6], [141, 0.7, 0.4], [233, 0.4, 0.3]], { touch: 8 }); tape.many(40, 0.7, 2, (at, i, x) => tape.hold(at, some(500, 1500), some(0.03, 0.08), [1], { much: some(0.04, 0.22) * (1 - x * 0.6), attack: 0.01, release: 0.04, bend: [[0, 0.8], [1, 1.4]], pan: some(-0.9, 0.9) })); } },

  // Fire
  fire: { seconds: 4, takes: 2, make(tape) { const { some } = tape; tape.hiss(0, 4, [150, 290, 160], { narrow: 0.8, wide: true, attack: 0.25, fall: 1.1, gust: 0.7, often: 8 }); tape.hiss(0, 4, [520, 820, 480], { much: 0.3, narrow: 0.8, wide: true, attack: 0.3, fall: 1.1, gust: 0.8, often: 12 }); tape.many(46, 0.1, 3.5, (at) => { const tone = some(700, 2400); tape.ring(at, [[tone, 1, 0.012], [tone * 1.7, 0.4, 0.008]], { much: some(0.1, 0.9) ** 2, touch: 0.9, pan: some(-0.8, 0.8) }); }); } },
  flare: { seconds: 1.9, takes: 2, make(tape) { const { some } = tape; tape.hiss(0, 1.85, [170, 620, 190], { narrow: 0.7, wide: true, attack: 0.18, fall: 1.9 }); tape.hiss(0, 1.3, [700, 1700, 600], { much: 0.4, wide: true, attack: 0.16, fall: 2 }); tape.many(20, 0.2, 1.5, (at) => tape.ring(at, [[some(700, 2200), 1, 0.012]], { much: some(0.1, 0.5), touch: 0.9, pan: some(-0.8, 0.8) })); tape.pass({ high: 3600 }); } },

  // Steel, paper and ink
  armour: { seconds: 1, takes: 4, make(tape) { const { some } = tape; tape.many(13, 0, 0.6, (at) => { const tone = some(620, 1500); tape.ring(at, [[tone, 1, 0.07], [tone * 1.47, 0.7, 0.055], [tone * 2.09, 0.35, 0.035], [tone * 2.9, 0.14, 0.02]], { much: some(0.15, 0.7), touch: 0.5, pan: some(-0.5, 0.5) }); }); tape.hiss(0, 0.6, [400, 900, 420], { much: 0.2, gust: 0.9, often: 20 }); tape.ring(0.05, [[150, 0.5, 0.12]], { touch: 5 }); tape.pass({ high: 4200 }); tape.walls(0.2, [16, 90], 1700); } },
  unsheathe: { seconds: 1.9, takes: 1, make(tape) { const { some } = tape; tape.hiss(0, 1.1, [1100, 2000, 2700], { much: 0.42, narrow: 2.2, attack: 0.5, fall: 1, gust: 0.5, often: 60 }); tape.hiss(0, 1, [420, 700, 800], { much: 0.34, narrow: 1.2, attack: 0.4, gust: 0.7, often: 30 }); tape.ring(1.02, [[1244, 1, 0.9], [1871, 0.55, 0.7], [2803, 0.24, 0.45], [3620, 0.1, 0.3], [617, 0.5, 0.4]].map(([tone, much, long]) => [tone * some(0.99, 1.01), much * 0.34, long] as const), { touch: 1 }); tape.walls(0.25, [20, 130], 2400); tape.pass({ high: 5200 }); } },
  slash: { seconds: 2.2, takes: 1, make(tape) { tape.hiss(0, 0.34, [420, 1900, 520], { much: 1.1, narrow: 0.8, attack: 0.55, fall: 2.4, wide: true }); tape.ring(0.17, [[70, 0.5, 0.9], [121, 0.7, 0.6], [207, 0.9, 0.45], [356, 0.8, 0.32], [590, 0.5, 0.2]], { touch: 2 }); tape.hiss(0.16, 1.2, [900, 380, 140], { much: 1.5, attack: 0.04, fall: 2.6, wide: true }); tape.ring(0.17, [[931, 0.16, 1.4], [1397, 0.09, 1.1], [2210, 0.03, 0.6]], { touch: 1.6 }); tape.walls(0.3, [26, 170], 1300); tape.pass({ high: 5200 }); } },
  brush: { seconds: 0.62, takes: 7, make(tape) { const { some } = tape, long = some(0.34, 0.55); tape.hiss(0, long, [700, some(1400, 2000), 620], { much: 0.8, narrow: 0.8, attack: 0.25, fall: 1.3, gust: 0.7, often: 46 }); tape.hiss(0, long * 0.9, [240, 420, 220], { much: 0.6, attack: 0.15, fall: 1.4 }); tape.many(16, 0, long * 0.9, (at) => tape.hiss(at, 0.014, [some(1400, 2600), 1500, 900], { much: 0.2, narrow: 1.4, attack: 0.1 })); tape.pass({ high: 4200 }); } },
  ink: { seconds: 2.4, takes: 2, make(tape) { const { some } = tape; tape.hiss(0, 2.3, [300, 520, 260], { much: 0.6, narrow: 1, wide: true, attack: 0.25, gust: 0.6, often: 4 }); tape.many(20, 0, 1.9, (at) => tape.hold(at, some(190, 520), some(0.06, 0.16), [1, 0.1], { much: some(0.1, 0.4), attack: 0.02, release: 0.06, bend: [[0, 0.85], [1, 1.25]], pan: some(-0.7, 0.7) })); } },
  paper: { seconds: 1.3, takes: 3, make(tape) { const { some } = tape; tape.hiss(0, 1.1, [900, 1700, 1000], { much: 0.35, narrow: 0.7, wide: true, attack: 0.3, gust: 0.9, often: 16 }); tape.many(26, 0, 1, (at) => tape.hiss(at, some(0.01, 0.04), [some(1300, 3000), 1900, 1000], { much: some(0.1, 0.55), attack: 0.08, pan: some(-0.6, 0.6) })); tape.pass({ high: 4600 }); } },
  seal: { seconds: 1.8, takes: 1, make(tape) { tape.ring(0, [[78, 0.5, 0.5], [134, 0.8, 0.4], [226, 1, 0.3], [388, 0.9, 0.22], [640, 0.6, 0.14], [1010, 0.25, 0.08]], { touch: 1.7 }); tape.hiss(0, 0.16, [1000, 560, 260], { much: 0.6, attack: 0.04, fall: 2.2 }); tape.hiss(0.03, 0.8, [1700, 1100, 700], { much: 0.16, wide: true, attack: 0.08, fall: 2.2, gust: 0.7, often: 20 }); tape.walls(0.26, [20, 120], 1100); } },
  petal: { seconds: 1, takes: 5, make(tape) { const { some } = tape; tape.hiss(0, 0.85, [480, 1250 * some(0.9, 1.1), 620], { much: 0.6, narrow: 0.8, wide: true, attack: 0.4, fall: 1.6 }); tape.many(7, 0.08, 0.5, (at) => tape.hiss(at, 0.03, [1500, 1900, 1100], { much: 0.14, pan: some(-0.5, 0.5) })); tape.pass({ high: 3400 }); } },

  // Creatures. Every one of them comes from the chest and never screams.
  roar: { seconds: 3, takes: 2, make(tape, low) {
    const tone = hz(low || 33), open = 0.8 + ((low || 33) - 28) * 0.05; for (const [k, much] of [[1, 1], [1.498, 0.5], [0.5, 0.5]] as const) tape.hold(0, tone * k, 2.9, chest(tone * k, open), { much, voices: 3, apart: 34, attack: 0.35, release: 1.5, bend: [[0, 0.78], [0.22, 1.12], [0.55, 1], [1, 0.7]], rough: 0.5, often: 23 * k, spread: 0.5, vibrato: 30, beat: 3.1 });
    tape.hiss(0.05, 2.7, [170, 430 * open, 150], { much: 0.55, narrow: 1, wide: true, attack: 0.25, fall: 1.5, gust: 0.7, often: 24 }); tape.pass({ high: 1500, low: 40 });
  } },
  growl: { seconds: 1.9, takes: 2, make(tape, low) { const tone = hz(low || 36); tape.hold(0, tone, 1.85, chest(tone, 1.1), { voices: 2, apart: 40, attack: 0.12, release: 0.8, bend: [[0, 0.9], [0.3, 1.1], [1, 0.74]], rough: 0.85, often: 31 }); tape.hiss(0, 1.7, [320, 620, 260], { much: 0.6, narrow: 1, attack: 0.15, gust: 0.9, often: 31 }); tape.pass({ high: 1900, low: 50 }); } },
  /** The call of a great bird, sung rather than cried */
  call: { seconds: 2.4, takes: 2, make(tape, note) { const tone = hz(note || 74); tape.hold(0, tone, 2.2, [1, 0.3, 0.14, 0.05], { attack: 0.18, release: 1.1, vibrato: 42, beat: 5.8, bend: [[0, 0.75], [0.25, 1], [0.6, 1.06], [1, 0.84]], voices: 2, apart: 9 }); tape.hiss(0, 2, [tone * 1.5, tone * 2, tone * 1.5], { much: 0.16, narrow: 2, attack: 0.2 }); tape.walls(0.4, [60, 260], 2000); tape.pass({ high: 3800 }); } },

  // The room itself. Both are as long as nobody can hear them return.
  air: { seconds: 14, make(tape) { tape.hiss(0, 14, [130, 150, 130], { narrow: 0.6, wide: true, attack: 0.15, fall: 0.5, gust: 0.25, often: 0.5 }); tape.hiss(0, 14, [420, 460, 410], { much: 0.14, narrow: 0.7, wide: true, attack: 0.15, fall: 0.5, gust: 0.3, often: 0.7 }); } },
  far: { seconds: 16, make(tape) { tape.hiss(0, 16, [260, 360, 270], { narrow: 1.6, wide: true, attack: 0.3, fall: 0.8, gust: 0.9, often: 0.6 }); tape.hiss(0, 16, [560, 720, 540], { much: 0.2, narrow: 2.6, wide: true, attack: 0.3, fall: 0.8, gust: 1, often: 0.5 }); } },
};
/** How many recordings there are of a sound. */
export const takesOf = (name: string) => RECIPES[name.split("/")[0]]?.takes ?? 1;
/** Records one sound, such as `river` or `koto/62`. */
export function record(name: string, take = 0): Tape {
  const [kind, param] = name.split("/"), recipe = RECIPES[kind]; if (!recipe) throw new Error(`There is no sound called ${name}.`);
  let seed = take * 7919 + 17; for (const sign of name) seed = (seed * 31 + sign.charCodeAt(0)) | 0;
  const tape = createTape(typeof recipe.seconds === "number" ? recipe.seconds : recipe.seconds(Number(param)), seed); recipe.make(tape, Number(param) || 0, take);
  return tape.done(recipe.loud);
}
