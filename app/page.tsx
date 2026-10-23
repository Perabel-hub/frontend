"use client";

import Link from "next/link";
import { ArrowRight, Check, LogOut } from "lucide-react";
import { Brand } from "@/components/brand";
import { useDemoSession } from "@/lib/demo-session";

export default function Home() {
  const { userId, clear } = useDemoSession();

  return (
    <div className="main-page">
      <header className="site-header">
        <Brand />
        {userId ? (
          <button className="text-button" onClick={clear}>
            로그아웃 <LogOut size={16} aria-hidden="true" />
          </button>
        ) : (
          <Link className="text-button" href="/login">로그인 <ArrowRight size={16} aria-hidden="true" /></Link>
        )}
      </header>
      <main className="home-content">
        <span className="eyebrow">YOUR NEXT CHAPTER</span>
        {userId && <span className="welcome-badge"><Check size={15} aria-hidden="true" /> 준비가 완료되었어요</span>}
        <h1>{userId ? <><span className="user-name">{userId}</span>님,<br />반가워요.</> : <>새로운 시작을,<br />함께 만들어가요.</>}</h1>
        <p>{userId ? "메인 페이지에 오신 것을 환영합니다." : "나만의 계정으로 더 많은 가능성을 만나보세요."}</p>
        {!userId && (
          <div className="home-actions">
            <Link className="primary-button" href="/signup">회원가입 <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link className="secondary-button" href="/login">로그인</Link>
          </div>
        )}
      </main>
      <footer className="site-footer">작은 시작, 새로운 가능성.</footer>
    </div>
  );
}
