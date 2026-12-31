/**
 * Shared SEO document: canonical URLs (no trailing slash), hreflang,
 * titles, JSON-LD and the HTML snapshot injected before React boots.
 */

import { ABOUT_CONTENT } from "../constants/aboutContent";
import { listingSeo, type ListingLang, type ListingPage } from "./listingSeo";

export const CANONICAL_ORIGIN = "https://tagtalesgallery.com";

export const GALLERY = {
  name: "Tag Tales Gallery",
  streetAddress: "Via Monte Carmen 10",
  postalCode: "6900",
  addressLocality: "Lugano",
  addressRegion: "Ticino",
  addressCountry: "CH",
  email: "tagtales@brignole.ch",
  sameAs: [
    "https://www.instagram.com/tagtales.gallery/",
    "https://aelle.hiphop",
    "https://brignole.ch",
    "https://www.youtube.com/@aellehiphopmagazine",
  ],
} as const;

export const HOME_TITLE = {
  it: listingSeo("home", "it").title,
  en: listingSeo("home", "en").title,
} as const;

export type SeoLang = "it" | "en";
export type ForeignSeoLang = "fr" | "de" | "es";
export const FOREIGN_SEO_LANGS: ForeignSeoLang[] = ["fr", "de", "es"];

export type SeoLink = { href: string; text: string };

export type SeoCatalogItem = {
  id: string;
  slug: string;
  slugEn: string;
  titleIt: string;
  titleEn: string;
  introIt: string;
  introEn: string;
  /** Full plain-text body for the HTML snapshot (bio, article, curatorial text). */
  bodyIt: string;
  bodyEn: string;
  artist: string;
  city: string;
  start: string;
  end: string;
  author: string;
  lastmod?: string;
  featured: boolean;
  /** Testi francesi, tedeschi e spagnoli, quando esistono. */
  i18n?: Partial<Record<ForeignSeoLang, { title?: string; intro?: string; body?: string }>>;
};

export type SeoPageItem = {
  id: string;
  titleIt: string;
  titleEn: string;
  h1It: string;
  h1En: string;
  descriptionIt: string;
  descriptionEn: string;
  bodyIt: string;
  bodyEn: string;
  lastmod?: string;
  i18n?: Partial<Record<ForeignSeoLang, { title?: string; h1?: string; description?: string; body?: string }>>;
};

/** Path → Firestore `pagine` doc id for institutional CMS pages. */
export const CMS_PAGE_PATHS: Record<string, string> = {
  "/about": "su-di-noi",
  "/en/about": "su-di-noi",
  "/info/terms": "terms",
  "/en/info/terms": "terms",
  "/info/cookies": "cookies",
  "/en/info/cookies": "cookies",
  "/info/privacy": "privacy",
  "/en/info/privacy": "privacy",
  "/info/contact": "contatti",
  "/en/info/contact": "contatti",
};

/** Indirizzo pubblico /info/:slug → id del documento in `pagine` (cambia solo per i contatti). */
export function pageIdFromSlug(slug: string): string {
  return slug === "contact" ? "contatti" : slug;
}

export function pageSlugFromId(id: string): string {
  return id === "contatti" ? "contact" : id;
}

const PAGE_H1_FALLBACK: Record<string, { it: string; en: string }> = {
  "su-di-noi": { it: "Su di noi", en: "About us" },
  terms: { it: "Termini e condizioni", en: "Terms and conditions" },
  cookies: { it: "Cookie", en: "Cookies" },
  privacy: { it: "Privacy", en: "Privacy" },
  contatti: { it: "Contatti", en: "Contact" },
};

/** Distinct IT/EN document titles when CMS stores the same string for both langs. */
const PAGE_TITLE_FALLBACK: Record<string, { it: string; en: string }> = {
  cookies: { it: "Cookie | Tag Tales", en: "Cookies | Tag Tales" },
  privacy: {
    it: "Informativa sulla privacy | Tag Tales",
    en: "Privacy Policy | Tag Tales",
  },
};

const CONTATTI_BLURB = {
  it: "Contattaci per informazioni, collaborazioni o mostre: la galleria è solo online.",
  en: "Contact us for information, collaborations or exhibitions: the gallery is online only.",
} as const;

export type SeoCatalog = {
  exhibitions: SeoCatalogItem[];
  writers: SeoCatalogItem[];
  articles: SeoCatalogItem[];
  pages: SeoPageItem[];
};

export const EMPTY_CATALOG: SeoCatalog = {
  exhibitions: [],
  writers: [],
  articles: [],
  pages: [],
};

/** Pages that duplicate a dedicated route and are redirected. */
export const SITEMAP_PAGE_SKIP = new Set(["home", "su-di-noi"]);

const STATIC_PAIRS: Array<[string, string]> = [
  ["/", "/en"],
  ["/writers", "/en/writers"],
  ["/agents", "/en/agents"],
  ["/apply", "/en/apply"],
  ["/exhibitions", "/en/exhibitions"],
  ["/magazine", "/en/magazine"],
  ["/about", "/en/about"],
];

/** 301 targets. Keys are paths without a trailing slash. */
export const PUBLIC_REDIRECTS: Record<string, string> = {
  // La pagina assistenza non esiste più: l'assistenza è il bollino della chat su ogni pagina.
  "/assistenza": "/",
  "/en/assistenza": "/en",
  "/en/support": "/en",
  "/fr/support": "/fr",
  "/de/support": "/de",
  "/es/support": "/es",
  "/support": "/",
  "/en/about-us": "/en/about",
  "/info/home": "/",
  "/en/info/home": "/en",
  "/en/info/terms-and-conditions": "/en/info/terms",
  "/magazine/european-graffiti-evolution": "/magazine",
  "/en/magazine/european-graffiti-evolution": "/en/magazine",
  "/magazine/digital-art-vs-traditional-spray": "/magazine",
  "/en/magazine/digital-art-vs-traditional-spray": "/en/magazine",
  "/magazine/birth-of-nyc-style-writing": "/magazine",
  "/en/magazine/birth-of-nyc-style-writing": "/en/magazine",
  "/exhibitions/urban-echoes": "/exhibitions",
  "/en/exhibitions/urban-echoes": "/en/exhibitions",
  "/exhibitions/train-canvas": "/exhibitions",
  "/en/exhibitions/train-canvas": "/en/exhibitions",
  "/exhibitions/colors-of-the-street": "/exhibitions",
  "/en/exhibitions/colors-of-the-street": "/en/exhibitions",
  "/exhibitions/style-masters": "/exhibitions",
  "/en/exhibitions/style-masters": "/en/exhibitions",
  "/exhibitions/global-voices": "/exhibitions",
  "/en/exhibitions/global-voices": "/en/exhibitions",
  "/exhibitions/characters-in-focus": "/exhibitions",
  "/en/exhibitions/characters-in-focus": "/en/exhibitions",
  "/writers/futura-2000": "/writers",
  "/en/writers/futura-2000": "/en/writers",
  "/writers/lady-pink": "/writers",
  "/en/writers/lady-pink": "/en/writers",
  "/writers/dondi-white": "/writers",
  "/en/writers/dondi-white": "/en/writers",
  "/writers/phase-2": "/writers",
  "/en/writers/phase-2": "/en/writers",
  "/writers/mode-2": "/writers",
  "/en/writers/mode-2": "/en/writers",
};

