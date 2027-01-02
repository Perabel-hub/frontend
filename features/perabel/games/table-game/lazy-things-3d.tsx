"use client";
import dynamic from "next/dynamic";

export const loadThings3D = () => import("@/features/perabel/games/table-game/things-3d");
/** The 3D engine is not part of the page; a waiting room fetches it ahead. */
export const Things3D = dynamic(
  () => loadThings3D().then((module) => module.Things3D),
  { ssr: false, loading: () => <span className="sr-only" role="status" /> },
);
