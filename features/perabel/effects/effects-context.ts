"use client";
import { createContext, useContext } from "react";

/** Opens the shows of the running game, or null for everybody who may not see them. */
export const EffectsContext = createContext<(() => void) | null>(null);
export const useOpenEffects = () => useContext(EffectsContext);