/** Vecchi indirizzi italiani → indirizzo unico, valido per tutte le lingue (cambia solo il prefisso). */
const RENAMED_PATHS: Record<string, string> = {
  "/su-di-noi": "/about",
  "/info/su-di-noi": "/about",
  "/agenti": "/agents",
  "/candidati": "/apply",
  "/info/contatti": "/info/contact",
};

/**
 * Indirizzi che fino a dicembre 2026 erano la destinazione di un 301 e ora sono l'origine:
 * chi ha il vecchio 301 in memoria girerebbe a vuoto, quindi il server gli fa svuotare la cache.
 */
export function isReversedRedirect(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === "/su-di-noi" || path === "/magazine/time-against-us";
}

export function normalizePath(pathname: string): string {
  const raw = (pathname || "/").split("?")[0].split("#")[0] || "/";
  if (raw.length > 1 && raw.endsWith("/")) return raw.replace(/\/+$/, "") || "/";
  return raw || "/";
}

export function isEnglishPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === "/en" || path.startsWith("/en/");
}

export function langFromPath(pathname: string): SeoLang {
  return isEnglishPath(pathname) ? "en" : "it";
}

export function canonicalUrl(pathname: string): string {
  const path = normalizePath(pathname);
  if (path === "/") return CANONICAL_ORIGIN;
  return `${CANONICAL_ORIGIN}${path}`;
}

export function resolvePublicRedirect(pathname: string): string | null {
  const path = normalizePath(pathname);
  if (PUBLIC_REDIRECTS[path]) return PUBLIC_REDIRECTS[path];
  const [, prefix = "", bare = path] = path.match(/^(\/(?:it|en|fr|de|es))?(\/.*)?$/) || [];
  const renamed = RENAMED_PATHS[bare];
  // L'italiano sta alla radice: /it e /it/... rimandano alla versione senza prefisso.
  if (prefix === "/it") return renamed || (bare === path ? "/" : PUBLIC_REDIRECTS[bare] || bare);
  return renamed ? `${prefix}${renamed}` : null;
}

/** Login and dashboard must stay out of the index. */
export function isNoIndexPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return (
    path === "/login" ||
    /^\/(en|fr|de|es)\/login$/.test(path) ||
    path === "/app" ||
    path.startsWith("/app/") ||
    path.startsWith("/firma/")
  );
}

/**
 * Ogni contenuto ha un solo slug per tutte le lingue (slug_en, o slug se manca):
 * gli altri slug conosciuti rimandano a quello con un 301.
 */
export function resolveSlugLanguageRedirect(
  pathname: string,
  catalog: SeoCatalog,
): string | null {
  const path = normalizePath(pathname);
  const match = path.match(/^\/(en\/)?(exhibitions|writers|magazine)\/([^/]+)$/);
  if (!match) return null;

  const isEn = Boolean(match[1]);
  const section = match[2] as "exhibitions" | "writers" | "magazine";
  const slug = match[3];
  const items =
    section === "exhibitions"
      ? catalog.exhibitions
      : section === "writers"
        ? catalog.writers
        : catalog.articles;
  const item = items.find(
    (entry) => entry.slug === slug || entry.slugEn === slug || entry.id === slug,
  );
  if (!item) return null;

  const canonicalSlug = item.slugEn || item.slug;
  if (!canonicalSlug || slug === canonicalSlug) return null;

  return isEn ? `/en/${section}/${canonicalSlug}` : `/${section}/${canonicalSlug}`;
}

export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function plainText(value: string | undefined | null): string {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Keep descriptions near the length Google shows in search results. */
export function clampDescription(value: string, max = 155): string {
  const clean = plainText(value);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  const base = (space > 90 ? cut.slice(0, space) : cut).replace(/[.,;:–\-]+$/g, "");
  return `${base}…`;
}

export function hreflangPair(
  pathname: string,
  slugs?: { it?: string; en?: string },
): { it: string; en: string } | null {
  const path = normalizePath(pathname);

  for (const [itPath, enPath] of STATIC_PAIRS) {
    if (path === itPath || path === enPath) {
      return { it: canonicalUrl(itPath), en: canonicalUrl(enPath) };
    }
  }

  const info = path.match(/^\/(?:en\/)?info\/([^/]+)$/);
  if (info) {
    const id = info[1];
    return {
      it: canonicalUrl(`/info/${id}`),
      en: canonicalUrl(`/en/info/${id}`),
    };
  }

  const detail = path.match(/^\/(?:en\/)?(exhibitions|writers|magazine)\/([^/]+)$/);
  if (detail) {
    const section = detail[1];
    const current = detail[2];
    const itSlug = slugs?.it || current;
    const enSlug = slugs?.en || itSlug;
    return {
      it: canonicalUrl(`/${section}/${itSlug}`),
      en: canonicalUrl(`/en/${section}/${enSlug}`),
    };
  }

  return null;
}

function formatDay(lang: SeoLang, iso?: string): string | undefined {
  if (!iso?.trim()) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleDateString(lang === "en" ? "en-GB" : "it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function dateRange(lang: SeoLang, start?: string, end?: string): string {
  const from = formatDay(lang, start);
  const to = formatDay(lang, end);
  if (from && to) return lang === "en" ? `${from} – ${to}` : `${from} – ${to}`;
  return from || to || "";
}

export function homeDescription(
  lang: SeoLang,
  show?: { title?: string; artist?: string },
): string {
  const title = show?.title?.trim();
  const artist = show?.artist?.trim();
  if (lang === "en") {
    if (title) {
      const by = artist ? ` by ${artist}` : "";
      return clampDescription(
        `Tag Tales is the online graffiti writing gallery. Now showing ${title}${by}: writers, original works and stories from the magazine.`,
        168,
      );
    }
    return clampDescription(
      "Tag Tales is the online graffiti writing gallery. Exhibitions, writers, original works and the magazine.",
    );
  }
  if (title) {
    const by = artist ? ` di ${artist}` : "";
      return clampDescription(
        `Tag Tales è la galleria online di graffiti writing. Ora in mostra ${title}${by}: writers, opere originali e storie dal magazine.`,
        168,
      );
  }
  return clampDescription(
    "Tag Tales è la galleria online di graffiti writing. Mostre, writers, opere originali e il magazine.",
  );
}

export function exhibitionMeta(
  lang: SeoLang,
  item: {
    title: string;
    artist?: string;
    city?: string;
    start?: string;
    end?: string;
    intro?: string;
  },
): { title: string; description: string } {
  const name = item.title.trim() || (lang === "en" ? "Exhibition" : "Mostra");
  const artist = item.artist?.trim();
  const when = dateRange(lang, item.start, item.end);
  const title =
    lang === "en"
      ? `${name} – Graffiti writing exhibition${artist ? ` by ${artist}` : ""}${when ? `, ${when}` : ""} | Tag Tales`
      : `${name} – Mostra${artist ? ` di ${artist}` : ""}${when ? `, ${when}` : ""} | Tag Tales`;
  const intro = plainText(item.intro);
  const description =
    lang === "en"
      ? clampDescription(
          `${name}${artist ? ` by ${artist}` : ""}, online graffiti writing exhibition${when ? ` (${when})` : ""}. ${intro || "Tag Tales Gallery."}`,
        )
      : clampDescription(
          `${name}${artist ? ` di ${artist}` : ""}, mostra online di graffiti writing${when ? ` (${when})` : ""}. ${intro || "Tag Tales Gallery."}`,
        );
  return { title, description };
}

export function writerMeta(
  lang: SeoLang,
  item: { name: string; city?: string; country?: string; bio?: string },
): { title: string; description: string } {
  const name = item.name.trim() || "Writer";
  const place = [item.city, item.country].filter(Boolean).join(", ");
  const title =
    lang === "en"
      ? `${name} – Graffiti writer${place ? `, ${place}` : ""} | Tag Tales`
      : `${name} – Writer di graffiti${place ? `, ${place}` : ""} | Tag Tales`;
  const bio = plainText(item.bio);
  const description =
    lang === "en"
      ? clampDescription(
          `${name}${place ? `, ${place}` : ""}. ${bio || "Graffiti writer at Tag Tales Gallery."}`,
        )
      : clampDescription(
          `${name}${place ? `, ${place}` : ""}. ${bio || "Writer di graffiti su Tag Tales Gallery."}`,
        );
  return { title, description };
}

export function articleMeta(
  lang: SeoLang,
  item: { title: string; author?: string; excerpt?: string },
): { title: string; description: string } {
  const name = item.title.trim() || (lang === "en" ? "Article" : "Articolo");
  const author = item.author?.trim();
  const title =
    lang === "en"
      ? `${name}${author ? ` by ${author}` : ""} – Graffiti writing magazine | Tag Tales`
      : `${name}${author ? ` di ${author}` : ""} – Magazine di graffiti writing | Tag Tales`;
  const excerpt = plainText(item.excerpt);
  const description =
    lang === "en"
      ? clampDescription(
          `${name}${author ? ` by ${author}` : ""}. ${excerpt || "Story from the Tag Tales graffiti writing magazine."}`,
        )
      : clampDescription(
          `${name}${author ? ` di ${author}` : ""}. ${excerpt || "Articolo del magazine di graffiti writing Tag Tales."}`,
        );
  return { title, description };
}

/** Galleria solo online: Organization, senza indirizzo. La sede legale sta solo nelle pagine Contatti e legali. */
export function artGalleryJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${CANONICAL_ORIGIN}/#gallery`,
    name: GALLERY.name,
    url: CANONICAL_ORIGIN,
    image: `${CANONICAL_ORIGIN}/og-default.jpg`,
    logo: `${CANONICAL_ORIGIN}/pwa-512x512.png`,
    description: "Galleria online di graffiti writing.",
    email: GALLERY.email,
    sameAs: [...GALLERY.sameAs],
  };
}

