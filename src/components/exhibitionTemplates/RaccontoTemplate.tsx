import { ShopLink, EditionBookSeal, TemplateIntro, type TemplateMostra } from "./ExhibitionTemplateParts";
import { IMAGE_RADIUS } from "../../constants/theme";
import OriginalInquiry from "../OriginalInquiry";

export default function RaccontoTemplate({
  mostra,
  writerSlug,
  t,
}: {
  mostra: TemplateMostra;
  writerSlug?: string;
  t: (key: string, fallback?: string) => string;
}) {
  const opere = mostra.opereContratto || [];
  const chunks = (mostra.testoIntroduttivo || "").split(/\n\n+/).filter(Boolean);
  return (
    <article className="w-full min-w-0 px-[25px] md:px-[50px] py-10 max-w-4xl mx-auto space-y-16">
      <header>
        <h1 className="font-['Shamgod'] text-[60px] md:text-[120px] leading-[0.8] uppercase">{mostra.titolo}</h1>
        {mostra.sottotitolo && <p className="mt-4 font-['Karla'] text-xl">{mostra.sottotitolo}</p>}
      </header>
      {opere.map((opera, index) => (
        <section key={index} className="space-y-6 min-w-0">
          <TemplateIntro text={chunks[index] || (index === 0 ? mostra.testoIntroduttivo : opera.tecnica)} />
          {opera.immagine && (
            <img src={opera.immagine} alt={opera.titolo} className={`w-full max-h-[70vh] object-cover ${IMAGE_RADIUS.MD}`} />
          )}
          <div className="font-['Karla'] flex flex-wrap items-center gap-4">
            <p className="font-bold uppercase">{opera.titolo}</p>
            {opera.categoria === "originale" && mostra.id ? (
              <OriginalInquiry mostraId={mostra.id} />
            ) : (
              <ShopLink slug={writerSlug} label={t("templates.buy", "Acquista")} />
            )}
          </div>
        </section>
      ))}
      {chunks.length > opere.length && <TemplateIntro text={chunks.slice(opere.length).join("\n\n")} />}
      <EditionBookSeal mostra={mostra} t={t} />
    </article>
  );
}
