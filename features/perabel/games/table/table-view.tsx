"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import type { Quality } from "@/features/perabel/games/table/graphics";
import type { Place } from "@/features/perabel/games/table/places";
import { FlatScene } from "@/features/perabel/games/table/flat-scene";
import { TableLoading } from "@/features/perabel/games/table/table-loading";
import { useEntrance } from "@/features/perabel/room/room-entrance";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/table.css";

/** What the 3D table is told while it stands up, lies down or moves to another place. */
export type Live3D = {
  place: Place;
  quality: Quality;
  /** Whether the table should stand in 3D or lie flat again, and how it stands when it first appears. */
  open: boolean;
  raised: boolean;
  /** The doors in front of the table open, and the player takes a seat. */
  arriving: boolean;
  /** The first picture is complete. */
  onReady: () => void;
  /** From 0, lying exactly over the flat table, to 1, the finished 3D view. */
  onRise: (progress: number) => void;
  onSettled: (open: boolean) => void;
  onUnavailable: () => void;
};
type Props<Scene extends object> = {
  view3d: View3D;
  game: string;
  /** The proportions of the table, the same for the flat one and for `frame` of the 3D one. */
  across: number;
  down: number;
  /** The width of the table in the units of the 3D one. */
  units: number;
  /** The 3D table of the game, loaded with `next/dynamic`, and what it shows. */
  Table: ComponentType<Scene & Live3D>;
  scene: Scene;
  /** The flat table. It fills the whole box. */
  children: ReactNode;
};

/** Holds the place of a table in the page and turns the flat one into the 3D one and back. */
export function TableView<Scene extends object>({ view3d, game, across, down, units, Table, scene, children }: Props<Scene>) {
  const { enabled, place, quality, bright } = view3d;
  const box = useRef<HTMLDivElement>(null);
  // Null while the table is on its way; only then are both on the page.
  const [arrived, setArrived] = useState<boolean | null>(enabled);
  // A table that starts in 3D is covered by a loading screen until it is there.
  const [covered] = useState(enabled);
  const [ready, setReady] = useState(false);
  const { phase, onReady } = useEntrance(), done = ready || !enabled;
  useEffect(() => { onReady(done); }, [onReady, done]);
  if (arrived !== null && arrived !== enabled) setArrived(null);

  // The whole room page takes on the colours of the place.
  useLayoutEffect(() => {
    const page = box.current?.closest("main");
    if (!page) return;
    page.dataset.place = place;
    return () => { delete page.dataset.place; };
  }, [place]);

  // Below the usual brightness a shade lies over the whole page; above it only the table gets lighter.
  useLayoutEffect(() => {
    const page = box.current?.closest("main");
    if (!page) return;
    page.style.setProperty("--shade", String(Math.max(0, 1 - bright / 100)));
    page.style.setProperty("--shine", String(Math.max(1, bright / 100)));
    page.toggleAttribute("data-shaded", bright < 100);
    page.toggleAttribute("data-shining", bright > 100);
    return () => { for (const name of ["data-shaded", "data-shining"]) page.removeAttribute(name); };
  }, [bright]);

  function rise(progress: number) {
    const flat = 1 - Math.min(1, Math.max(0, (progress - 0.16) / 0.2));
    box.current?.style.setProperty("--flat", String(flat));
    box.current?.toggleAttribute("data-raised", !flat);
  }
  return (
    <div ref={box} className="table-view" data-game={game} style={{ "--across": across, "--down": down } as CSSProperties}>
      {arrived !== true && <FlatScene place={place} units={units} />}
      {arrived !== true && <div className="table-flat">{children}</div>}
      {arrived !== false && <Table {...scene} place={place} quality={quality} open={enabled} raised={arrived === true} arriving={phase === "opening"} onReady={() => setReady(true)} onRise={rise} onSettled={setArrived}
        onUnavailable={() => { rise(0); setArrived(false); setReady(true); view3d.markUnavailable(); }} />}
      {covered && <TableLoading done={done} onSkip={() => view3d.toggle(false)} />}
    </div>
  );
}
