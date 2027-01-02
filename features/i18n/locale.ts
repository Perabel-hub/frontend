export const locales = ["ko", "en", "ja"] as const;
export type Locale = typeof locales[number];
export const isLocale = (value: unknown): value is Locale => typeof value === "string" && locales.some(l => l === value);
export const localeCookie = "perabel_locale";

/** The lobby has one address for each language, so that search engines can list all of them. */
export const homeAddress: Record<Locale, string> = { ko: "/", en: "/en", ja: "/ja" };
/** The language an address is written in. Every other page, and "/", follows the visitor instead. */
export const addressLocale = (pathname: string): Locale | undefined =>
  locales.find(locale => locale !== "ko" && homeAddress[locale] === pathname);

export function resolveBrowserLocale(cookie: string, languages: readonly string[]): Locale {
  const saved = cookie.split(";").map(part => part.trim())
    .find(part => part.startsWith(`${localeCookie}=`))?.slice(localeCookie.length + 1);
  return resolveLocale(saved, languages.join(","));
}

export function resolveLocale(saved: unknown, acceptLanguage = ""): Locale {
  if (isLocale(saved)) return saved;
  const ranked = acceptLanguage.split(",").map(part => {
    const [tag, quality] = part.trim().toLowerCase().split(";");
    const q = quality?.trim().match(/^q=(\d+(?:\.\d+)?)$/);
    return { tag: tag.split("-")[0], quality: quality === undefined ? 1 : q ? Number(q[1]) : 0 };
  }).filter(x => x.quality > 0 && x.quality <= 1).sort((a,b) => b.quality-a.quality);
  return (ranked.find(x => isLocale(x.tag))?.tag as Locale | undefined) ?? (ranked.some(x => x.tag && x.tag !== "*") ? "en" : "ko");
}
