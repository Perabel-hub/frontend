import { useEffect, useRef, useState } from "react";
import { changes, type MahjongCue, type TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";
import { createScorePlayer, instruments, type Note } from "@/features/perabel/games/table-game/score";
import { useTableSound, type TableSound } from "@/features/perabel/games/table-game/table-sound";

type Play = Note<Parlour>;
type Parlour = ReturnType<typeof parlour>;
/** The steps of the old tuning that is heard in all of it: d, e flat, g, a, b flat. */
const IN = [147, 156, 196, 220, 233, 294, 311, 392, 440, 466, 587, 622, 784, 880];

/**
 * The instruments of a mahjong parlour at night, on top of those that every table has: tiles of resin on felt, drums, temple bells, strings, bamboo, a brush on paper.
 * What is heard often stays low and dry, because high and sharp sounds tire the ear.
 */
export function parlour(sound: TableSound, side: number, much: number) {
  sound.synth.room(1.7, 0.5);
  const base = instruments(sound, side, much), { tone, air, many, some } = base;
  const bar = (parts: readonly (readonly [number, number])[], ms: number, loud: number, at: number, far: number, pan = 0) => { for (const [hz, part] of parts) tone(hz, hz * 0.995, ms * (0.3 + 0.7 * part), loud * part, { at, far, pan }); };
  const made = {
    ...base,
    /** A tile is put down. No two of them sound the same: each has its own pitch, weight and place. */
    clack: (loud = 0.3, { at = 0, hard = 0.5, pan = 0 } = {}) => {
      const size = some(0.88, 1.14), t = at + some(0, 5);
      for (const [hz, part] of [[1130, 1], [1790, 0.5], [2380, 0.16 + hard * 0.14]] as const) tone(hz * size, hz * size * 0.97, 34 + 26 * part, loud * part * 0.42, { at: t, type: "triangle", far: 0.14, pan });
      tone(330 * size, 168, 62, loud * (0.5 + hard * 0.5), { at: t, far: 0.1, pan }); air(20, [2700 * size, 1900, 800], loud * (0.5 + hard * 0.5), 0.8, { at: t, far: 0.08, pan });
      if (hard > 0.6) { tone(146, 70, 110, loud * hard * 0.8, { at: t, far: 0.22, pan }); air(70, [520, 340, 160], loud * 0.5, 0.7, { at: t, far: 0.2, pan }); }
    },
    /** Two tiles touch in passing. */
    tick: (loud = 0.1, at = 0, pan = 0) => { const size = some(0.85, 1.2); tone(1420 * size, 1280 * size, 26, loud, { at, type: "triangle", far: 0.1, pan }); tone(610 * size, 420, 30, loud * 0.7, { at, far: 0.06, pan }); },
    /** A tile slides over the felt. */
    slide: (ms: number, loud = 0.08, at = 0) => air(ms, [500, 1300, 420], loud, 0.7, { at, far: 0.06 }),
    /** The great drum: skin, body, and the floor under it. */
    taiko: (loud = 0.7, at = 0, deep = 1) => { tone(124 * deep, 49 * deep, 620, loud, { at, far: 0.5 }); tone(205 * deep, 96 * deep, 240, loud * 0.5, { at, type: "triangle", far: 0.35 }); air(44, [1500, 900, 300], loud * 0.5, 0.7, { at, far: 0.2 }); air(460, [300 * deep, 170 * deep, 70], loud * 0.4, 0.6, { at, far: 0.7 }); },
    /** Felt more than heard. */
    sub: (loud = 0.5, ms = 900, at = 0) => { tone(64, 31, ms, loud, { at, far: 0.3 }); tone(97, 47, ms * 0.6, loud * 0.35, { at, type: "triangle", far: 0.3 }); },
    /** The bell of a temple: its partials beat against each other, and it takes long to fall silent. */
    temple: (loud = 0.3, at = 0, pitch = 1, ms = 2600) => { bar([[92 * pitch, 1], [93.4 * pitch, 0.8], [184 * pitch, 0.62], [221 * pitch, 0.46], [276 * pitch, 0.4], [371 * pitch, 0.22], [497 * pitch, 0.13]], ms, loud, at, 0.8); air(50, [1300, 800, 400], loud * 0.5, 0.8, { at, far: 0.4 }); },
    /** A small bowl that is struck. */
    rin: (hz: number, loud = 0.1, at = 0, ms = 1300, pan = 0) => bar([[hz, 1], [hz * 1.004, 0.7], [hz * 2.71, 0.24], [hz * 5.1, 0.05]], ms, loud, at, 0.7, pan),
    /** Glass and metal that the wind lets touch. */
    chime: (count: number, ms: number, loud = 0.045, at = 0) => many(count, ms, (t) => { const hz = IN[9 + Math.floor(some(0, 5))] * 2; tone(hz, hz * 0.999, 620, loud, { at: t, far: 0.8, pan: some(-0.45, 0.45) }); tone(hz * 2.76, hz * 2.75, 170, loud * 0.16, { at: t, far: 0.7 }); }, at),
    /** A plucked string that is bent a little as it fades. */
    koto: (notes: readonly number[], gap: number, loud = 0.1, at = 0) => notes.forEach((hz, i) => { const pan = Math.sin(i * 1.9) * 0.35, t = at + i * gap; tone(hz * 1.012, hz, 620, loud, { at: t, type: "triangle", far: 0.5, pan }); tone(hz * 2, hz * 1.99, 300, loud * 0.36, { at: t, type: "triangle", far: 0.5, pan }); tone(hz * 3.01, hz * 3, 130, loud * 0.14, { at: t, far: 0.4, pan }); air(14, [1900, 1300, 700], loud * 0.7, 1.2, { at: t, pan }); }),
    /** Bowed strings that swell, one voice coming in over the other. */
    strings: (notes: readonly number[], ms: number, loud = 0.05, at = 0) => notes.forEach((hz, i) => { for (let n = 0; n < 4; n++) for (const [k, pan] of [[1, -0.3], [1.006, 0.3]]) tone(hz * k, hz * k * 1.004, ms * 0.5, loud * (0.35 + n * 0.22), { at: at + n * ms * 0.18 + i * 12, type: "sawtooth", far: 0.9, pan }); }),
    /** A hollow stalk that falls on a stone. */
    bamboo: (loud = 0.3, at = 0, pitch = 1, pan = 0) => { tone(690 * pitch, 610 * pitch, 96, loud, { at, type: "triangle", far: 0.35, pan }); tone(1180 * pitch, 1120 * pitch, 50, loud * 0.4, { at, far: 0.3, pan }); tone(345 * pitch, 300 * pitch, 130, loud * 0.5, { at, far: 0.3, pan }); air(24, [1900 * pitch, 1400, 700], loud * 0.5, 1.3, { at, pan }); },
    /** One stroke of a wet brush on rough paper. */
    brush: (ms: number, loud = 0.2, at = 0, pan = 0) => { air(ms, [700, 2300, 520], loud, 0.8, { at, far: 0.25, pan }); air(ms * 0.8, [260, 720, 180], loud * 0.7, 0.9, { at, far: 0.2, pan }); many(Math.round(ms / 30), ms, (t) => air(16, [2100, 1500, 900], loud * 0.3, 1.5, { at: t, pan }), at); },
    wind: (ms: number, loud = 0.2, at = 0, pitch = 1, pan = 0) => { air(ms, [240 * pitch, 980 * pitch, 260 * pitch], loud, 1.7, { at, far: 0.5, pan: pan - 0.35 }); air(ms * 0.9, [390 * pitch, 620 * pitch, 1350 * pitch], loud * 0.6, 2.6, { at: at + ms * 0.08, far: 0.5, pan: pan + 0.35 }); },
    breath: (ms: number, loud = 0.2, at = 0) => { air(ms, [180, 620, 1900], loud, 0.8, { at, far: 0.3 }); tone(58, 148, ms, loud * 0.5, { at, far: 0.4 }); },
    thunder: (loud = 0.5, at = 0, pan = 0, deep = 1) => { air(90, [3600 * deep, 2400 * deep, 700], loud * 0.9, 0.5, { at, far: 0.4, pan }); many(5, 260, (t) => air(some(30, 80), [some(900, 2200) * deep, 900, 300], loud * some(0.3, 0.7), 0.7, { at: t, pan }), at + 40); air(1250, [380 * deep, 170 * deep, 55], loud, 0.5, { at: at + 50, far: 0.8, pan }); tone(78 * deep, 33 * deep, 700, loud * 0.8, { at: at + 30, far: 0.5, pan }); },
    /** The voice of something very large. \`pitch\` tells how large. */
    roar: (ms: number, loud = 0.14, at = 0, pitch = 1, pan = 0) => { for (const [hz, up] of [[52, 1.7], [69, 1.62], [104, 1.5]]) { tone(hz * pitch, hz * up * pitch, ms * 0.55, loud, { at, type: "sawtooth", far: 0.6, pan }); tone(hz * up * pitch, hz * 0.8 * pitch, ms * 0.7, loud, { at: at + ms * 0.34, type: "sawtooth", far: 0.7, pan }); } for (const [hz, part] of [[420, 1], [900, 0.6], [1700, 0.25]]) air(ms, [hz * pitch * 0.6, hz * pitch * 1.3, hz * pitch * 0.5], loud * 2.4 * part, 2.2, { at, far: 0.6, pan }); },
    /** The call of a great bird. */
    cry: (ms: number, loud = 0.09, at = 0, pitch = 1, pan = 0) => { for (const [k, part] of [[1, 1], [2.01, 0.32], [3.02, 0.12]]) { tone(620 * k * pitch, 1240 * k * pitch, ms * 0.45, loud * part, { at, far: 1, pan }); tone(1240 * k * pitch, 830 * k * pitch, ms * 0.75, loud * part, { at: at + ms * 0.3, far: 1, pan }); } air(ms, [900 * pitch, 1700 * pitch, 800], loud * 0.9, 3, { at, far: 0.8, pan }); },
    heart: (loud = 0.3, at = 0) => { tone(66, 42, 130, loud, { at, far: 0.12 }); tone(58, 38, 150, loud * 0.7, { at: at + 190, far: 0.12 }); },
    /** Blocks of stone that grind, crack and come down. */
    stone: (loud = 0.5, at = 0) => { base.boom(loud, 0.7, at); many(8, 360, (t) => { air(some(24, 70), [some(500, 1300), some(400, 900), 260], loud * some(0.3, 0.7), 0.9, { at: t, pan: some(-0.4, 0.4) }); tone(some(150, 330), 90, 60, loud * 0.35, { at: t, type: "triangle", pan: some(-0.3, 0.3) }); }, at + 20); },
    /** A seal is pressed on paper. */
    seal: (loud = 0.5, at = 0) => { base.wood(loud, at); base.boom(loud * 0.9, 1, at); air(60, [1800, 1100, 500], loud * 0.5, 0.8, { at }); },
    voices: (notes: readonly number[], ms: number, loud = 0.04, at = 0) => { for (const hz of notes) for (const [k, pan] of [[1, -0.4], [1.005, 0.4]]) { tone(hz * k, hz * k * 1.002, ms, loud, { at, far: 1, pan }); tone(hz * k * 2, hz * k * 2, ms * 0.6, loud * 0.25, { at, far: 1, pan }); } },
  };
  return made;
}

/** The sign of a great hand is pressed on the picture, and all of it answers. */
const NAMED = 1450, GREAT = 2300;
const named = (pitch = 1): Play[] => [[NAMED, (s) => { s.crack(0.55, 0.7); s.taiko(1.1, 0, 0.9 * pitch); s.sub(0.8, 1300); s.seal(0.5, 6); s.temple(0.34, 20, pitch); }], [GREAT, (s) => { s.temple(0.2, 0, pitch * 1.5); s.strings([147, 220, 294].map((hz) => hz * pitch), 1100, 0.022); s.chime(7, 800, 0.03, 120); }]];
const C = [0, 1, 2, 3], drops = (count: number, gap: number, run: (s: Parlour, i: number) => void, from = 0): Play[] => Array.from({ length: count }, (_, i): Play => [from + i * gap, (s) => run(s, i)]);
/** What an honour sounds like: a stroke of the brush, and a seal of its own pitch. */
const honour = (pitch: number, more: (s: Parlour) => void): Play[] => [[0, (s) => s.brush(190, 0.15)], [230, (s) => { s.seal(0.34); s.rin(pitch, 0.085, 10); more(s); }]];
/** Each further dora is a step higher and a little brighter. */
export const counting = (han: number, kind: "dora" | "ura" | "red"): Play[] => { const gap = Math.min(110, 420 / Math.max(1, han)); return drops(Math.min(13, han), gap, (s, i) => { const hz = (kind === "red" ? 294 : kind === "ura" ? 440 : 392) * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][i] / 12); s.clack(0.16, { hard: 0.3 }); s.rin(hz, 0.075 + i * 0.006, 0, 620 + i * 60); if (kind === "red") s.flame(160, 0.07); if (i > 2) s.coins(2, 120, 0.3 + i * 0.05); }, 40); };

