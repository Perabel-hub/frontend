const AD_PAGES = ["/", "/en", "/ja", "/solo", "/simulation"];

/** Ads belong to the lobby and the menus, never to a room, a game or an account page. */
export const isAdPage = (pathname: string) => AD_PAGES.includes(pathname.replace(/(.)\/$/, "$1"));

/** Only the real site asks for ads, so that trying things out elsewhere is never counted as a visit. */
export const isAdHost = (hostname: string) => hostname === "perabel.net" || hostname === "www.perabel.net";
