import { useCallback, useEffect, useState } from "react";
import type { createSound } from "@/features/perabel/solo/blocks/block-sound";
import { blockEffects, press, type BlockEffect } from "@/features/perabel/solo/blocks/block-effects";
import type { BlockState } from "@/features/perabel/solo/blocks/block-engine";
import { hearMove, impactOf, type Impact } from "@/features/perabel/solo/blocks/block-impact";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** How long the board is seen before the first move. */
const BEFORE = 700;
type Run = { effect: BlockEffect | null; state: BlockState; at: number; impact: Impact | null };

/** Plays shows on the machine for an administrator. The game itself and its records are not touched. */
export function useBlockEffects(sound: ReturnType<typeof createSound>, volume: number, theme: Theme) {
  const [run, setRun] = useState<Run | null>(null);
  useEffect(() => {
    const step = run?.effect?.steps[run.at];
    if (!run || !step) return;
    const timer = setTimeout(() => {
      const state = press(run.state, step);
      hearMove(sound, run.state, state, step[0], volume, theme);
      setRun({ ...run, state, at: run.at + 1, impact: state.landed !== run.state.landed ? impactOf(run.state, state, step[0] === "drop") : run.impact });
    }, step[2] ?? BEFORE);
    return () => clearTimeout(timer);
  }, [run, sound, volume, theme]);
  const open = useCallback(() => setRun({ effect: null, state: blockEffects[0].start(), at: 0, impact: null }), []);
  const close = useCallback(() => setRun(null), []);
  const show = useCallback((effect: BlockEffect) => {
    sound.unlock(volume);
    setRun({ effect, state: effect.start(), at: 0, impact: null });
  }, [sound, volume]);
  return { run, open, close, show };
}
