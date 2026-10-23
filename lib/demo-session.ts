import { create } from "zustand";

// UI-only session until an authentication API is connected.
// Passwords are never stored. Reloading resets this demo session.
export const useDemoSession = create<{
  userId: string | null;
  complete: (userId: string) => void;
  clear: () => void;
}>((set) => ({
  userId: null,
  complete: (userId) => set({ userId }),
  clear: () => set({ userId: null }),
}));
