import { describe, expect, it } from "vitest";
import {
  HOME_TITLE,
  applySeoHtml,
  canonicalUrl,
  composePublicSeo,
  exhibitionMeta,
  homeDescription,
  hreflangPair,
  normalizePath,
  resolvePublicRedirect,
  resolveSlugLanguageRedirect,
  sitemapLoc,
} from "./seoDocument";

const catalog = {
  exhibitions: [
    {
      id: "ex1",
      slug: "shaone-first-line",
      slugEn: "shaone-first-line",
      titleIt: "FIRST LINE",
      titleEn: "FIRST LINE",
      introIt: "Dagli anni 80, uno dei primi writer italiani",
      introEn: "Since the 80s, one of the first Italian graffiti writers",
      bodyIt:
        "Dagli anni 80, uno dei primi writer italiani.\n\nPaolo Shaone Romano nasce e cresce a Napoli, città che diventa fin da subito la sua principale fonte di ispirazione artistica.",
      bodyEn:
        "Since the 80s, one of the first Italian graffiti writers.\n\nPaolo Shaone Romano was born and raised in Naples, a city that immediately became his main artistic inspiration.",
      artist: "Shaone",
      city: "Lugano",
      start: "",
      end: "",
      author: "",
      featured: true,
    },
  ],
  writers: [
    {
      id: "w1",
      slug: "shaone",
      slugEn: "shaone",
      titleIt: "Shaone",
      titleEn: "Shaone",
      introIt: "Paolo Shaone Romano è un writer napoletano.",
      introEn: "Paolo Shaone Romano is a Neapolitan writer.",
      bodyIt:
        "Paolo Shaone Romano è un writer napoletano. Biografia completa per lo snapshot SEO.",
      bodyEn:
        "Paolo Shaone Romano is a Neapolitan writer. Full biography for the SEO snapshot.",
      artist: "Shaone",
      city: "Napoli",
      start: "",
      end: "",
      author: "",
      featured: false,
    },
  ],
  articles: [
    {
      id: "a1",
      slug: "ink-beats",
      slugEn: "ink-beats",
      titleIt: "INK & BEATS",
      titleEn: "INK & BEATS",
      introIt: "Luca Barcellona, writer e calligrafo.",
      introEn: "Luca Barcellona, writer and calligrapher.",
      bodyIt:
        "Luca Barcellona, writer e calligrafo. Articolo completo INK & BEATS con testo reale per i crawler.",
      bodyEn:
        "Luca Barcellona, writer and calligrapher. Full INK & BEATS article body for crawlers.",
      artist: "",
      city: "",
      start: "",
      end: "",
      author: "Claudio SID Brignole",
      featured: false,
    },
    {
      id: "a2",
      slug: "time-against-us",
      slugEn: "veleno-time-against-us",
      titleIt: "Time Against Us",
      titleEn: "Time Against Us",
      introIt: "Time Against Us, edito da ShowDesk.",
      introEn: "Time Against Us, published by ShowDesk.",
      bodyIt:
        "Non è soltanto un libro sul writing, ma un racconto fotografico capace di restituire un differente punto di vista.",
      bodyEn:
        "It is not just a book about writing, but a photographic story that offers a different point of view.",
      artist: "",
      city: "",
      start: "",
      end: "",
      author: "Michele Pesce",
      featured: false,
    },
  ],
  pages: [
    {
      id: "su-di-noi",
      titleIt: "Su di noi",
      titleEn: "About us",
      h1It: "Su di noi",
      h1En: "About us",
      descriptionIt: "",
      descriptionEn: "",
      bodyIt:
        "La Storia di ogni Writer inizia con una Tag. Tag Tales Gallery nasce a Lugano per raccontare la street art.",
      bodyEn:
        "The Story of every Writer begins with a Tag. Tag Tales Gallery was born in Lugano to tell street art.",
    },
    {
      id: "terms",
      titleIt: "Termini & Condizioni",
      titleEn: "Terms & Conditions",
      h1It: "Termini e Condizioni",
      h1En: "Terms and Conditions",
      descriptionIt: "",
      descriptionEn: "",
      bodyIt:
        "Termini e Condizioni Generali di Vendita. Ultimo aggiornamento: maggio 2026. Contratto di vendita applicabile.",
      bodyEn:
        "General Terms and Conditions of Sale. Last update: May 2026. Applicable sales contract.",
    },
  ],
};

