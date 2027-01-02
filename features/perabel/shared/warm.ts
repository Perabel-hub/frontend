"use client";
import { useEffect } from "react";

/**
 * Something that is fetched before it is needed: the address of a picture, or a job.
 * A job may return a function that is called when the screen is left.
 */
export type Warm = string | (() => Promise<unknown>);
/** So few at once that whatever the player opens meanwhile does not have to wait in line. */
const AT_ONCE = 3;
/** A page that never rests still gets its pictures. */
const PATIENCE_MS = 2000;

type Connection = { saveData?: boolean; effectiveType?: string };
/** Whoever pays for every megabyte only loads what they open. */
const thrifty = () => {
  const { saveData, effectiveType } = (navigator as { connection?: Connection }).connection ?? {};
  return !!saveData || effectiveType === "2g" || effectiveType === "slow-2g";
};
/** Calls back when the page has loaded and has nothing better to do. */
function rest(then: () => void) {
  let cancel = () => {};
  const wait = () => {
    // Safari has no idle callback.
    if (typeof requestIdleCallback === "function") { const id = requestIdleCallback(then, { timeout: PATIENCE_MS }); cancel = () => cancelIdleCallback(id); }
    else { const id = setTimeout(then, 200); cancel = () => clearTimeout(id); }
  };
  if (document.readyState === "complete") wait();
  else { addEventListener("load", wait, { once: true }); cancel = () => removeEventListener("load", wait); }
  return () => cancel();
}

/** Fetches everything in order, unseen. What was fetched is kept until the returned function is called. */
export function warm(list: readonly Warm[]) {
  if (thrifty()) return () => {};
  const kept: HTMLImageElement[] = [], releases: (() => void)[] = [], queue = [...list];
  let over = false;
  async function one(next: Warm) {
    if (typeof next === "string") {
      const image = new Image();
      image.fetchPriority = "low";
      image.decoding = "async";
      image.src = next;
      kept.push(image);
      await image.decode();
      return;
    }
    const release = await next();
    if (typeof release !== "function") return;
    if (over) release(); else releases.push(release as () => void);
  }
  async function work() {
    for (let next = queue.shift(); next && !over; next = queue.shift()) {
      // What could not be fetched is tried again when it is opened.
      try { await one(next); } catch {}
    }
  }
  const stop = rest(() => { for (let i = 0; i < AT_ONCE; i++) void work(); });
  return () => {
    over = true;
    stop();
    kept.length = 0;
    for (const release of releases) release();
  };
}
/** Gets a screen's pictures and windows ready while it is shown. The list has to stay the same object, or it starts again. */
export function useWarm(list: readonly Warm[]) {
  useEffect(() => warm(list), [list]);
}
