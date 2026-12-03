import { TemplateIntro, ShopLink, EditionBookSeal, coverClass, cardClass, type TemplateMostra } from "./ExhibitionTemplateParts";
import OriginalInquiry from "../OriginalInquiry";

export default function ClassicaTemplate({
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
    <article className="w-full min-w-0 pb-16">
      {mostra.immagineCopertina && (
        <img src={mostra.immagineCopertina} alt="" className={coverClass} />
      )}
      <div className="px-[25px] md:px-[50px] mt-10 space-y-8 max-w-6xl mx-auto min-w-0">
        <header>
          <h1 className="font-['Shamgod'] text-[60px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase">{mostra.titolo}</h1>
          {mostra.sottotitolo && <p className="mt-4 font-['Karla'] text-xl uppercase tracking-wider">{mostra.sottotitolo}</p>}
        </header>
        <TemplateIntro text={mostra.testoIntroduttivo} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {opere.map((opera, index) => (
            <figure key={index} className="min-w-0 space-y-3">
              {opera.immagine && <img src={opera.immagine} alt={opera.titolo} className={cardClass} />}
              <figcaption className="font-['Karla']">
                <p className="font-bold uppercase">{opera.titolo}</p>
                <p className="text-sm text-[#59554E]">{[opera.anno, opera.tecnica].filter(Boolean).join(" · ")}</p>
                <div className="mt-2 space-y-3">
                  {opera.categoria === "originale" && mostra.id ? (
                    <OriginalInquiry mostraId={mostra.id} />
                  ) : (
                    <ShopLink slug={writerSlug} label={t("templates.buy", "Acquista")} />
                  )}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
        <EditionBookSeal mostra={mostra} t={t} />
      </div>
    </article>
  );
}
