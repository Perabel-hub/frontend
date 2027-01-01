"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { KINDS } from "@/features/perabel/simulation/rps/rps-engine";
import { kindPortrait } from "@/features/perabel/simulation/rps/rps-art";

/** The game as it is played. */
function PetrisPicture() {
  return <Image src="/petris/in-game.webp" alt="" width={320} height={320} unoptimized draggable={false} />;
}
function RpsPicture() {
  return <span className="play-list-rps">{KINDS.map(kind => <Image key={kind} src={kindPortrait(kind)} alt="" width={64} height={64} unoptimized draggable={false} />)}</span>;
}

const MENUS = {
  solo: {
    title: "혼자하기",
    items: [{ href: "/solo/petris", name: "PETRIS", text: "", picture: PetrisPicture }],
  },
  simulation: {
    title: "시뮬레이션",
    items: [{ href: "/simulation/rps", name: "가위바위보 생존", text: "가위, 바위, 보를 잔뜩 풀어놓고 누가 끝까지 살아남는지 지켜봐요.", picture: RpsPicture }],
  },
};

export function PlayList({ menu }: { menu: keyof typeof MENUS }) {
  const t = useTranslation();
  const { title, items } = MENUS[menu];
  return (
    <section className="pb-lobby-browser" aria-labelledby="play-list-title">
      <div className="pb-lobby-list-heading">
        <div className="pb-lobby-list-title">
          <h2 id="play-list-title">{t(title)}</h2>
          <span className="pb-lobby-count">{items.length}</span>
        </div>
      </div>
      <ul className="play-list">
        {items.map(({ href, name, text, picture: Picture }) => (
          <li key={href}>
            <Link href={href} draggable={false}>
              <span className="play-list-picture"><Picture /></span>
              <div><h3>{t(name)}</h3>{text && <p>{t(text)}</p>}</div>
              <span className="play-list-go"><ArrowRight size={18} aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