export function exhibitionJsonLd(input: {
  name: string;
  description?: string;
  url: string;
  image?: string;
  start?: string;
  end?: string;
  performers?: Array<{ name: string; url: string }>;
}): Record<string, unknown> {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ExhibitionEvent",
    name: input.name,
    url: input.url,
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: { "@type": "VirtualLocation", url: input.url },
    organizer: { "@id": `${CANONICAL_ORIGIN}/#gallery` },
  };
  if (input.description) data.description = input.description;
  if (input.image) data.image = input.image;
  if (input.start) data.startDate = input.start;
  if (input.end) data.endDate = input.end;
  if (input.performers && input.performers.length > 0) {
    data.performer = input.performers.map((person) => ({
      "@type": "Person",
      name: person.name,
      url: person.url,
    }));
  }
  return data;
}

export function personJsonLd(input: {
  name: string;
  description?: string;
  url: string;
  image?: string;
  sameAs?: string[];
}): Record<string, unknown> {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: input.name,
    url: input.url,
  };
  if (input.description) data.description = input.description;
  if (input.image) data.image = input.image;
  if (input.sameAs && input.sameAs.length > 0) data.sameAs = input.sameAs;
  return data;
}

function linkList(links: SeoLink[]): string {
  if (links.length === 0) return "";
  const items = links
    .map(
      (link) =>
        `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.text)}</a></li>`,
    )
    .join("");
  return `<ul>${items}</ul>`;
}

function snapshotBodyHtml(body: string): string {
  const clean = plainText(body);
  if (!clean) return "";
  const paragraphs = clean
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return "";
  return paragraphs.map((part) => `<p>${escapeHtml(part)}</p>`).join("");
}

function snapshotMain(
  lang: SeoLang,
  h1: string,
  lead: string,
  links: SeoLink[],
  body = "",
): string {
  const more = lang === "en" ? "On this site" : "Nel sito";
  const bodyPlain = plainText(body);
  const leadPlain = plainText(lead);
  // Full body is the priority; skip the lead when it is only a prefix/summary of the body.
  const leadBlock =
    leadPlain &&
    (!bodyPlain ||
      !bodyPlain.startsWith(leadPlain.slice(0, Math.min(48, leadPlain.length))))
      ? `<p>${escapeHtml(leadPlain)}</p>`
      : "";
  const bodyBlock = snapshotBodyHtml(body);
  return `<main><h1>${escapeHtml(h1)}</h1>${leadBlock}${bodyBlock}${
    links.length ? `<nav aria-label="${escapeHtml(more)}">${linkList(links)}</nav>` : ""
  }</main>`;
}

function itemTitle(lang: SeoLang, item: SeoCatalogItem): string {
  return lang === "en" ? item.titleEn || item.titleIt : item.titleIt || item.titleEn;
}

function itemBody(lang: SeoLang, item: SeoCatalogItem): string {
  return lang === "en" ? item.bodyEn || item.bodyIt : item.bodyIt || item.bodyEn;
}

function detailPath(section: "exhibitions" | "writers" | "magazine", lang: SeoLang, item: SeoCatalogItem): string {
  const slug = item.slugEn || item.slug;
  return lang === "en" ? `/en/${section}/${slug}` : `/${section}/${slug}`;
}

function findBySlug(items: SeoCatalogItem[], slug: string): SeoCatalogItem | undefined {
  return items.find((item) => item.slug === slug || item.slugEn === slug || item.id === slug);
}

function pageMetaTitle(lang: SeoLang, h1: string, pageTitle: string): string {
  const base = (pageTitle || h1 || "").replace(/\s*\|\s*Tag Tales\s*$/i, "").trim() || h1;
  if (/tag tales/i.test(base)) return base;
  return `${base} | Tag Tales`;
}

export type HreflangSet = { it: string; en: string; fr?: string; de?: string; es?: string };

