import * as THREE from "three";
import { easeIn, easeOut, held, mix, part, smooth, spring } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, lean, some, v3, X, Y, Z, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import type { Scene } from "@/features/perabel/games/skullking/effects/scenes";
import { DEAL_FLY as FLY, DEAL_SQUARE as SQUARE, ROUND_MS, START_MS } from "@/features/perabel/games/skullking/effects/timings";

type Of<K extends Scene["kind"]> = Extract<Scene, { kind: K }>;
const LYING = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);
/** The clock of the table, around which everything of an opening gathers. */
const MIDDLE = { x: 0, z: 0.37 };
/** A compass comes up in the middle of the table and finds north. Nothing shines here: a bright beginning hurts the eyes. */
export function start(kit: Kit) {
  kit.play({ key: "opening", length: START_MS + 500, draw(t) {
    // The needle swings past its goal again and again, a little less each time.
    const u = part(t, 250, 1480), swing = (1 - u) ** 2 * 13 * Math.cos(u * 15), clear = held(t, 260, 620, 1560, START_MS + 200);
    kit.fields.draw("shade", { ...MIDDLE, y: 0.5 }, { size: 1.12, a: col("#000000"), alpha: clear * 0.5, k: [0.6], over: true });
    kit.fields.draw("compass", { ...MIDDLE, y: 0.55 }, { size: 1.02, a: col("#f0b64a"), b: col("#4a2708"), alpha: clear, k: [1.5708 + swing, 1, easeOut(part(t, 300, 800))], over: true });
  } });
}
/** An old map is rolled out, the round is written on it in ink, and a compass points at whoever begins. */
export function round(kit: Kit, { text, first: [x, z], wait }: Of<"round">) {
  const at = { x: -0.02, y: 0.62, z: 0.12 }, rose = { x: 1.13, y: 0.72, z: 0.12 }, way = Math.atan2(-(z - rose.z), x - rose.x);
  kit.play({ key: "round", length: ROUND_MS, cues: [
    [30, () => { for (let i = 0, n = kit.level.much(16, 5); i < n; i++) kit.send("smoke", { x: some(-0.6, 0.6), y: 0.5, z: some(-0.7, 0.9) }, { way: { x: some(-1.6, 1.6), y: some(0.1, 0.4), z: some(-0.4, 0.4) }, life: some(0.5, 1), size: some(0.15, 0.3), color: col("#cdb48a"), fade: col("#8a744e"), alpha: 0.2, curve: "smoke", drag: 2.6, solid: true }); }],
  ], draw(t) {
    const open = spring(part(t, 0, 420), 1.3, 5.5) * (1 - easeIn(part(t, ROUND_MS - 260, ROUND_MS), 2)), alpha = held(t, 0, 60, ROUND_MS - 90, ROUND_MS), size = 1 + 0.04 * Math.sin(part(t, 0, 420) * 3.14);
    kit.fields.draw("shade", { x: at.x + 0.12, y: 0.4, z: at.z + 0.14 }, { size: 1.95 * (0.15 + 0.85 * open), tall: 1.02, a: col("#000000"), alpha: 0.5 * alpha, k: [0.35], over: true });
    kit.models.map.draw(at, size, Math.min(1, open), part(t, 220, 880), text, alpha);
    const clear = held(t, 260, 420, ROUND_MS - 330, ROUND_MS - 230), u = part(t, 380, 1050);
    kit.fields.draw("compass", rose, { size: 0.52, a: col("#9a6a1e"), b: col("#2c1606"), alpha: clear, k: [way + (1 - u) ** 2 * 9 * Math.cos(u * 11), 1, easeOut(part(t, 300, 620))], over: true });
  } }, wait);
}

