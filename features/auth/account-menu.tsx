"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LogOut } from "lucide-react";
import { authRequest } from "./auth-api";
import { useAuthSession } from "./use-auth-session";
import "./account-menu.css";

export function AccountMenu() {
  const { authenticated, ready, update } = useAuthSession();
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

  if (!ready) return <span role="status">로그인 상태 확인 중...</span>;
  if (!authenticated) return <Link className="text-button" href="/login">로그인 <ArrowRight size={16} aria-hidden="true" /></Link>;

  return (
    <div className="account-menu">
      <button className="text-button" onClick={logout} disabled={pending}>
        {pending ? "로그아웃 중..." : "로그아웃"} <LogOut size={16} aria-hidden="true" />
      </button>
      {error && <p className="account-menu-error" role="alert">{error}</p>}
    </div>
  );
}