export type PublicSeo = {
  htmlLang: SeoLang;
  title: string;
  description: string;
  keywords: string;
  canonical: string;
  hreflang: HreflangSet | null;
  robots: string;
  jsonLd: Record<string, unknown>[];
  snapshot: string;
  ogImage: string;
  ogImageAlt: string;
  status: 200 | 404;
};

function composePublicSeoBase(input: {
  pathname: string;
  catalog?: SeoCatalog;
  notFound?: boolean;
  keywords?: string;
  ogImage?: string;
  ogImageAlt?: string;
  listingTitle?: string;
  listingDescription?: string;
}): PublicSeo {
  const path = normalizePath(input.pathname);
  const lang = langFromPath(path);
  const catalog = input.catalog || EMPTY_CATALOG;
  const featured =
    catalog.exhibitions.find((item) => item.featured) || catalog.exhibitions[0];

  const baseLinks: SeoLink[] = [
    { href: lang === "en" ? "/en" : "/", text: lang === "en" ? "Home" : "Home" },
    {
      href: lang === "en" ? "/en/exhibitions" : "/exhibitions",
      text: lang === "en" ? "Exhibitions" : "Mostre",
    },
    {
      href: lang === "en" ? "/en/writers" : "/writers",
      text: "Writers",
    },
    {
      href: lang === "en" ? "/en/magazine" : "/magazine",
      text: "Magazine",
    },
  ];

  const defaultOg = `${CANONICAL_ORIGIN}/og-default.jpg`;
  let title: string = lang === "en" ? HOME_TITLE.en : HOME_TITLE.it;
  let description = homeDescription(
    lang,
    featured
      ? { title: itemTitle(lang, featured), artist: featured.artist }
      : undefined,
  );
  let jsonLd: Record<string, unknown>[] = [];
  let snapshot = snapshotMain(lang, title, description, baseLinks);
  let hreflang = hreflangPair(path);
  let robots = "index, follow, max-image-preview:large, noai, noimageai";
  let status: 200 | 404 = 200;
  let canonicalPath = path;

  if (input.notFound) {
    title = lang === "en" ? "Page not found | Tag Tales" : "Pagina non trovata | Tag Tales";
    description =
      lang === "en"
        ? "This page does not exist on Tag Tales, the online graffiti writing gallery."
        : "Questa pagina non esiste su Tag Tales, galleria online di graffiti writing.";
    robots = "noindex, nofollow";
    status = 404;
    snapshot = snapshotMain(
      lang,
      lang === "en" ? "Page not found" : "Pagina non trovata",
      description,
      baseLinks,
    );
    return {
      htmlLang: lang,
      title,
      description,
      keywords: input.keywords || "",
      canonical: canonicalUrl(path),
      hreflang: null,
      robots,
      jsonLd: [],
      snapshot,
      ogImage: input.ogImage || defaultOg,
      ogImageAlt: input.ogImageAlt || GALLERY.name,
      status,
    };
  }

  if (isNoIndexPath(path)) {
    robots = "noindex, nofollow";
    hreflang = null;
    if (path === "/login" || path === "/en/login") {
      title = lang === "en" ? "Login | Tag Tales" : "Accedi | Tag Tales";
      description =
        lang === "en"
          ? "Sign in to your Tag Tales writer or agent area."
          : "Accedi alla tua area writer o agente di Tag Tales.";
      snapshot = snapshotMain(
        lang,
        lang === "en" ? "Login" : "Accedi",
        description,
        [],
      );
    } else {
      title = lang === "en" ? "Dashboard | Tag Tales" : "Area riservata | Tag Tales";
      description =
        lang === "en"
          ? "Private Tag Tales area for writers, agents and administrators."
          : "Area riservata Tag Tales per writer, agenti e amministratori.";
      snapshot = snapshotMain(
        lang,
        lang === "en" ? "Dashboard" : "Area riservata",
        description,
        [],
      );
    }
    return {
      htmlLang: lang,
      title,
      description,
      keywords: "",
      canonical: canonicalUrl(path),
      hreflang,
      robots,
      jsonLd: [],
      snapshot,
      ogImage: defaultOg,
      ogImageAlt: GALLERY.name,
      status,
    };
  }

  if (path === "/" || path === "/en") {
    jsonLd = [artGalleryJsonLd()];
    const showLinks = catalog.exhibitions.map((item) => ({
      href: detailPath("exhibitions", lang, item),
      text: itemTitle(lang, item),
    }));
    snapshot = snapshotMain(lang, title, description, [...baseLinks, ...showLinks]);
  } else if (path === "/exhibitions" || path === "/en/exhibitions") {
    title = input.listingTitle || (lang === "en" ? "Online graffiti writing exhibitions | Tag Tales" : "Mostre online di graffiti writing | Tag Tales");
    description =
      input.listingDescription ||
      (lang === "en"
        ? "Exhibitions at Tag Tales, the online graffiti writing gallery."
        : "Mostre di Tag Tales, galleria online di graffiti writing.");
    const links = catalog.exhibitions.map((item) => ({
      href: detailPath("exhibitions", lang, item),
      text: itemTitle(lang, item),
    }));
    snapshot = snapshotMain(lang, lang === "en" ? "Exhibitions" : "Mostre", description, links);
  } else if (path === "/writers" || path === "/en/writers") {
    title =
      lang === "en" ? "Graffiti writers | Tag Tales" : "Writers di graffiti | Tag Tales";
    description =
      input.listingDescription ||
      (lang === "en"
        ? "Writers exhibiting at Tag Tales, the online graffiti writing gallery."
        : "Writers in mostra su Tag Tales, galleria online di graffiti writing.");
    const links = catalog.writers.map((item) => ({
      href: detailPath("writers", lang, item),
      text: itemTitle(lang, item),
    }));
    snapshot = snapshotMain(lang, "Writers", description, links);
  } else if (path === "/magazine" || path === "/en/magazine") {
    title =
      lang === "en" ? "Graffiti writing magazine | Tag Tales" : "Magazine di graffiti writing | Tag Tales";
    description =
      input.listingDescription ||
      (lang === "en"
        ? "Stories and interviews from the Tag Tales graffiti writing magazine."
        : "Storie e interviste dal magazine di graffiti writing Tag Tales.");
    const links = catalog.articles.map((item) => ({
      href: detailPath("magazine", lang, item),
      text: itemTitle(lang, item),
    }));
    snapshot = snapshotMain(lang, "Magazine", description, links);
  } else if (path === "/assistenza" || path === "/en/support") {
    title =
      lang === "en"
        ? "Assistance and Support | Tag Tales"
        : "Assistenza e Supporto | Tag Tales";
    description =
      lang === "en"
        ? "Have questions? Our virtual assistant is ready to help with the gallery and our services."
        : "Hai domande? Il nostro assistente virtuale è pronto a darti supporto sulla galleria e i nostri servizi.";
    const h1 = lang === "en" ? "Support" : "Assistenza";
    snapshot = snapshotMain(lang, h1, description, baseLinks, description);
  } else if (CMS_PAGE_PATHS[path]) {
    const pageId = CMS_PAGE_PATHS[path];
    const page = catalog.pages.find((entry) => entry.id === pageId);
    const fallback = PAGE_H1_FALLBACK[pageId] || {
      it: pageId,
      en: pageId,
    };
    const h1 =
      (lang === "en"
        ? fallback.en || page?.h1En || page?.titleEn
        : fallback.it || page?.h1It || page?.titleIt) || fallback.it;
    const pageTitle =
      lang === "en" ? page?.titleEn || page?.titleIt || h1 : page?.titleIt || page?.titleEn || h1;
    const pageDescription =
      lang === "en"
        ? page?.descriptionEn || page?.descriptionIt || ""
        : page?.descriptionIt || page?.descriptionEn || "";

    if (pageId === "contatti") {
      title =
        lang === "en"
          ? "Contact | Tag Tales"
          : "Contatti | Tag Tales";
      description =
        lang === "en"
          ? `Contact Tag Tales, the online graffiti writing gallery: ${GALLERY.email}.`
          : `Contatta Tag Tales, la galleria online di graffiti writing: ${GALLERY.email}.`;
      // CMS has only the IT blurb; never leak it onto /en.
      const contactBlurb =
        lang === "en"
          ? page?.bodyEn?.trim() || CONTATTI_BLURB.en
          : page?.bodyIt?.trim() || CONTATTI_BLURB.it;
      const contactBody = [
        description,
        contactBlurb,
        lang === "en" ? "Registered office" : "Sede legale",
        `Tag Tales Gallery by Brignole`,
        `${GALLERY.streetAddress}`,
        `${GALLERY.postalCode} ${GALLERY.addressLocality}`,
        GALLERY.email,
      ]
        .filter(Boolean)
        .join("\n\n");
      snapshot = snapshotMain(lang, h1, description, [
        { href: `mailto:${GALLERY.email}`, text: GALLERY.email },
        { href: GALLERY.sameAs[0], text: "Instagram" },
      ], contactBody);
    } else {
      const titleOverride = PAGE_TITLE_FALLBACK[pageId];
      title = titleOverride
        ? lang === "en"
          ? titleOverride.en
          : titleOverride.it
        : pageMetaTitle(lang, h1, pageTitle);
      const body =
        lang === "en" ? page?.bodyEn || page?.bodyIt || "" : page?.bodyIt || page?.bodyEn || "";
      description =
        clampDescription(pageDescription || body) ||
        clampDescription(
          lang === "en"
            ? `${h1} – Tag Tales, online graffiti writing gallery.`
            : `${h1} – Tag Tales, galleria online di graffiti writing.`,
        );
      snapshot = snapshotMain(lang, h1, description, baseLinks, body);
    }
  } else {
    const exhibitionMatch = path.match(/^\/(?:en\/)?exhibitions\/([^/]+)$/);
    const writerMatch = path.match(/^\/(?:en\/)?writers\/([^/]+)$/);
    const articleMatch = path.match(/^\/(?:en\/)?magazine\/([^/]+)$/);

    if (exhibitionMatch) {
      const item = findBySlug(catalog.exhibitions, exhibitionMatch[1]);
      if (item) {
        const intro =
          lang === "en" ? item.introEn || item.introIt : item.introIt || item.introEn;
        const body = itemBody(lang, item) || intro;
        const meta = exhibitionMeta(lang, {
          title: itemTitle(lang, item),
          artist: item.artist,
          city: item.city || "",
          start: item.start,
          end: item.end,
          intro,
        });
        title = meta.title;
        description = meta.description;
        canonicalPath = detailPath("exhibitions", lang, item);
        hreflang = hreflangPair(canonicalPath, {
          it: item.slugEn || item.slug,
          en: item.slugEn || item.slug,
        });
        const writer = catalog.writers.find(
          (person) => person.titleIt === item.artist || person.titleEn === item.artist,
        );
        const performers = item.artist
          ? [
              {
                name: item.artist,
                url: writer
                  ? canonicalUrl(detailPath("writers", lang, writer))
                  : canonicalUrl(lang === "en" ? "/en/writers" : "/writers"),
              },
            ]
          : [];
        jsonLd = [
          exhibitionJsonLd({
            name: itemTitle(lang, item),
            description,
            url: canonicalUrl(canonicalPath),
            start: item.start || undefined,
            end: item.end || undefined,
            performers,
          }),
        ];
        const other = catalog.exhibitions
          .filter((otherItem) => otherItem.id !== item.id)
          .map((otherItem) => ({
            href: detailPath("exhibitions", lang, otherItem),
            text: itemTitle(lang, otherItem),
          }));
        const artistLinks = writer
          ? [{ href: detailPath("writers", lang, writer), text: item.artist }]
          : [];
        snapshot = snapshotMain(
          lang,
          itemTitle(lang, item),
          description,
          [...artistLinks, ...other, ...baseLinks],
          body,
        );
      }
    } else if (writerMatch) {
      const item = findBySlug(catalog.writers, writerMatch[1]);
      if (item) {
        const bio =
          lang === "en" ? item.introEn || item.introIt : item.introIt || item.introEn;
        const body = itemBody(lang, item) || bio;
        const meta = writerMeta(lang, {
          name: itemTitle(lang, item),
          city: item.city,
          bio,
        });
        title = meta.title;
        description = meta.description;
        canonicalPath = detailPath("writers", lang, item);
        hreflang = hreflangPair(canonicalPath, {
          it: item.slugEn || item.slug,
          en: item.slugEn || item.slug,
        });
        jsonLd = [
          personJsonLd({
            name: itemTitle(lang, item),
            description,
            url: canonicalUrl(canonicalPath),
          }),
        ];
        const shows = catalog.exhibitions
          .filter((show) => show.artist && show.artist === itemTitle("it", item))
          .map((show) => ({
            href: detailPath("exhibitions", lang, show),
            text: itemTitle(lang, show),
          }));
        snapshot = snapshotMain(
          lang,
          itemTitle(lang, item),
          description,
          [...shows, ...baseLinks],
          body,
        );
      }
    } else if (articleMatch) {
      const item = findBySlug(catalog.articles, articleMatch[1]);
      if (item) {
        const excerpt =
          lang === "en" ? item.introEn || item.introIt : item.introIt || item.introEn;
        const body = itemBody(lang, item) || excerpt;
        const meta = articleMeta(lang, {
          title: itemTitle(lang, item),
          author: item.author,
          excerpt,
        });
        title = meta.title;
        description = meta.description;
        canonicalPath = detailPath("magazine", lang, item);
        hreflang = hreflangPair(canonicalPath, {
          it: item.slugEn || item.slug,
          en: item.slugEn || item.slug,
        });
        jsonLd = [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: itemTitle(lang, item),
            description,
            url: canonicalUrl(canonicalPath),
            author: item.author ? { "@type": "Person", name: item.author } : undefined,
            inLanguage: lang,
          },
        ];
        snapshot = snapshotMain(
          lang,
          itemTitle(lang, item),
          description,
          baseLinks,
          body,
        );
      }
    } else if (input.listingTitle || input.listingDescription) {
      title = input.listingTitle || title;
      description = input.listingDescription || description;
      snapshot = snapshotMain(lang, title, description, baseLinks);
    }
  }

  return {
    htmlLang: lang,
    title,
    description,
    keywords: input.keywords || "",
    canonical: canonicalUrl(canonicalPath),
    hreflang,
    robots,
    jsonLd,
    snapshot,
    ogImage: input.ogImage || defaultOg,
    ogImageAlt: input.ogImageAlt || title,
    status,
  };
}