describe("canonical URLs", () => {
  it("strips the trailing slash and keeps /en without one", () => {
    expect(normalizePath("/en/")).toBe("/en");
    expect(normalizePath("/exhibitions/")).toBe("/exhibitions");
    expect(canonicalUrl("/en/")).toBe("https://tagtalesgallery.com/en");
    expect(canonicalUrl("/")).toBe("https://tagtalesgallery.com");
    expect(sitemapLoc("/")).toBe("https://tagtalesgallery.com");
  });

  it("redirects the discarded slash-sensitive and legacy URLs", () => {
    expect(resolvePublicRedirect("/en/assistenza")).toBe("/en");
    expect(resolvePublicRedirect("/assistenza")).toBe("/");
    expect(resolvePublicRedirect("/en/su-di-noi")).toBe("/en/about");
    expect(resolvePublicRedirect("/info/home")).toBe("/");
    expect(resolvePublicRedirect("/info/contact")).toBeNull();
    expect(resolvePublicRedirect("/fr/info/contatti")).toBe("/fr/info/contact");
    expect(resolvePublicRedirect("/su-di-noi")).toBe("/about");
    expect(resolvePublicRedirect("/agenti")).toBe("/agents");
    expect(resolvePublicRedirect("/de/candidati")).toBe("/de/apply");
    expect(resolvePublicRedirect("/it")).toBe("/");
    expect(resolvePublicRedirect("/it/writers/shaone")).toBe("/writers/shaone");
    expect(resolvePublicRedirect("/it/su-di-noi")).toBe("/about");
    for (const ok of ["/", "/en", "/about", "/agents", "/apply", "/es/apply", "/item"]) {
      expect(resolvePublicRedirect(ok)).toBeNull();
    }
    expect(resolvePublicRedirect("/magazine/birth-of-nyc-style-writing")).toBe(
      "/magazine",
    );
  });

  it("301s ogni altro slug a quello unico", () => {
    expect(resolveSlugLanguageRedirect("/magazine/time-against-us", catalog)).toBe("/magazine/veleno-time-against-us");
    expect(resolveSlugLanguageRedirect("/en/magazine/time-against-us", catalog)).toBe("/en/magazine/veleno-time-against-us");
    expect(resolveSlugLanguageRedirect("/magazine/veleno-time-against-us", catalog)).toBeNull();
    expect(resolveSlugLanguageRedirect("/magazine/ink-beats", catalog)).toBeNull();
  });
});

describe("hreflang", () => {
  it("points x-default at Italian and keeps one address for every language", () => {
    expect(hreflangPair("/about")).toEqual({
      it: "https://tagtalesgallery.com/about",
      en: "https://tagtalesgallery.com/en/about",
    });
    expect(hreflangPair("/en/about")).toEqual({
      it: "https://tagtalesgallery.com/about",
      en: "https://tagtalesgallery.com/en/about",
    });
    expect(hreflangPair("/")).toEqual({
      it: "https://tagtalesgallery.com",
      en: "https://tagtalesgallery.com/en",
    });
  });
});

