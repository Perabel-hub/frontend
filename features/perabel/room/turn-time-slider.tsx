"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { useId, useState } from "react";
import "@/features/perabel/room/turn-time-slider.css";

const steps = [15, 30, 60, 90, 120, 150, 180, 0];
/** How long a turn may take, as a message to translate. */
export function turnTimeLabel(seconds: number) {
  if (seconds === 0) return "무제한";
  if (seconds < 60) return `${seconds}초`;
  return `${Math.floor(seconds / 60)}분${seconds % 60 ? ` ${seconds % 60}초` : ""}`;
}

export function TurnTimeSlider({
  defaultValue = 60,
  disabled = false,
  name = "gomokuTurnSeconds",
}: {
  defaultValue?: number;
  disabled?: boolean;
  name?: string;
}) {
  const t = useTranslation();
  const id = useId();
  const [index, setIndex] = useState(() => {
    if (defaultValue === 0) return steps.length - 1;
    return steps
      .slice(0, -1)
      .reduce(
        (best, value, i) =>
          Math.abs(value - defaultValue) < Math.abs(steps[best] - defaultValue)
            ? i
            : best,
        0,
      );
  });
  const seconds = steps[index];
  return (
    <div className="turn-time-slider">
      <div className="turn-time-heading">
        <label htmlFor={id}>{t("제한시간")}</label>
        <output htmlFor={id}>{t(turnTimeLabel(seconds))}</output>
      </div>
      <input type="hidden" name={name} value={seconds} />
      <input
        id={id}
        type="range"
        min={0}
        max={steps.length - 1}
        step={1}
        value={index}
        disabled={disabled}
        aria-valuetext={t(turnTimeLabel(seconds))}
        onChange={(event) => setIndex(Number(event.target.value))}
      />
      <div className="turn-time-ticks" aria-hidden="true">
        {steps.map((value, i) => (
          <span key={value} data-selected={index === i}>
            {t(turnTimeLabel(value))}
          </span>
        ))}
      </div>
    </div>
  );
}
