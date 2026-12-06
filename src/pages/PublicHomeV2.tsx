import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useI18n } from "../contexts/I18nContext";
import { usePublicData } from "../contexts/PublicDataContext";
import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";
import LazyImage from "../components/LazyImage";
import FitText from "../components/FitText";
import { getLocalizedField } from "../utils/localization";
import { localizedDetailPath, localizedPath } from "../utils/paths";
import { isItalian } from "../utils/lang";
import { FOURTHWALL_STORE_ORIGIN } from "../utils/fourthwallStore";
import { HOME_TITLE, homeDescription } from "../utils/seoDocument";
import { PAGE } from "../constants/theme";
import { pickShowcaseImages } from "../utils/homeShowcase";
import { agentDate, exhibitionDate, pickForHome, writerDate } from "../utils/catalogSort";
import { AgentCard } from "./PublicAgents";

const shamgod = "font-['Shamgod'] uppercase leading-[0.8] tracking-normal";
const label = "font-['Karla'] font-bold uppercase tracking-wider";
// Larghezza piena con le stesse distanze dai bordi della hero delle mostre (PAGE.GUTTER).
const container = PAGE.GUTTER;
const pill = `${label} inline-flex items-center justify-center rounded-full px-7 py-4 text-sm transition-colors`;

/**
 * Home (dicembre 2026): una pagina per tre pubblici, chi colleziona, i writer e gli agenti.
 * Messaggi chiave: solo graffiti writing, 0% sugli originali, nessuna percentuale su stampe e prodotti.
 * I testi sono nei file di lingua (sezione home2); mostre, writer e articoli arrivano dal database.
 */
