"use client";
import dynamic from "next/dynamic";

export const loadBoard3D = () => import("@/features/perabel/games/board/board-3d");
/** The 3D engine is not part of the page; a waiting room fetches it ahead. */
export const Board3D = dynamic(
  () => loadBoard3D().then((module) => module.Board3D),
  { ssr: false, loading: () => <span className="sr-only" role="status" /> },
);
