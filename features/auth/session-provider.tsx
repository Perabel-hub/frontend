"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createSessionStore, createSessionSync } from "@/features/auth/auth-session";

import { SessionContext } from "@/features/auth/session-context";

// Export only the component so Fast Refresh has a clear boundary.
export function SessionProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createSessionStore);

  useEffect(() => {
    const sync = createSessionSync(store);
    const refresh = () => { void sync.refresh(); };
    const unauthorized = () => store.getState().update({ authenticated: false, userId: null });
    window.addEventListener("perabel:unauthorized", unauthorized);
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("perabel:unauthorized", unauthorized);
      sync.dispose();
    };
  }, [store]);

  return <SessionContext.Provider value={store}>{children}</SessionContext.Provider>;
}
