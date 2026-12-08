import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Mail } from "lucide-react";
import { getLocalizedField } from "../utils/localization";
import VideoEmbed from "../components/VideoEmbed";
import { cleanHtml } from "../utils/cleanHtml";
import { trackViewArtist } from "../utils/analytics";
import { fetchPreviewableContent } from "../utils/fetchPreviewableContent";
import { useIsAdmin } from "../hooks/useIsAdmin";
import {
  PREVIEW_QUERY_PARAM,
  appendPreviewToLink,
  getWriterExhibitionsPreviewApiPath,
  isExhibitionLinkedToWriter,
  isPublished,
} from "../utils/previewAccess";

import PublicLayout from "../components/PublicLayout";
import SEO, { CANONICAL_ORIGIN } from "../components/SEO";
import { personJsonLd, writerMeta } from "../utils/seoDocument";
import PreviewBanner from "../components/PreviewBanner";
import ModularExhibitionLayout from "../components/ModularExhibitionLayout";
import LazyImage from "../components/LazyImage";
import { IMAGE_RADIUS, PAGE } from "../constants/theme";
import { ShippingNote } from "../components/OriginalInquiry";
import { langPrefixFor, isItalian } from "../utils/lang";

export default function PublicWriterDetail() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const previewToken = searchParams.get(PREVIEW_QUERY_PARAM);
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const { t } = useTranslation();
  const { language: lang } = useI18n();
  const langPrefix = langPrefixFor(lang);
  const writersListPath = `${langPrefix}/writers`;

  const [rawWriterData, setRawWriterData] = useState<any>(null);
  const [exhibitions, setExhibitions] = useState<any[]>([]);
  const [storeProducts, setStoreProducts] = useState<{ id: string; name: string; image: string; price: string; url: string }[]>([]);
  const [storeCollectionUrl, setStoreCollectionUrl] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchWriterData = async () => {
      if (!slug) return;
      // Attendi adminLoading solo se c'è un previewToken o se serve verificare accesso bozza
      if (previewToken && adminLoading) return;
      setLoading(true);
      try {
        const result = await fetchPreviewableContent<any>("writer", slug, {
          previewToken,
          isAdmin: !adminLoading && isAdmin,
        });
        if (cancelled) return;

        if (result.accessDenied || !result.data) {
          if (adminLoading) return; // Ritenta quando auth ha finito di caricare (caso admin su bozza)
          setRawWriterData(null);
          setExhibitions([]);
          setStoreProducts([]);
          setStoreCollectionUrl(null);
          setLoading(false);
          return;
        }

        const data = result.data;
        setRawWriterData(data);
        setIsPreviewMode(result.isPreviewMode);
        // Mostra subito la scheda writer senza aspettare mostre e catalogo Fourthwall.
        setLoading(false);

        trackViewArtist(data.id);
        if (typeof (window as any).fbq === "function") {
          (window as any).fbq("track", "ViewContent", {
            content_type: "writer",
            content_ids: [data.id],
          });
        }

        const loadExhibitions = async () => {
          let exhibitionsData: any[] = [];
          if (previewToken) {
            try {
              const exRes = await fetch(
                getWriterExhibitionsPreviewApiPath(slug, previewToken),
              );
              if (exRes.ok) {
                const payload = await exRes.json();
                exhibitionsData = Array.isArray(payload.items) ? payload.items : [];
              }
            } catch (e) {
              console.warn("Preview exhibitions fetch failed", e);
            }
          }

          if (exhibitionsData.length === 0) {
            try {
              const exhibitionsSnap = await getDocs(query(collection(db, "mostre"), where("published", "==", true)));
              exhibitionsData = exhibitionsSnap.docs
                .filter((eDoc) => eDoc.data().eliminata !== true)
                .map((eDoc) => ({ id: eDoc.id, ...eDoc.data() }))
                .filter(
                  (ex: any) =>
                    (isExhibitionLinkedToWriter(ex, data.id) || ex.scrittoreId === data.id) &&
                    (isAdmin || isPublished(ex)),
                );
            } catch (e) {
              console.warn("Could not load related exhibitions", e);
            }
          }
          if (!cancelled) setExhibitions(exhibitionsData);
        };

        const loadStore = async () => {
          const collectionSlug = data.slug || slug;
          try {
            const storeRes = await fetch(`/api/fourthwall/collections/${encodeURIComponent(collectionSlug)}/products`);
            if (cancelled) return;
            if (storeRes.ok) {
              const storeData = await storeRes.json();
              setStoreProducts(Array.isArray(storeData.items) ? storeData.items : []);
              setStoreCollectionUrl(storeData.collectionUrl || null);
            } else {
              setStoreProducts([]);
              setStoreCollectionUrl(null);
            }
          } catch (e) {
            console.error("Failed to fetch writer collection", e);
            if (!cancelled) {
              setStoreProducts([]);
              setStoreCollectionUrl(null);
            }
          }
        };

        // Carica mostre e prodotti Fourthwall in parallelo, non in cascata.
        void Promise.all([loadExhibitions(), loadStore()]);
      } catch (error) {
        console.error("Error fetching writer details:", error);
        if (!cancelled) {
          setRawWriterData(null);
          setLoading(false);
        }
      }
    };
    fetchWriterData();
    return () => {
      cancelled = true;
    };
  }, [slug, previewToken, isAdmin, adminLoading]);

  const writer = rawWriterData ? {
    ...rawWriterData,
    nickname: getLocalizedField(rawWriterData, 'nickname', lang) || getLocalizedField(rawWriterData, 'artistName', lang) || "Writer",
    citta: getLocalizedField(rawWriterData, 'citta', lang) || getLocalizedField(rawWriterData, 'city', lang) || "",
    paese: getLocalizedField(rawWriterData, 'paese', lang) || getLocalizedField(rawWriterData, 'country', lang) || "",
    fotoProfilo: rawWriterData.fotoProfilo || rawWriterData.profileImageUrl,
    tagImage: rawWriterData.tagImage || "",
    bannerSocial: rawWriterData.bannerSocial || rawWriterData.coverImageUrl,
    bioBreve: getLocalizedField(rawWriterData, 'bioBreve', lang) || getLocalizedField(rawWriterData, 'bio', lang) || ""
  } : null;

  if (loading) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center py-32">
          Caricamento...
        </div>
      </PublicLayout>
    );
  }

  if (!writer) {
    return (
      <PublicLayout>
        <SEO title="404 - Not Found" noIndex />
        <div className="flex flex-col items-center justify-center px-4 py-32 text-center">
          <h1 className="text-4xl font-['Shamgod'] uppercase mb-4">
            Writer non trovato
          </h1>
          <Link
            to={writersListPath}
            className="text-[#FF4F00] font-bold uppercase tracking-widest hover:underline"
          >
            Torna ai Writers
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const writerSlug = !isItalian(lang)
    ? writer.slug_en || writer.slug || writer.id
    : writer.slug || writer.id;
  const writerCanonical = `${CANONICAL_ORIGIN}${langPrefix}/writers/${writerSlug}`;
  const writerSeo = writerMeta(!isItalian(lang) ? "en" : "it", {
    name: writer.nickname || getLocalizedField(writer, "nomeDarte", lang),
    city: writer.citta,
    country: writer.paese,
    bio: getLocalizedField(writer, "bioBreve", lang) || writer.bioBreve || writer.bioStrada,
  });
  const writerSameAs = [
    writer.linkInstagram,
    !isItalian(lang) ? writer.linkInstagram_en : undefined,
  ].filter((u): u is string => typeof u === "string" && u.trim().length > 0);

  return (
    <PublicLayout>
      {writer && (
        <SEO 
          title={writerSeo.title} 
          description={writerSeo.description} 
          image={writer.fotoProfilo || writer.fotoStrada}
          noIndex={isPreviewMode}
          alternateIt={`${CANONICAL_ORIGIN}/writers/${writer.slug || writer.id}`}
          alternateEn={`${CANONICAL_ORIGIN}/en/writers/${writer.slug_en || writer.slug || writer.id}`}
          keywords={t(
            "seo.writerKeywords",
            "writer graffiti, graffiti writing, tag tales writers",
          )}
          jsonLd={personJsonLd({
            name: writer.nickname || getLocalizedField(writer, "nomeDarte", lang),
            description: writerSeo.description,
            image: writer.fotoProfilo || writer.fotoStrada || undefined,
            url: writerCanonical,
            sameAs: writerSameAs,
          })}
        />
      )}
      {isPreviewMode && <PreviewBanner />}
      
      {/* Maximum Title Banner / Hero Section */}
      <div className="relative w-full h-[40vh] md:h-[50vh] min-h-[380px] flex flex-col items-center justify-center bg-[#121212] overflow-hidden -mt-[65px] lg:-mt-[75px] pt-[65px] lg:pt-[75px]">
        {writer.fotoProfilo && writer.fotoProfilo.trim() !== '' && (
          <div className="absolute inset-0 z-0">
            <LazyImage
              src={writer.fotoProfilo}
              alt={writer.nickname}
              className="opacity-40"
              loading="eager"
              width={1920}
              height={1080}
              style={{ objectFit: "cover" }}
            />
            <div className="absolute inset-0 bg-black/70"></div>
          </div>
        )}
        <div className={`relative z-10 w-full ${PAGE.GUTTER} flex flex-col items-center justify-center text-center mt-auto mb-auto`}>
          <h1 className="font-['Shamgod'] text-[80px] md:text-[150px] lg:text-[200px] leading-[0.8] tracking-tight text-white uppercase mb-4 px-4 w-full break-words">
            {writer.nickname}
          </h1>
          {exhibitions.some((item) => item.sigilloNumero) && (
            <p
              className="inline-flex border border-white text-white px-4 py-2 rounded-full text-xs font-['Karla'] font-bold uppercase tracking-wider"
              title={t("templates.sealHint", "Opere fatte a mano, senza intelligenza artificiale.")}
            >
              {t("templates.seal", "Fatto a mano")} · {exhibitions.find((item) => item.sigilloNumero)?.sigilloNumero}
            </p>
          )}
          {(writer.citta || writer.paese) && (
            <p className="text-xl md:text-3xl font-['Karla'] text-[#FF4F00] font-bold uppercase tracking-widest px-4 w-full break-words">
              {writer.citta} {writer.paese && `- ${writer.paese}`}
            </p>
          )}
          {writer.tagImage && writer.tagImage.trim() !== "" && (
            <div className="mt-6 h-[100px] w-[100px] shrink-0 overflow-hidden rounded-full border-4 border-white/90 bg-[#121212] shadow-lg">
              <LazyImage
                src={writer.tagImage}
                alt={writer.nickname}
                loading="eager"
                width={100}
                height={100}
                style={{ objectFit: "cover" }}
              />
            </div>
          )}
        </div>
        
        <div className="absolute bottom-6 left-0 w-full flex justify-center z-20">
          <Link
            to={writersListPath}
            className="text-[#FF4F00] font-bold uppercase tracking-widest text-xs md:text-sm inline-block border-b border-[#FF4F00] pb-1 hover:text-white hover:border-white transition-colors"
          >
            &larr; {t('writer.backToWriters', 'Tutti i Writers')}
          </Link>
        </div>
      </div>

      <div className={`${PAGE.GUTTER} pb-32 pt-16`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          <div className="flex flex-col gap-12 min-w-0">
            <div className="prose max-w-none w-full mx-auto break-words whitespace-pre-wrap prose-p:my-2 prose-p:leading-[1.4] prose-headings:my-4 prose-img:my-4 font-['Karla'] text-xl leading-relaxed text-inherit">
              {cleanHtml(writer.bioBreve) ? (
                <div dangerouslySetInnerHTML={{ __html: cleanHtml(writer.bioBreve) }} />
              ) : (
                <p>Nessuna biografia fornita.</p>
              )}
            </div>

            {(writer.videoEmbeds && writer.videoEmbeds.length > 0) && (
              <div className="space-y-8 w-full">
                {writer.videoEmbeds.map((url: string, index: number) => (
                  <VideoEmbed key={index} url={url} />
                ))}
              </div>
            )}
          </div>

          {(writer.blocks && writer.blocks.length > 0) && (
            <div className="mt-16">
              <ModularExhibitionLayout blocks={writer.blocks} />
            </div>
          )}

          <div className="mt-16 mb-16 flex flex-wrap gap-4">
            {writer.linkInstagram && (
              <a
                href={writer.linkInstagram}
                target="_blank"
                rel="noreferrer"
                className="inline-block bg-[#121212] text-white font-bold uppercase tracking-wider px-8 py-4 rounded-full hover:bg-[#FF4F00] transition-colors"
              >
                {t('writer.followInstagram', 'Segui su Instagram')}
              </a>
            )}
            {writer.emailContatto && (
              <a
                href={`mailto:${writer.emailContatto}`}
                className="inline-flex items-center gap-2 bg-[#F2EEE8] border border-[#121212] text-[#121212] font-bold uppercase tracking-wider px-8 py-4 rounded-full hover:bg-[#121212] hover:text-white transition-colors"
              >
                <Mail size={20} /> {t('writer.contactWriter', 'Contatta Writer')}
              </a>
            )}
          </div>

          {exhibitions.length > 0 && (
            <div className="mt-16 pt-16 border-t border-[#121212]/10">
              <h2 className="text-4xl md:text-5xl font-['Shamgod'] uppercase tracking-tight text-[#121212] mb-8 leading-[0.8]">
                {t('writer.participatingExhibitions', 'Mostre')}
              </h2>
              <div className="flex flex-col gap-8">
                {exhibitions.map((ex) => {
                  const exSlug = !isItalian(lang) ? ex.slug_en || ex.slug || ex.id : ex.slug || ex.id;
                  const exPreviewToken =
                    !isPublished(ex) && typeof ex.previewToken === "string"
                      ? ex.previewToken
                      : null;
                  return (
                  <Link
                    key={ex.id}
                    to={appendPreviewToLink(`${langPrefix}/exhibitions/${exSlug}`, exPreviewToken)}
                    className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#EAE3D9] group w-full"
                  >
                    <div className="aspect-video bg-[#F2EEE8] relative overflow-hidden">
                      {ex.bannerHero && ex.bannerHero.trim() !== '' ? (
                        ex.bannerHero.match(/\.(mp4|webm|mov|m4v)(\?.*)?$/i) ? (
                          <video
                            src={ex.bannerHero}
                            poster={ex.bannerHeroFallback}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <LazyImage 
                            src={ex.bannerHero} 
                            alt={ex.titolo} 
                            className="group-hover:scale-105 transition-transform duration-500" 
                            loading="lazy"
                            width={1200}
                            height={675}
                            style={{ objectFit: "cover" }}
                          />
                        )
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#59554E]">NO IMAGE</div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white font-bold uppercase tracking-widest border-2 border-white px-6 py-2 rounded-full">{t('writer.viewExhibition', 'Visualizza Mostra')}</span>
                      </div>
                    </div>
                    <div className="p-6">
                      <h3 className="text-4xl md:text-5xl font-['Shamgod'] uppercase tracking-tight text-[#121212] mb-2 leading-[0.8]">{getLocalizedField(ex, 'titolo', lang) || ex.titolo}</h3>
                      <p className="text-[#FF4F00] font-bold uppercase tracking-widest text-sm">{getLocalizedField(ex, 'intro', lang) || ex.intro}</p>
                    </div>
                  </Link>
                  );
                })}
              </div>
            </div>
          )}

          {storeProducts.length > 0 && (
             <div className="mt-16 pt-16 border-t border-[#121212]/10">
               <h2 className="text-4xl md:text-5xl font-['Shamgod'] uppercase tracking-tight text-[#121212] mb-8 leading-[0.8]">
                 {t('writer.products', 'Opere disponibili')}
               </h2>
               <ShippingNote />
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                 {storeProducts.map(product => (
                   <div
                     key={product.id}
                     className={`flex flex-col overflow-hidden border border-[#EAE3D9] bg-white hover:shadow-md transition-shadow ${IMAGE_RADIUS.MD}`}
                   >
                     <div className="aspect-square w-full overflow-hidden bg-[#F2EEE8]">
                       {product.image ? (
                         <img
                           src={product.image}
                           alt={product.name}
                           className="w-full h-full object-cover"
                           loading="lazy"
                         />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-[#59554E] text-xs font-bold uppercase tracking-widest">
                           No image
                         </div>
                       )}
                     </div>
                     <div className="flex flex-1 flex-col gap-3 p-4 min-w-0">
                       <p className="font-['Karla'] font-bold uppercase tracking-wider text-[#121212] text-sm leading-snug line-clamp-2">
                         {product.name}
                       </p>
                       {product.price && (
                         <p className="font-['Karla'] text-[#59554E] text-sm">
                           {product.price}
                         </p>
                       )}
                       <div className="mt-auto pt-1">
                         <a
                           href={storeCollectionUrl || product.url || "#"}
                           target="_blank"
                           rel="noreferrer"
                           className="inline-flex w-full items-center justify-center px-4 py-2.5 bg-[#121212] text-white text-xs font-['Karla'] font-bold uppercase tracking-wider rounded-full hover:bg-[#FF4F00] transition-colors"
                         >
                           {t('writer.goToStore', 'Vai allo store')}
                         </a>
                       </div>
                     </div>
                   </div>
                 ))}
               </div>
             </div>
          )}
        </motion.div>
      </div>
    </PublicLayout>
  );
}
