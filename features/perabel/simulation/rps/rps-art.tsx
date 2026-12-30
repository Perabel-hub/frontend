import type { Kind } from "@/features/perabel/simulation/rps/rps-engine";

type Part = { d: string; fill?: string; stroke?: string; width?: number };
export const KIND_COLORS = ["#7c8578", "#d8a94a", "#b9503c"] as const;
/** Pictures on a 36 by 36 square, shared by the canvas and the buttons. */
const ART: readonly (readonly Part[])[] = [
  [
    { d: "M7 21 11 11 20 7 29 13 30 23 23 29 12 28Z", fill: "#959c90", stroke: "#4f564c", width: 1.8 },
    { d: "M11 11 20 7 22 14 14 18Z", fill: "#bcc2b5" },
  ],
  [
    { d: "M10 6H21L27 12V30H10Z", fill: "#fffdf4", stroke: "#94702a", width: 1.8 },
    { d: "M21 6V12H27", stroke: "#94702a", width: 1.6 },
    { d: "M14 17H23M14 21H23M14 25H19", stroke: "#c8a867", width: 1.6 },
  ],
  [
    { d: "M11 6 21 22M25 6 15 22", stroke: "#59616a", width: 3.2 },
    { d: "M15 25.5a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0M28 25.5a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0", stroke: "#a83f2c", width: 2.6 },
  ],
];
const BACKS = ["#dde1d8", "#f6e2b2", "#f3cfc4"];

export function KindShape({ kind }: { kind: Kind }) {
  return (
    <>
      <circle cx="18" cy="18" r="17" fill={BACKS[kind]} stroke={KIND_COLORS[kind]} strokeWidth="1.6" />
      {ART[kind].map(part => <path key={part.d} d={part.d} fill={part.fill ?? "none"} stroke={part.stroke} strokeWidth={part.width} strokeLinejoin="round" strokeLinecap="round" />)}
    </>
  );
}
export const KindIcon = ({ kind, size = 32 }: { kind: Kind; size?: number }) =>
  <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true"><KindShape kind={kind} /></svg>;

/** Draws each picture once, so that hundreds of units only copy it. */
export function kindSprite(kind: Kind, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.max(1, Math.ceil(size));
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  context.scale(canvas.width / 36, canvas.height / 36);
  context.lineJoin = context.lineCap = "round";
  const back = new Path2D("M35 18a17 17 0 1 1-34 0a17 17 0 1 1 34 0");
  context.fillStyle = BACKS[kind];
  context.strokeStyle = KIND_COLORS[kind];
  context.lineWidth = 1.6;
  context.fill(back);
  context.stroke(back);
  for (const part of ART[kind]) {
    const path = new Path2D(part.d);
    if (part.fill) { context.fillStyle = part.fill; context.fill(path); }
    if (part.stroke) { context.strokeStyle = part.stroke; context.lineWidth = part.width ?? 1; context.stroke(path); }
  }
  return canvas;
}
