"use client";
import { useId, useRef, type CSSProperties } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";

type Props = { label: string; volume: number; /** What a muted sound returns to when nothing else is known. */ usual: number; onChange: (volume: number) => void; /** The knob was let go or the sound came back, so an example may be heard. */ onSettle?: () => void };
/** How loud something is, in per cent, with a button that mutes it and gives back what was chosen before. */
export function VolumeSetting({ label, volume, usual, onChange, onSettle }: Props) {
  const t = useTranslation(), id = useId(), before = useRef(volume || usual), mute = t("음소거");
  function toggle() {
    if (volume) { before.current = volume; onChange(0); } else { onChange(before.current); onSettle?.(); }
  }
  return (
    <div className="game-setting">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{volume}%</output>
      <div className="game-setting-sound">
        <button type="button" aria-pressed={!volume} aria-label={`${label}: ${mute}`} title={mute} onClick={toggle}>{volume ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}</button>
        <input id={id} type="range" min={0} max={100} step={5} value={volume} aria-valuetext={`${volume}%`} style={{ "--filled": `${volume}%` } as CSSProperties}
          onChange={(event) => onChange(Number(event.target.value))} onPointerUp={onSettle} onKeyUp={(event) => { if (event.key !== "Tab") onSettle?.(); }} />
      </div>
    </div>
  );
}