export const SCORES = {
  // The table
  start: [...drops(4, 100, (s, i) => { s.tick(0.1, 0, i % 2 ? 0.4 : -0.4); s.rin([294, 392, 440, 587][i], 0.045, 20, 900, [0, 0.4, 0, -0.4][i]); }), [420, (s) => s.brush(230, 0.13)], [640, (s) => { s.taiko(0.55); s.wood(0.34, 4); s.temple(0.13, 10); }]],
  round: [[300, (s) => s.brush(230, 0.12)], [520, (s) => { s.wood(0.34); s.taiko(0.36); }]],
  south: [[200, (s) => { s.wind(900, 0.09, 0, 0.8); s.temple(0.18, 120, 0.84); s.koto([294, 233, 196, 147], 120, 0.055, 260); }]],
  shuffle: [[720, (s) => { s.many(30, 520, (t) => s.clack(s.some(0.05, 0.16), { at: t, hard: s.some(0, 0.5), pan: s.some(-0.5, 0.5) })); s.slide(560, 0.07); }]],
  deal: [[1250, (s) => { s.many(26, 1000, (t, i) => s.clack(s.some(0.05, 0.11), { at: t, hard: 0.2, pan: [0, 0.5, 0, -0.5][i % 4] })); }], [2420, (s) => { s.many(4, 110, (t) => s.tick(0.07, t)); s.wood(0.14, 60); }]],
  pickUp: [[0, (s) => { s.slide(90, 0.045); s.tick(0.06, 80); }]],
  ownPickUp: [[0, (s) => { s.slide(110, 0.06); s.clack(0.11, { at: 130, hard: 0.1 }); }]],
  discard: [[205, (s) => s.clack(0.34, { hard: 0.75 })]],
  drawnDiscard: [[135, (s) => s.clack(0.24, { hard: 0.35 })]],
  ownTurn: [[40, (s) => { s.bamboo(0.13, 0, 0.72); s.wood(0.09); }]],
  lastTile: [[0, (s) => { s.slide(200, 0.08); s.clack(0.3, { at: 260, hard: 0.5 }); s.temple(0.08, 270, 1.2); }]],
  heart: [[0, (s) => s.heart(0.24)]],
  ready: [[0, (s) => s.chime(6, 420, 0.032)], [60, (s) => s.koto([392, 587, 784], 70, 0.035)]],
  furiten: [[0, (s) => { s.koto([311, 294], 110, 0.07); s.tone(147, 139, 420, 0.07, { type: "triangle", at: 110, far: 0.4 }); }]],
  dora: [[0, (s) => s.slide(140, 0.07)], [180, (s) => { s.clack(0.24, { hard: 0.5 }); s.rin(587, 0.055, 30, 1100); s.chime(3, 260, 0.022, 90); }]],
  // The calls: wind, a blow, lightning, smoke, a weight
  chi: [[0, (s) => s.wind(420, 0.16, 0, 1.5)], [290, (s) => { s.clack(0.24, { pan: -0.12 }); s.clack(0.25, { at: 62 }); s.clack(0.28, { at: 124, pan: 0.12, hard: 0.7 }); }], [430, (s) => { s.bamboo(0.24); s.bamboo(0.1, 150, 1.2); s.brush(140, 0.08, 20); }]],
  pon: [[0, (s) => s.air(170, [300, 1100, 2000], 0.12, 0.9)], [165, (s) => { s.taiko(0.85); for (const at of [0, 26, 55]) s.clack(0.36, { at, hard: 1, pan: at / 200 - 0.12 }); s.seal(0.3, 10); s.air(360, [900, 420, 140], 0.26, 0.6, { at: 20, far: 0.5 }); }], [330, (s) => s.coins(3, 200, 0.35)]],
  kan: [[0, (s) => s.air(190, [500, 1900, 3000], 0.15, 1.4)], [195, (s) => { s.thunder(0.42); s.taiko(0.9, 0, 0.85); for (const at of [0, 20, 44, 70]) s.clack(0.34, { at, hard: 1 }); s.steel(0.06, 1000, 10, 0.42); s.temple(0.2, 20, 1.34, 1700); }], [620, (s) => s.air(700, [260, 140, 60], 0.16, 0.6, { far: 0.7 })]],
  ankan: [[0, (s) => { s.breath(330, 0.16); s.souls(620, 0.045, 0, 0.55); }], [210, (s) => { s.clack(0.24, { pan: -0.2 }); s.clack(0.26, { at: 110, pan: 0.2 }); }], [420, (s) => { s.seal(0.42); s.taiko(0.55, 0, 0.72); s.sub(0.5, 900); s.koto([147, 156, 196], 90, 0.06, 60); }]],
  kakan: [[0, (s) => s.air(260, [1700, 900, 300], 0.07, 0.9)], [296, (s) => { s.crack(0.4, 0.7); s.clack(0.44, { hard: 1 }); s.taiko(0.95, 0, 0.78); s.sub(0.6, 700); for (const at of [60, 105, 150]) s.tick(0.12, at); s.temple(0.14, 30, 1.1, 1400); }]],
  riichi: [[0, (s) => { s.heart(0.36); s.breath(250, 0.2); }], [245, (s) => { s.clack(0.5, { hard: 1 }); s.crack(0.24, 0.6); s.swish(230, 0.12, 10); }], [350, (s) => { s.brush(150, 0.26, 0, -0.15); s.brush(140, 0.24, 130, 0.15); }], [635, (s) => { s.taiko(1.15, 0, 0.92); s.sub(0.85, 1300); s.seal(0.4, 6); s.flame(520, 0.15, 30); s.temple(0.2, 30, 0.9, 2400); }], [900, (s) => s.koto([156, 147], 110, 0.07)]],
  doubleRiichi: [[0, (s) => { s.heart(0.44); s.breath(250, 0.26); s.thunder(0.16, 60, -0.4, 0.6); }], [245, (s) => { s.clack(0.54, { hard: 1 }); s.crack(0.3, 0.6); s.swish(230, 0.14, 10); }], [350, (s) => { for (const [i, at] of [0, 90, 180].entries()) s.brush(120, 0.28, at, (i - 1) * 0.25); }], [635, (s) => { s.taiko(1.2, 0, 0.84); s.taiko(0.9, 130, 0.76); s.sub(1, 1700); s.seal(0.46, 6); s.flame(700, 0.2, 30); s.thunder(0.36, 90, 0.35, 0.7); s.temple(0.28, 30, 0.75, 2800); }], [980, (s) => s.koto([233, 156, 147], 100, 0.08)]],
  stick: [[300, (s) => { s.clack(0.2, { hard: 0.2 }); s.tone(820, 760, 70, 0.1, { type: "triangle", far: 0.2 }); s.rin(440, 0.05, 20, 900); }]],
  ron: [[0, (s) => s.breath(140, 0.26)], [135, (s) => { s.swish(130, 0.34); s.steel(0.07, 420, 0, 0.72); }], [248, (s) => { s.crack(0.7, 0.8); s.taiko(1.25, 0, 0.9); s.sub(1, 1500); s.steel(0.085, 1500, 8, 0.5); s.splinters(7, 0.09, 40); s.air(620, [1500, 520, 110], 0.34, 0.5, { at: 10, far: 0.8 }); }], [430, (s) => { s.brush(170, 0.24); s.seal(0.46, 130); }], [760, (s) => s.temple(0.14, 0, 0.84)]],
  ronAgain: [[0, (s) => s.breath(120, 0.16)], [135, (s) => { s.swish(120, 0.34, 0, 0.2); s.steel(0.07, 360, 0, 0.84); }], [248, (s) => { s.crack(0.55, 0.9); s.taiko(0.95, 0, 1.04); s.steel(0.07, 1000, 8, 0.6); s.sub(0.6, 900); s.seal(0.34, 180); }]],
  tsumo: [[0, (s) => { s.rin(587, 0.1, 0, 1700); s.slide(240, 0.05); }], [240, (s) => { s.clack(0.3, { hard: 0.6 }); s.strings([196, 294, 392], 800, 0.034); }], [330, (s) => s.koto([294, 392, 440, 587, 784], 62, 0.07)], [480, (s) => { s.air(700, [320, 1700, 900], 0.17, 0.7, { far: 0.7 }); s.voices([392, 587], 1100, 0.03); }], [640, (s) => { s.temple(0.3, 0, 1.06); s.sub(0.5, 1200); s.seal(0.22, 10); }], [860, (s) => s.chime(9, 620, 0.034)]],
  drawn: [[0, (s) => { s.wind(1500, 0.11, 0, 0.8); s.taiko(0.3, 0, 0.72); }], [350, (s) => { s.brush(260, 0.15); s.temple(0.16, 220, 0.75, 2600); }], [760, (s) => s.koto([233, 196, 156, 147], 130, 0.05)]],
  nine: [...drops(9, 62, (s, i) => s.clack(0.17, { hard: 0.3, pan: Math.sin(i * 0.7) * 0.4 })), [600, (s) => { s.brush(240, 0.16); s.temple(0.2, 160, 0.9); }]],
  lampsOut: [[0, (s) => s.air(800, [700, 400, 120], 0.05, 0.7)], ...drops(3, 210, (s, i) => { s.wood(0.13); s.rin([440, 392, 294][i], 0.04, 0, 900); }, 80)],
  placed: [[0, (s) => { s.brush(300, 0.17); s.seal(0.26, 260); s.rin(294, 0.05, 270, 1100); }]],
  crowned: [[0, (s) => { s.taiko(1, 0, 0.9); s.sub(0.6, 1400); s.temple(0.34, 10, 1, 3200); s.strings([147, 220, 294, 440], 1700, 0.028, 60); s.koto([294, 392, 440, 587, 784, 880], 85, 0.065, 140); }], [520, (s) => { s.cry(1000, 0.055, 0, 1.1); s.chime(12, 1300, 0.032, 200); s.coins(10, 900, 0.4, 200); }]],
  // The sheet with the yaku
  hand: [[0, (s) => { s.slide(360, 0.08); s.many(13, 420, (t, i) => s.clack(0.09 + i * 0.004, { at: t, hard: 0.2, pan: (i - 6) / 14 })); }], [470, (s) => s.clack(0.34, { hard: 0.9 })]],
  tenpai: [[0, (s) => { s.many(6, 180, (t, i) => s.clack(0.1, { at: t, pan: (i - 3) / 9 })); s.rin(392, 0.05, 160, 900); }]],
  total: [[0, (s) => s.coins(8, 620, 0.35)], [340, (s) => { s.seal(0.4); s.taiko(0.45); s.koto([294, 392, 440, 587], 60, 0.06); }]],
  gains: [[0, (s) => s.slide(260, 0.07)], [240, (s) => { s.coins(13, 880, 0.55); s.many(6, 800, (t) => s.tick(0.07, t)); }], [1120, (s) => { s.clack(0.2); s.rin(440, 0.05, 0, 1000); }]],
  yaku_riichi: [[0, (s) => { s.brush(170, 0.2); s.taiko(0.4, 190); s.flame(260, 0.1, 180); }]],
  yaku_doubleRiichi: [[0, (s) => { s.brush(120, 0.2); s.brush(120, 0.2, 110); s.taiko(0.45, 210); s.taiko(0.4, 320, 0.84); s.flame(320, 0.12, 200); }]],
  yaku_ippatsu: [[0, (s) => { s.thunder(0.3, 30, 0, 1.1); s.clack(0.26, { at: 30, hard: 1 }); }]],
  yaku_tsumo: [[0, (s) => { s.koto([294, 392, 440, 587, 784], 36, 0.06); s.rin(784, 0.05, 190); }]],
  yaku_tanyao: [[0, (s) => { s.wind(420, 0.11, 0, 1.5); s.bamboo(0.18, 90); s.bamboo(0.15, 190, 1.15); s.bamboo(0.13, 300, 0.9); }]],
  yaku_pinfu: [[0, (s) => { s.drops(4, 420, 0.06); s.air(560, [240, 620, 260], 0.07, 0.8, { far: 0.5 }); s.rin(440, 0.06, 90); }]],
  yaku_iipeikou: [[0, (s) => { s.rin(440, 0.07, 40, 800, -0.4); s.rin(440, 0.07, 190, 800, 0.4); s.clack(0.14, { at: 40, pan: -0.4 }); s.clack(0.14, { at: 190, pan: 0.4 }); }]],
  yaku_ryanpeikou: [[0, (s) => { for (const i of C) { s.rin(i > 1 ? 587 : 440, 0.065, 30 + i * 95, 800, i % 2 ? 0.4 : -0.4); s.clack(0.14, { at: 30 + i * 95, pan: i % 2 ? 0.4 : -0.4 }); } }]],
  yaku_haku: honour(587, (s) => s.air(360, [500, 1400, 700], 0.06, 1)),
  yaku_hatsu: honour(440, (s) => s.bamboo(0.17, 20)),
  yaku_chun: honour(294, (s) => s.flame(280, 0.12, 20)),
  yaku_seatWind: honour(392, (s) => s.wind(420, 0.13)),
  yaku_roundWind: honour(330, (s) => s.wind(520, 0.15, 0, 1.3)),
  yaku_sanshoku: [[0, (s) => { s.koto([294, 392, 587], 90, 0.075); s.air(460, [400, 1500, 600], 0.1, 0.9); s.rin(587, 0.06, 290); }]],
  yaku_sanshokuDoukou: [[0, (s) => { for (const i of [0, 1, 2]) { s.taiko(0.32, i * 110, 1 + i * 0.12); s.rin([294, 392, 440][i], 0.055, i * 110, 800); } }]],
  yaku_ittsu: [[0, (s) => { s.koto([147, 196, 220, 294, 392, 440, 587, 784, 880], 40, 0.06); s.roar(440, 0.03, 60, 2.2); }]],
  yaku_chiitoitsu: [[0, (s) => { for (let i = 0; i < 7; i++) s.rin(IN[5 + i], 0.05, i * 55, 720, Math.sin(i) * 0.5); }]],
  yaku_toitoi: drops(4, 110, (s, i) => { s.stone(0.3 + i * 0.05); s.clack(0.26, { hard: 1 }); }, 100),
  yaku_sanankou: [[0, (s) => { s.breath(300, 0.1); for (const i of [0, 1, 2]) s.seal(0.24, 60 + i * 140); s.koto([156, 147], 120, 0.06, 360); }]],
  yaku_sankantsu: drops(3, 140, (s, i) => s.thunder(0.28, 0, (i - 1) * 0.45, 1 - i * 0.14), 60),
  yaku_chanta: [[0, (s) => { s.koto([294, 440, 587, 784], 60, 0.055); s.chime(4, 320, 0.026, 80); }]],
  yaku_junchan: [[0, (s) => s.air(260, [500, 1800, 2200], 0.1, 1)], [270, (s) => { s.rin(784, 0.08); s.rin(392, 0.06, 10); s.clack(0.22, { hard: 1 }); }]],
  yaku_honroutou: [[0, (s) => s.air(220, [260, 420, 180], 0.14, 0.8)], [240, (s) => { s.stone(0.42); s.temple(0.12, 10, 1.1, 1100); }]],
  yaku_honitsu: [[0, (s) => { s.brush(240, 0.16); s.bubbles(6, 360, 0.05, 40); s.rin(392, 0.06, 200); }]],
  yaku_chinitsu: [[0, (s) => { s.surf(720, 0.26); s.splash(0.26, 0.9, 120); s.taiko(0.45, 140); s.koto([294, 392, 440, 587], 60, 0.06, 180); }]],
  yaku_shousangen: [[0, (s) => { for (const i of [0, 1, 2]) { s.roar(360, 0.032, i * 110, [2, 1.6, 1.3][i], (i - 1) * 0.5); s.rin([587, 440, 294][i], 0.055, i * 110, 900); } }]],
  yaku_rinshan: [[0, (s) => { s.slide(160, 0.07); s.rin(587, 0.07, 200, 1400); s.chime(7, 460, 0.03, 200); s.voices([440, 587], 700, 0.02, 200); }]],
  yaku_chankan: [[0, (s) => s.thunder(0.2, 0, -0.3)], [215, (s) => { s.swish(120, 0.26); s.steel(0.06, 600, 0, 0.6); s.taiko(0.5); }]],
  yaku_haitei: [[0, (s) => { s.surf(760, 0.14); s.rin(440, 0.08, 80, 1600); s.rin(587, 0.05, 260, 1400); }]],
  yaku_houtei: [[0, (s) => { s.bubbles(8, 360, 0.05); s.splash(0.28, 0.9, 130); s.koto([220, 294, 440], 70, 0.06, 150); }]],
  yaku_dora: counting(3, "dora"), yaku_ura: counting(3, "ura"), yaku_red: counting(1, "red"),
  // The size of a hand
  tier_만관: [[0, (s) => s.breath(330, 0.12)], [340, (s) => { s.seal(0.5); s.taiko(0.7); s.rin(440, 0.08, 20, 1500); s.coins(8, 500, 0.45, 60); }]],
  tier_하네만: [[0, (s) => s.air(330, [300, 1500, 2400], 0.17, 0.9)], [340, (s) => { s.taiko(0.85); s.taiko(0.6, 150, 1.15); s.seal(0.46); s.koto([294, 392, 440, 587, 784], 55, 0.07, 30); s.coins(11, 680, 0.55, 80); }]],
  tier_배만: [[0, (s) => { s.surf(620, 0.2); s.roar(620, 0.05, 40, 1.3); }], [340, (s) => { s.taiko(1, 0, 0.9); s.taiko(0.7, 140); s.seal(0.5); s.splash(0.3, 0.8); s.temple(0.24, 10); s.coins(14, 900, 0.6, 100); }]],
  tier_삼배만: [[120, (s) => s.thunder(0.42, 0, -0.5)], [340, (s) => { s.thunder(0.48, 0, 0); s.taiko(1, 0, 0.84); s.seal(0.5); }], [580, (s) => { s.thunder(0.52, 0, 0.5, 0.8); s.taiko(1.1, 0, 0.76); s.temple(0.3, 20, 0.84); s.coins(16, 1000, 0.6, 100); }]],
  tier_역만: [[0, (s) => s.breath(340, 0.24)], [340, (s) => { s.crack(0.5, 0.7); s.taiko(1.2, 0, 0.84); s.taiko(0.9, 170, 0.76); s.sub(0.9, 1600); s.temple(0.4, 10, 0.84); s.strings([147, 220, 294, 440], 1500, 0.032, 40); s.coins(20, 1300, 0.6, 140); }], [900, (s) => s.chime(10, 800, 0.034)]],
  // The great hands
  tenhou: [[0, (s) => { s.voices([294, 440, 587], 2200, 0.034); s.wind(1400, 0.07, 0, 1.6); }], [420, (s) => s.cry(900, 0.085, 0, 1, -0.3)], [900, (s) => s.koto([294, 392, 440, 587, 784, 880], 80, 0.06)], ...named(1.12), [1700, (s) => s.cry(1100, 0.06, 0, 1.26, 0.35)], [2400, (s) => s.voices([440, 587, 880], 1400, 0.03)]],
  chiihou: [...[120, 500, 900].map((at, i): Play => [at, (s) => { s.stone(0.5 + i * 0.16); s.sub(0.6 + i * 0.15, 620); s.creak(300, 0.05, 40); }]), [1180, (s) => s.roar(900, 0.13, 0, 0.72)], ...named(0.75), [1800, (s) => s.stone(0.34)], [2350, (s) => s.roar(1000, 0.07, 0, 0.84)]],
  tsuuiisou: [[0, (s) => { s.paper(380, 0.13); s.air(420, [400, 1300, 600], 0.1, 0.8); }], ...drops(7, 100, (s, i) => { s.brush(150, 0.19, 0, (i - 3) * 0.14); s.taiko(0.2, 160, 1 + i * 0.06); }, 240), [1080, (s) => s.air(360, [500, 1900, 900], 0.16, 0.8)], ...named(1), [1462, (s) => s.seal(0.7)], [1900, (s) => s.paper(500, 0.07)]],
  kokushi: [...drops(13, 62, (s, i) => { s.links(2, 50, 0.06); s.clack(0.17, { hard: 0.6, pan: Math.sin(i * 0.9) * 0.6 }); if (i % 3 === 0) s.taiko(0.24 + i * 0.03, 0, 0.9); }, 60), [960, (s) => { s.links(12, 200, 0.09); s.splinters(8, 0.12, 40); s.crack(0.4, 0.8); }], [1100, (s) => { s.breath(300, 0.2); s.air(330, [900, 2700, 1900], 0.15, 2.4, { far: 0.4 }); s.steel(0.04, 420, 90, 0.7); }], [1420, (s) => s.swish(170, 0.44)], ...named(0.9), [1456, (s) => s.steel(0.1, 2200, 0, 0.5)], [1900, (s) => s.souls(900, 0.05, 0, 0.5)]],
  chinroutou: [...drops(3, 240, (s, i) => s.stone(0.44 + i * 0.1), 120), [620, (s) => { for (const at of [0, 150, 300]) { s.steel(0.035, 260, at, 0.6); s.splinters(3, 0.1, at); } }], [1020, (s) => s.creak(400, 0.08)], ...named(0.84), [1456, (s) => s.stone(1)], [1960, (s) => s.stone(0.34)], [2500, (s) => s.wind(1100, 0.1, 0, 0.6)]],
  suuankou: [[0, (s) => { s.heart(0.5); s.souls(1300, 0.04, 0, 0.45); }], ...drops(4, 270, (s, i) => { s.air(120, [500, 1300, 420], 0.15, 1, { pan: i % 2 ? 0.5 : -0.5 }); s.steel(0.045, 480, 90, 0.56 + i * 0.07); s.tick(0.1, 80); }, 160), [1240, (s) => s.breath(200, 0.26)], [1400, (s) => { for (const i of C) s.swish(150, 0.26, i * 14, i % 2 ? 0.5 : -0.5); }], ...named(0.8), [1458, (s) => { s.steel(0.09, 1500, 0, 0.62); s.sub(0.9, 1500, 20); }], [2300, (s) => s.heart(0.3)]],
  suukantsu: [...[220, 560, 880, 1180].map((at, i): Play => [at, (s) => { s.thunder(0.5 + i * 0.05, 0, [-0.55, 0.5, -0.2, 0.15][i], [1.15, 0.8, 1, 0.64][i]); for (const k of C) s.clack(0.24, { at: k * 16, hard: 1 }); }]), ...named(0.8), [1470, (s) => s.thunder(0.6, 0, 0, 0.7)], [1950, (s) => s.roar(1000, 0.12, 0, 0.9)]],
  daisangen: [[40, (s) => { s.roar(620, 0.09, 0, 1.5, -0.5); s.air(420, [2400, 1700, 900], 0.08, 2.4, { pan: -0.5, far: 0.5 }); s.chime(4, 300, 0.024); }], [380, (s) => { s.roar(620, 0.09, 0, 1.15, 0.5); s.wind(640, 0.24, 0, 1.2, 0.3); }], [720, (s) => { s.roar(760, 0.12, 0, 0.84); s.flame(700, 0.3); }], [1180, (s) => s.air(280, [300, 1400, 2300], 0.3, 0.8)], ...named(0.9), [1470, (s) => { s.flame(900, 0.24); s.sub(0.9, 1600); }], [2050, (s) => { for (const i of [0, 1, 2]) s.roar(900, 0.045, i * 60, [1.5, 1.15, 0.84][i], (i - 1) * 0.5); }]],
  daisuushii: [[0, (s) => s.wind(1500, 0.26)], [100, (s) => { s.temple(0.14, 0, 1.3, 1200); s.roar(460, 0.08, 20, 1.4, 0.55); }], [380, (s) => { s.temple(0.14, 0, 1.15, 1200); s.cry(480, 0.07, 20, 1, 0.1); s.flame(300, 0.12); }], [660, (s) => { s.temple(0.15, 0, 1, 1200); s.roar(440, 0.1, 20, 1.9, -0.55); }], [940, (s) => { s.temple(0.17, 0, 0.84, 1400); s.roar(520, 0.1, 20, 0.66); s.surf(500, 0.2); }], ...drops(6, 70, (s, i) => s.taiko(0.3 + i * 0.1, 0, 1 - i * 0.03), 1010), ...named(0.84), [1470, (s) => s.wind(1700, 0.34, 0, 1.3)]],
  shousuushii: [[0, (s) => s.wind(1300, 0.2, 0, 0.7, -0.5)], [200, (s) => s.wind(1200, 0.2, 0, 1, 0)], [400, (s) => s.wind(1000, 0.2, 0, 1.35, 0.5)], [620, (s) => { s.wind(700, 0.1, 0, 2.1, 0.2); s.koto([294, 440, 587], 110, 0.05); }], [1150, (s) => s.air(300, [300, 1500, 2600], 0.34, 0.9)], ...named(1), [1470, (s) => { s.wind(1500, 0.28, 0, 1.2); s.souls(1200, 0.06, 100, 0.7); }]],
  ryuuiisou: [[0, (s) => { s.wind(1500, 0.11, 0, 1.3); s.many(20, 1300, (t) => s.air(16, [1900, 1500, 900], 0.05, 1.6, { at: t, pan: s.some(-0.6, 0.6) })); }], ...[150, 420, 640, 900, 1090].map((at, i): Play => [at, (s) => s.bamboo(0.24, 0, [0.8, 1, 0.9, 1.15, 0.72][i], i % 2 ? 0.45 : -0.45)]), [820, (s) => s.roar(900, 0.07, 0, 0.72)], ...named(1.06), [1480, (s) => { s.rin(440, 0.14, 0, 2400); s.rin(587, 0.08, 60, 2200); s.chime(8, 800, 0.032, 200); }], [2300, (s) => s.drops(6, 900, 0.05)]],
  chuuren: [...drops(9, 100, (s, i) => { s.rin(IN[4 + i], 0.085, 0, 1200, (i - 4) / 6); s.flame(140, 0.06); s.drops(1, 60, 0.05); }, 140), [300, (s) => s.wind(1100, 0.1, 0, 1)], [1100, (s) => { s.voices([294, 440, 587], 1500, 0.03); s.roar(500, 0.05, 0, 1.3); }], ...named(1), [1462, (s) => s.temple(0.4, 0, 0.9, 3000)], [2200, (s) => s.koto([587, 440, 392, 294], 150, 0.05)]],
  counted: [[0, (s) => s.breath(1300, 0.16)], ...drops(13, 84, (s, i) => { s.rin(IN[Math.min(13, i)], 0.05 + i * 0.004, 0, 560, Math.sin(i) * 0.4); s.coins(1, 40, 0.3); s.tone(70 + i * 5, 60, 90, 0.1 + i * 0.014); }, 260), ...named(0.94), [1466, (s) => { s.air(1200, [2400, 900, 120], 0.34, 0.5, { far: 0.9 }); s.stone(0.5); s.chime(14, 1400, 0.03, 200); }]],
} satisfies Record<string, Play[]>;
export type MahjongScore = keyof typeof SCORES;
export const scoreNames = Object.keys(SCORES) as MahjongScore[];
export const scoreOfYaku = (name: string) => `yaku_${name}` in SCORES ? `yaku_${name}` as MahjongScore : null;
export const scoreOfTier = (tier: string) => tier === "헤아림 역만" ? "tier_역만" : `tier_${tier}` in SCORES ? `tier_${tier}` as MahjongScore : null;
/** Where a seat is heard: the one on the left at the left, the one on the right at the right, and the one across a little softer. */
const PLACE = [0, 3.4, 0, -3.4], loudAt = (seat: number) => seat === 2 ? 0.82 : 1;