export function applySeoHtml(html: string, seo: PublicSeo): string {
  const hreflang = seo.hreflang ? withForeignHreflang(seo.hreflang) : null;
  const hreflangTags = hreflang
    ? [
        ...(["it", "en", "fr", "de", "es"] as const).map(
          (code) => `<link rel="alternate" hreflang="${code}" href="${escapeHtml(hreflang[code] || "")}">`,
        ),
        `<link rel="alternate" hreflang="x-default" href="${escapeHtml(hreflang.it)}">`,
      ].join("\n    ")
    : "";
  const titleTag = `<title>${escapeHtml(seo.title)}</title>\n    <meta property="og:title" content="${escapeHtml(seo.title)}">\n    <meta name="robots" content="${escapeHtml(seo.robots)}">\n    ${seo.status === 404 ? "" : `<link rel="canonical" href="${escapeHtml(seo.canonical)}">`}\n    ${hreflangTags}`;
  const descTag = seo.description
    ? `<meta name="description" content="${escapeHtml(seo.description)}">\n    <meta property="og:description" content="${escapeHtml(seo.description)}">`
    : "";
  const keyTag = seo.keywords
    ? `<meta name="keywords" content="${escapeHtml(seo.keywords)}">`
    : "";
  const ogImgTag = `<meta property="og:image" content="${escapeHtml(seo.ogImage)}">\n    <meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}">\n    <meta property="og:image:width" content="1200">\n    <meta property="og:image:height" content="630">\n    <meta property="og:url" content="${escapeHtml(seo.canonical)}">\n    <meta name="twitter:card" content="summary_large_image">\n    <meta name="twitter:image" content="${escapeHtml(seo.ogImage)}">`;
  const jsonLdTags = seo.jsonLd
    .map(
      (entry) =>
        `<script type="application/ld+json">${JSON.stringify(entry).replace(/</g, "\\u003c")}</script>`,
    )
    .join("\n    ");

  return html
    .replace(/<html\s+lang="[^"]*"/, `<html lang="${seo.htmlLang}"`)
    .replace("<!--META_TITLE-->", titleTag)
    .replace("<!--META_DESCRIPTION-->", descTag)
    .replace("<!--META_KEYWORDS-->", keyTag)
    .replace("<!--META_OG_IMAGE-->", ogImgTag)
    .replace("<!--META_JSONLD-->", jsonLdTags)
    .replace("<!--SEO_SNAPSHOT-->", seo.snapshot);
}

