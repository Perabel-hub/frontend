"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/shared/play-page.css";

/** Frame of a game or simulation that runs in the browser alone. */
export function PlayPage({ title, back, className, children }: { title: string; back: "/solo" | "/simulation"; className: string; children: ReactNode }) {
  const t = useTranslation();
  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className={`pb-page pb-lobby play-page ${className}`}>
        <div className="play-heading">
          <Link href={back}><ArrowLeft size={18} aria-hidden="true" />{t(back === "/solo" ? "혼자하기" : "시뮬레이션")}</Link>
          <h1>{t(title)}</h1>
        </div>
        {children}
      </main>
    </div>
  );
}
