"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useAuthSession } from "@/features/auth/use-auth-session";
import "./home.css";

export function HomeContent({ children }: { children: ReactNode }) {
  const { userId, authenticated, ready } = useAuthSession();
  return (
    <main className="home-content">
      <span className="eyebrow">YOUR NEXT CHAPTER</span>
      {ready && authenticated && (
        <span className="welcome-badge">
          <Check size={15} aria-hidden="true" /> 로그인되었습니다
        </span>
      )}
      <h1>
        {!ready ? (
          <>
            잠시만
            <br />
            기다려 주세요.
          </>
        ) : authenticated ? (
          <>
            <span className="user-name">{userId ? "플레이어" : "회원"}</span>님,
            <br />
            반가워요.
          </>
        ) : (
          <>
            새로운 시작을,
            <br />
            함께 만들어가요.
          </>
        )}
      </h1>
      <p>{!ready ? "로그인 상태를 확인하고 있습니다." : authenticated ? "메인 페이지에 오신 것을 환영합니다." : "나만의 계정으로 더 많은 가능성을 만나보세요."}</p>
      {ready && !authenticated && (
        <div className="home-actions">
          <Link className="primary-button" href="/perabel/lobby">
            로비로 이동 <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link className="secondary-button" href="/login">
            로그인
          </Link>
        </div>
      )}
      {children}
    </main>
  );
}
