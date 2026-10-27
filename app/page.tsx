"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Check, Gamepad2, LogOut } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { authRequest, useAuthSession } from "@/lib/auth-session";

export default function Home() {
  const { userId, authenticated, ready, update } = useAuthSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);

  async function logout() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError(null);
    try {
      update(await authRequest("logout"));
    } catch (error) {
      setError(error instanceof Error ? error.message : "로그아웃하지 못했습니다.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className="main-page">
      <SiteHeader>
        {!ready ? <span role="status">로그인 상태 확인 중...</span> : authenticated ? (
          <button className="text-button" onClick={logout} disabled={pending}>
            {pending ? "로그아웃 중..." : "로그아웃"} <LogOut size={16} aria-hidden="true" />
          </button>
        ) : (
          <Link className="text-button" href="/login">로그인 <ArrowRight size={16} aria-hidden="true" /></Link>
        )}
      </SiteHeader>
      <main className="home-content">
        <span className="eyebrow">YOUR NEXT CHAPTER</span>
        {ready && authenticated && <span className="welcome-badge"><Check size={15} aria-hidden="true" /> 로그인되었습니다</span>}
        <h1>{!ready ? <>잠시만<br />기다려 주세요.</> : authenticated ? <><span className="user-name">{userId || "회원"}</span>님,<br />반가워요.</> : <>새로운 시작을,<br />함께 만들어가요.</>}</h1>
        <p>{!ready ? "로그인 상태를 확인하고 있습니다." : authenticated ? "메인 페이지에 오신 것을 환영합니다." : "나만의 계정으로 더 많은 가능성을 만나보세요."}</p>
        {error && <div className="form-feedback" role="alert"><p>{error}</p></div>}
        {ready && !authenticated && (
          <div className="home-actions">
            <Link className="primary-button" href="/signup">회원가입 <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link className="secondary-button" href="/login">로그인</Link>
          </div>
        )}
        <Link className="text-button mt-8" href="/snake"><Gamepad2 size={18} aria-hidden="true" /> 스네이크 게임 <ArrowRight size={16} aria-hidden="true" /></Link>
      </main>
      <footer className="site-footer">작은 시작, 새로운 가능성.</footer>
    </div>
  );
}
