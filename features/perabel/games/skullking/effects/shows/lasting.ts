import type { Theatre } from "@/features/perabel/games/table-game/theatre";
import { clock } from "@/features/perabel/shared/effects/clock";
import { easeIn, easeOut, held, mix, part, spring } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, some, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import { glints } from "@/features/perabel/games/skullking/effects/core/spray";
import type { Rim, Seal, SkullCue } from "@/features/perabel/games/skullking/effects/scenes";

type Wax = Seal & { born: number; broke: number };
type Edge = Rim & { born: number };
const PRESS = 230, LIFTS = 470, OVER = 720, BREAKS = 900, RUNS = 1500;
const TONES = { gold: ["#fff0c0", "#ffae2c"], black: ["#fff6dc", "#ffb640"], silver: ["#f6faff", "#9db8d8"] } as const;

/** What stays as long as the game says so: the wax on the bids, and the light around cards that bring points. Once it lies still no picture is needed. */
export function createLasting(kit: Kit, theatre: Theatre) {
  const seals = new Map<number, Wax>(), rims = new Map<number, Edge>();
  let id = "", busy = false;
  /** A stamp of brass comes down on warm wax. Nothing tells what has been bid. */
  function press({ at: [x, z] }: Seal) {
    kit.play({ length: OVER, cues: [[PRESS, () => {
      for (let i = 0, n = kit.level.much(11, 4); i < n; i++) { const a = some(0, 6.28); kit.debris.send("wax", x + Math.cos(a) * 0.2, 0.7, z + Math.sin(a) * 0.2, { size: some(0.035, 0.075), life: some(0.5, 0.9), bounce: 0.2, rub: 0.6 }).way.set(Math.cos(a) * some(0.5, 1.5), some(0.5, 1.5), Math.sin(a) * some(0.5, 1.4)); }
      for (let i = 0, n = kit.level.much(14, 4); i < n; i++) { const a = some(0, 6.28); kit.send("dust", { x: x + Math.cos(a) * 0.3, y: 0.68, z: z + Math.sin(a) * 0.3 }, { way: { x: Math.cos(a) * some(0.5, 1.5), y: some(0.05, 0.4), z: Math.sin(a) * some(0.5, 1.3) }, life: some(0.4, 0.8), size: some(0.03, 0.06), color: col("#efdcb0"), fade: col("#a88a58"), alpha: 0.7, curve: "smoke", drag: 3, rough: 0.2, solid: true }); }
      glints(kit, { x, y: 0.9, z }, 5, { out: 0.7 }, 0.25, "#ffdc80", 0.15); kit.shake(0.012, 110);
    }]], draw(t) {
      const down = easeIn(part(t, 0, PRESS), 2.4), up = easeIn(part(t, LIFTS, OVER), 1.8), high = 0.7 + (1 - down) * 2.2 + up * 2.6;
      kit.models.stamps.draw(x + up * 0.5, high, z - up * 0.35, 0.62 * (1 - 0.35 * up) * Math.min(1, part(t, 0, 70) * 1.2), 0.42 - 0.12 * down - 0.5 * up);
      kit.fields.draw("shade", { x: x + (high - 0.7) * 0.15, y: 0.69, z: z + (high - 0.7) * 0.15 }, { size: 0.38 + (high - 0.7) * 0.08, a: col("#000000"), alpha: 0.5 * down * (1 - up), k: [0.6], over: true });
    } });
  }
  function crack({ at: [x, z] }: Seal) {
    for (let i = 0, n = kit.level.much(10, 4); i < n; i++) { const a = i / n * 6.28 + some(-0.3, 0.3); kit.debris.send("wax", x + Math.cos(a) * 0.16, 0.78, z + Math.sin(a) * 0.16, { size: some(0.08, 0.15), life: some(0.7, 1.2), bounce: 0.25, rub: 0.5, wait: 0.28 }).way.set(Math.cos(a) * some(0.7, 1.9), some(1, 2.4), Math.sin(a) * some(0.7, 1.7)); }
    glints(kit, { x, y: 0.75, z }, 9, { out: 0.8, up: 0.5 }, 0.3, "#ffd98a", 0.4);
  }
  return {
    get busy() { return busy; },
    update(cue: SkullCue, first: boolean) {
      const now = clock.now(), quiet = first || kit.still;
      if (cue.id !== id) { id = cue.id; seals.clear(); rims.clear(); }
      for (const seal of cue.seals) {
        const old = seals.get(seal.seat);
        if (!old) {
          // Whoever has come too late only sees what is left.
          seals.set(seal.seat, { ...seal, born: quiet || seal.open ? -1e9 : now, broke: seal.open ? -1e9 : 0 });
          if (!quiet && !seal.open) press(seal);
        } else if (seal.open && !old.broke) { old.open = true; old.broke = quiet ? -1e9 : now; if (!quiet) crack(seal); } else old.at = seal.at;
      }
      for (const seat of seals.keys()) if (!cue.seals.some((one) => one.seat === seat)) seals.delete(seat);
      for (const rim of cue.rims) { const old = rims.get(rim.card); if (!old || old.look !== rim.look) rims.set(rim.card, { ...rim, born: quiet ? -1e9 : now }); }
      for (const card of rims.keys()) if (!cue.rims.some((one) => one.card === card)) rims.delete(card);
      busy = true;
    },
    draw() {
      const now = clock.now();
      busy = false;
      for (const { seat, at: [x, z], born, broke } of seals.values()) {
        const t = now - born, gone = broke ? now - broke : 0;
        if (gone > BREAKS) continue;
        if (t < OVER + 200 || broke) busy = true;
        const pressed = spring(part(t, PRESS, PRESS + 260), 1.6, 6);
        if (t < PRESS * 0.4) continue;
        // A drop of hot wax first, then what the stamp makes of it.
        const size = mix(0.22 * part(t, PRESS * 0.4, PRESS), 0.34, pressed);
        kit.fields.draw("seal", { x, y: 0.72, z }, { size, turn: 0.35 - seat * 0.21, a: col("#a8101c"), b: col("#ff6a5c"), alpha: 1 - part(gone, 420, BREAKS), k: [t < LIFTS ? pressed * 0.55 : 0.55 + 0.45 * easeOut(part(t, LIFTS, OVER)), broke ? easeOut(part(gone, 0, 480), 2) : 0, 0], seed: seat * 3 + 2, over: true });
      }
      for (const { card, w, look, born } of rims.values()) {
        const lies = theatre.lies(`card-${card}`), t = now - born, d = w * 1.4;
        if (!lies || lies.moving || t < 0) { if (lies) busy = true; continue; }
        if (t < RUNS) busy = true;
        const [a, b] = TONES[look], double = look === "black" ? 2 : 1;
        for (let i = 0; i < double; i++) kit.fields.draw("edge", { x: lies.at.x, y: lies.at.y + 0.03 + i * 0.01, z: lies.at.z }, { size: w * (0.8 + i * 0.12), tall: d * (0.75 + i * 0.1), a: col(a), b: col(b), power: 0.55 + 0.5 * held(t, 200, 500, 700, RUNS), alpha: part(t, 0, 200) * (i ? 0.55 : 0.85), k: [part(t, 0, 700), (w / 2) * (1 + i * 0.09), (d / 2) * (1 + i * 0.07), 2], over: true });
      }
      return busy;
    },
  };
}
