/**
 * Percorsi pubblici per lingua. L'italiano è alla radice, le altre lingue hanno un prefisso.
 * Le pagine di dettaglio usano lo slug inglese per tutte le lingue diverse dall'italiano.
 */
import { toLang, withLangPrefix, type SiteLangCode } from "./lang";

export type SiteLang = string;

export function isEnglish(lang: SiteLang): boolean {
  return toLang(lang) === "en";
}

/** Vero per ogni lingua che non è l'italiano (usa testi e slug inglesi come base). */
export function isForeign(lang: SiteLang): boolean {
  return String(lang || "").toLowerCase().split("-")[0] !== "it";
}

function codeOf(lang: SiteLang): SiteLangCode {
  return String(lang || "").toLowerCase().startsWith("it") ? "it" : toLang(lang);
}

/** Percorso per la lingua attiva. enPath è la variante non italiana (slug inglese). */
export function localizedPath(lang: SiteLang, itPath: string, enPath?: string): string {
  const code = codeOf(lang);
  const base = code === "it" ? itPath : (enPath ?? itPath);
  const clean = base.replace(/^\/(en|fr|de|es)(?=\/|$)/, "") || "/";
  return withLangPrefix(code, clean.startsWith("/") ? clean : `/${clean}`);
}

export function homePath(lang: SiteLang): string {
  return withLangPrefix(codeOf(lang), "/");
}

export function localizedDetailPath(
  lang: SiteLang,
  collectionPath: "/exhibitions" | "/writers" | "/magazine" | "/info",
  slugIt: string,
  slugEn?: string,
): string {
  const slug = codeOf(lang) === "it" ? slugIt : slugEn || slugIt;
  return localizedPath(lang, `${collectionPath}/${slug}`);
}
