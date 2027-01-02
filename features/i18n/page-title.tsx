"use client";
import { useEffect, useRef } from "react";
import type { Locale } from "@/features/i18n/locale";
import { translate } from "@/features/i18n/messages";

/**
 * Pages are served with their Korean title, and this puts the one in the tab
 * into the visitor's language. Search engines keep the served title, because
 * every language shares one address and they would list only one of them.
 */
export function PageTitle({ locale }: { locale: Locale }) {
  const title = useRef({ served: "", shown: "" });
  useEffect(() => {
    if (/bot|crawl|spider|yeti/i.test(navigator.userAgent)) return;
    const last = title.current;
    function show() {
      // Any title that was not written here is a page's own, set on navigation.
      if (document.title !== last.shown) last.served = document.title;
      last.shown = last.served.split(" | ").map(part => translate(locale, part)).join(" | ");
      if (document.title !== last.shown) document.title = last.shown;
    }
    show();
    const observer = new MutationObserver(show);
    observer.observe(document.head, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [locale]);
  return null;
}
