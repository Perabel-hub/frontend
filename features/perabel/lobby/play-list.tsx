"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { BLOCK_COLORS } from "@/features/perabel/solo/blocks/block-engine";
import { KindShape } from "@/features/perabel/simulation/rps/rps-art";

function BlocksPicture() {
  const cells = [[2, 0, 6], [2, 1, 6], [3, 1, 6], [3, 2, 6], [0, 3, 4], [0, 4, 4], [1, 4, 4], [2, 4, 4], [4, 3, 2], [4, 4, 2], [0, 5, 1], [1, 5, 1], [3, 5, 5], [4, 5, 5]];
  return (
    <svg viewBox="0 0 62 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="62" height="72" fill="#33261b" />
      {cells.map(([x, y, kind]) => <rect key={`${x}-${y}`} x={1.5 + x * 12} y={y * 12} width="11" height="11" rx="2" fill={BLOCK_COLORS[kind - 1]} />)}
    </svg>
  );
}
function RpsPicture() {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true">
      <rect width="96" height="96" fill="#dfe6d3" />
      <g transform="translate(6 8)"><KindShape kind={0} /></g>
      <g transform="translate(54 20)"><KindShape kind={1} /></g>
      <g transform="translate(26 54)"><KindShape kind={2} /></g>
    </svg>
  );
}

const MENUS = {
  solo: {
    title: "혼자하기",
    items: [{ href: "/solo/blocks", name: "블록 쌓기", text: "떨어지는 나무 블록을 돌려 맞춰 줄을 채워요.", picture: BlocksPicture }],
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
              <div><h3>{t(name)}</h3><p>{t(text)}</p></div>
              <span className="play-list-go"><ArrowRight size={18} aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
