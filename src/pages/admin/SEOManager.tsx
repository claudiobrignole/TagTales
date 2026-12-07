import { useMemo } from "react";
import { usePublicData } from "../../contexts/PublicDataContext";
import { composePublicSeo, EMPTY_CATALOG, type SeoCatalog } from "../../utils/seoDocument";

const LANGS = [
  { id: "it", label: "Italiano", href: (suffix: string) => (suffix ? suffix : "/") },
  { id: "en", label: "English", href: (suffix: string) => `/en${suffix}` },
  { id: "fr", label: "Français", href: (suffix: string) => `/fr${suffix}` },
  { id: "de", label: "Deutsch", href: (suffix: string) => `/de${suffix}` },
  { id: "es", label: "Español", href: (suffix: string) => `/es${suffix}` },
] as const;

const PAGES = [
  { id: "home", label: "Home", suffix: "" },
  { id: "writers", label: "Writers", suffix: "/writers" },
  { id: "exhibitions", label: "Mostre", suffix: "/exhibitions" },
  { id: "magazine", label: "Magazine", suffix: "/magazine" },
] as const;

export default function SEOManager() {
  const { exhibitions } = usePublicData();
  const catalog: SeoCatalog = useMemo(
    () => ({
      ...EMPTY_CATALOG,
      exhibitions: exhibitions.map((exhibition) => ({
        id: String(exhibition.id),
        slug: String(exhibition.slug || exhibition.id),
        slugEn: String(exhibition.slug_en || exhibition.slug || exhibition.id),
        titleIt: String(exhibition.titolo || exhibition.title || ""),
        titleEn: String(exhibition.titolo_en || exhibition.titolo || exhibition.title || ""),
        introIt: "",
        introEn: "",
        bodyIt: "",
        bodyEn: "",
        artist: exhibition.owner && exhibition.owner !== "MOSTRA" ? String(exhibition.owner) : "",
        city: "",
        start: "",
        end: "",
        author: "",
        featured: exhibition.featured === true,
      })),
    }),
    [exhibitions],
  );

  return (
    <div className="w-full space-y-10 font-['Karla'] pb-20">
      <header className="border-b border-[#EAE3D9] pb-8">
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] uppercase leading-[0.8] tracking-normal text-[#121212] mb-4">
          SEO
        </h1>
        <p className="text-[#59554E] text-lg max-w-3xl">
          Titoli e descrizioni arrivano dai testi del sito, nelle cinque lingue. Qui si legge quello che riceve Google. Non c'è niente da salvare.
        </p>
        <p className="text-[#59554E] text-lg max-w-3xl mt-3">
          Sulla home la descrizione include la mostra in evidenza. Se non ce n'è una, usa la prima mostra pubblicata.
        </p>
      </header>

      {PAGES.map((page) => (
        <section key={page.id} className="space-y-4">
          <h2 className="font-['Shamgod'] text-[30px] md:text-[40px] uppercase leading-none text-[#121212]">
            {page.label}
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {LANGS.map((lang) => {
              const seo = composePublicSeo({ pathname: lang.href(page.suffix), catalog });
              return (
                <article key={lang.id} className="bg-white border border-[#EAE3D9] rounded-3xl p-6 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#FF4F00] mb-3">{lang.label}</p>
                  <h3 className="font-bold text-lg text-[#121212] mb-2 break-words">{seo.title}</h3>
                  <p className="text-[#59554E] leading-relaxed break-words">{seo.description}</p>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
