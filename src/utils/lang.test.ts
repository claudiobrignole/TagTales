import { describe, expect, it } from "vitest";
import { langFromPathname, localizedValue, pickBrowserLang, stripLangPrefix, toLang, withLangPrefix } from "./lang";

describe("lingue del sito", () => {
  it("riconosce la lingua dal percorso", () => {
    expect(langFromPathname("/")).toBe("it");
    expect(langFromPathname("/writers")).toBe("it");
    expect(langFromPathname("/fr")).toBe("fr");
    expect(langFromPathname("/de/exhibitions/x")).toBe("de");
    expect(langFromPathname("/english")).toBe("it");
  });

  it("toglie e aggiunge il prefisso", () => {
    expect(stripLangPrefix("/es/magazine/a")).toBe("/magazine/a");
    expect(stripLangPrefix("/en")).toBe("/");
    expect(stripLangPrefix("/writers")).toBe("/writers");
    expect(withLangPrefix("fr", "/")).toBe("/fr");
    expect(withLangPrefix("de", "/writers")).toBe("/de/writers");
    expect(withLangPrefix("it", "/writers")).toBe("/writers");
  });

  it("sceglie la lingua del browser o l'inglese", () => {
    expect(pickBrowserLang(["de-CH", "en"])).toBe("de");
    expect(pickBrowserLang(["pt-BR", "ja"])).toBe("en");
    expect(pickBrowserLang("fr-FR,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(pickBrowserLang("ja,es;q=0.5")).toBe("es");
    expect(pickBrowserLang("")).toBe("en");
    expect(toLang("IT")).toBe("it");
    expect(toLang("xx")).toBe("en");
  });

  it("legge i campi tradotti con ripiego sull'inglese", () => {
    const doc = { titolo: "Ciao", titolo_en: "Hello", titolo_fr: "Salut" };
    expect(localizedValue(doc, "titolo", "it")).toBe("Ciao");
    expect(localizedValue(doc, "titolo", "fr")).toBe("Salut");
    expect(localizedValue(doc, "titolo", "de")).toBe("Hello");
    expect(localizedValue({ titolo: "Solo italiano" }, "titolo", "es")).toBe("Solo italiano");
  });
});

import { homeLanguageRedirect } from "./lang";
describe("home in base alla lingua", () => {
  const ua = "Mozilla/5.0 (Macintosh) Safari";
  it("manda alla lingua del browser o all'inglese, lascia l'italiano e i bot", () => {
    expect(homeLanguageRedirect({ headers: { "user-agent": ua, "accept-language": "de-CH,de;q=0.9" } })).toBe("/de");
    expect(homeLanguageRedirect({ headers: { "user-agent": ua, "accept-language": "ja" } })).toBe("/en");
    expect(homeLanguageRedirect({ headers: { "user-agent": ua, "accept-language": "it-CH" } })).toBeNull();
    expect(homeLanguageRedirect({ headers: { "user-agent": "Googlebot/2.1", "accept-language": "fr" } })).toBeNull();
    expect(homeLanguageRedirect({ headers: { "user-agent": ua, "accept-language": "fr", cookie: "a=1; tt_lang=it" } })).toBeNull();
    expect(homeLanguageRedirect({ headers: { "user-agent": ua, "accept-language": "it", cookie: "tt_lang=es" } })).toBe("/es");
  });
});
