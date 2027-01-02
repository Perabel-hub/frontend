"use client";
import { CloudRain, House, Mountain, Trees, VolumeX } from "lucide-react";
import "@/features/perabel/games/go/go-show.css";
import { useTranslation } from "@/features/i18n/language-provider";
import { AMBIENCES, ambienceNames } from "@/features/perabel/games/go/sound/go-ambience";
import { setAmbience, useAmbience } from "@/features/perabel/games/go/sound/use-go-sound";

const icons = { off: VolumeX, house: House, bamboo: Trees, rain: CloudRain, mountain: Mountain };

/** The air that is heard under a match of Go. It is silent until a player chooses one, and the choice stays on this device. */
export function GoAmbienceSetting() {
  const t = useTranslation(), chosen = useAmbience();
  return (
    <section className="gm-menu-theme go-airs">
      <h3>{t("배경음")}</h3>
      <div className="gm-places" role="group" aria-label={t("배경음")}>
        {AMBIENCES.map((name) => {
          const Icon = icons[name];
          return <button key={name} type="button" aria-pressed={chosen === name} onClick={() => setAmbience(name)}><Icon size={17} aria-hidden="true" /><span>{t(ambienceNames[name])}</span></button>;
        })}
      </div>
    </section>
  );
}