/** What one thing that has happened on the table sounds like. */
export function scoreOfEvent(event: TableEvent): { name: MahjongScore; x?: number; loud?: number; wait?: number; duck?: number }[] {
  const from = (seat: number) => ({ x: PLACE[seat], loud: loudAt(seat) });
  switch (event.type) {
    case "round": return [{ name: event.again || event.moved !== null ? "round" : "start" }, { name: "shuffle" }, { name: "deal" }, ...(event.wind ? [{ name: "south" as const }] : []), { name: "dora", wait: 1900 }];
    case "draw": return [event.seat ? { name: "pickUp", x: PLACE[event.seat], loud: 0.55 } : { name: "ownPickUp" }];
    case "discard": return [{ name: event.drawn ? "drawnDiscard" : "discard", ...from(event.seat) }];
    case "call": return [{ name: event.call, ...from(event.seat), duck: 0.9 }];
    case "riichi": return [{ name: event.double ? "doubleRiichi" : "riichi", ...from(event.seat), duck: 1.4 }];
    case "stick": return [{ name: "stick", ...from(event.seat) }];
    case "dora": return [{ name: "dora", wait: 550 }];
    case "turn": return event.seat ? [] : [{ name: "ownTurn" }];
    case "low": return event.left === 0 ? [{ name: "lastTile" }] : event.left <= 6 ? [{ name: "heart" }] : [];
    case "tenpai": return [{ name: event.furiten ? "furiten" : "ready" }];
    case "furiten": return [{ name: "furiten" }];
    case "end": return [{ name: event.end.kind === "ron" ? event.end.again ? "ronAgain" : "ron" : event.end.kind === "tsumo" ? "tsumo" : event.end.kind === "nine" ? "nine" : "drawn", ...(event.end.kind === "ron" ? { x: PLACE[event.end.from] * 0.6 } : {}), duck: 1.3 }];
  }
}

