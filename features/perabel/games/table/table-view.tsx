"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import type { Quality } from "@/features/perabel/games/table/graphics";
import type { Place } from "@/features/perabel/games/table/places";
import { TableLoading } from "@/features/perabel/games/table/table-loading";
import { TableUnavailable } from "@/features/perabel/games/table/table-unavailable";
import { useEntrance } from "@/features/perabel/room/room-entrance";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/table.css";

/** What the table is told besides the game that lies on it. */
export type Live3D = {
  place: Place;
  quality: Quality;
  /** The doors in front of the table open, and the player takes a seat. */
  arriving: boolean;
  /** The first picture is complete. */
  onReady: () => void;
  onUnavailable: () => void;
};
type Props<Scene extends object> = {
  view3d: View3D;
  game: string;
  /** The proportions of the table, the same as those of its `frame`. */
  across: number;
  down: number;
  /** The table of the game, loaded with `next/dynamic`, and what it shows. */
  Table: ComponentType<Scene & Live3D>;
  scene: Scene;
};

/** Holds the place of a table in the page, and covers the page until the table is there. */
export function TableView<Scene extends object>({ view3d, game, across, down, Table, scene }: Props<Scene>) {
  const { unavailable, place, quality, bright } = view3d;
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  // Nobody has to wait for a player whose device cannot show the table.
  const { phase, onReady } = useEntrance(), done = ready || unavailable;
  useEffect(() => { onReady(done); }, [onReady, done]);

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

  return (
    <div ref={box} className="table-view" data-game={game} style={{ "--across": across, "--down": down } as CSSProperties}>
      {unavailable
        ? <TableUnavailable />
        : <Table {...scene} place={place} quality={quality} arriving={phase === "opening"} onReady={() => setReady(true)} onUnavailable={view3d.markUnavailable} />}
      <TableLoading done={done} />
    </div>
  );
}
