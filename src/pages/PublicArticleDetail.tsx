import React, { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";
import VideoEmbed from "../components/VideoEmbed";
import DOMPurify from "dompurify";
import { getLocalizedField } from "../utils/localization";
import { cleanHtml } from "../utils/cleanHtml";
import { trackViewArtwork } from "../utils/analytics";
import { fetchPreviewableContent } from "../utils/fetchPreviewableContent";
import { useIsAdmin } from "../hooks/useIsAdmin";
import { PREVIEW_QUERY_PARAM } from "../utils/previewAccess";

import clsx from "clsx";
import PublicLayout from "../components/PublicLayout";
import SEO, { CANONICAL_ORIGIN } from "../components/SEO";
import { articleMeta } from "../utils/seoDocument";
import PreviewBanner from "../components/PreviewBanner";
import { IMAGE_RADIUS, PAGE } from "../constants/theme";
import LazyImage from "../components/LazyImage";
import FullPageHero from "../components/FullPageHero";
import ImageSlideshow from "../components/ImageSlideshow";
import { langPrefixFor } from "../utils/lang";
import { isItalian } from "../utils/lang";

export default function PublicArticleDetail() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const previewToken = searchParams.get(PREVIEW_QUERY_PARAM);
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const { t } = useTranslation();
  const { language: lang } = useI18n();
  const langPrefix = langPrefixFor(lang);
  const magazineListPath = `${langPrefix}/magazine`;

  const [rawData, setRawData] = useState<any>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const [relatedArticles, setRelatedArticles] = useState<any[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  useEffect(() => {
    let cancelled = false;
    const fetchArticle = async () => {
      if (!slug) return;
      if (previewToken && adminLoading) return;
      setLoading(true);
      try {
        const result = await fetchPreviewableContent<any>("article", slug, {
          previewToken,
          isAdmin: !adminLoading && isAdmin,
        });
        if (cancelled) return;

        if (result.accessDenied || !result.data) {
          if (adminLoading) return;
          setRawData(null);
          setRelatedArticles([]);
          setLoading(false);
          return;
        }

        const data = result.data;
        setRawData(data);
        setIsPreviewMode(result.isPreviewMode);
        // Mostra subito l'articolo senza aspettare gli articoli correlati.
        setLoading(false);

        trackViewArtwork(data.id);
        if (typeof (window as any).fbq === "function") {
          (window as any).fbq("track", "ViewContent", {
            content_type: "article",
            content_ids: [data.id],
          });
        }

        void (async () => {
          try {
            const snapshotArticles = await getDocs(collection(db, "articoli"));
            if (cancelled) return;
            let articlesData = snapshotArticles.docs
              .map((docSnap) => {
                const docData = docSnap.data();
                return {
                  id: docSnap.id,
                  ...docData,
                  img: docData.immagineCopertina || docData.coverImageUrl,
                  title: docData.titolo || docData.title,
                  tag: docData.tag?.[0] || docData.tags?.[0] || "ARTICOLO",
                };
              })
              .filter((a: any) => a.published !== false && a.isPublished !== false)
              .filter((a) => a.id !== data.id) as any[];

            articlesData = articlesData.sort(() => 0.5 - Math.random());
            setRelatedArticles(articlesData.slice(0, 2));
          } catch (relErr) {
            console.warn("Could not load related articles:", relErr);
          }
        })();
      } catch (error) {
        console.error("Error fetching article:", error);
        if (!cancelled) {
          setRawData(null);
          setLoading(false);
        }
      }
    };
    fetchArticle();
    return () => {
      cancelled = true;
    };
  }, [slug, previewToken, isAdmin, adminLoading]);

  const article = rawData ? {
    ...rawData,
    preTitolo: getLocalizedField(rawData, 'preTitolo', lang) || rawData.preTitolo,
    titolo: getLocalizedField(rawData, 'titolo', lang) || rawData.titolo,
    sottotitolo: getLocalizedField(rawData, 'sottotitolo', lang) || rawData.sottotitolo,
    contenuto: getLocalizedField(rawData, 'contenuto', lang) || rawData.contenuto
  } : null;

  const coverImage = article ? (article.immagineCopertina || article.coverImageUrl) : null;
  const galleryImages: string[] = article
    ? (article.galleria || []).filter((url: string) => typeof url === "string" && url.trim() !== "")
    : [];

  if (loading) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center py-32">
          Caricamento...
        </div>
      </PublicLayout>
    );
  }

  if (!article) {
    return (
      <PublicLayout>
        <SEO title="Pagina non trovata | Tag Tales" noIndex />
        <div className="flex flex-col items-center justify-center px-4 py-32 text-center">
          <h1 className="text-4xl font-['Shamgod'] uppercase mb-4">
            Articolo non trovato
          </h1>
          <Link
            to={magazineListPath}
            className="text-[#FF4F00] font-bold uppercase tracking-widest hover:underline"
          >
            Torna al Magazine
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const articleSeo = articleMeta(!isItalian(lang) ? "en" : "it", {
    title: getLocalizedField(article, "titolo", lang) || article.titolo,
    author: article.autore,
    excerpt:
      getLocalizedField(article, "sottotitolo", lang) ||
      article.sottotitolo ||
      getLocalizedField(article, "estratto", lang) ||
      article.estratto,
  });
  const italianSlug = article.slug || article.id;
  const englishSlug = article.slug_en || article.slug || article.id;

  return (
    <PublicLayout>
      {article && (
        <SEO 
          title={articleSeo.title} 
          description={articleSeo.description} 
          image={coverImage}
          article={true}
          noIndex={isPreviewMode}
          alternateIt={`${CANONICAL_ORIGIN}/magazine/${italianSlug}`}
          alternateEn={`${CANONICAL_ORIGIN}/en/magazine/${englishSlug}`}
          keywords={(article.tag || []).join(", ")}
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: getLocalizedField(article, "titolo", lang) || article.titolo,
            description:
              getLocalizedField(article, "sottotitolo", lang) ||
              article.sottotitolo ||
              undefined,
            image: coverImage || undefined,
            author: article.autore
              ? { "@type": "Person", name: article.autore }
              : undefined,
            datePublished: article.dataPubblicazione || article.publishedAt || undefined,
          }}
        />
      )}
      {isPreviewMode && <PreviewBanner />}
      <div className="pb-32">
        <FullPageHero
          src={coverImage ?? undefined}
          alt={article.titolo}
          backLink={{ to: magazineListPath, label: t("nav.allArticles", "TUTTI GLI ARTICOLI") }}
        >
          {article.tag && article.tag.length > 0 && (
            <motion.div
              initial={{ y: 12 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.25 }}
              className="mb-4 flex flex-wrap gap-2"
            >
              {article.tag.map((tag: string) => (
                <span
                  key={tag}
                  className="rounded-full border border-[#FF4F00] px-3 py-1.5 font-['Karla'] text-xs font-bold uppercase tracking-widest text-[#FF4F00]"
                >
                  {tag}
                </span>
              ))}
            </motion.div>
          )}
          {article.preTitolo && (
            <motion.p
              initial={{ y: 12 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.28 }}
              className="hero-pretitle mb-2 text-white/80"
            >
              {article.preTitolo}
            </motion.p>
          )}
          <motion.h1
            initial={{ y: 12 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.3 }}
            className="heading-hero mb-2 break-normal whitespace-normal text-white md:mb-4"
          >
            {article.titolo}
          </motion.h1>
          {article.sottotitolo && (
            <motion.p
              initial={{ y: 12 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.35 }}
              className="hero-subtitle mb-4 md:mb-6"
            >
              {article.sottotitolo}
            </motion.p>
          )}
          <motion.div
            initial={{ y: 12 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-wrap items-center gap-2 border-l-4 border-[#FF4F00] pl-4 text-white/90 md:gap-4"
          >
            <span className="text-sm font-bold uppercase tracking-widest md:text-base">
              {article.autore ? `${t("article.by", "A cura di")} ${article.autore}` : t("article.editorial", "Redazione")}
            </span>
          </motion.div>
        </FullPageHero>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`max-w-[950px] mx-auto ${PAGE.GUTTER} mt-16 md:mt-24 w-full flex flex-col min-w-0`}
        >
          <div
            className={clsx(
              "w-full bg-[#F8F6F3] p-[20px] md:p-[25px] rounded-[24px] md:rounded-[32px] border border-[#EAE3D9] shadow-sm mb-12 block min-w-0 overflow-x-hidden",
            )}
          >
            {article.videoEmbeds && article.videoEmbeds.length > 0 && (
              <div className="space-y-8 w-full">
                {article.videoEmbeds.map((url: string, index: number) => (
                  <VideoEmbed key={index} url={url} />
                ))}
              </div>
            )}
            
            <div
              className="prose max-w-none w-full mx-auto break-words whitespace-pre-wrap prose-p:my-2 prose-p:leading-[1.4] prose-headings:my-4 prose-img:my-4 font-['Karla'] text-xl leading-[1.4] text-[#121212]"
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(
                  cleanHtml((getLocalizedField(article, 'contenuto', lang) || article.contenuto || "").replace(/<p>\s*<\/p>/gi, "<p><br></p>")),
                  {
                    ADD_TAGS: ["iframe"],
                    ADD_ATTR: [
                      "allow",
                      "allowfullscreen",
                      "frameborder",
                      "scrolling",
                      "target"
                    ],
                  },
                ),
              }}
            />
          </div>

          {galleryImages.length > 0 && (
            <div className="mt-12 mb-16">
              <h2 className="text-2xl font-['Shamgod'] uppercase tracking-widest mb-8 text-[#121212]">
                Galleria
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {galleryImages.map((url: string, index: number) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setLightboxIndex(index)}
                      aria-label={`Apri immagine ${index + 1} di ${galleryImages.length}`}
                      className="block w-full cursor-zoom-in overflow-hidden rounded-3xl border border-[#EAE3D9] bg-transparent p-0 text-left shadow-md aspect-square md:aspect-video"
                    >
                      <LazyImage
                        src={url}
                        alt={`${article.titolo} - ${index + 1}`}
                        loading="lazy"
                        width={800}
                        height={450}
                        style={{ objectFit: "cover" }}
                      />
                    </button>
                  ))}
              </div>
            </div>
          )}
          <ImageSlideshow
            images={galleryImages}
            index={lightboxIndex}
            onClose={closeLightbox}
            onChange={setLightboxIndex}
            altPrefix={article.titolo || "Immagine"}
          />

          {relatedArticles.length > 0 && (
            <div className="mt-12 md:mt-16">
              <h2 className="font-['Shamgod'] text-[50px] md:text-[75px] leading-[0.9] uppercase mb-8 md:mb-10 text-[#121212]">
                {t('publicExtra.alsoRead')}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[15px] md:gap-[25px]">
                {relatedArticles.map((relArticle: any, i) => (
                  <Link
                    key={i}
                    to={`${langPrefix}/magazine/${relArticle.slug || relArticle.id}`}
                    className="group cursor-pointer flex flex-col gap-4"
                  >
                    <div
                      className={clsx(
                        "aspect-[4/3] bg-[#2A2A2A] overflow-hidden",
                        IMAGE_RADIUS.MD,
                      )}
                    >
                      {relArticle.img && (
                        <LazyImage
                          src={relArticle.img}
                          alt={relArticle.title}
                          className="group-hover:scale-105 transition-transform duration-700"
                          loading="lazy"
                          width={800}
                          height={600}
                          style={{ objectFit: "cover" }}
                        />
                      )}
                    </div>
                    <div className="flex flex-col flex-1 px-2 md:px-0">
                      {(getLocalizedField(relArticle, "preTitolo", lang) ||
                        relArticle.preTitolo) && (
                        <p className="font-['Karla'] font-bold text-[12px] md:text-[14px] uppercase tracking-widest text-[#FF4F00] mb-2 leading-none">
                          {getLocalizedField(relArticle, "preTitolo", lang) ||
                            relArticle.preTitolo}
                        </p>
                      )}
                      <h3 className="font-['Shamgod'] uppercase text-[#121212] group-hover:text-[#FF4F00] transition-colors leading-[0.9] text-[30px] md:text-[40px] mb-2 md:mb-4">
                        {getLocalizedField(relArticle, "titolo", lang) ||
                          getLocalizedField(relArticle, "title", lang) ||
                          relArticle.title}
                      </h3>
                      {(getLocalizedField(relArticle, "sottotitolo", lang) ||
                        relArticle.sottotitolo ||
                        relArticle.sommario) && (
                        <p className="font-['Karla'] text-[#121212] opacity-80 leading-[1.35] text-base md:text-lg line-clamp-3">
                          {getLocalizedField(relArticle, "sottotitolo", lang) ||
                            relArticle.sottotitolo ||
                            relArticle.sommario}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </PublicLayout>
  );
}
