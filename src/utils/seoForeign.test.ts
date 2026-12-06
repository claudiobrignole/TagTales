import { describe, expect, it } from "vitest";
import { applySeoHtml, composePublicSeo, EMPTY_CATALOG, type SeoCatalog } from "./seoDocument";

const catalog: SeoCatalog = {
  ...EMPTY_CATALOG,
  exhibitions: [
    {
      id: "m1", slug: "prima-linea", slugEn: "first-line", titleIt: "PRIMA LINEA", titleEn: "FIRST LINE",
      introIt: "Mostra.", introEn: "Show.", bodyIt: "Testo", bodyEn: "Text", artist: "Shaone", city: "",
      start: "2026-12-01", end: "", author: "", featured: true,
      i18n: { fr: { title: "PREMIÈRE LIGNE", intro: "Exposition.", body: "Texte" } },
    },
  ],
};

describe("SEO in francese, tedesco e spagnolo", () => {
  it("usa il testo francese e i link /fr", () => {
    const seo = composePublicSeo({ pathname: "/fr/exhibitions/first-line", catalog });
    expect(seo.htmlLang).toBe("fr");
    expect(seo.title).toContain("PREMIÈRE LIGNE");
    expect(seo.title).toContain("Exposition de graffiti writing");
    expect(seo.title).toContain("décembre");
    expect(seo.canonical).toBe("https://tagtalesgallery.com/fr/exhibitions/first-line");
    expect(seo.hreflang?.de).toBe("https://tagtalesgallery.com/de/exhibitions/first-line");
    expect(seo.snapshot).not.toContain('href="/en/');
  });

  it("ripiega sull'inglese se manca la traduzione, con le frasi fisse tradotte", () => {
    const seo = composePublicSeo({ pathname: "/de/exhibitions/first-line", catalog });
    expect(seo.title).toContain("FIRST LINE");
    expect(seo.title).toContain("Graffiti-Writing-Ausstellung");
    expect(seo.title).toContain("von Shaone");
  });

  it("scrive i link alternativi per tutte e cinque le lingue", () => {
    const seo = composePublicSeo({ pathname: "/exhibitions/prima-linea", catalog });
    const html = applySeoHtml('<html lang="it"><head><!--META_TITLE--></head></html>', seo);
    for (const code of ["it", "en", "fr", "de", "es", "x-default"]) expect(html).toContain(`hreflang="${code}"`);
    expect(html).toContain("https://tagtalesgallery.com/es/exhibitions/first-line");
  });

  it("traduce la home", () => {
    const seo = composePublicSeo({ pathname: "/es", catalog });
    expect(seo.title).toBe("Tag Tales – Galería online de graffiti writing");
    expect(seo.canonical).toBe("https://tagtalesgallery.com/es");
  });
});
