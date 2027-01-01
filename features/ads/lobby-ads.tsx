"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isAdHost, isAdPage } from "@/features/ads/ad-pages";

const SCRIPT = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4357486190909790";
/** Someone who is still in a match is taken from the lobby to the room first. */
const WAIT_MS = 1500;

const adsLoaded = () => !!document.querySelector(`script[src="${SCRIPT}"]`);

/**
 * Loads Google's automatic ads in the lobby and the menus.
 * Once loaded they stay in the document and cannot be taken out again, so every way out
 * of these pages gets a new document, in which the script was never there.
 */
export function LobbyAds() {
  const pathname = usePathname();
  useEffect(() => {
    if (!isAdHost(location.hostname)) return;
    if (!isAdPage(pathname)) {
      // Reached without a link, like a room that was just created.
      if (adsLoaded()) location.reload();
      return;
    }
    if (adsLoaded()) return;
    const timer = setTimeout(() => {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = SCRIPT;
      document.head.append(script);
    }, WAIT_MS);
    return () => clearTimeout(timer);
  }, [pathname]);
  useEffect(() => {
    function leave(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.origin !== location.origin || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      if (isAdPage(link.pathname) || !adsLoaded()) return;
      // The router leaves a click alone that was already handled.
      event.preventDefault();
      location.assign(link.href);
    }
    document.addEventListener("click", leave, true);
    return () => document.removeEventListener("click", leave, true);
  }, []);
  return null;
}