const from = v3(), to = v3(), mid = v3(), place = v3(), lies = new THREE.Quaternion();
/** Two packets are bent, riffled into each other and squared, and the cards fly round the table. Nobody sees a face. */
export function deal(kit: Kit, { to: seats, from: first, cards, wait, beat }: Of<"deal">) {
  const RIFFLE = 430, W = 0.92, packet = kit.level.tier === "low" ? 10 : 16;
  const flights = Array.from({ length: cards * seats.length }, (_, i) => { const n = Math.floor(i / seats.length), seat = (first + i) % seats.length; return { seat, start: SQUARE + n * beat + i % seats.length * Math.min(26, 200 / seats.length), spin: some(-2.6, 2.6) + (i % 2 ? 6.28 : -6.28) * Number(i % 3 === 0), side: some(-0.55, 0.55), high: some(0.7, 1.25), lean: some(-0.5, 0.5), long: FLY * some(0.9, 1.1) }; });
  const end = SQUARE + cards * beat + FLY + 150;
  kit.play({ key: "deal", length: end, cues: [
    [RIFFLE - 40, () => { for (let i = 0, n = kit.level.much(13, 5); i < n; i++) kit.send(i % 4 ? "dust" : "fibre", { x: some(-0.3, 0.3), y: 0.5, z: MIDDLE.z + some(-0.6, 0.6) }, { way: { x: some(-0.9, 0.9), y: some(0.2, 1), z: some(-0.5, 0.5) }, life: some(0.5, 1.1), size: i % 4 ? some(0.03, 0.06) : 0.07, color: col("#f2e6cc"), fade: col("#c2ae88"), alpha: 0.7, curve: "smoke", drag: 2.2, rough: 0.3, spin: some(-5, 5), fall: 1, solid: true }); }],
  ], draw(t) {
    const on = part(t, 0, 90), rest = packet * 2 * Math.max(0, 1 - part(t, SQUARE, end - FLY)), apart = (1 - smooth(part(t, 250, SQUARE - 30))) * 0.62 * smooth(part(t, 0, 130)), lift = held(t, 60, 220, 300, SQUARE);
    kit.fields.draw("shade", { x: MIDDLE.x + 0.1, y: 0.42, z: MIDDLE.z + 0.1 }, { size: 0.75 + apart, tall: 0.85, a: col("#000000"), alpha: 0.45 * on * Number(rest > 0), k: [0.5], over: true });
    for (let i = 0; i < rest; i++) {
      // Every other card belongs to the left packet, and they fall into each other from below.
      const side = i % 2 ? 1 : -1, n = i / (packet * 2), falls = smooth(part(t, 230 + n * 190, 330 + n * 190)), bent = lift * (1 - falls);
      place.set(MIDDLE.x + side * (apart * (1 - falls * 0.55) + bent * 0.1), 0.5 + i * 0.012 + bent * (0.34 + n * 0.3), MIDDLE.z + side * 0.03 * (1 - falls));
      lies.copy(LYING); lean(lies, Z, side * bent * -0.55); lean(lies, Y, side * 0.1 * (1 - part(t, 360, SQUARE)));
      kit.models.deck.draw(place, W, lies, bent * 0.1, bent * side * 0.34, on);
    }
    for (const { seat, start: go, spin, side, high, lean: tip, long } of flights) {
      const u = part(t, go, go + long), gone = part(t, go + long, go + long + 130);
      if (!u || gone >= 1) continue;
      const [x, z] = seats[seat], far = Math.hypot(x, z) || 1, e = u * u * (3 - 2 * u), back = 1 - e;
      from.set(MIDDLE.x, 0.85, MIDDLE.z); to.set(x, 0.75, z); mid.set((x + MIDDLE.x) / 2 - z / far * side, high + 0.85, (z + MIDDLE.z) / 2 + x / far * side);
      place.set(0, 0, 0).addScaledVector(from, back * back).addScaledVector(mid, 2 * back * e).addScaledVector(to, e * e);
      // It overshoots a little into the hand and comes back.
      const push = Math.sin(gone * Math.PI) * 0.09; place.x += x / far * push; place.z += z / far * push;
      lies.copy(LYING); lean(lies, X, tip * Math.sin(Math.PI * u)); lean(lies, Y, Math.atan2(x, z) * e + spin * (1 - e)); 
      kit.models.deck.draw(place, mix(W, 0.8, e), lies, 0.16 * Math.sin(Math.PI * u) * Math.sin(u * 9 + side * 9), 0.1 * Math.sin(u * 7 + tip * 9) * (1 - u), 1 - easeIn(gone, 3));
      kit.fields.draw("shade", { x: place.x + place.y * 0.14, y: GROUND, z: place.z + place.y * 0.12 }, { size: 0.5, tall: 0.62, turn: spin * (1 - e), a: col("#000000"), alpha: 0.28 * (1 - gone), k: [0.7] });
    }
  } }, wait);
}
