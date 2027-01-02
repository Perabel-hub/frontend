"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Cinema } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import { meter } from "@/features/perabel/games/mahjong/effects/engine/meter";
import type { Scene } from "@/features/perabel/games/mahjong/effects/scenes";
import { useUltra } from "@/features/perabel/games/mahjong/ultra";
import { clock } from "@/features/perabel/shared/effects/clock";
import { useView3D } from "@/features/perabel/shared/use-view-3d";

export const loadCinema = () => Promise.all([import("@/features/perabel/games/mahjong/effects/engine/cinema"), import("@/features/perabel/games/mahjong/effects/scenes")]);
/** The large picture that lies over the table while a hand is settled. It is fetched with the first result and given back after the last one. */
export function CinemaView({ scene, next, onReady }: { /** The great hand that follows at once. */ next: Scene | null; /** What is shown now; a new `id` begins a new picture, and the same one hears of each `moment`. */ scene: Scene | null; /** Whether this device can show it at all. */ onReady: (works: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), cinema = useRef<Cinema | null>(null), seen = useRef(""), begun = useRef({ id: "", at: 0 }), { quality: chosen } = useView3D(), forced = useSyncExternalStore(meter.subscribe, () => meter.forced, () => null), ultra = useUltra(), tier = forced === "most" || !forced && chosen === "high" && ultra ? "ultra" as const : forced ?? chosen, quality = tier === "ultra" ? "high" as const : tier, [tools, setTools] = useState<Awaited<ReturnType<typeof loadCinema>> | null>(null);
  useEffect(() => { let open = true; loadCinema().then((made) => { if (open) setTools(made); }, () => { if (open) onReady(false); }); return () => { open = false; }; }, [onReady]);
  useEffect(() => {
    const own = box.current; if (!tools || !own) return;
    // A canvas whose picture was given back cannot be used again.
    const canvas = own.appendChild(document.createElement("canvas"));
    canvas.addEventListener("webglcontextlost", () => { if (canvas.isConnected) onReady(false); });
    try { cinema.current = tools[0].createCinema(canvas, quality, tier); seen.current = ""; onReady(true); } catch { onReady(false); }
    return () => { cinema.current?.dispose(); cinema.current = null; canvas.remove(); };
  }, [tools, quality, tier, onReady]);
  useEffect(() => {
    const now = cinema.current; if (!now || !tools) return;
    if (!scene) { seen.current = ""; now.rest(); return; }
    if (seen.current !== scene.id) { seen.current = scene.id; let open = true;
      // A picture that is set up again, because the screen or the quality has changed, goes on where it was.
      if (begun.current.id !== scene.id) begun.current = { id: scene.id, at: clock.now() - (scene.late ?? 0) * 1000 }; const { at } = begun.current; void tools[1].prepare(scene).then((make) => { if (open && seen.current === scene.id) now.play(scene.id, make, at); }, () => { if (open && scene.kind === "yakuman") onReady(false); }); return () => { open = seen.current === scene.id; }; }
  }, [scene, tools, onReady]);
  useEffect(() => {
    if (!next || !tools || scene) return;
    let open = true; void tools[1].prepare(next).then((make) => { if (open) cinema.current?.ready(next.id, make); }, () => {});
    return () => { open = false; };
  }, [next, scene, tools]);
  return <div ref={box} className="mj-scene" aria-hidden="true" />;
}
