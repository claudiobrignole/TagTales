import { ShopLink, EditionBookSeal, type TemplateMostra } from "./ExhibitionTemplateParts";
import { IMAGE_RADIUS } from "../../constants/theme";
import OriginalInquiry from "../OriginalInquiry";

export default function GalleriaTemplate({
  mostra,
  writerSlug,
  t,
}: {
  mostra: TemplateMostra;
  writerSlug?: string;
  t: (key: string, fallback?: string) => string;
}) {
  const opere = mostra.opereContratto || [];
  return (
    <article className="w-full min-w-0">
      <header className="px-[25px] md:px-[50px] py-10">
        <h1 className="font-['Shamgod'] text-[60px] md:text-[120px] leading-[0.8] uppercase">{mostra.titolo}</h1>
        {mostra.sottotitolo && <p className="mt-4 font-['Karla'] text-xl">{mostra.sottotitolo}</p>}
      </header>
      {opere.map((opera, index) => (
        <section key={index} className="min-h-screen grid grid-cols-1 md:grid-cols-12 gap-6 items-center px-[25px] md:px-[50px] py-10">
          <div className="md:col-span-8 min-w-0">
            {opera.immagine && (
              <img src={opera.immagine} alt={opera.titolo} className={`w-full max-h-[85vh] object-contain ${IMAGE_RADIUS.LG}`} />
            )}
          </div>
          <div className="md:col-span-4 min-w-0 font-['Karla'] space-y-3">
            <h2 className="font-['Shamgod'] text-[30px] md:text-[40px] leading-none uppercase">{opera.titolo}</h2>
            <p className="text-[#59554E]">{[opera.anno, opera.tecnica].filter(Boolean).join(" · ")}</p>
            {opera.categoria === "originale" && mostra.id ? (
              <OriginalInquiry mostraId={mostra.id} />
            ) : (
              <ShopLink slug={writerSlug} label={t("templates.buy", "Acquista")} />
            )}
          </div>
        </section>
      ))}
      <div className="px-[25px] md:px-[50px] py-16 max-w-3xl">
        <EditionBookSeal mostra={mostra} t={t} />
      </div>
    </article>
  );
}
