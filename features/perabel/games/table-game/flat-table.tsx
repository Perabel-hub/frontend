"use client";
import type { CSSProperties } from "react";
import { faceKey, paintFace, paintGround, pictureUrl, type Art } from "@/features/perabel/games/table-game/paint";
import { ACROSS, type Thing } from "@/features/perabel/games/table-game/things";

type Props = { art: Art; ground: string; things: Thing[]; deep: number; active: boolean; label: string; onPick: (index: number) => void };
const left = (x: number) => `${(x / ACROSS + 0.5) * 100}%`;

/** The table seen from straight above. Every thing is a picture that glides to its new place. */
export function FlatTable({ art, ground, things, deep, active, label, onPick }: Props) {
  const top = (z: number) => `${(z / deep + 0.5) * 100}%`;
  const fresh = things.filter((thing) => thing.from && !thing.still);
  return (
    <div className="tg-table" role="group" aria-label={label}
      style={{ backgroundImage: pictureUrl(art, `ground/${ground}`, () => paintGround(art, ground, deep)) }}>
      {things.map((thing, index) => {
        const style = {
          left: left(thing.x), top: top(thing.z), width: `${thing.w / ACROSS * 100}%`, height: `${thing.d / deep * 100}%`,
          zIndex: (thing.layer ?? 0) + 1, "--turn": `${(thing.turn ?? 0) + (thing.tip ?? 0)}deg`,
          ...(thing.from ? { "--from-x": left(thing.from[0]), "--from-y": top(thing.from[1]), animationDelay: `${Math.min(500, fresh.indexOf(thing) * 30)}ms` } : {}),
          backgroundImage: pictureUrl(art, faceKey(thing, thing.down), () => paintFace(art, thing, thing.down)),
        } as CSSProperties;
        return (
          <button key={`${thing.id}/${(!thing.kept && thing.roll) || ""}`} type="button" className="tg-thing" style={style}
            data-kind={thing.kind} data-face={thing.face} data-from={!!thing.from} data-roll={thing.kept ? undefined : thing.roll} data-pick={thing.pick}
            data-selected={thing.selected} data-glow={thing.glow} data-dim={thing.dim}
            aria-hidden={!thing.label && !thing.text ? true : undefined} aria-pressed={thing.pick ? !!thing.selected : undefined}
            aria-label={thing.label ?? (thing.text ? [thing.text.title, thing.text.value, thing.text.sub].filter(Boolean).join(" ") : undefined)}
            disabled={!thing.pick || !active} onClick={() => onPick(index)} />
        );
      })}
    </div>
  );
}
