"use client";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthSession } from "./use-auth-session";
import { safeDestination } from "./redirect";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { authenticated, ready } = useAuthSession();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (ready && !authenticated) router.replace(`/login?next=${encodeURIComponent(safeDestination(pathname))}`);
  }, [ready, authenticated, pathname, router]);
  if (!ready || !authenticated) return <main className="auth-loading" role="status">로그인 상태를 확인하고 있습니다...</main>;
  return children;
}
