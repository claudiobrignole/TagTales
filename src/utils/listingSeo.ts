import de from "../locales/de.json";
import en from "../locales/en.json";
import es from "../locales/es.json";
import fr from "../locales/fr.json";
import it from "../locales/it.json";

export type ListingLang = "it" | "en" | "fr" | "de" | "es";
export type ListingPage = "home" | "writers" | "exhibitions" | "magazine";

const packs = { it, en, fr, de, es };

/** Titolo, descrizione e parole chiave delle pagine elenco, presi dai file di lingua. */
export function listingSeo(page: ListingPage, lang: ListingLang): { title: string; description: string; keywords: string } {
  const seo = packs[lang].seo;
  if (page === "home") {
    return { title: seo.homeTitle, description: seo.defaultDescription, keywords: seo.defaultKeywords };
  }
  if (page === "writers") {
    return { title: seo.writersTitle, description: seo.writersDesc, keywords: seo.writersKeywords };
  }
  if (page === "exhibitions") {
    return { title: seo.exhibitionsTitle, description: seo.exhibitionsDesc, keywords: seo.exhibitionsKeywords };
  }
  return { title: seo.magazineTitle, description: seo.magazineDesc, keywords: seo.magazineKeywords };
}
