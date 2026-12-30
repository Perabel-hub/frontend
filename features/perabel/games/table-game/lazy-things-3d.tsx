"use client";
import dynamic from "next/dynamic";

/** The 3D engine is downloaded only by players who turn it on. */
export const Things3D = dynamic(
  () => import("@/features/perabel/games/table-game/things-3d").then((module) => module.Things3D),
  { ssr: false, loading: () => <span className="sr-only" role="status" /> },
);
