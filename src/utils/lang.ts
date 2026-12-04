/**
 * Lingue del sito. L'italiano vive alla radice ("/"), le altre hanno un prefisso
 * ("/en", "/fr", "/de", "/es"). Senza preferenza si usa la lingua del browser,
 * altrimenti l'inglese.
 */

export const SITE_LANGS = ["it", "en", "fr", "de", "es"] as const;
export type SiteLangCode = (typeof SITE_LANGS)[number];

/** Lingue con prefisso nell'indirizzo. */
export const PREFIXED_LANGS = ["en", "fr", "de", "es"] as const;
export type PrefixedLang = (typeof PREFIXED_LANGS)[number];

export const FALLBACK_LANG: SiteLangCode = "en";

export const LANG_LABELS: Record<SiteLangCode, string> = {
  it: "Italiano",
  en: "English",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
};

/** Locale per date e numeri. */
export const LANG_LOCALE: Record<SiteLangCode, string> = {
  it: "it-IT",
  en: "en-GB",
  fr: "fr-FR",
  de: "de-DE",
  es: "es-ES",
};

export function normalizeLang(value: unknown): SiteLangCode | null {
  const code = String(value || "").trim().toLowerCase().split(/[-_]/)[0];
  return (SITE_LANGS as readonly string[]).includes(code) ? (code as SiteLangCode) : null;
}

/** "IT", "en-GB", "fr" ... -> codice del sito, inglese se sconosciuto. */
export function toLang(value: unknown): SiteLangCode {
  return normalizeLang(value) || FALLBACK_LANG;
}

export function isItalian(value: unknown): boolean {
  return normalizeLang(value) === "it";
}

/** Lingua indicata dal percorso: "/fr/writers" -> "fr", "/writers" -> "it". */
export function langFromPathname(pathname: string): SiteLangCode {
  const first = pathname.split("/")[1] || "";
  return (PREFIXED_LANGS as readonly string[]).includes(first) ? (first as SiteLangCode) : "it";
}

/** Percorso senza prefisso di lingua: "/fr/writers/x" -> "/writers/x". */
export function stripLangPrefix(pathname: string): string {
  const lang = langFromPathname(pathname);
  if (lang === "it") return pathname || "/";
  const rest = pathname.slice(lang.length + 1);
  return rest === "" ? "/" : rest;
}

/** Aggiunge il prefisso della lingua a un percorso italiano. */
export function withLangPrefix(lang: SiteLangCode, itPath: string): string {
  const path = itPath.startsWith("/") ? itPath : `/${itPath}`;
  if (lang === "it") return path;
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}

/**
 * Prima lingua del browser che il sito supporta, altrimenti inglese.
 * Accetta navigator.languages oppure l'intestazione Accept-Language.
 */
export function pickBrowserLang(input: readonly string[] | string | null | undefined): SiteLangCode {
  const list = Array.isArray(input)
    ? input
    : String(input || "")
        .split(",")
        .map((part) => {
          const [tag, q] = part.trim().split(";q=");
          return { tag, q: q ? Number(q) : 1 };
        })
        .filter((item) => item.tag)
        .sort((a, b) => b.q - a.q)
        .map((item) => item.tag);
  for (const tag of list) {
    const lang = normalizeLang(tag);
    if (lang) return lang;
  }
  return FALLBACK_LANG;
}

/** Campo di un documento nella lingua chiesta: titolo_fr, poi titolo_en, poi titolo. */
export function localizedValue(data: Record<string, unknown> | null | undefined, field: string, lang: unknown): string {
  if (!data) return "";
  const code = toLang(lang);
  const pick = (key: string) => {
    const value = data[key];
    return typeof value === "string" && value.trim() ? value : "";
  };
  if (code === "it") return pick(field) || pick(`${field}_it`) || pick(`${field}_en`);
  return pick(`${field}_${code}`) || pick(`${field}_en`) || pick(field);
}

const BOT_UA = /bot|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|embedly|whatsapp|telegram|discord|linkedin|preview/i;

/**
 * Dove mandare chi apre la home "/". Una lingua scelta a mano (cookie tt_lang) vince;
 * altrimenti la prima lingua del browser che il sito supporta, oppure l'inglese.
 * L'italiano resta sulla home; i bot non vengono mai spostati.
 */
export function homeLanguageRedirect(req: { headers: Record<string, unknown>; query?: Record<string, unknown> }): string | null {
  if (req.query && "lang" in req.query) return null;
  const ua = String(req.headers["user-agent"] || "");
  if (!ua || BOT_UA.test(ua)) return null;
  const cookie = String(req.headers.cookie || "");
  const chosen = normalizeLang((cookie.match(/(?:^|;\s*)tt_lang=([a-z]{2})/) || [])[1]);
  const lang = chosen || pickBrowserLang(String(req.headers["accept-language"] || ""));
  return lang === "it" ? null : `/${lang}`;
}


/** Prefisso dell'indirizzo per la lingua: "" per l'italiano, "/fr" per il francese... */
export function langPrefixFor(value: unknown): string {
  return isItalian(value) ? "" : `/${toLang(value)}`;
}

/** Locale per toLocaleDateString. */
export function localeFor(value: unknown): string {
  return LANG_LOCALE[normalizeLang(value) || FALLBACK_LANG];
}
