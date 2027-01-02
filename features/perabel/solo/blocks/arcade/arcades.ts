import type { Graphics } from "@/features/perabel/games/table/graphics";
import { createArcade, createStage, type Arcade, type ArcadeOptions, type Shown } from "@/features/perabel/solo/blocks/arcade/arcade-scene";
import type { Liveliness } from "@/features/perabel/solo/blocks/arcade/life/life";
import { loadView } from "@/features/perabel/solo/blocks/arcade/panorama";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/block-impact";

type Options = ArcadeOptions & {
  graphics: Graphics;
  /** Retain previously visited places. Otherwise there is only one at a time, for devices without the memory. */
  all: boolean;
  shown: Shown;
  /** How much of the chosen place is there. The player waits until it is 1. */
  onProgress: (share: number) => void;
  /** Neither this place nor another one can be drawn any more. */
  onLost: () => void;
};
const FADE_MS = 600;

export function createArcades(canvas: HTMLCanvasElement, veil: HTMLCanvasElement, { graphics, all, shown, onProgress, onLost, ...options }: Options) {
  const stage = createStage(canvas, graphics), made = new Map<Theme, Arcade>();
  let wanted = options.theme, front: Arcade | null = null, awake = false, busy = false, gone = false;
  const onContextLost = (event: Event) => { event.preventDefault(); if (!gone) onLost(); };
  canvas.addEventListener("webglcontextlost", onContextLost);

  async function make(theme: Theme) {
    const each = createArcade(stage, { ...options, theme }, shown);
    made.set(theme, each);
    onProgress(.5);
    await each.done;
    if (!gone) onProgress(.85);
    if (!gone) await stage.settled();
  }
  // Serialize shader preparation on the shared renderer. Latest selection wins.
  async function load() {
    busy = true;
    awake = false;
    onProgress(.1);
    while (!gone) {
      const theme = wanted;
      try {
        if (!made.has(theme)) {
          if (!all) {
            for (const previous of made.values()) previous.dispose();
            made.clear();
          }
          await new Promise(resolve => setTimeout(resolve, 32));
          if (gone) return;
          if (theme !== wanted) continue;
          await loadView(theme);
          if (gone) return;
          if (theme !== wanted) continue;
          await make(theme);
        }
        if (gone) return;
        if (theme !== wanted) continue;
        front = made.get(theme)!;
        front.wake(shown);
        awake = true;
        busy = false;
        onProgress(1);
        return;
      } catch (error) {
        if (gone) return;
        made.get(theme)?.dispose();
        made.delete(theme);
        if (theme === wanted) { console.error(error); return onLost(); }
      }
    }
  }
  void load();

  return {
    /** Changes the place: the picture of the old one lies over the new one and fades. */
    show(theme: Theme) {
      if (theme === wanted) return;
      wanted = theme;
      if (busy) return;
      const next = made.get(theme);
      if (!next) {
        front?.sleep();
        front = null;
        return void load();
      }
      if (awake && front) {
        front.still();
        veil.width = canvas.width;
        veil.height = canvas.height;
        veil.getContext("2d")!.drawImage(canvas, 0, 0);
        front.sleep();
        next.wake(shown);
        for (const old of veil.getAnimations()) old.cancel();
        const fade = veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: options.reducedMotion ? 1 : FADE_MS, easing: "ease-in-out" });
        fade.onfinish = () => { veil.width = veil.height = 0; };
      }
      front = next;
    },
    update(next: Shown, impact: Impact | null, call: Call | null) {
      shown = next;
      if (awake) front?.update(next, impact, call);
    },
    tune(next: Liveliness) { options.lively = next; for (const each of made.values()) each.tune(next); },
    press(action: BlockAction, held: boolean) { if (awake) front?.press(action, held); },
    dispose() {
      gone = true;
      canvas.removeEventListener("webglcontextlost", onContextLost);
      for (const each of made.values()) each.dispose();
      stage.dispose();
    },
  };
}
export type Arcades = ReturnType<typeof createArcades>;
