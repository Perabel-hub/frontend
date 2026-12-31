import type { Graphics } from "@/features/perabel/games/table/graphics";
import { createArcade, createStage, type Arcade, type ArcadeOptions, type Shown } from "@/features/perabel/solo/blocks/arcade/arcade-scene";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
import { themes, type Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

type Options = Omit<ArcadeOptions, "onFlat"> & {
  graphics: Graphics;
  /** Every place is made at the start and stays. Otherwise there is only one at a time, for devices without the memory. */
  all: boolean;
  /** The game lies over the flat page first. */
  flat: boolean;
  shown: Shown;
  onFlat: () => void;
  /** So many of the places are there. The player has to wait until all of them are. */
  onProgress: (made: number, of: number) => void;
  /** Neither this place nor another one can be drawn any more. */
  onLost: () => void;
};
/** After this long the player goes in. What is still missing is made when it is chosen. */
const PATIENCE_MS = 40000;
const FADE_MS = 600, LEAVE_MS = 450;
/** Lets the page draw how far it has come. */
const breath = () => new Promise(resolve => setTimeout(resolve, 34));

/** All places of the game on one canvas. They are made one after the other behind a loading screen, and then change without a wait. */
export function createArcades(canvas: HTMLCanvasElement, veil: HTMLCanvasElement, { graphics, all, flat, shown, onProgress, onLost, onFlat, ...options }: Options) {
  const stage = createStage(canvas, graphics), made = new Map<Theme, Arcade>();
  let wanted = options.theme, front: Arcade | null = null, awake = false, busy = false, gone = false, away = 0, entered = false;
  const onContextLost = (event: Event) => { event.preventDefault(); if (!gone) onLost(); };
  canvas.addEventListener("webglcontextlost", onContextLost);

  async function make(theme: Theme) {
    const each = createArcade(stage, { ...options, theme, onFlat: () => {
      onFlat();
      // The flat page fades in over the last picture.
      away = window.setTimeout(() => { front?.sleep(); awake = false; }, LEAVE_MS);
    } }, shown);
    made.set(theme, each);
    await each.done;
    await stage.settled();
  }
  /** Makes what is missing: the wanted place first, and then all the others. */
  async function load() {
    if (busy) return;
    busy = true;
    const since = performance.now(), missing = [wanted, ...themes.filter(each => all && !entered && each !== wanted)].filter(each => !made.has(each)), of = missing.length;
    for (const [at, theme] of missing.entries()) {
      if (at && performance.now() - since > PATIENCE_MS) break;
      onProgress(at, of);
      await breath();
      if (gone) return;
      try { await make(theme); } catch (error) {
        if (gone) return;
        // Without the first place there is no picture at all. Another one is tried again when it is chosen.
        made.delete(theme);
        if (theme === wanted) { console.error(error); return onLost(); }
      }
      if (gone) return;
    }
    busy = false;
    entered = true;
    if (!made.has(wanted)) return void load();
    front = made.get(wanted)!;
    front.wake(shown, flat);
    awake = true;
    await stage.settled();
    if (!gone) onProgress(of, of);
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
        if (!all) for (const [name, each] of made) { each.dispose(); made.delete(name); }
        front = null;
        return void load();
      }
      if (awake && front) {
        front.still();
        veil.width = canvas.width;
        veil.height = canvas.height;
        veil.getContext("2d")!.drawImage(canvas, 0, 0);
        front.sleep();
        next.wake(shown, flat);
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
    /** Lies down over the flat page, or rises from it. */
    lay(next: boolean) {
      if (next === flat) return;
      flat = next;
      clearTimeout(away);
      if (!front) return;
      if (!awake) { front.wake(shown, true); awake = true; }
      front.lay(flat);
    },
    press(action: BlockAction, held: boolean) { if (awake) front?.press(action, held); },
    resetView() { front?.resetView(); },
    dispose() {
      gone = true;
      clearTimeout(away);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      for (const each of made.values()) each.dispose();
      stage.dispose();
    },
  };
}
export type Arcades = ReturnType<typeof createArcades>;
