import { cleanHtml } from "../../utils/cleanHtml";
import { writerCollectionUrl } from "../../utils/fourthwallStore";
import { IMAGE_RADIUS } from "../../constants/theme";
import type { OperaCategoria } from "../../utils/mostraValidation";
import OriginalInquiry, { ShippingNote } from "../OriginalInquiry";

export type TemplateMostra = {
  id?: string;
  titolo?: string;
  sottotitolo?: string;
  testoIntroduttivo?: string;
  immagineCopertina?: string;
  opereContratto?: {
    titolo: string;
    anno?: string;
    tecnica?: string;
    categoria: OperaCategoria;
    immagine?: string;
    prezzoNettoEur?: number;
  }[];
  edizioneLimitata?: { tipo?: string; tiratura?: number; fineVendita?: string };
  libro?: { modalita?: string; quotaTagTalesEur?: number };
  agentePubblico?: { nome?: string; realta?: string };
  sigilloNumero?: string;
  spedisce?: string;
};

const prose =
  "prose max-w-none w-full mx-auto break-words whitespace-pre-wrap prose-p:my-2 prose-p:leading-[1.4] prose-headings:my-4 prose-img:my-4 font-['Karla']";

export function TemplateIntro({ text }: { text?: string }) {
  if (!text) return null;
  if (text.includes("<")) {
    return <div className={prose} dangerouslySetInnerHTML={{ __html: cleanHtml(text) }} />;
  }
  return <p className="font-['Karla'] text-lg md:text-xl leading-relaxed">{text}</p>;
}

export function ShopLink({ slug, label }: { slug?: string; label: string }) {
  const href = writerCollectionUrl(slug);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex font-['Karla'] font-bold uppercase tracking-wider text-xs bg-[#121212] text-white px-4 py-2 rounded-full"
    >
      {label}
    </a>
  );
}

export function EditionBookSeal({
  mostra,
  t,
}: {
  mostra: TemplateMostra;
  t: (key: string, fallback?: string) => string;
}) {
  const edition = mostra.edizioneLimitata;
  const book = mostra.libro?.modalita && mostra.libro.modalita !== "nessuno" ? mostra.libro.modalita : "";
  return (
    <section className="space-y-6 font-['Karla']">
      {edition?.tipo && (
        <div>
          <h2 className="font-['Shamgod'] text-[30px] md:text-[40px] leading-none uppercase">{t("templates.edition", "Edizione limitata")}</h2>
          <p className="mt-3 text-lg">
            {edition.tipo === "fissa"
              ? t("templates.copies", "Copie disponibili") + `: ${edition.tiratura ?? "—"}`
              : t("templates.ends", "Fine vendita") + `: ${edition.fineVendita || "—"}`}
          </p>
        </div>
      )}
      {book && (
        <div>
          <h2 className="font-['Shamgod'] text-[30px] md:text-[40px] leading-none uppercase">{t("templates.book", "Libro")}</h2>
          <p className="mt-3 text-lg">{t(`templates.bookMode.${book}`, book)}</p>
        </div>
      )}
      {mostra.agentePubblico?.nome && (
        <p className="text-lg">
          {t("templates.curated", "A cura di")} {mostra.agentePubblico.nome}
          {mostra.agentePubblico.realta ? ` · ${mostra.agentePubblico.realta}` : ""}
        </p>
      )}
      <ShippingNote />
      {mostra.sigilloNumero && (
        <p className="inline-flex border border-[#121212] px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider" title={t("templates.sealHint", "Opere fatte a mano, senza intelligenza artificiale.")}>
          {t("templates.seal", "Fatto a mano")} · {mostra.sigilloNumero}
        </p>
      )}
    </section>
  );
}

export const coverClass = `w-full max-h-[80vh] object-cover ${IMAGE_RADIUS.LG}`;
// h-auto, non h-full: con h-full nella griglia l'immagine prendeva l'altezza della cella
// intera e la didascalia finiva sopra le opere della riga dopo.
export const cardClass = `block w-full h-auto object-cover ${IMAGE_RADIUS.MD}`;
