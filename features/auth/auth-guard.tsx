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
  const publicPage =
    /^\/(?:en|ja)?$/.test(pathname) ||
    /^\/(?:solo|simulation)(?:\/|$)/.test(pathname) ||
    /^\/perabel(?:\/(?:lobby|robby))?$/.test(pathname);
  useEffect(() => {
    if (!publicPage && ready && !authenticated)
      router.replace(
        `/login?next=${encodeURIComponent(safeDestination(pathname))}`,
      );
  }, [ready, authenticated, pathname, router, publicPage]);
  if (!publicPage && (!ready || !authenticated)) return <AuthLoading />;
  return children;
}
