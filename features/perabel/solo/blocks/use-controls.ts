import { useCallback, useEffect, useMemo, useState } from "react";
import { setEffectsVolume, useEffectsVolume } from "@/features/perabel/shared/use-effects-volume";
import { defaults, readControls, storageKey, type Controls } from "@/features/perabel/solo/blocks/block-controls";

/** The keys, speeds and volumes stay on this device, whoever is signed in. All games share the volume of the effects. */
export function useControls() {
  const [own, setControls] = useState(defaults), volume = useEffectsVolume();
  const controls = useMemo(() => ({ ...own, volume }), [own, volume]);
  useEffect(() => {
    let active = true;
    void Promise.resolve(readControls()).then(value => { if (active) setControls(value); });
    return () => { active = false; };
  }, []);
  const save = useCallback((value: Controls) => {
    try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* Private browsing keeps them for this visit. */ }
    setEffectsVolume(value.volume);
    setControls(value);
  }, []);
  return { controls, save };
}
