"use client";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { AuthLoading } from "@/features/auth/auth-loading";
import { safeDestination } from "@/features/auth/redirect";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { authenticated, ready } = useAuthSession();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (ready && !authenticated) router.replace(`/login?next=${encodeURIComponent(safeDestination(pathname))}`);
  }, [ready, authenticated, pathname, router]);
  if (!ready || !authenticated) return <AuthLoading />;
  return children;
}
