import { createStore } from "zustand/vanilla";
import type { Session } from "@/features/auth/types";

type SessionState = Session & {
  ready: boolean;
  update: (session: Session) => void;
  setNickname: (userId: string, nickname: string, photo?: string, bio?: string) => boolean;
};

// Every provider owns a separate store, including during server rendering.
export function createSessionStore() {
  return createStore<SessionState>()((set, get) => ({
    authenticated: false,
    userId: null,
    ready: false,
    update: (session) =>
      set({
        ...session,
        isAdmin: session.authenticated && session.isAdmin === true,
        testBots: session.authenticated && session.testBots === true,
        bio: session.authenticated ? (session.bio ?? null) : null,
        photo: session.authenticated ? (session.photo ?? null) : null,
        nickname: session.authenticated ? (session.nickname ?? null) : null,
        ready: true,
      }),
    setNickname: (userId, nickname, photo, bio) => {
      if (!get().authenticated || get().userId !== userId) return false;
      set({ nickname, ...(bio !== undefined ? { bio } : {}), ...(photo !== undefined ? { photo } : {}) });
      return true;
    },
  }));
}

export type SessionStore = ReturnType<typeof createSessionStore>;

/** Failed first reads before the page stops showing its loading screen. Retries continue. */
const INITIAL_ATTEMPTS = 4;

export function createSessionSync(
  store: SessionStore,
  request: typeof fetch = fetch,
) {
  let active = true;
  let pending: Promise<void> | null = null;
  let failures = 0;
  let retry: ReturnType<typeof setTimeout> | undefined;
  const controller = new AbortController();

  function refresh(): Promise<void> {
    if (!active) return Promise.resolve();
    if (pending) return pending;
    clearTimeout(retry);
    const previous = store.getState();
    pending = (async () => {
      try {
        const response = await request("/api/auth/session", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(15_000),
          ]),
        });
        if (!response.ok) throw new Error("Session unavailable");
        const session: Session = await response.json();
        failures = 0;
        // Discard stale responses after a newer login/logout has updated state.
        if (active && store.getState() === previous) previous.update(session);
      } catch {
        // An outage says nothing about the login: keep the current state and ask again.
        // Only a server reply signs the user out, so an ongoing match is not interrupted.
        if (!active) return;
        failures++;
        if (!previous.ready && failures >= INITIAL_ATTEMPTS && store.getState() === previous)
          previous.update({ authenticated: false, userId: null });
        retry = setTimeout(() => void refresh(), Math.min(1_000 * 2 ** (failures - 1), 15_000));
      }
    })().finally(() => {
      pending = null;
    });
    return pending;
  }

  return {
    refresh,
    dispose() {
      active = false;
      clearTimeout(retry);
      controller.abort();
    },
  };
}
