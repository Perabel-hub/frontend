import { clamp, col, out, part, smooth, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { Ink } from "@/features/perabel/games/mahjong/effects/engine/brush";
import type { Cine } from "@/features/perabel/games/mahjong/effects/engine/cinema";

export type Name = { signs: string; label: string; ink: Ink; /** Smaller, in a row of its own: how often the points count. */ sum?: boolean };
const SUM = 0.62, LINE = 1.42;
/** The name of a hand in large signs with what it is called in the language of the player below. Several names stand side by side, on a tall screen one below the other and above what the picture shows. */
export function createTitle(cine: Cine, names: Name[], { from, until, y = -0.52, size = 1, every = 0.5 }: { from: number; until: number; /** How long after one name the next one comes. */ every?: number; y?: number; size?: number }) {
  const made = names.map(({ signs, label, ink, sum }) => ({ signs, label, ink, sum, wide: cine.brush.write(signs, ink).wide, low: cine.brush.write(label, "ivory").wide })), at = v3(), under = v3(), black = col("#000000").clone();
  const rows = (each: number) => { const list: (typeof made)[] = []; for (const one of made) { const last = list.at(-1); if (last && !one.sum && last.length < each) last.push(one); else list.push([one]); } return list; }, many = made.filter(({ sum }) => !sum).length;
  return (t: number) => {
    if (t < from || !made.length) return; const tall = cine.camera.aspect < 0.8, gone = part(t, until - 0.7, until), room = cine.high - Math.max(0, -cine.floor - cine.high), lines = rows(tall ? 1 : many === 4 ? 2 : 3), middle = made.length > 1 && !tall ? Math.max(cine.floor + cine.high * 0.3, -0.44 * room) : Math.max(cine.floor + cine.high * 0.2, tall ? cine.high * 0.5 : y * room);
    const share = lines.reduce((sum, [one]) => sum + (one.sum ? SUM : 1), 0), wide = Math.max(...lines.map((line) => line.reduce((sum, one) => sum + one.wide * (one.sum ? SUM : 1), 0) + (line.length - 1) * 0.55)), high = Math.min(cine.wide * 1.7 / wide, cine.high * (tall ? many > 1 ? 0.78 : 0.42 : many > 1 ? 0.62 : 0.5) / share / (made.length > 1 ? LINE * 0.8 : 1)) * size, come = smooth(part(t, from, from + 0.5)) * (1 - gone), whole = share * high * LINE;
    if (made.length > 1) for (let i = 0; i < 2; i++) cine.sheets.draw("shade", at.set(0, middle, 0), { size: high * wide * 1.5, tall: whole * 1.7, color: black, alpha: 0.5 * come, dark: true });
    let down = middle + (made.length > 1 ? whole / 2 - high * 0.55 : 0), n = 0;
    for (const line of lines) {
      const big = high * (line[0].sum ? SUM : 1), all = line.reduce((sum, one) => sum + one.wide, 0) * big + (line.length - 1) * 0.55 * big; let x = -all / 2;
      for (const { signs, label, ink, wide: w, low } of line) {
        const begin = from + n++ * every, shown = part(t, begin, begin + 0.55), here = x + w * big / 2; x += (w + 0.55) * big; if (shown <= 0) continue;
        at.set(here, down, 0); if (made.length === 1) cine.sheets.draw("shade", at, { size: big * w * 1.35, tall: big * 2.3, color: black, alpha: 0.5 * smooth(shown) * (1 - gone), dark: true });
        // The signs come out of the light from the first stroke to the last one and keep growing by very little.
        cine.brush.draw(signs, ink, { at, high: big * (1 + 0.16 * (1 - out(shown, 3)) + 0.03 * smooth(clamp((t - begin) / 3))), shown: smooth(shown) * 1.05, sweep: part(t, begin + 0.5, begin + 1.5), gone, glow: 0.25 + 0.7 * Math.exp(-(t - begin) * 2.2), alpha: smooth(part(shown, 0, 0.3)) }, { stack: false });
        const small = Math.min(big * (line[0].sum ? 0.4 : 0.27), (made.length > 1 ? Math.max(w * big * 1.05, tall ? cine.wide * 1.4 : 0) : cine.wide * 1.6) / low), told = part(t, begin + 0.4, begin + 0.9); under.set(here, down - big * 0.5 - small * 0.62, 0.05);
        if (told) cine.sheets.draw("shade", under, { size: small * low * 1.5, tall: small * 2.6, color: black, alpha: 0.55 * smooth(told) * (1 - gone), dark: true }); cine.brush.draw(label, "ivory", { at: under, high: small, shown: told * 1.1, gone, glow: 0.1, alpha: smooth(told) });
      }
      down -= big * LINE * (lines.length > 1 && line !== lines.at(-1) && lines[lines.indexOf(line) + 1][0].sum ? 0.98 : 1);
    }
  };
}