export default function PublicHomeV2() {
  const { t } = useTranslation();
  const { language: lang } = useI18n();
  const { exhibitions, writers, articles, agents } = usePublicData();
  // In home: prima le schede che l'amministratore segna "in evidenza", poi le più recenti, tre per sezione.
  const homeShows = useMemo(() => pickForHome(exhibitions, 3, exhibitionDate), [exhibitions]);
  const homeAgents = useMemo(() => pickForHome(agents, 3, agentDate), [agents]);
  const apply = localizedPath(lang, "/candidati", "/apply");
  const applyAgent = `${apply}?tipo=agente`;

  const featured = homeShows[0];
  const featuredPath = featured ? localizedDetailPath(lang, "/exhibitions", featured.slug || featured.id, featured.slug_en) : localizedPath(lang, "/exhibitions");
  const showcase = useMemo(() => pickShowcaseImages(featured), [featured]);
  // Altre due mostre dopo quella in evidenza: compaiono solo quando esistono.
  const moreShows = homeShows.slice(1, 3);
  const writerList = useMemo(() => pickForHome(writers, 3, writerDate), [writers]);
  const articleList = articles.slice(0, 3);

  const marquee = useMemo(() => [1, 2, 3, 4].map((n) => t(`home2.marquee${n}`)), [t]);

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !consent) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      setStatus(res.ok && data.success ? "success" : "error");
    } catch {
      setStatus("error");
    }
  };

  const rows = ["originals", "cost", "products", "what", "exclusive"] as const;
  const seoLang = !isItalian(lang) ? "en" : "it";

  return (
    <PublicLayout>
      <SEO
        pageId="home"
        artGallery
        title={HOME_TITLE[seoLang]}
        description={homeDescription(seoLang, {
          title: getLocalizedField(featured, "titolo", lang) || featured?.title,
          artist: featured?.owner || featured?.preTitolo,
        })}
        keywords={t("seo.defaultKeywords", "tag tales, graffiti, writers, mostre, magazine")}
      />

      <div className="bg-[#F2EEE8] text-[#121212] font-['Karla']">
        {/* Striscia scorrevole: due copie identiche in fila, l'animazione sposta del 50% e riparte senza salti. */}
        <div className="bg-[#FF4F00] text-white overflow-hidden py-3" aria-label={marquee.join(" · ")}>
          <div className="flex w-max animate-[marquee_45s_linear_infinite] motion-reduce:animate-none" aria-hidden="true">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0">
                {[0, 1, 2].flatMap((round) =>
                  marquee.map((item, i) => (
                    <span key={`${copy}-${round}-${i}`} className={`${label} text-sm whitespace-nowrap flex items-center`}>
                      <span className="px-6">{item}</span>
                      <span aria-hidden="true">●</span>
                    </span>
                  )),
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Apertura: a tutta larghezza su fondo nero, testi e mostra partono dai bordi come nella hero delle mostre */}
        <section className="relative bg-[#121212] text-[#F2EEE8] overflow-hidden">
        <div className={`relative ${container} ${PAGE.SECTION_Y} grid gap-10 lg:gap-16 lg:grid-cols-2 items-center lg:items-stretch lg:min-h-[calc(100svh-75px-44px)]`}>
          <div className="flex flex-col justify-center gap-6 min-w-0">
            {/* Firma scritta a mano, uguale in tutte le lingue: "Tag Tales, every writer's story begins with a tag". */}
            {/* Accanto alla firma, uno spruzzo arancio: sta nella stessa riga, quindi non tocca mai il titolo sotto. */}
            <div className="flex items-center gap-4 md:gap-6 mb-3 md:mb-5">
              <img src="/TagTales-tagline-bianco-medium.png" alt={t("home2.taglineAlt")} width={1000} height={521} className="w-[220px] md:w-[340px] xl:w-[400px] h-auto shrink min-w-0" />
              <img src="/spruzzo-arancio.webp" alt="" aria-hidden="true" width={465} height={549} className="h-[120px] md:h-[180px] xl:h-[210px] w-auto shrink-0" />
            </div>
            {/* Il titolo riempie in larghezza la colonna su computer (metà dello spazio, compreso mezzo spazio tra le colonne), l'80% su tablet e tutta la larghezza su telefono. */}
            <div className="w-full md:w-[80%] lg:w-[calc(100%+2rem)]">
              <FitText as="h1" className={`${shamgod} text-[22vw] md:text-[17vw] lg:text-[11vw]`}>
                {String(t("home2.heroTitle"))}
              </FitText>
            </div>
            <p className="text-xl leading-relaxed">{t("home2.heroLead")}</p>
            <div className="flex flex-wrap items-center gap-6">
              <Link to={localizedPath(lang, "/exhibitions")} className={`${pill} bg-[#FF4F00] text-white hover:bg-[#F2EEE8] hover:text-[#121212]`}>
                {t("home2.ctaShows")}
              </Link>
              <Link to={apply} className="font-bold underline underline-offset-4 text-[#F2EEE8] hover:text-[#FF4F00]">
                {t("home2.ctaApplyLink")}
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/5] lg:aspect-auto lg:h-full lg:min-h-[560px] rounded-[28px] overflow-hidden bg-[#1F1F1F] flex items-end p-5 md:p-7">
            {featured?.image && (
              <div className="absolute inset-0">
                <LazyImage src={featured.image} alt={featured.title || ""} wrapperClassName="w-full h-full" className="w-full h-full object-cover" />
              </div>
            )}
            {featured && (
              <div className="relative bg-[#121212]/65 backdrop-blur-md text-white rounded-[20px] p-5 md:p-6 flex flex-col gap-2 w-fit max-w-full">
                <span className={`${label} text-xs text-white/70`}>{t("home2.nowShowing")}</span>
                <span className={`${label} text-sm text-[#FF4F00]`}>{getLocalizedField(featured, "preTitolo", lang) || featured.preTitolo || featured.owner}</span>
                <span className={`${shamgod} text-[40px] md:text-[52px] text-white`}>{getLocalizedField(featured, "titolo", lang) || featured.title}</span>
                <span className="text-[15px] text-white/90">{getLocalizedField(featured, "intro", lang) || featured.subtitle}</span>
                <Link to={featuredPath} className={`${label} text-sm text-white hover:text-[#FF4F00]`}>
                  {t("home2.visitShow")}
                </Link>
              </div>
            )}
          </div>
        </div>
        </section>


        {/* Cosa puoi portare a casa */}
        <section className="bg-white border-b border-[#EAE3D9]">
          <div className={`${container} ${PAGE.SECTION_Y} flex flex-col gap-9`}>
            <h2 className={`${shamgod} text-[48px] md:text-[72px] xl:text-[96px]`}>{t("home2.takeHomeTitle")}</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {([
                { key: "originals", img: showcase.originals },
                { key: "limited", img: showcase.limited },
                { key: "pod", img: showcase.apparel },
              ] as const).map(({ key, img }) => (
                <article key={key} className="border border-[#EAE3D9] rounded-3xl overflow-hidden flex flex-col">
                  {/* Immagini di proporzioni diverse, ritagliate al centro nello stesso riquadro. */}
                  {img && (
                    <div className="aspect-[4/3] overflow-hidden bg-[#EAE3D9]">
                      <LazyImage src={img} alt={t(`home2.take.${key}.title`)} wrapperClassName="w-full h-full" className="w-full h-full object-cover object-center" />
                    </div>
                  )}
                  <div className="p-6 flex flex-col gap-3">
                    <h3 className={`${shamgod} text-[44px] text-[#FF4F00]`}>{t(`home2.take.${key}.title`)}</h3>
                    <p className="text-[17px] leading-relaxed">{t(`home2.take.${key}.text`)}</p>
                  </div>
                </article>
              ))}
            </div>
            <a href={FOURTHWALL_STORE_ORIGIN} target="_blank" rel="noopener noreferrer" className={`${pill} self-start bg-[#121212] text-[#F2EEE8] hover:bg-[#FF4F00] hover:text-white`}>
              {t("home2.ctaStore")}
            </a>
          </div>
        </section>

        {/* Altre mostre: due riquadri affiancati */}
        {moreShows.length > 0 && (
          <section className={`${container} ${PAGE.SECTION_Y} flex flex-col gap-9`}>
            <div className="flex flex-wrap justify-between items-end gap-4">
              <h2 className={`${shamgod} text-[48px] md:text-[72px] xl:text-[96px]`}>{t("home2.moreShowsTitle")}</h2>
              <Link to={localizedPath(lang, "/exhibitions")} className={`${label} text-sm hover:text-[#FF4F00]`}>
                {t("home2.allShows")}
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {moreShows.map((show: any) => (
                <Link
                  key={show.id}
                  to={localizedDetailPath(lang, "/exhibitions", show.slug || show.id, show.slug_en)}
                  className="group relative aspect-[4/3] rounded-[28px] overflow-hidden bg-[#121212] flex items-end p-5 md:p-6"
                >
                  {show.image && (
                    <div className="absolute inset-0">
                      <LazyImage src={show.image} alt={show.title || ""} wrapperClassName="w-full h-full" className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  )}
                  <div className="relative bg-[#121212]/65 backdrop-blur-md text-white rounded-[20px] p-5 md:p-6 flex flex-col gap-2 w-fit max-w-full">
                    <span className={`${label} text-xs text-[#FF4F00]`}>{getLocalizedField(show, "preTitolo", lang) || show.preTitolo || show.owner}</span>
                    <span className={`${shamgod} text-[36px] md:text-[44px] text-white group-hover:text-[#FF4F00]`}>{getLocalizedField(show, "titolo", lang) || show.title}</span>
                    <span className="text-[15px] text-white/90">{getLocalizedField(show, "intro", lang) || show.subtitle}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Veri writer */}
        <section className={`${container} ${PAGE.SECTION_Y} flex flex-col gap-9`}>
          <h2 className={`${shamgod} text-[48px] md:text-[72px] xl:text-[96px]`}>{t("home2.realTitle")}</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="border-t-[3px] border-[#121212] pt-4 flex flex-col gap-2">
                <h3 className={`${label} text-lg`}>{t(`home2.real${n}.title`)}</h3>
                <p className="leading-relaxed">{t(`home2.real${n}.text`)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* I writer */}
        {writerList.length > 0 && (
          <section className={`${container} pb-16 md:pb-20 flex flex-col gap-7`}>
            <div className="flex flex-wrap justify-between items-end gap-4">
              <h2 className={`${shamgod} text-[48px] md:text-[72px] xl:text-[96px]`}>{t("home2.writersTitle")}</h2>
              <Link to={localizedPath(lang, "/writers")} className={`${label} text-sm hover:text-[#FF4F00]`}>
                {t("home2.allWriters")}
              </Link>
            </div>
            <div className="grid gap-5 grid-cols-2 lg:grid-cols-3">
              {writerList.map((w: any) => (
                <Link key={w.id} to={localizedDetailPath(lang, "/writers", w.slug || w.id, w.slug_en)} className="flex flex-col gap-2 group min-w-0">
                  <div className="aspect-square rounded-[20px] overflow-hidden bg-[#EAE3D9]">
                    {w.img && <LazyImage src={w.img} alt={w.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />}
                  </div>
                  <span className={`${shamgod} text-[32px] group-hover:text-[#FF4F00]`}>{w.name}</span>
                  <span className="text-sm text-[#59554E]">{[w.citta, w.nation].filter(Boolean).join(", ")}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Agenti */}
        {homeAgents.length > 0 && (
          <section className={`${container} pb-16 md:pb-20 flex flex-col gap-7`}>
            <div className="flex flex-wrap justify-between items-end gap-4">
              <h2 className={`${shamgod} text-[48px] md:text-[72px] xl:text-[96px]`}>{t("agentsPage.homeTitle")}</h2>
              <Link to={localizedPath(lang, "/agenti", "/agents")} className={`${label} text-sm hover:text-[#FF4F00]`}>
                {t("agentsPage.homeAll")}
              </Link>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {homeAgents.map((agent: any) => (
                <AgentCard key={agent.id} agent={agent} compact />
              ))}
            </div>
          </section>
        )}

        {/* Per writer e agenti */}
        <section className="bg-[#121212] text-[#F2EEE8]">
          <div className={`${container} ${PAGE.SECTION_Y} flex flex-col gap-14`}>
            <div className="grid gap-12 lg:grid-cols-2 items-end">
              <div className="flex flex-col gap-5">
                <p className={`${label} text-sm text-[#FF4F00]`}>{t("home2.proKicker")}</p>
                <h2 className={`${shamgod} text-[64px] md:text-[100px] xl:text-[128px]`}>{t("home2.proTitle")}</h2>
              </div>
              <p className="text-xl leading-relaxed">{t("home2.proText")}</p>
            </div>

            <div className="overflow-x-auto border border-[#3A3A3A] rounded-3xl">
              <table className="w-full min-w-[720px] border-collapse text-base leading-snug">
                <caption className="caption-bottom text-left px-5 py-3 text-[13px] text-[#B8B1A7]">{t("home2.table.note")}</caption>
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="p-5 border-b border-[#3A3A3A]"><span className="sr-only">{t("home2.table.feature")}</span></th>
                    <th scope="col" className={`${label} text-[13px] p-5 border-b border-[#3A3A3A] bg-[#FF4F00] text-white`}>Tag Tales</th>
                    <th scope="col" className={`${label} text-[13px] p-5 border-b border-[#3A3A3A] text-[#B8B1A7]`}>{t("home2.table.online")}</th>
                    <th scope="col" className={`${label} text-[13px] p-5 border-b border-[#3A3A3A] text-[#B8B1A7]`}>{t("home2.table.traditional")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={row} className={i < rows.length - 1 ? "border-b border-[#3A3A3A]" : ""}>
                      <th scope="row" className="text-left p-4 md:p-5 font-normal">{t(`home2.table.${row}.label`)}</th>
                      <td className={`p-4 md:p-5 font-bold text-[#FF4F00] ${row === "originals" ? "text-xl" : ""}`}>{t(`home2.table.${row}.us`)}</td>
                      <td className="p-4 md:p-5">{t(`home2.table.${row}.online`)}</td>
                      <td className="p-4 md:p-5">{t(`home2.table.${row}.traditional`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {([
                { key: "writer", to: apply, btn: "bg-[#FF4F00] text-white hover:bg-[#F2EEE8] hover:text-[#121212]" },
                { key: "agent", to: applyAgent, btn: "bg-[#F2EEE8] text-[#121212] hover:bg-[#FF4F00] hover:text-white" },
              ] as const).map((card) => (
                <div key={card.key} className="bg-[#1F1F1F] rounded-[28px] p-8 flex flex-col gap-4">
                  <p className={`${label} text-[13px] text-[#FF4F00]`}>{t(`home2.${card.key}Card.kicker`)}</p>
                  <h3 className={`${shamgod} text-[52px]`}>{t(`home2.${card.key}Card.title`)}</h3>
                  <p className="text-[17px] leading-relaxed text-[#D9D3CA]">{t(`home2.${card.key}Card.text`)}</p>
                  <Link to={card.to} className={`${pill} self-start ${card.btn}`}>
                    {t(`home2.${card.key}Card.cta`)}
                  </Link>
                </div>
              ))}
            </div>

            <div className="grid gap-10 lg:grid-cols-2">
              <div className="flex flex-col gap-4">
                <h3 className={`${label} text-lg`}>{t("home2.howTitle")}</h3>
                <ol className="flex flex-col gap-4 text-[17px] leading-snug">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <li key={n} className="flex gap-4">
                      <span className={`${shamgod} text-[34px] text-[#FF4F00]`}>{n}</span>
                      {t(`home2.how${n}`)}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex flex-col gap-5">
                <h3 className={`${label} text-lg`}>{t("home2.faqTitle")}</h3>
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="flex flex-col gap-1">
                    <p className="font-bold text-[17px]">{t(`home2.faq${n}.q`)}</p>
                    <p className="leading-relaxed text-[#D9D3CA]">{t(`home2.faq${n}.a`)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Dal magazine */}
        {articleList.length > 0 && (
          <section className="bg-white border-b border-[#EAE3D9]">
            <div className={`${container} ${PAGE.SECTION_Y} flex flex-col gap-7`}>
              <div className="flex flex-wrap justify-between items-end gap-4">
                <h2 className={`${shamgod} text-[48px] md:text-[72px] xl:text-[96px]`}>{t("home2.magazineTitle")}</h2>
                <Link to={localizedPath(lang, "/magazine")} className={`${label} text-sm hover:text-[#FF4F00]`}>
                  {t("home2.readMagazine")}
                </Link>
              </div>
              <div className="grid gap-6 md:grid-cols-3">
                {articleList.map((a: any) => (
                  <Link key={a.id} to={localizedDetailPath(lang, "/magazine", a.slug || a.id, a.slug_en)} className="flex flex-col gap-3 group min-w-0">
                    <div className="aspect-[16/10] rounded-[20px] overflow-hidden bg-[#EAE3D9]">
                      {a.img && <LazyImage src={a.img} alt={a.title || ""} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />}
                    </div>
                    <span className={`${label} text-xs text-[#B83800]`}>{getLocalizedField(a, "preTitolo", lang) || a.preTitolo || ""}</span>
                    <h3 className={`${shamgod} text-[34px] group-hover:text-[#FF4F00]`}>{getLocalizedField(a, "titolo", lang) || a.titolo}</h3>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Lista prioritaria */}
        <section className={`${container} ${PAGE.SECTION_Y} grid gap-8 lg:grid-cols-2 items-center`}>
          <div className="flex flex-col gap-3">
            <h2 className={`${shamgod} text-[44px] md:text-[64px] xl:text-[80px]`}>{t("home2.newsTitle")}</h2>
            <p className="text-lg leading-relaxed">{t("home2.newsText")}</p>
          </div>
          {status === "success" ? (
            <p className="text-lg font-bold">{t("newsletterSuccess")}</p>
          ) : (
            <form onSubmit={subscribe} className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-3">
                <label htmlFor="home-news-email" className="sr-only">{t("home2.newsEmail")}</label>
                <input
                  id="home-news-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("home2.newsEmail")}
                  className="flex-1 basis-64 min-h-14 rounded-full border border-[#BDB5A9] bg-white px-6 text-[17px]"
                />
                <button type="submit" disabled={status === "loading" || !consent} className={`${pill} bg-[#121212] text-[#F2EEE8] hover:bg-[#FF4F00] hover:text-white disabled:opacity-50`}>
                  {status === "loading" ? t("home.newsletterLoading") : t("home2.newsCta")}
                </button>
              </div>
              <label className="flex items-start gap-2 text-sm text-[#59554E]">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
                {t("home2.newsConsent")}
              </label>
              {status === "error" && <p className="text-sm text-red-700">{t("newsletterError")}</p>}
            </form>
          )}
        </section>

        {/* Chiusura per i tre pubblici */}
        <section className={`${container} pb-16 md:pb-20 grid gap-6 md:grid-cols-3`}>
          {([
            { key: "collect", to: localizedPath(lang, "/exhibitions"), box: "bg-white border border-[#EAE3D9]", btn: "bg-[#121212] text-[#F2EEE8]" },
            { key: "paint", to: apply, box: "bg-[#FF4F00] text-white", btn: "bg-[#121212] text-[#F2EEE8]" },
            { key: "represent", to: applyAgent, box: "bg-[#121212] text-[#F2EEE8]", btn: "bg-[#F2EEE8] text-[#121212]" },
          ] as const).map((box) => (
            <div key={box.key} className={`${box.box} rounded-[28px] p-8 flex flex-col gap-4`}>
              <h2 className={`${shamgod} text-[52px] xl:text-[60px]`}>{t(`home2.close.${box.key}.title`)}</h2>
              <p className="text-lg">{t(`home2.close.${box.key}.text`)}</p>
              <Link to={box.to} className={`${pill} self-start ${box.btn} hover:opacity-90`}>
                {t(`home2.close.${box.key}.cta`)}
              </Link>
            </div>
          ))}
        </section>
      </div>
    </PublicLayout>
  );
}