describe("titles and descriptions", () => {
  it("uses the online gallery home titles and mentions the current show", () => {
    expect(HOME_TITLE.it).toBe("Tag Tales – Galleria online di graffiti writing");
    expect(HOME_TITLE.en).toBe("Tag Tales – Online graffiti writing gallery");
    const it = homeDescription("it", { title: "FIRST LINE", artist: "Shaone" });
    const en = homeDescription("en", { title: "FIRST LINE", artist: "Shaone" });
    expect(it).toContain("FIRST LINE");
    expect(it).not.toContain("Lugano");
    expect(it.length).toBeGreaterThanOrEqual(100);
    expect(it.length).toBeLessThanOrEqual(170);
    expect(en).toContain("FIRST LINE");
    expect(en).not.toContain("Lugano");
  });

  it("builds a unique exhibition title from name and artist, without a city", () => {
    const meta = exhibitionMeta("it", {
      title: "FIRST LINE",
      artist: "Shaone",
      city: "Lugano",
      intro: "Dagli anni 80, uno dei primi writer italiani",
    });
    expect(meta.title).toBe(
      "FIRST LINE – Mostra di Shaone | Tag Tales",
    );
    expect(meta.description).toContain("Shaone");
    expect(meta.description).not.toContain("Lugano");
  });
});

