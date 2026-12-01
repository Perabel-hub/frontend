"use client";

import { createContext } from "react";
import type { SessionStore } from "@/features/auth/auth-session";

export const SessionContext = createContext<SessionStore | null>(null);
