"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Orbit, UserRound, UsersRound } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { SiteFooter } from "@/features/legal/site-footer";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/lobby/lobby-menu.css";

const MENU = [
  { href: "/solo", label: "혼자하기", hint: "나만의 기록에 도전", icon: UserRound },
  { href: "/", label: "같이하기", hint: "방에서 함께 한 판", icon: UsersRound },
  { href: "/simulation", label: "시뮬레이션", hint: "누가 살아남을까", icon: Orbit },
];

/** The menu shared by the room list, the solo games and the simulations. */
export function LobbyShell({ children }: { children: ReactNode }) {
  const t = useTranslation();
  const pathname = usePathname();
  // Every address without its own menu entry shows the room list.
  const active = MENU.find(item => item.href === pathname)?.href ?? "/";
  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className="pb-page pb-lobby">
        <nav className="pb-lobby-menu" aria-label={t("놀이 방식")}>
          {MENU.map(({ href, label, hint, icon: Icon }) => (
            <Link key={href} href={href} scroll={false} draggable={false} aria-current={active === href ? "page" : undefined}>
              <Icon size={22} aria-hidden="true" />
              <span><strong>{t(label)}</strong><small>{t(hint)}</small></span>
            </Link>
          ))}
        </nav>
        <div data-route-panel>{children}</div>
        <SiteFooter />
      </main>
    </div>
  );
}
