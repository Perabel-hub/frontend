"use client";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { handIndex, handLayout } from "@/features/perabel/games/table-game/hand-places";
import { faceKey, paintFace, pictureUrl, type Art } from "@/features/perabel/games/table-game/paint";
import type { Thing } from "@/features/perabel/games/table-game/things";
import "@/features/perabel/games/table-game/card-hand.css";

export type HandCard = {
  id: string;
  face: string;
  label: string;
  /** Handed to the game when the player chooses it. */
  pick?: string;
  selected?: boolean;
  /** Cannot be played now. */
  dim?: boolean;
  /** Has just come into the hand. */
  fresh?: boolean;
  /** Has its place already, but has not been dealt yet. */
  away?: boolean;
  /** Stands a little apart, such as the tile that was drawn. */
  apart?: boolean;
};
export type Hand = {
  cards: HandCard[];
  kind?: "card" | "tile";
  /** How high a card is for its width. */
  ratio?: number;
  onPick: (pick: string) => void;
  /** The card was pulled out of the hand and let go over the table. */
  onThrow?: (pick: string) => void;
  /** Cards lean with the pointer and shine like lacquer, and a quiet light runs around those that can be played. */
  lively?: boolean;
  /** The mouse has come to another card. Never called for a finger, which covers what it touches. */
  onHover?: () => void;
};
type Press = { id: number; index: number; row: number; x: number; y: number; way: "press" | "browse" | "pull" };
/** How far a card has to be pulled out of the hand to be played. */
const OUT = 70;

/**
 * The player's own hand, held in front of the table. A card grows under the mouse or the finger;
 * a tap chooses it, and pulling it up plays it.
 */
