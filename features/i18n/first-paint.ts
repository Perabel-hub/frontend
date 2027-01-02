import { homeAddress, localeCookie, locales } from "@/features/i18n/locale";

/** On <html> while the served Korean waits for the visitor's language. globals.css hides the text meanwhile. */
export const LANGUAGE_PENDING = "data-language-pending";
/** The text comes back even if the page's own scripts never run. */
const GIVE_UP_MS = 10_000;

/**
 * Runs in <head>, before anything is painted. Pages are prerendered in Korean and
 * turn into the visitor's language on hydration, so without this the Korean shows first.
 * It chooses the language the way LanguageProvider does; tests/i18n.test.mjs compares the two.
 */
export const firstPaintScript = `(function(){try{
var d=document,e=d.documentElement,all=${JSON.stringify(locales)},home=${JSON.stringify(homeAddress)},own,lang,c="";
if(/bot|crawl|spider|yeti/i.test(navigator.userAgent))return;
all.forEach(function(l){if(l!=="ko"&&home[l]===location.pathname)own=l});
if(own){e.lang=own;return}
try{c=d.cookie}catch(x){}
var m=c.match(/(?:^|;\\s*)${localeCookie}=([^;]*)/);
if(m&&all.indexOf(m[1].trim())>=0)lang=m[1].trim();
else{
var tags=(navigator.languages.length?navigator.languages:[navigator.language]).filter(Boolean).map(function(t){return t.toLowerCase().split("-")[0]});
lang=tags.filter(function(t){return all.indexOf(t)>=0})[0]||(tags.length?"en":"ko");
}
if(lang==="ko")return;
e.lang=lang;e.setAttribute("${LANGUAGE_PENDING}","");
setTimeout(function(){e.removeAttribute("${LANGUAGE_PENDING}")},${GIVE_UP_MS});
}catch(x){}})()`;