export function createMahjongSound(sound: TableSound) { return { ...createScorePlayer(sound, SCORES as Record<MahjongScore, Play[]>, parlour), table: sound }; }
export type MahjongSound = ReturnType<typeof createMahjongSound>;
/** The table on the screen. Administrators can hear one of its sounds alone. */
let heard: MahjongSound | null = null;
export function hearAlone(name: MahjongScore) { heard?.stop(); heard?.play(name); }
/** The quiet air of the room. It steps back for everything great, and for the last tiles of a hand. */
const AIR = [{ hz: 150, narrow: 0.7, strength: 0.012, sway: 0.07 }, { hz: 420, narrow: 0.9, strength: 0.004, sway: 0.11 }];
export function useMahjongSound(): MahjongSound {
  const table = useTableSound(), [sound] = useState(() => createMahjongSound(table));
  useEffect(() => {
    heard = sound;
    let quiet: (() => void)[] = [];
    const open = () => { if (!quiet.length && table.ready()) quiet = AIR.map((bed) => table.synth.linger(bed)); };
    addEventListener("pointerup", open); addEventListener("keyup", open);
    return () => { removeEventListener("pointerup", open); removeEventListener("keyup", open); for (const end of quiet) end(); quiet = []; sound.stop(); if (heard === sound) heard = null; };
  }, [sound, table]);
  return sound;
}
/** Lets everything that happens on the table be heard, once. What had happened before the viewer came is not played. */
export function useTableScore(sound: MahjongSound, cue: MahjongCue) {
  const last = useRef<MahjongCue | null>(null);
  useEffect(() => {
    const before = last.current; last.current = cue;
    if (!before || before === cue) return;
    const events = changes(before, cue);
    if (events.some(({ type }) => type === "round" || type === "end")) sound.stop();
    // A tile that is called or declared with has its sound in that show already.
    const loud = events.some(({ type }) => type === "riichi" || type === "call");
    for (const event of events) for (const { name, duck, ...how } of scoreOfEvent(event)) {
      if (loud && (event.type === "turn" || event.type === "discard")) continue;
      sound.play(name, how); if (duck) sound.table.synth.duck(0.8, duck);
    }
  }, [sound, cue]);
}
