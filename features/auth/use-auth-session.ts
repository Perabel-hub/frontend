"use client";

import { useContext } from "react";
import { useStore } from "zustand";
import { SessionContext } from "@/features/auth/session-context";

// Subscribing never registers another listener or starts another request.
export function useAuthSession() {
  const store = useContext(SessionContext);
  if (!store) throw new Error("useAuthSession requires SessionProvider");
  return useStore(store);
}