describe("initial HTML", () => {
  it("injects title, canonical, hreflang, json-ld and an h1", () => {
    const seo = composePublicSeo({ pathname: "/", catalog });
    const html = applySeoHtml(
      `<html lang="it"><head><!--META_TITLE--><!--META_DESCRIPTION--><!--META_KEYWORDS--><!--META_OG_IMAGE--><!--META_JSONLD--></head><body><div id="root"><!--SEO_SNAPSHOT--></div></body></html>`,
      seo,
    );
    expect(html).toContain(`<html lang="it"`);
    expect(html).toContain(`<title>${HOME_TITLE.it}</title>`);
    expect(html).toContain(
      `<link rel="canonical" href="https://tagtalesgallery.com">`,
    );
    expect(html).toContain(`hreflang="x-default" href="https://tagtalesgallery.com"`);
    expect(html).toContain(`"@type":"Organization"`);
    expect(html).not.toContain("Via Monte Carmen 10");
    expect(html).toContain("https://brignole.ch");
    expect(html).toContain("<h1>");
    expect(html).toContain('href="/exhibitions/shaone-first-line"');

    const en = composePublicSeo({ pathname: "/en", catalog });
    expect(en.htmlLang).toBe("en");
    expect(en.title).toBe(HOME_TITLE.en);
    expect(en.canonical).toBe("https://tagtalesgallery.com/en");
  });

  it("returns a real not-found document without hreflang", () => {
    const seo = composePublicSeo({ pathname: "/missing", notFound: true });
    expect(seo.status).toBe(404);
    expect(seo.robots).toContain("noindex");
    expect(seo.hreflang).toBeNull();
    expect(seo.snapshot).toContain("Pagina non trovata");
  });

  it("gives CMS pages unique title, H1 and full body without home fallback", () => {
    const about = composePublicSeo({ pathname: "/about", catalog });
    expect(about.title).not.toBe(HOME_TITLE.it);
    expect(about.title).toContain("Su di noi");
    expect(about.description).not.toContain("FIRST LINE");
    expect(about.snapshot).toContain("<h1>Su di noi</h1>");
    expect(about.snapshot).not.toContain("Lugano");
    expect(about.canonical).toBe("https://tagtalesgallery.com/about");

    const terms = composePublicSeo({ pathname: "/info/terms", catalog });
    expect(terms.title).not.toBe(HOME_TITLE.it);
    expect(terms.snapshot).toContain("Termini e Condizioni");
    expect(terms.snapshot).toContain("Contratto di vendita applicabile");
  });

  it("noindexes login and app routes", () => {
    const login = composePublicSeo({ pathname: "/login", catalog });
    expect(login.robots).toContain("noindex");
    expect(login.title).not.toBe(HOME_TITLE.it);

    const app = composePublicSeo({ pathname: "/app/admin", catalog });
    expect(app.robots).toContain("noindex");
    expect(app.hreflang).toBeNull();
  });

  it("uses canonical magazine slugs in hreflang and full article body", () => {
    const en = composePublicSeo({
      pathname: "/en/magazine/veleno-time-against-us",
      catalog,
    });
    expect(en.hreflang).toMatchObject({
      it: "https://tagtalesgallery.com/magazine/veleno-time-against-us",
      en: "https://tagtalesgallery.com/en/magazine/veleno-time-against-us",
    });
    expect(en.canonical).toBe(
      "https://tagtalesgallery.com/en/magazine/veleno-time-against-us",
    );
    expect(en.snapshot).toContain("photographic story");

    const it = composePublicSeo({
      pathname: "/magazine/time-against-us",
      catalog,
    });
    expect(it.snapshot).toContain("racconto fotografico");
  });

  it("uses distinct IT/EN titles for cookies, privacy, magazine and writers", () => {
    expect(composePublicSeo({ pathname: "/info/cookies", catalog }).title).toBe(
      "Cookie | Tag Tales",
    );
    expect(composePublicSeo({ pathname: "/en/info/cookies", catalog }).title).toBe(
      "Cookies | Tag Tales",
    );
    expect(composePublicSeo({ pathname: "/info/privacy", catalog }).title).toBe(
      "Informativa sulla privacy | Tag Tales",
    );
    expect(composePublicSeo({ pathname: "/en/info/privacy", catalog }).title).toBe(
      "Privacy Policy | Tag Tales",
    );
    expect(
      composePublicSeo({
        pathname: "/magazine",
        catalog,
        listingTitle: "Magazine — TagTales Gallery",
      }).title,
    ).toBe("Magazine di graffiti writing | Tag Tales");
    expect(
      composePublicSeo({
        pathname: "/en/magazine",
        catalog,
        listingTitle: "Magazine — TagTales Gallery",
      }).title,
    ).toBe("Graffiti writing magazine | Tag Tales");
    expect(
      composePublicSeo({
        pathname: "/writers",
        catalog,
        listingTitle: "Writers — TagTales Gallery",
      }).title,
    ).toBe("Writers di graffiti | Tag Tales");
    expect(
      composePublicSeo({
        pathname: "/en/writers",
        catalog,
        listingTitle: "Writers — TagTales Gallery",
      }).title,
    ).toBe("Graffiti writers | Tag Tales");
  });

  it("prerenders exhibition block copy beyond the short intro blurb", () => {
    const seo = composePublicSeo({
      pathname: "/exhibitions/shaone-first-line",
      catalog,
    });
    expect(seo.snapshot).toContain("Paolo Shaone Romano nasce e cresce a Napoli");
  });

  it("translates the contatti blurb on the English snapshot", () => {
    const withItOnly = {
      ...catalog,
      pages: [
        ...catalog.pages,
        {
          id: "contatti",
          titleIt: "Contatti",
          titleEn: "Contact",
          h1It: "Contatti",
          h1En: "Contact",
          descriptionIt: "",
          descriptionEn: "",
          bodyIt:
            "Contattaci per informazioni, collaborazioni o per visitare la nostra galleria.",
          bodyEn: "",
        },
      ],
    };
    const en = composePublicSeo({
      pathname: "/en/info/contact",
      catalog: withItOnly,
    });
    expect(en.snapshot).toContain(
      "Contact us for information, collaborations or exhibitions: the gallery is online only.",
    );
    expect(en.snapshot).not.toContain("Contattaci per informazioni");
  });
});

describe("pagine agenti e candidatura", () => {
  it("hanno titolo, descrizione e hreflang propri in ogni lingua", () => {
    const titles = new Set<string>();
    for (const prefix of ["", "/en", "/fr", "/de", "/es"]) {
      for (const page of ["/agents", "/apply"]) {
        const seo = composePublicSeo({ pathname: `${prefix}${page}`, catalog });
        const home = composePublicSeo({ pathname: prefix || "/", catalog });
        expect(seo.title).not.toBe(home.title);
        expect(seo.description).not.toBe(home.description);
        expect(seo.canonical).toBe(`https://tagtalesgallery.com${prefix}${page}`);
        expect(seo.hreflang?.de).toBe(`https://tagtalesgallery.com/de${page}`);
        titles.add(seo.title);
      }
    }
    expect(titles.size).toBeGreaterThanOrEqual(8);
  });
});
