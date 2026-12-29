"use client";
import dynamic from "next/dynamic";
import "@/features/perabel/games/board/board-3d.css";

/** The 3D engine is downloaded only by players who turn it on. */
export const Board3D = dynamic(
  () => import("@/features/perabel/games/board/board-3d").then((module) => module.Board3D),
  { ssr: false, loading: () => <div className="board-slot" role="status" /> },
);
