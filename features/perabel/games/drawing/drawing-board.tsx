"use client";
import dynamic from "next/dynamic";
export const DrawingBoard = dynamic(
  () => import("./drawing-board-canvas").then((module) => module.DrawingBoard),
  {
    ssr: false,
    loading: () => (
      <div className="pb-board animate-pulse" aria-label="그림판 준비 중" />
    ),
  },
);
