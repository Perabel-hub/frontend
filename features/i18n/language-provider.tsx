"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { type Locale, localeCookie, isLocale } from "./locale";
import { translate } from "./messages";

const LanguageContext = createContext<{ locale: Locale; setLocale: (lang: Locale) => void }>({locale:"ko",setLocale:()=>{}});
export function LanguageProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, update] = useState(initialLocale);
  function setLocale(lang: Locale) {
    if (!isLocale(lang)) return;
    update(lang);
    document.documentElement.lang = lang;
    document.cookie = localeCookie + "=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  }
  return <LanguageContext.Provider value={{locale,setLocale}}>{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
export function useTranslation() {
  const {locale} = useLanguage();
  return (key: string) => translate(locale,key);
}
