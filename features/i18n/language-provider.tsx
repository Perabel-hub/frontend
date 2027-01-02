"use client";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { type Locale, addressLocale, homeAddress, localeCookie, isLocale, resolveBrowserLocale } from "@/features/i18n/locale";
import { LANGUAGE_PENDING } from "@/features/i18n/first-paint";
import { translate } from "@/features/i18n/messages";
import { PageTitle } from "@/features/i18n/page-title";

const LanguageContext = createContext<{
  locale: Locale;
  /** Changes the language and remembers it. */
  setLocale: (lang: Locale) => void;
  /** Changes the language for this visit only. */
  showLocale: (lang: Locale) => void;
}>({locale:"ko",setLocale:()=>{},showLocale:()=>{}});
function subscribeToLanguage(onChange: () => void) {
  window.addEventListener("languagechange", onChange);
  return () => window.removeEventListener("languagechange", onChange);
}

function getBrowserLocale(): Locale {
  // Search engines read shared addresses in the language they are served in.
  // The other languages have addresses of their own for them.
  if (/bot|crawl|spider|yeti/i.test(navigator.userAgent)) return "ko";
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
  useEffect(() => {
    document.documentElement.lang = locale;
    // The first pass is still the served Korean when the visitor reads another language.
    if (locale === (initialLocale ?? getBrowserLocale()) || selectedLocale) document.documentElement.removeAttribute(LANGUAGE_PENDING);
  }, [locale, initialLocale, selectedLocale]);
  function setLocale(lang: Locale) {
    if (!isLocale(lang)) return;
    update(lang);
    try {
      document.cookie = localeCookie + "=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
    } catch { /* Keep the selection for this visit when cookies are disabled. */ }
  }
  return <LanguageContext.Provider value={{locale,setLocale,showLocale:update}}><PageTitle locale={locale} />{children}</LanguageContext.Provider>;
}
/** Shows an address that belongs to one language in that language, whatever the browser prefers. */
export function AddressLanguage({ children }: { children: ReactNode }) {
  const language = useLanguage();
  const { showLocale, setLocale } = language;
  const own = addressLocale(usePathname());
  const router = useRouter();
  // The pages visited from here stay in the same language.
  useEffect(() => { if (own) showLocale(own); }, [own, showLocale]);
  function leaveFor(lang: Locale) {
    setLocale(lang);
    if (lang !== own) router.replace(homeAddress.ko, { scroll: false });
  }
  return <LanguageContext.Provider value={own ? { locale: own, setLocale: leaveFor, showLocale } : language}>{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
export function useTranslation() {
  const {locale} = useLanguage();
  return useCallback((key: string) => translate(locale,key), [locale]);
}