export function sitemapLoc(pathname: string): string {
  return canonicalUrl(pathname);
}


/* ---------- Francese, tedesco e spagnolo ----------
 * Le pagine /fr, /de e /es seguono la versione inglese (stessi slug), con i testi del documento
 * nella lingua quando esistono e le frasi fisse dei meta tradotte qui sotto.
 */

/** Aggiunge le URL francese, tedesca e spagnola, ricavate da quella inglese. */
export function withForeignHreflang(set: HreflangSet): HreflangSet {
  const out: HreflangSet = { ...set };
  for (const lang of FOREIGN_SEO_LANGS) out[lang] = out[lang] || swapEnUrl(set.en, lang);
  return out;
}

function swapEnUrl(url: string, lang: ForeignSeoLang): string {
  return url.replace(`${CANONICAL_ORIGIN}/en/`, `${CANONICAL_ORIGIN}/${lang}/`).replace(new RegExp(`^${CANONICAL_ORIGIN}/en$`), `${CANONICAL_ORIGIN}/${lang}`);
}

export function foreignLangOfPath(pathname: string): ForeignSeoLang | null {
  const first = normalizePath(pathname).split("/")[1] || "";
  return (FOREIGN_SEO_LANGS as string[]).includes(first) ? (first as ForeignSeoLang) : null;
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS: Record<ForeignSeoLang, string[]> = {
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
};

/** Frasi fisse dei meta in inglese e la loro traduzione. Le più lunghe vengono prima. */
const PHRASES: Record<ForeignSeoLang, Array<[string, string]>> = {
  fr: [
    ["Tag Tales – Online graffiti writing gallery", "Tag Tales – Galerie en ligne de graffiti writing"],
    ["Tag Tales is the online graffiti writing gallery. Exhibitions, writers, original works and the magazine.", "Tag Tales est la galerie de graffiti writing en ligne. Expositions, writers, œuvres originales et le magazine."],
    ["Tag Tales is the online graffiti writing gallery. Now showing ", "Tag Tales est la galerie de graffiti writing en ligne. Actuellement à l'affiche : "],
    [": writers, original works and stories from the magazine.", ". Writers, œuvres originales et histoires du magazine."],
    ["This page does not exist on Tag Tales, the online graffiti writing gallery.", "Cette page n'existe pas sur Tag Tales, la galerie de graffiti writing en ligne."],
    ["Writers exhibiting at Tag Tales, the online graffiti writing gallery.", "Les writers exposés sur Tag Tales, la galerie de graffiti writing en ligne."],
    ["Exhibitions at Tag Tales, the online graffiti writing gallery.", "Les expositions de Tag Tales, la galerie de graffiti writing en ligne."],
    ["Stories and interviews from the Tag Tales graffiti writing magazine.", "Histoires et interviews du magazine de graffiti writing Tag Tales."],
    ["Have questions? Our virtual assistant is ready to help with the gallery and our services.", "Des questions ? Notre assistant virtuel répond sur la galerie et nos services."],
    ["Contact Tag Tales, the online graffiti writing gallery: ", "Contacte Tag Tales, la galerie de graffiti writing en ligne : "],
    ["Story from the Tag Tales graffiti writing magazine.", "Un article du magazine de graffiti writing Tag Tales."],
    ["Sign in to your Tag Tales writer or agent area.", "Connecte-toi à ton espace writer ou agent de Tag Tales."],
    ["Graffiti writer at Tag Tales Gallery.", "Writer de graffiti sur Tag Tales Gallery."],
    ["Online graffiti writing exhibitions | Tag Tales", "Expositions de graffiti writing en ligne | Tag Tales"],
    ["Assistance and Support | Tag Tales", "Aide et assistance | Tag Tales"],
    [", online graffiti writing exhibition", ", exposition de graffiti writing en ligne"],
    [" – Tag Tales, online graffiti writing gallery.", " – Tag Tales, galerie de graffiti writing en ligne."],
    [" – Graffiti writing exhibition", " – Exposition de graffiti writing"],
    [" – Graffiti writer", " – Writer de graffiti"],
    [" – Graffiti writing magazine | Tag Tales", " – Magazine de graffiti writing | Tag Tales"],
    ["Graffiti writers | Tag Tales", "Writers de graffiti | Tag Tales"],
    ["Graffiti writing magazine | Tag Tales", "Magazine de graffiti writing | Tag Tales"],
    ["Page not found | Tag Tales", "Page introuvable | Tag Tales"],
    ["Contact | Tag Tales", "Contact | Tag Tales"],
    ["Page not found", "Page introuvable"],
    ["Terms and conditions", "Conditions générales"],
    ["Privacy Policy", "Politique de confidentialité"],
    ["Cookie policy", "Politique de cookies"],
    ["On this site", "Sur ce site"],
    ["About us", "À propos"],
    ["Exhibitions", "Expositions"],
    ["Support", "Aide"],
    [" by ", " de "],
  ],
  de: [
    ["Tag Tales – Online graffiti writing gallery", "Tag Tales – Online-Galerie für Graffiti-Writing"],
    ["Tag Tales is the online graffiti writing gallery. Exhibitions, writers, original works and the magazine.", "Tag Tales ist die Online-Galerie für Graffiti-Writing. Ausstellungen, Writer, Originalwerke und das Magazin."],
    ["Tag Tales is the online graffiti writing gallery. Now showing ", "Tag Tales ist die Online-Galerie für Graffiti-Writing. Aktuell zu sehen: "],
    [": writers, original works and stories from the magazine.", ". Writer, Originalwerke und Geschichten aus dem Magazin."],
    ["This page does not exist on Tag Tales, the online graffiti writing gallery.", "Diese Seite gibt es auf Tag Tales, der Online-Galerie für Graffiti-Writing, nicht."],
    ["Writers exhibiting at Tag Tales, the online graffiti writing gallery.", "Writer, die auf Tag Tales ausstellen, der Online-Galerie für Graffiti-Writing."],
    ["Exhibitions at Tag Tales, the online graffiti writing gallery.", "Ausstellungen auf Tag Tales, der Online-Galerie für Graffiti-Writing."],
    ["Stories and interviews from the Tag Tales graffiti writing magazine.", "Geschichten und Interviews aus dem Graffiti-Writing-Magazin von Tag Tales."],
    ["Have questions? Our virtual assistant is ready to help with the gallery and our services.", "Fragen? Unser virtueller Assistent hilft dir zur Galerie und zu unseren Diensten."],
    ["Contact Tag Tales, the online graffiti writing gallery: ", "Kontakt zu Tag Tales, der Online-Galerie für Graffiti-Writing: "],
    ["Story from the Tag Tales graffiti writing magazine.", "Ein Beitrag aus dem Graffiti-Writing-Magazin von Tag Tales."],
    ["Sign in to your Tag Tales writer or agent area.", "Melde dich in deinem Writer- oder Agentenbereich von Tag Tales an."],
    ["Graffiti writer at Tag Tales Gallery.", "Graffiti-Writer auf Tag Tales Gallery."],
    ["Online graffiti writing exhibitions | Tag Tales", "Online-Ausstellungen für Graffiti-Writing | Tag Tales"],
    ["Assistance and Support | Tag Tales", "Hilfe und Support | Tag Tales"],
    [", online graffiti writing exhibition", ", Online-Ausstellung für Graffiti-Writing"],
    [" – Tag Tales, online graffiti writing gallery.", " – Tag Tales, Online-Galerie für Graffiti-Writing."],
    [" – Graffiti writing exhibition", " – Graffiti-Writing-Ausstellung"],
    [" – Graffiti writer", " – Graffiti-Writer"],
    [" – Graffiti writing magazine | Tag Tales", " – Graffiti-Writing-Magazin | Tag Tales"],
    ["Graffiti writers | Tag Tales", "Graffiti-Writer | Tag Tales"],
    ["Graffiti writing magazine | Tag Tales", "Graffiti-Writing-Magazin | Tag Tales"],
    ["Page not found | Tag Tales", "Seite nicht gefunden | Tag Tales"],
    ["Contact | Tag Tales", "Kontakt | Tag Tales"],
    ["Page not found", "Seite nicht gefunden"],
    ["Terms and conditions", "Allgemeine Geschäftsbedingungen"],
    ["Privacy Policy", "Datenschutzerklärung"],
    ["Cookie policy", "Cookie-Richtlinie"],
    ["On this site", "Auf dieser Website"],
    ["About us", "Über uns"],
    ["Exhibitions", "Ausstellungen"],
    ["Support", "Hilfe"],
    [" by ", " von "],
  ],
  es: [
    ["Tag Tales – Online graffiti writing gallery", "Tag Tales – Galería online de graffiti writing"],
    ["Tag Tales is the online graffiti writing gallery. Exhibitions, writers, original works and the magazine.", "Tag Tales es la galería online de graffiti writing. Exposiciones, writers, obras originales y el magazine."],
    ["Tag Tales is the online graffiti writing gallery. Now showing ", "Tag Tales es la galería online de graffiti writing. Ahora en exposición: "],
    [": writers, original works and stories from the magazine.", ". Writers, obras originales e historias del magazine."],
    ["This page does not exist on Tag Tales, the online graffiti writing gallery.", "Esta página no existe en Tag Tales, la galería online de graffiti writing."],
    ["Writers exhibiting at Tag Tales, the online graffiti writing gallery.", "Writers que exponen en Tag Tales, la galería online de graffiti writing."],
    ["Exhibitions at Tag Tales, the online graffiti writing gallery.", "Exposiciones de Tag Tales, la galería online de graffiti writing."],
    ["Stories and interviews from the Tag Tales graffiti writing magazine.", "Historias y entrevistas del magazine de graffiti writing Tag Tales."],
    ["Have questions? Our virtual assistant is ready to help with the gallery and our services.", "¿Tienes preguntas? Nuestro asistente virtual te ayuda con la galería y nuestros servicios."],
    ["Contact Tag Tales, the online graffiti writing gallery: ", "Contacta con Tag Tales, la galería online de graffiti writing: "],
    ["Story from the Tag Tales graffiti writing magazine.", "Un artículo del magazine de graffiti writing Tag Tales."],
    ["Sign in to your Tag Tales writer or agent area.", "Accede a tu área de writer o agente de Tag Tales."],
    ["Graffiti writer at Tag Tales Gallery.", "Writer de graffiti en Tag Tales Gallery."],
    ["Online graffiti writing exhibitions | Tag Tales", "Exposiciones online de graffiti writing | Tag Tales"],
    ["Assistance and Support | Tag Tales", "Ayuda y soporte | Tag Tales"],
    [", online graffiti writing exhibition", ", exposición online de graffiti writing"],
    [" – Tag Tales, online graffiti writing gallery.", " – Tag Tales, galería online de graffiti writing."],
    [" – Graffiti writing exhibition", " – Exposición de graffiti writing"],
    [" – Graffiti writer", " – Writer de graffiti"],
    [" – Graffiti writing magazine | Tag Tales", " – Magazine de graffiti writing | Tag Tales"],
    ["Graffiti writers | Tag Tales", "Writers de graffiti | Tag Tales"],
    ["Graffiti writing magazine | Tag Tales", "Magazine de graffiti writing | Tag Tales"],
    ["Page not found | Tag Tales", "Página no encontrada | Tag Tales"],
    ["Contact | Tag Tales", "Contacto | Tag Tales"],
    ["Page not found", "Página no encontrada"],
    ["Terms and conditions", "Términos y condiciones"],
    ["Privacy Policy", "Política de privacidad"],
    ["Cookie policy", "Política de cookies"],
    ["On this site", "En este sitio"],
    ["About us", "Sobre nosotros"],
    ["Exhibitions", "Exposiciones"],
    ["Support", "Ayuda"],
    [" by ", " de "],
  ],
};

/** Traduce le frasi fisse inglesi dei meta per francese, tedesco e spagnolo; le altre lingue restano invariate. */
export function localizeSeoText(lang: string, text: string): string {
  const code = String(lang || "").toLowerCase() as ForeignSeoLang;
  return (FOREIGN_SEO_LANGS as string[]).includes(code) ? translatePhrases(text, code) : text;
}

function translatePhrases(text: string, lang: ForeignSeoLang): string {
  let out = text;
  for (const [en, tr] of PHRASES[lang]) out = out.split(en).join(tr);
  MONTHS_EN.forEach((month, index) => {
    out = out.replace(new RegExp(`\\b${month}\\b`, "g"), MONTHS[lang][index]);
  });
  return out;
}

function localizeCatalog(catalog: SeoCatalog, lang: ForeignSeoLang): SeoCatalog {
  const items = (list: SeoCatalogItem[]) =>
    list.map((item) => {
      const tr = item.i18n?.[lang];
      if (!tr) return item;
      return { ...item, titleEn: tr.title || item.titleEn, introEn: tr.intro || item.introEn, bodyEn: tr.body || item.bodyEn };
    });
  return {
    exhibitions: items(catalog.exhibitions),
    writers: items(catalog.writers),
    articles: items(catalog.articles),
    pages: catalog.pages.map((page) => {
      const tr = page.i18n?.[lang];
      if (!tr) return page;
      return {
        ...page,
        titleEn: tr.title || page.titleEn,
        h1En: tr.h1 || page.h1En,
        descriptionEn: tr.description || page.descriptionEn,
        bodyEn: tr.body || page.bodyEn,
      };
    }),
  };
}

function swapLinks(text: string, lang: ForeignSeoLang): string {
  return text
    .split(`${CANONICAL_ORIGIN}/en/`).join(`${CANONICAL_ORIGIN}/${lang}/`)
    .replace(new RegExp(`${CANONICAL_ORIGIN.replace(/[.]/g, "\\.")}/en(?=["'\\s<]|$)`, "g"), `${CANONICAL_ORIGIN}/${lang}`)
    .split('href="/en/').join(`href="/${lang}/`)
    .split('href="/en"').join(`href="/${lang}"`);
}

function listingPageOf(pathname: string): ListingPage | null {
  const path = normalizePath(pathname).replace(/^\/(en|fr|de|es)(?=\/|$)/, "") || "/";
  if (path === "/") return "home";
  if (path === "/writers") return "writers";
  if (path === "/exhibitions") return "exhibitions";
  if (path === "/magazine") return "magazine";
  if (path === "/agents") return "agents";
  if (path === "/apply") return "apply";
  return null;
}

function listingLangOf(pathname: string): ListingLang {
  return foreignLangOfPath(pathname) || langFromPath(pathname);
}

/** "Su di noi" prende i testi dalla pagina vera, non dalla vecchia scheda del CMS. */
function withAboutCopy(seo: PublicSeo, pathname: string): PublicSeo {
  const copy = ABOUT_CONTENT[listingLangOf(pathname)];
  const h1 = seo.snapshot.match(/<h1>[\s\S]*?<\/h1>/)?.[0] || `<h1>${escapeHtml(copy.title)}</h1>`;
  const nav = seo.snapshot.match(/<nav[\s\S]*<\/nav>/)?.[0] || "";
  const text = [copy.lead, copy.manifestoIntro, ...copy.pillars.map((p) => p.text), ...copy.heritageParagraphs, copy.founderIntro];
  return {
    ...seo,
    title: copy.seoTitle,
    description: clampDescription(copy.seoDescription),
    ogImageAlt: copy.seoTitle,
    snapshot: `<main>${h1}${text.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}${nav}</main>`,
  };
}

/** Titolo e descrizione delle pagine elenco vengono dai file di lingua. La home tiene la descrizione della mostra in evidenza. */
function withListingCopy(seo: PublicSeo, pathname: string): PublicSeo {
  if (seo.status === 404) return seo;
  if (/^(\/(en|fr|de|es))?\/about$/.test(normalizePath(pathname))) return withAboutCopy(seo, pathname);
  const page = listingPageOf(pathname);
  if (!page) return seo;
  const copy = listingSeo(page, listingLangOf(pathname));
  const description = page === "home" ? seo.description : copy.description;
  const snapshot =
    description === seo.description
      ? seo.snapshot
      : seo.snapshot.replace(/<p>[\s\S]*?<\/p>/, () => `<p>${escapeHtml(description)}</p>`);
  const h1 = copy.h1;
  return {
    ...seo,
    title: copy.title,
    description,
    keywords: seo.keywords || copy.keywords,
    ogImageAlt: h1 ? copy.title : seo.ogImageAlt,
    snapshot: h1 ? snapshot.replace(/<h1>[\s\S]*?<\/h1>/, () => `<h1>${escapeHtml(h1)}</h1>`) : snapshot,
  };
}

export function composePublicSeo(input: Parameters<typeof composePublicSeoBase>[0]): PublicSeo {
  const lang = foreignLangOfPath(input.pathname);
  if (!lang) {
    const seo = composePublicSeoBase(input);
    const withLang = seo.hreflang ? { ...seo, hreflang: withForeignHreflang(seo.hreflang) } : seo;
    return withListingCopy(withLang, input.pathname);
  }
  const enPath = `/en${normalizePath(input.pathname).slice(lang.length + 1)}`;
  const base = composePublicSeoBase({
    ...input,
    pathname: enPath,
    catalog: input.catalog ? localizeCatalog(input.catalog, lang) : input.catalog,
  });
  const fix = (text: string) => translatePhrases(swapLinks(text, lang), lang);
  return withListingCopy(
    {
      ...base,
      htmlLang: lang as unknown as SeoLang,
      title: translatePhrases(base.title, lang),
      description: translatePhrases(base.description, lang),
      canonical: swapLinks(base.canonical, lang),
      hreflang: base.hreflang ? withForeignHreflang(base.hreflang) : null,
      snapshot: fix(base.snapshot),
      jsonLd: JSON.parse(swapLinks(JSON.stringify(base.jsonLd), lang)),
      ogImageAlt: translatePhrases(base.ogImageAlt, lang),
    },
    input.pathname,
  );
}
