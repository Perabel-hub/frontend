import { easeIn, easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, ground, ribbon, some, v3, type Cue, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import { bubbles, coins, drops, embers, glints, ripple, smoke, souls, sparks, spray } from "@/features/perabel/games/skullking/effects/core/spray";
import type { Scene } from "@/features/perabel/games/skullking/effects/scenes";
import { arms, FOAM, MURK } from "@/features/perabel/games/skullking/effects/shows/beasts";
import { flash, slash, wave } from "@/features/perabel/games/skullking/effects/shows/common";
import { LAGOON, pearls } from "@/features/perabel/games/skullking/effects/shows/water";

type Of<K extends Scene["kind"]> = Extract<Scene, { kind: K }>;
/** Light that runs once around the card that takes a trick, and then whatever belongs to who is on it. */
export function won(kit: Kit, { at: [x, z], w, who, from, to, silver }: Of<"won">) {
  const at = { x, z }, s = w / 1.3, d = w * 1.4, a = col(silver ? "#f4f9ff" : "#fff0c0"), b = col(silver ? "#9db8d8" : "#ffae2c"), high = 0.62;
  const cues: Cue[] = [[120, () => glints(kit, { x, y: high, z }, 24, { out: 0.9, up: 0.9, size: s }, 0.75 * s, silver ? "#dfeaff" : "#ffc94f", 0.5)]];
  if (who === "pirate") cues.push([140, () => { embers(kit, { x, y: 0.4, z }, 26, { out: 1.8, up: 2, size: s }); sparks(kit, { x, y: 0.4, z }, 12, { to: -0.5, wide: 0.4, out: 3.6 }); }]);
  if (who === "mermaid") cues.push([60, () => bubbles(kit, { x, y: 0.2, z }, 16, { up: 0.9 }, 0.9 * s, LAGOON.light)], [90, () => { ripple(kit, at, 1.5 * s, 0, LAGOON.light); ripple(kit, at, 2.1 * s, 0.2, LAGOON.light); }], [780, () => {
    // Her pearls go where the trick goes.
    for (let i = 0, n = kit.level.much(9, 5); i < n; i++) { const a1 = i / n * 6.28; kit.debris.send("pearl", x + Math.cos(a1) * s, high, z + Math.sin(a1) * 1.15 * s, { size: 0.12, life: 2, goal: v3(to[0], 0.5, to[1]), leave: i * 0.035, fly: 0.55, high: 0.7 }); }
  }]);
  if (who === "king") cues.push([100, () => { for (const [fx, fz] of from) for (let i = 0, n = kit.level.much(7, 3); i < n; i++) kit.send("soul", { x: fx + some(-0.4, 0.4), y: 0.3, z: fz + some(-0.5, 0.5) }, { way: { x: some(-0.5, 0.5), y: some(0.8, 1.8), z: some(-0.5, 0.5) }, to: { x, y: 0.9, z }, pull: 2.2, swirl: 1.2, life: some(0.7, 1.2), wait: some(0, 0.35), size: some(0.18, 0.3), color: col("#4dffa6"), fade: col("#0d8f68"), power: 1, alpha: 0.85, curve: "drawn" }); }]);
  if (who === "flag") cues.push([60, () => { for (let i = 0, n = kit.level.much(10, 4); i < n; i++) { const a1 = i / n * 6.28; kit.send("feather", { x, y: 0.7, z }, { way: { x: Math.cos(a1) * some(0.8, 1.8), y: some(0.7, 1.6), z: Math.sin(a1) * some(0.8, 1.6) }, life: some(1.2, 2), size: some(0.13, 0.2) * s, color: col("#fffdf4"), fade: col("#ffe9b0"), curve: "solid", fall: 0.9, drag: 1.9, rough: 0.5, spin: some(-1.5, 1.5), bounce: 0, solid: true }); } }]);
  kit.play({ key: "won", length: 1500, cues, draw(t) {
    const card = { x, y: 0.5, z };
    kit.fields.draw("edge", card, { size: w * 0.85, tall: d * 0.8, a, b, power: 1.35, alpha: held(t, 0, 80, 620, 900), k: [part(t, 0, 620) * 1.05, w / 2, d / 2, 1], over: true });
    kit.fields.draw("edge", card, { size: w * 0.85, tall: d * 0.8, a, b, power: 0.75, alpha: held(t, 560, 680, 1050, 1450), k: [1, w / 2, d / 2, 2], over: true });
    kit.fields.draw("glow", ground(at), { size: 1.75 * s, a, b, power: 0.55, alpha: held(t, 60, 300, 800, 1400), k: [0.25] });
    if (who === "pirate" || who === "flag") {
      const up = smooth(part(t, 40, 320)) * (1 - smooth(part(t, 1120, 1420)));
      if (up > 0.01) {
        const { all, uniforms } = kit.models.flag;
        all.visible = true; all.position.set(x - 0.72 * s, GROUND - (1 - up) * 1.5, z + 0.1 * s); all.scale.setScalar(s * (0.7 + 0.35 * up)); all.rotation.set(-0.95, 0, Math.sin(t / 170) * 0.09 + 0.05);
        uniforms.wind.value = 1; uniforms.black.value = Number(who === "pirate"); uniforms.hang.value = 0;
      }
      if (who === "pirate") slash(kit, t, { at, way: -0.6, long: 1.5 * s, start: 180, ms: 90, fade: 260, width: 0.07, high: 0.66, look: "blade", color: col("#fff4de"), edge: col("#ffa65a"), power: 1 });
    }
    if (who === "mermaid") {
      const on = held(t, 40, 260, 740, 800);
      kit.fields.draw("caustics", ground(at, GROUND + 0.01), { size: 2.1 * s, a: col("#ffffff"), b: col(LAGOON.light), power: 0.6, alpha: held(t, 0, 200, 900, 1450), k: [1.9 * s, 0.9] });
      for (let i = 0; i < 9; i++) { const a1 = i / 9 * 6.28 + t / 420; kit.fields.draw("glow", { x: x + Math.cos(a1) * s, y: high, z: z + Math.sin(a1) * 1.15 * s }, { size: 0.15, a: col("#ffffff"), b: col("#c8f4ff"), power: 1.1, alpha: on, k: [0.3], over: true }); }
    }
    if (who === "king") {
      const up = easeOut(part(t, 120, 620)), on = held(t, 120, 400, 1050, 1420);
      kit.models.crown.draw(x, 0.8 + up * 0.75, z - 0.25 * s, 1.15 * s, t / 900, -0.9, on);
      kit.fields.draw("glow", { x, y: 0.7, z: z - 0.1 }, { size: 1.9 * s, a: col("#35f29a"), b: col("#0a6a58"), power: 0.5, alpha: on, k: [0.1], over: true });
      kit.lamp({ x, y: 1.6, z }, col("#35f29a"), 12 * on);
    } else kit.lamp({ x, y: 1.5, z }, b, 9 * held(t, 0, 200, 700, 1400));
  } });
}

/** What brought points leaps out of its card and flies to whoever gets them. */
export function prize(kit: Kit, { prize: { kind, from: [x, z] }, to, nth }: Of<"prize">) {
  const at = { x, y: 0.55, z }, goal = () => v3(to[0] + some(-0.5, 0.5), 0.45, to[1] + some(-0.2, 0.2)), much = { fourteen: 4, black: 7, mermaid: 4, pirate: 6, king: 7 }[kind], land = 1050;
  const fly = (body: "coin" | "pearl" | "iron", count: number, color?: string, size = 0.19) => { for (let i = 0; i < count; i++) { const a = i / count * 6.28 + nth, one = kit.debris.send(body, x + Math.cos(a) * 0.15, 0.6, z + Math.sin(a) * 0.15, { size: size * some(0.9, 1.1), life: 2.4, goal: goal(), leave: 0.34 + i * 0.045, fly: 0.6, high: some(0.8, 1.4), fall: 9, ...(color ? { color: col(color) } : {}) }); one.way.set(Math.cos(a) * some(0.5, 1.2), some(2.6, 3.8), Math.sin(a) * some(0.5, 1.2)); } };
  const cues: Cue[] = [[0, () => {
    if (kind === "pirate") souls(kit, at, 12, { out: 0.9, up: 1.8 }, 0.4); else if (kind === "mermaid") { drops(kit, at, 16, { out: 1.3, up: 2 }, LAGOON.light, 0.4, 0.2); fly("pearl", 4, undefined, 0.13); } else if (kind === "king") { fly("iron", kit.level.much(7, 4), "#ffc24a", 0.16); pearls(kit, at, 9, { r: 0.4, turn: 3, up: 1 }); } else glints(kit, at, 12, { out: 1, up: 1.2 }, 0.4, "#ffd25e", 0.2);
    fly("coin", much);
    // Gold dust draws the way.
    for (let i = 0, n = kit.level.much(18, 6); i < n; i++) kit.send("mote", { x: x + some(-0.3, 0.3), y: 0.7, z: z + some(-0.3, 0.3) }, { way: { x: some(-1, 1), y: some(1, 2.4), z: some(-1, 1) }, to: { x: to[0], y: 0.5, z: to[1] }, pull: 2.5, life: some(0.8, 1.2), wait: i * 0.018, size: some(0.02, 0.045), color: col("#ffe08a"), fade: col("#ff9d1e"), power: 1.6, curve: "drawn" });
  }], [land, () => { glints(kit, { x: to[0], y: 0.55, z: to[1] }, 16, { out: 1, up: 0.8 }, 0.8, "#ffd25e", 0.25); sparks(kit, { x: to[0], y: 0.5, z: to[1] }, 6, { out: 1.8, up: 1.2, size: 0.8 }, "#fff3c0", "#ffab2a"); }]];
  kit.play({ length: 1900, cues, draw(t) {
    flash(kit, t, 0, at, kind === "king" || kind === "mermaid" ? "#7df3e6" : kind === "pirate" ? "#4dffa6" : "#ffc24a", kind === "black" ? 1.5 : 1.1, 260, 0.9);
    flash(kit, t, land, { x: to[0], z: to[1] }, "#ffc24a", 1.5, 360, 0.5);
    for (let i = 0; i < 2; i++) { const head = easeIn(part(t, 330 + i * 90, 940 + i * 60), 1.5), on = held(t, 330 + i * 90, 420 + i * 90, 920, 1100); ribbon(kit, 22, (u, p) => { const k = Math.max(0, head - 0.42 * (1 - u)); p.set(mix(x, to[0], k), 0.65 + Math.sin(Math.PI * k) * (1 + i * 0.35), mix(z, to[1], k) + Math.sin(k * 6.28 + i * 3) * 0.12); }, { look: "comet", color: col("#fff0b8"), edge: col("#ffa21e"), width: (u) => 0.1 * u, alpha: on * 0.9, power: 1.2, seed: i * 0.3 }); }
  } });
}
/** The cards have arrived where they belong. */
export function home(kit: Kit, { to: [x, z], rich }: Of<"home">) {
  kit.play({ length: 1200, cues: [[300, () => { const at = { x, y: 0.5, z }; glints(kit, at, 10 + rich * 6, { out: 0.8, up: 0.8 }, 0.7, "#ffd25e", 0.3); if (rich) coins(kit, at, 3 + rich * 3, { out: 1.1, up: 2.8, size: 0.9 }, 1.1); }]], draw(t) {
    kit.fields.draw("glow", { x, y: 0.42, z }, { size: 1.5, tall: 0.85, a: col("#fff0c0"), b: col("#ffae2c"), power: 0.5, alpha: held(t, 260, 360, 420, 900), k: [0.1], over: true });
  } });
}

/** A black card takes the lead away: the light of the one that had it is cut through and falls apart. */
export function cut(kit: Kit, { at: [x, z], w, by: [bx, bz], wait }: Of<"cut">) {
  const at = { x, z }, way = Math.atan2(z - bz, x - bx), d = w * 1.4, s = w / 1.3;
  kit.play({ length: 1000, cues: [[70, () => { sparks(kit, { x, y: 0.15, z }, 12, { to: way, wide: 0.3, out: 3.4, up: 1, size: 0.8 }, "#f2f7ff", "#8ea4c8"); smoke(kit, { x, y: 0.1, z }, 5, { to: way, wide: 0.8, out: 1, size: 0.6 * s }, "#1b1c24", "#08080c", 0.5); }]], draw(t) {
    const part1 = part(t, 60, 420);
    for (const side of [-1, 1]) kit.fields.draw("edge", { x: x - Math.sin(way) * side * part1 * 0.22, y: 0.12 + part1 * 0.2, z: z + Math.cos(way) * side * part1 * 0.22 }, { size: w * 0.8, tall: d * 0.75, turn: side * part1 * 0.12, a: col("#fff3cf"), b: col("#ffb640"), power: 0.9, alpha: held(t, 0, 40, 80, 460) * 0.6, k: [1, w / 2, d / 2, 2], over: true });
    slash(kit, t, { at, way, long: 1.35 * s, start: 30, ms: 70, fade: 280, width: 0.085, high: 0.24, look: "blade", color: col("#eef4ff"), edge: col("#6f86b4"), power: 1.3 });
  } }, wait);
}
/** The wave of the whale reaches one card after the other, and takes from each what made it special. */
export function washed(kit: Kit, { by: [bx, bz], at, w, wait }: Of<"washed">) {
  const s = w / 1.3, cards = at.map(({ at: [x, z], who }) => ({ x, z, who, when: 60 + Math.hypot(x - bx, z - bz) * 150, way: Math.atan2(z - bz, x - bx) })), last = Math.max(0, ...cards.map(({ when }) => when));
  kit.play({ key: "washed", length: last + 1700, cues: cards.flatMap(({ x, z, who, when, way }): Cue[] => [[when, () => {
    const spot = { x, y: 0.2, z };
    drops(kit, spot, 20, { to: way, wide: 1, out: 2.4, up: 2, size: s }, "#a8dcee", 0.3, 0.4);
    if (who === "pirate") { embers(kit, spot, 12, { out: 0.8, up: 1.2 }, "#ff8a3a", "#5a1206"); spray(kit, spot, 10, { out: 0.7, up: 2.1, size: 1.2 * s }, "#f4f8fa", 0.34); }
    else if (who === "king") { for (let i = 0, n = kit.level.much(14, 5); i < n; i++) { const a = i / n * 6.28; kit.send("soul", { x: x + Math.cos(a) * 0.8 * s, y: 0.8, z: z + Math.sin(a) * 0.9 * s }, { to: { x, y: -0.3, z }, pull: 2, swirl: 2.4, life: some(0.6, 1), size: some(0.18, 0.28) * s, color: col("#4dffa6"), fade: col("#2b7fa0"), power: 0.9, curve: "drawn" }); } }
    else if (who === "mermaid") { ripple(kit, { x, z }, 1.2 * s, 0, LAGOON.light); ripple(kit, { x, z }, 1.7 * s, 0.18, LAGOON.light); bubbles(kit, spot, 12, { up: 0.7 }, 0.7 * s, LAGOON.light); }
    else if (who === null) smoke(kit, spot, 7, { to: way, wide: 0.6, out: 2, size: 0.7 * s }, "#16171f", "#4a6272", 0.5);
    else glints(kit, spot, 6, {}, 0.4, "#dfeaff", 0.2);
  }]]), draw(t) {
    for (const { x, z, who, when } of cards) {
      const on = held(t, when - 90, when + 40, when + 300, when + 1100);
      kit.fields.draw("pool", ground({ x, z }), { size: 1.7 * s, a: col("#12567c"), b: col("#a5ecff"), alpha: on * 0.9, k: [1.05 * s * easeOut(part(t, when - 90, when + 260)), 0.4, 0.7, part(t, when + 200, when + 1100)], seed: when });
      // What it was is seen once more and is washed off.
      if (who === "king") kit.fields.draw("rim", ground({ x, z }, GROUND + 0.01), { size: 1.5 * s, a: col("#35f29a"), b: col("#6a48e8"), power: 0.8, alpha: held(t, 0, 90, when, when + 420), k: [0.75 * s * (1 - 0.7 * part(t, when, when + 420)), 0.9], seed: 3 });
      if (who === "mermaid") kit.fields.draw("sigil", ground({ x, z }, GROUND + 0.01), { size: 1.25 * s * (1 + 0.5 * easeOut(part(t, when, when + 500))), a: col(LAGOON.foam), b: col(LAGOON.light), power: 0.6, alpha: held(t, 0, 90, when, when + 480), k: [1, 0, t / 900] });
      if (who === "pirate") kit.fields.draw("ring", ground({ x, z }, GROUND + 0.01), { size: 1.3 * s, a: col("#ffb04a"), b: col("#c42c08"), power: 0.9, alpha: held(t, 0, 90, when, when + 260), k: [0.85 * s, 0.14, 0.05], seed: 4 });
    }
  } }, wait);
}
/** Two giants of the sea on one table: the one that came last drives the other away. */
export function rival(kit: Kit, { last, at: [x, z], w }: Of<"rival">) {
  const at = { x, z }, s = w / 1.3, over = last === "whale";
  kit.play({ key: "rival", length: 3000, cues: over ? [
    [1350, () => { spray(kit, { x, y: 0.3, z }, 16, { out: 2.6, up: 1, size: 1.3 * s }, "#f2fbff", 0.3); drops(kit, { x, y: 0.3, z }, 40, { out: 3, up: 2.4 }, FOAM, 0.3, 0.8 * s); }],
    [1500, () => { for (let i = 0, n = kit.level.much(26, 8); i < n; i++) { const a = some(0, 6.28); kit.send("ink", { x: x + Math.cos(a) * 0.6, y: 0.12, z: z + Math.sin(a) * 0.6 }, { way: { x: Math.cos(a) * 2, y: 0.2, z: Math.sin(a) * 2 }, life: some(0.6, 1.2), size: some(0.15, 0.34) * s, color: col("#0b2836"), fade: col("#bfe0ea"), alpha: 0.7, curve: "smoke", drag: 1.8, rough: 0.4, solid: true }); } }],
  ] : [
    [200, () => bubbles(kit, { x, y: 0.1, z }, 22, { up: 0.6, size: 1.2 }, 1.2 * s, FOAM)],
    [500, () => { for (let i = 0, n = kit.level.much(30, 9); i < n; i++) { const a = some(0, 6.28), r = some(1.2, 2.6) * s; kit.send("foam", { x: x + Math.cos(a) * r, y: 0.1, z: z + Math.sin(a) * r }, { to: { x, y: 0, z }, pull: 1.6, swirl: -2.6, life: some(0.7, 1.2), size: some(0.12, 0.24), color: col("#eafaff"), fade: col(MURK), alpha: 0.8, curve: "solid", solid: true }); } }],
  ], draw(t) {
    if (over) {
      // Ink and arms are still there until the white wave arrives, which bends them over and thins them out.
      const hit = smooth(part(t, 1300, 1900)), on = held(t, 300, 800, 1500, 2300);
      kit.fields.draw("maelstrom", ground(at), { size: 2.5 * s, a: col("#0e4a5e"), b: col("#9fd2e0"), alpha: on, k: [1.6 * s * (1 - 0.5 * hit), 2.4 * (1 - hit), 0.2, 0.3 + hit], seed: 6 });
      arms(kit, at, 5, { ring: 1.1 * s, long: 1.9 * s, grow: (i) => smooth(part(t, 350 + i * 60, 900 + i * 60)) * (1 - smooth(part(t, 1700, 2400))), bend: mix(0.5, -1.5, hit), roll: 1.6, low: -0.3 * hit, thick: 0.17 * s });
      wave(kit, t, 1350, at, 3.4, { ms: 600, strength: 1 });
    } else {
      const away = part(t, 200, 1500);
      kit.fields.draw("pool", ground(at), { size: 2.6 * s, a: col("#1c6a90"), b: col("#a5ecff"), alpha: 1 - part(t, 1200, 1700), k: [1.9 * s * (1 - 0.75 * away), -3 * away - 0.5, 0.8, 0.2], seed: 2 });
      kit.fields.draw("maelstrom", ground(at, GROUND + 0.01), { size: 2.5 * s, a: col("#0b2836"), b: col(FOAM), alpha: 1 - part(t, 1700, 2500), k: [1.7 * s * easeOut(away) * (1 - part(t, 1700, 2500)), 3.2, 0.5, 0.9 * (1 - away)], seed: 5 });
    }
  } });
}
