"use client";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { type Locale, localeCookie, isLocale, resolveBrowserLocale } from "@/features/i18n/locale";
import { translate } from "@/features/i18n/messages";
import { PageTitle } from "@/features/i18n/page-title";

const LanguageContext = createContext<{ locale: Locale; setLocale: (lang: Locale) => void }>({locale:"ko",setLocale:()=>{}});
function subscribeToLanguage(onChange: () => void) {
  window.addEventListener("languagechange", onChange);
  return () => window.removeEventListener("languagechange", onChange);
}

function getBrowserLocale(): Locale {
  let cookie = "";
  try { cookie = document.cookie; } catch { /* Cookies may be disabled. */ }
  return resolveBrowserLocale(cookie, navigator.languages.length ? navigator.languages : [navigator.language]);
}

export function LanguageProvider({ initialLocale, children }: { initialLocale?: Locale; children: ReactNode }) {
  // The server and first hydration pass use the same locale. Browser preferences
  // are read only on the client, leaving the root layout statically renderable.
  const detectedLocale = useSyncExternalStore(
    subscribeToLanguage,
    () => initialLocale ?? getBrowserLocale(),
    () => initialLocale ?? "ko",
  );
  const [selectedLocale, update] = useState<Locale | null>(null);
  const locale = selectedLocale ?? detectedLocale;
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  function setLocale(lang: Locale) {
    if (!isLocale(lang)) return;
    update(lang);
    try {
      document.cookie = localeCookie + "=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
    } catch { /* Keep the selection for this visit when cookies are disabled. */ }
  }
  return <LanguageContext.Provider value={{locale,setLocale}}><PageTitle locale={locale} />{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
export function useTranslation() {
  const {locale} = useLanguage();
  return useCallback((key: string) => translate(locale,key), [locale]);
}
