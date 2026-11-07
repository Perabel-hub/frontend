"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ShieldCheck, Users, LoaderCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { useAuthSession } from "./use-auth-session";
import { safeDestination } from "./redirect";
import "./auth.css";

export function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { authenticated, ready } = useAuthSession();
  const [pending, setPending] = useState(false);
  const next = safeDestination(params.get("next"));
  const error = params.get("error");
  useEffect(() => { if (ready && authenticated) router.replace(next); }, [ready, authenticated, next, router]);
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <div className="auth-card">
          <aside className="auth-story">
            <Brand />
            <div className="story-content">
              <span className="eyebrow">PLAY TOGETHER</span>
              <h2>같이하면<br />더 즐거운 순간.</h2>
              <p>두 장의 카드로 시작하는 승부,<br />친구들과 같은 테이블에서 홀덤을 즐겨보세요.</p>
              <Users size={40} aria-hidden="true" />
            </div>
            <span className="story-footer">YOUR NEXT ROUND STARTS HERE.</span>
          </aside>
          <section className="auth-panel" aria-labelledby="auth-title">
            <div className="auth-form-wrap">
              <span className="eyebrow">WELCOME TO PERABEL</span>
              <h1 id="auth-title">로그인하고<br />함께 시작해요.</h1>
              <p className="auth-description">Google 계정 하나로 간편하게.<br />처음이라면 자동으로 가입됩니다.</p>
              <a className="google-login" href={`/api/auth/google?next=${encodeURIComponent(next)}`}
                onClick={(event) => { if (pending || !ready || authenticated) event.preventDefault(); else setPending(true); }}
                aria-disabled={pending || !ready || authenticated}>
                {pending ? <LoaderCircle className="loading-icon" size={21} aria-hidden="true" /> : <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-1.99 3.01v2.5h3.23c1.89-1.74 2.98-4.3 2.98-7.34Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.23-2.5c-.9.6-2.05.96-3.39.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.58A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.41 13.91a6 6 0 0 1 0-3.82V7.51H3.07a10 10 0 0 0 0 8.98l3.34-2.58Z"/><path fill="#EA4335" d="M12 5.97c1.47 0 2.79.51 3.82 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.51l3.34 2.58A5.99 5.99 0 0 1 12 5.97Z"/></svg>}
                {!ready ? "로그인 상태 확인 중..." : pending ? "Google로 이동 중..." : "Google로 계속하기"}
                <ArrowRight size={18} aria-hidden="true" />
              </a>
              <div className="form-feedback" aria-live="polite">
                {error && <p role="alert">{error === "unavailable" ? "로그인 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요." : "로그인이 완료되지 않았습니다. Google 로그인을 다시 시도해 주세요."}</p>}
              </div>
              <p className="auth-security"><ShieldCheck size={17} aria-hidden="true" /> 로그인하면 초대받은 방 또는 로비로 이동합니다.</p>
            </div>
          </section>
        </div>
        <p className="panel-footer">함께하는 새로운 시작, Perabel.</p>
      </div>
    </main>
  );
}