export function CardHand({ art, cards, kind = "card", ratio = 1.4, active, label, onPick, onThrow, lively, onHover }: Hand & { art: Art; active: boolean; label: string }) {
  const root = useRef<HTMLDivElement>(null), press = useRef<Press | null>(null);
  const [room, setRoom] = useState({ width: 0, short: false }), [focus, setFocus] = useState<number | null>(null);
  const [pull, setPull] = useState<{ index: number; x: number; y: number } | null>(null);
  useEffect(() => {
    const own = root.current;
    if (!own) return;
    const measure = () => setRoom({ width: own.clientWidth, short: innerHeight < 560 });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(own);
    return () => observer.disconnect();
  }, []);
  const layout = handLayout(cards.length, room.width || 360, ratio, { flat: kind === "tile", short: room.short, gaps: cards.flatMap(({ apart }, i) => apart ? [i] : []) });
  const large = focus !== null && focus < cards.length ? focus : null;
  const inside = (event: PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    return [event.clientX - box.left - box.width / 2, event.clientY - box.top, box.height / layout.tall] as const;
  };
  /** Turns the card that is looked at to where the pointer is, without drawing the hand anew. */
  function lean(event: PointerEvent, index: number | null, x: number, y: number) {
    const own = root.current;
    if (!lively || !own) return;
    const place = index === null ? undefined : layout.places[index], held = press.current?.way === "pull", limit = (n: number) => Math.max(-1, Math.min(1, n));
    const side = !place ? 0 : held ? limit(event.movementX / 9) : limit((x - place.x) / (layout.width * 0.7)), up = !place ? 0 : held ? limit(event.movementY / 9) : limit(((y - layout.tall + layout.height * 0.55) / layout.height) * 1.6);
    own.style.setProperty("--lean-x", side.toFixed(3));
    own.style.setProperty("--lean-y", up.toFixed(3));
  }
  const open = (index: number) => active && cards[index]?.pick !== undefined;
  function stop() {
    press.current = null;
    setPull(null);
  }
  return (
    <div ref={root} className="card-hand" role="group" aria-label={label} data-kind={kind} data-lively={lively} data-active={active} data-pulling={!!pull} data-ready={large !== null && open(large)}
      style={{ "--card-w": `${layout.width}px`, "--card-h": `${layout.height}px`, "--hand-h": `${layout.tall}px` } as CSSProperties}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button) return;
        const [x, y, shown] = inside(event), index = handIndex(layout, x, y, { shown });
        if (index === null) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press.current = { id: event.pointerId, index, row: layout.places[index].row, x: event.clientX, y: event.clientY, way: "press" };
        setFocus(index);
      }}
      onPointerMove={(event) => {
        const now = press.current, [x, y, shown] = inside(event);
        lean(event, now ? now.index : handIndex(layout, x, y, { shown }), x, y);
        if (!now) {
          if (event.pointerType === "mouse") { const next = handIndex(layout, x, y, { shown }); if (next !== null && next !== focus) onHover?.(); setFocus(next); }
          return;
        }
        if (now.id !== event.pointerId) return;
        const dx = event.clientX - now.x, dy = event.clientY - now.y;
        if (now.way !== "pull" && dy < -14 && -dy > Math.abs(dx) * (now.way === "browse" ? 2 : 0.8) && open(now.index)) now.way = "pull";
        else if (now.way === "press" && Math.abs(dx) > 9) now.way = "browse";
        if (now.way === "pull") setPull({ index: now.index, x: dx, y: dy });
        else if (now.way === "browse") {
          const next = handIndex(layout, x, y, { row: now.row });
          if (next !== null && next !== now.index) { Object.assign(now, { index: next, y: event.clientY }); setFocus(next); }
        }
      }}
      onPointerUp={(event) => {
        const now = press.current;
        if (!now || now.id !== event.pointerId) return;
        const out = now.way === "pull" && now.y - event.clientY > OUT, card = cards[now.index];
        stop();
        if (event.pointerType !== "mouse") setFocus(null);
        if (!open(now.index)) return;
        if (out) (onThrow ?? onPick)(card.pick!);
        // Browsing ends on a card to look at it, so it never plays one that was chosen before.
        else if (now.way === "press" || (now.way === "browse" && !card.selected)) onPick(card.pick!);
      }}
      onPointerCancel={stop} onLostPointerCapture={stop}
      onPointerLeave={() => { if (!press.current) setFocus(null); }}>
      {cards.map((card, i) => {
        const place = layout.places[i], pulled = pull?.index === i ? pull : null, thing: Thing = { id: card.id, kind, face: card.face, x: 0, z: 0, w: 2.2, d: 2.2 * ratio };
        // Neighbours make room for the card that is looked at.
        const gap = large === null || large === i || layout.places[large].row !== place.row || kind === "tile" ? 0 : Math.sign(i - large) * layout.width * 0.3 / Math.max(1, Math.abs(i - large) ** 1.4);
        return (
          <button key={card.id} type="button" className="card-hand-card" tabIndex={open(i) ? 0 : -1}
            style={{
              "--x": `${place.x + gap}px`, "--y": `${-place.y}px`, "--angle": `${place.angle}deg`, "--order": i, zIndex: pulled ? 90 : large === i ? 80 : i + 1,
              ...(pulled ? { "--pull-x": `${pulled.x}px`, "--pull-y": `${pulled.y}px` } : {}),
              backgroundImage: pictureUrl(art, `hand/${faceKey(thing)}`, () => paintFace(art, thing)),
            } as CSSProperties}
            data-large={large === i && !pull} data-pulled={!!pulled} data-out={!!pulled && -pulled.y > OUT} data-pick={card.pick} data-selected={card.selected} data-dim={card.dim} data-fresh={card.fresh} data-away={card.away}
            aria-label={card.label} aria-hidden={card.away} aria-pressed={card.pick === undefined ? undefined : !!card.selected} aria-disabled={!open(i)}
            onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setFocus(i); }} onBlur={() => setFocus(null)}
            onClick={(event) => { if (event.detail === 0 && open(i)) onPick(card.pick!); }} />
        );
      })}
    </div>
  );
}
