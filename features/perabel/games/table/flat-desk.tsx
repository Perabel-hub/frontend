"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Desk, DeskState } from "@/features/perabel/games/table/desk";
import { paintBoard, paintCard, paintDigit, paintDigits, paintNote, paintPlate, paintTimer, paintTurn } from "@/features/perabel/games/table/stage/desk-paint";
import "@/features/perabel/games/table/flat-desk.css";

const DIGITS = [0, 1, 2];
/** The pixels that the lines of the card with the players are meant for, below each other and next to each other. */
const TALL = 890, WIDE = 1050;
type Paint = (context: CanvasRenderingContext2D, state: DeskState) => void;
type Photos = Parameters<typeof paintCard>[3];

const digits = ({ counter }: DeskState) => (counter?.text ?? "").padStart(DIGITS.length, " ");
const paints = (photos: Photos): Record<string, Paint> => ({
  sign: (c, { title }) => paintBoard(c, title),
  dial: (c, { turn }) => paintTimer(c, turn),
  turn: (c, { turn }) => paintTurn(c, turn),
  card: (c, { players }) => {
    const { width, height } = c.canvas, tall = width < height * 2.1;
    paintCard(c, players, tall, photos, width / (tall ? TALL : players.length > 2 ? WIDE * 1.3 : WIDE));
  },
  clock: (c, { clock }) => paintDigits(c, clock, false),
  plate: (c, { counter }) => paintPlate(c, counter?.label ?? ""),
  note: (c, { note }) => { if (note) paintNote(c, note); },
  ...Object.fromEntries(DIGITS.map(i => [`digit${i}`, (c, state) => paintDigit(c, digits(state)[i].trim())] satisfies [string, Paint])),
});
/** What a surface shows; it is painted again only when this changes. */
const looks: Record<string, (state: DeskState) => unknown> = {
  sign: ({ title }) => title,
  dial: ({ turn: { left, urgent } }) => [left, urgent],
  turn: ({ turn: { text, time, mine, urgent } }) => [text, time, mine, urgent],
  card: ({ players }) => players,
  clock: ({ clock }) => clock,
  plate: ({ counter }) => counter?.label,
  note: ({ note }) => note,
  ...Object.fromEntries(DIGITS.map(i => [`digit${i}`, (state: DeskState) => digits(state)[i]])),
};

/**
 * The things beside the game as they are seen from straight above: the same blackboard, timer, card, counter,
 * notebook and clock as on the 3D table. A screen reader gets the texts of the page instead.
 */
export function FlatDesk({ desk }: { desk: Desk }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const own = root.current;
    if (!own) return;
    const canvases = [...own.querySelectorAll("canvas")], seen = new Map<HTMLCanvasElement, string>();
    const pictures = new Map<string, HTMLImageElement | null>();
    let gone = false;
    const paint = paints((url) => {
      if (!pictures.has(url)) {
        const image = new Image();
        pictures.set(url, null);
        image.onload = () => { if (gone) return; pictures.set(url, image); show(true); };
        image.src = url;
      }
      return pictures.get(url) ?? null;
    });
    function show(again = false) {
      const state = desk.get();
      own!.dataset.counted = String(!!state.counter);
      own!.dataset.bare = String(!state.note);
      own!.dataset.many = String(state.players.length > 2);
      own!.dataset.double = String(state.players.length > 3);
      own!.style.setProperty("--rows", String(Math.max(2, state.players.length)));
      own!.style.setProperty("--hand", `${state.turn.left}turn`);
      for (const canvas of canvases) {
        const { clientWidth, clientHeight } = canvas, name = canvas.dataset.face!;
        if (!clientWidth || !clientHeight) continue;
        const sharp = Math.min(3, Math.max(2, devicePixelRatio)), width = Math.round(clientWidth * sharp), height = Math.round(clientHeight * sharp);
        const resized = canvas.width !== width || canvas.height !== height, look = JSON.stringify(looks[name](state)), before = seen.get(canvas);
        if (!resized && look === before && !(again && name === "card")) continue;
        if (resized) { canvas.width = width; canvas.height = height; }
        seen.set(canvas, look);
        const context = canvas.getContext("2d");
        if (!context) continue;
        context.clearRect(0, 0, width, height);
        paint[name](context, state);
        // The card with the new number falls into its place.
        if (name.startsWith("digit") && before !== undefined && look !== before && !matchMedia("(prefers-reduced-motion: reduce)").matches)
          canvas.animate([{ transform: "scaleY(.1)" }, { transform: "none" }], { duration: 220, easing: "ease-out" });
      }
    }
    show();
    // The font of the page may arrive after the first picture.
    void document.fonts?.ready.then(() => { if (!gone) { seen.clear(); show(); } });
    const observer = new ResizeObserver(() => show()), stop = desk.subscribe(() => show());
    for (const canvas of canvases) observer.observe(canvas);
    return () => { gone = true; stop(); observer.disconnect(); };
  }, [desk]);
  const face = (name: string) => <canvas data-face={name} />;
  return (
    <div ref={root} className="flat-desk" aria-hidden="true" style={{ "--rows": 2 } as CSSProperties}>
      <div className="flat-side" data-side="left">
        <div className="flat-thing flat-sign">{face("sign")}</div>
        <div className="flat-thing flat-clock">{face("clock")}</div>
      </div>
      <div className="flat-side" data-side="right">
        <div className="flat-thing flat-timer"><div className="flat-dial">{face("dial")}<i /></div>{face("turn")}</div>
        <div className="flat-thing flat-card">{face("card")}</div>
        <div className="flat-pair">
          <div className="flat-thing flat-counter"><div>{DIGITS.map(i => <span key={i}>{face(`digit${i}`)}</span>)}</div>{face("plate")}</div>
          <div className="flat-thing flat-note">{face("note")}</div>
        </div>
      </div>
    </div>
  );
}
