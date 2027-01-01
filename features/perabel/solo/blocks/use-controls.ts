import { useCallback, useEffect, useState } from "react";
import { defaults, readControls, storageKey, type Controls } from "@/features/perabel/solo/blocks/block-controls";

/** The keys, speeds and volumes stay on this device, whoever is signed in. */
export function useControls() {
  const [controls, setControls] = useState(defaults);
  useEffect(() => {
    let active = true;
    void Promise.resolve(readControls()).then(value => { if (active) setControls(value); });
    return () => { active = false; };
  }, []);
  const save = useCallback((value: Controls) => {
    try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* Private browsing keeps them for this visit. */ }
    setControls(value);
  }, []);
  return { controls, save };
}
