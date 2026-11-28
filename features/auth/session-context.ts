"use client";

import { createContext } from "react";
import type { SessionStore } from "@/features/auth/auth-session";

// Keep context identity independent of edits to the provider component.
export const SessionContext = createContext<SessionStore | null>(null);
