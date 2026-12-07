import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useIsAdmin } from "../hooks/useIsAdmin";
import { usePublicData } from "../contexts/PublicDataContext";
import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";
import ModularExhibitionLayout from "../components/ModularExhibitionLayout";
import { blocksToFirstLineScheda, mostraToFirstLineSections, type MostraScheda } from "../utils/mostraToBlocks";
import { IMAGE_RADIUS, PAGE } from "../constants/theme";

function scoreShow(show: Record<string, unknown>): number {
  const slug = String(show.slug || "").toLowerCase();
  const title = String(show.titolo || show.title || "").toLowerCase();
  let score = 0;
  if (slug === "shaone-first-line") score += 10;
  if (slug.includes("shaone")) score += 4;
  if (title.includes("first line") || title.includes("prima linea")) score += 6;
  if (show.published === true) score += 1;
  return score;
}

export default function ShaoneTemplatePreview() {
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const { writers } = usePublicData();
  const [show, setShow] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (adminLoading || !isAdmin) return;
    let cancelled = false;
    getDocs(collection(db, "mostre"))
      .then((snap) => {
        if (cancelled) return;
        const best = snap.docs
          .map((item) => ({ id: item.id, ...item.data() }) as Record<string, unknown>)
          .map((item) => ({ item, score: scoreShow(item) }))
          .filter((entry) => entry.score >= 4)
          .sort((a, b) => b.score - a.score)[0];
        setShow(best?.item || null);
      })
      .catch(() => {
        if (!cancelled) setShow(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [adminLoading, isAdmin]);

  if (adminLoading || (isAdmin && loading)) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center py-32 font-['Karla']">Caricamento...</div>
      </PublicLayout>
    );
  }

  if (!isAdmin) return <Navigate to="/app" replace />;

  const blocks = Array.isArray(show?.blocks) ? (show.blocks as Array<Record<string, unknown>>) : [];
  const fromBlocks = blocks.length > 0;
  const scheda: MostraScheda = fromBlocks
    ? blocksToFirstLineScheda(blocks, String(show?.id || "shaone"))
    : {
        id: String(show?.id || "shaone"),
        testoIntroduttivo: typeof show?.testoIntroduttivo === "string" ? show.testoIntroduttivo : "",
        testoMostra: typeof show?.testoMostra === "string" ? show.testoMostra : "",
        videoUrl: typeof show?.videoUrl === "string" ? show.videoUrl : "",
        opereContratto: Array.isArray(show?.opereContratto) ? show.opereContratto : [],
        edizioneLimitata: show?.edizioneLimitata as MostraScheda["edizioneLimitata"],
      };
  if (!scheda.videoUrl && typeof show?.videoUrl === "string") scheda.videoUrl = show.videoUrl;

  const artistIds = [
    ...(Array.isArray(show?.artistaIds) ? show.artistaIds : []),
    ...(Array.isArray(show?.writerIds) ? show.writerIds : []),
    show?.artistaPrincipaleId,
    show?.scrittoreId,
  ].filter((id): id is string => typeof id === "string");
  const writerSlugList = writers
    .filter((writer) => artistIds.includes(writer.id))
    .map((writer) => (typeof writer.slug === "string" ? writer.slug : ""))
    .filter(Boolean);

  const sections = show
    ? mostraToFirstLineSections(scheda, {
        originali: "Opere originali",
        edizioni: "Stampe in edizione limitata",
        stampe: "Tele e poster",
        abbigliamento: "T-shirt e felpe",
      })
    : [];

  const title = String(show?.titolo || show?.title || "Mostra di Shaone");
  const banner = String(show?.bannerHero || show?.coverImageUrl || show?.immagineCopertina || "");

  return (
    <PublicLayout>
      <SEO title="Anteprima template | Tag Tales" description="Anteprima non pubblicata." noIndex />
      <div className="bg-[#FF4F00] text-white">
        <p className={`max-w-6xl mx-auto ${PAGE.GUTTER} py-4 font-['Karla'] font-bold uppercase tracking-wider text-sm`}>
          Anteprima del template automatico, con immagini, video e testi della mostra di Shaone. Non viene salvata e non viene pubblicata.
        </p>
      </div>
      {!show ? (
        <p className={`max-w-6xl mx-auto ${PAGE.GUTTER} py-16 font-['Karla'] text-lg`}>
          Non ho trovato la mostra di Shaone.
        </p>
      ) : (
        <>
          <header className={`max-w-6xl mx-auto ${PAGE.GUTTER} pt-10 pb-6`}>
            <h1 className="font-['Shamgod'] text-[60px] md:text-[100px] uppercase leading-[0.8] text-[#121212]">{title}</h1>
          </header>
          {banner && (
            <div className={`max-w-6xl mx-auto ${PAGE.GUTTER} pb-8`}>
              <img src={banner} alt="" className={`w-full max-h-[70vh] object-cover ${IMAGE_RADIUS.LG}`} />
            </div>
          )}
          {sections.map((section) =>
            section.blocks.length > 0 ? (
              <ModularExhibitionLayout key={section.key} blocks={section.blocks} writerSlugs={writerSlugList} />
            ) : null,
          )}
        </>
      )}
    </PublicLayout>
  );
}
