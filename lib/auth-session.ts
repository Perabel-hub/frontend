"use client";

import { useEffect } from "react";
import { create } from "zustand";

type Session = { authenticated: boolean; userId: string | null };

export const useSessionStore = create<Session & {
  ready: boolean;
  update: (session: Session) => void;
}>((set) => ({
  authenticated: false,
  userId: null,
  ready: false,
  update: (session) => set({ ...session, ready: true }),
}));

export async function authRequest(
  action: "login" | "signup" | "logout",
  credentials?: { id: string; password: string },
): Promise<Session> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials ?? {}),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "요청을 처리하지 못했습니다.");
  return data;
}

export function useAuthSession() {
  const session = useSessionStore();

  useEffect(() => {
    let active = true;
    // Recheck cookies on mount and when returning from another tab.
    async function restore() {
      const previous = useSessionStore.getState();
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
          signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) throw new Error("Session unavailable");
        const data: Session = await response.json();
        if (active && useSessionStore.getState() === previous) previous.update(data);
      } catch {
        if (active) useSessionStore.setState({ ready: true });
      }
    }
    void restore();
    window.addEventListener("focus", restore);
    return () => {
      active = false;
      window.removeEventListener("focus", restore);
    };
  }, []);

  return session;
}
