import type { ExhibitionBlock } from "../components/AdminExhibitionBlocksEditor";

/**
 * Template "First Line": la mostra preparata da writer e agenti con la scheda viene impaginata
 * come la mostra di Shaone (testo su fondo nero, video, opere a coppie, abbigliamento a righe di quattro).
 */
export type MostraOpera = {
  titolo: string;
  anno?: string;
  tecnica?: string;
  categoria: string;
  immagine?: string;
  /** Foto a tutta pagina, come le foto analogiche di Shaone. I poster restano in coppia. */
  piena?: boolean;
  venduta?: boolean;
  /** Slug del prodotto sullo store. Acquista apre quel prodotto, non tutta la collezione. */
  prodottoStoreSlug?: string;
};

export type MostraScheda = {
  id?: string;
  testoIntroduttivo?: string;
  testoMostra?: string;
  videoUrl?: string;
  immagineGrande?: string;
  immagineCopertina?: string;
  titoloEdizioni?: string;
  testoStampe?: string;
  titoloAbbigliamento?: string;
  opereContratto?: MostraOpera[];
  edizioneLimitata?: { tipo?: string; tiratura?: number };
  [key: string]: unknown;
};

export type FirstLineSection = { key: "intro" | "originali" | "rest"; blocks: ExhibitionBlock[] };

/** Le mostre preparate con la scheda usano tutte questo modello; quelle impaginate a mano hanno i propri blocchi. */
export function usesFirstLine(show: Record<string, any>): boolean {
  return Boolean(show.template) || (!show.blocks?.length && Boolean(show.opereContratto?.length));
}

const LANGS = ["en", "fr", "de", "es"];

const escape = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string);
const hasRichHtml = (s: string) => /<(p|strong|em|b|i|br)\b/i.test(s);
const paragraphs = (s: string) =>
  hasRichHtml(s)
    ? s
    : s.split(/\n{2,}/).map((p) => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`).join("");

function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function sectionOf(title: string): "edizioni" | "stampe" | "abbigliamento" {
  const text = title.toLowerCase();
  if (/t-shirt|felp|abbigliament|hoodie|sweat/.test(text)) return "abbigliamento";
  if (/poster|print on demand|tele|foto|carta/.test(text)) return "stampe";
  return "edizioni";
}

/** Ricostruisce la scheda senza mescolare tele e abbigliamento, e senza i primi piani di dettaglio. */
export function blocksToFirstLineScheda(blocks: Array<Record<string, unknown>>, id?: string): MostraScheda {
  let section: "originali" | "edizioni" | "stampe" | "abbigliamento" = "originali";
  let testoIntroduttivo = "";
  let videoUrl = "";
  let immagineGrande = "";
  let titoloEdizioni = "";
  const testiStampe: string[] = [];
  let titoloAbbigliamento = "";
  let tiratura = 0;
  const opere: MostraOpera[] = [];

  for (const block of blocks || []) {
    if (block.hidden === true) continue;
    const type = String(block.type || "");
    if (type === "paragraph" && typeof block.text === "string") {
      const text = plainText(block.text);
      if (text) testoIntroduttivo = testoIntroduttivo ? `${testoIntroduttivo}\n\n${text}` : text;
      continue;
    }
    if (type === "video_embed" && typeof block.videoUrl === "string" && block.videoUrl.trim()) {
      videoUrl = videoUrl || block.videoUrl.trim();
      continue;
    }
    if (type === "text" && typeof block.text === "string") {
      const text = plainText(block.text);
      if (!text) continue;
      section = sectionOf(text);
      if (section === "edizioni" && !titoloEdizioni) titoloEdizioni = text;
      if (section === "stampe") testiStampe.push(text);
      if (section === "abbigliamento" && !titoloAbbigliamento) titoloAbbigliamento = text;
      continue;
    }

    const images = Array.isArray(block.images) ? block.images : [];
    const rows = images.flatMap((image) => {
      if (!image || typeof image !== "object") return [];
      const row = image as Record<string, unknown>;
      const url = typeof row.url === "string" ? row.url.trim() : "";
      if (!url) return [];
      return [{ row, url }];
    });
    if (section === "originali" && type === "image_fullscreen" && !immagineGrande && rows[0]) {
      immagineGrande = rows[0].url;
      continue;
    }
    if (type === "images_grid_4" && section !== "abbigliamento") continue;

    for (const { row, url } of rows) {
      const caption = typeof row.caption === "string" ? plainText(row.caption) : "";
      const limited = row.isLimitedEdition === true;
      if (section === "edizioni" && !limited && !caption) continue;
      const qty = Number(row.limitedEditionQuantity || 0);
      if (limited && qty > tiratura) tiratura = qty;
      const categoria = section === "originali"
        ? "originale"
        : section === "edizioni"
          ? "edizione_limitata"
          : section === "abbigliamento"
            ? "pod_abbigliamento"
            : "pod_grandi_formati";
      opere.push({
        titolo: caption,
        categoria,
        immagine: url,
        piena: type === "image_fullscreen",
        venduta: row.isSold === true,
      });
    }
  }

  return {
    id,
    testoIntroduttivo,
    videoUrl,
    immagineGrande,
    titoloEdizioni,
    testoStampe: testiStampe.join("\n\n"),
    titoloAbbigliamento,
    edizioneLimitata: tiratura ? { tiratura } : undefined,
    opereContratto: opere,
  };
}

type LaidImage = {
  url: string;
  caption?: string;
  captionColor?: "black" | "white";
  captionPosition?: "top-left";
  watermarkMode?: "both" | "text" | "logo";
  watermarkEnabled?: boolean;
  linkToWriterCollection?: boolean;
  isLimitedEdition?: boolean;
  limitedEditionQuantity?: number;
  isSold?: boolean;
};

export function mostraToFirstLineSections(
  mostra: MostraScheda,
  titles: { originali: string; edizioni: string; stampe: string; abbigliamento: string },
): FirstLineSection[] {
  const opere = (mostra.opereContratto || []).filter((o) => o.immagine);
  const by = (cat: string) => opere.filter((o) => o.categoria === cat);
  const id = mostra.id || "mostra";
  let n = 0;
  const next = (kind: string) => `${id}-${kind}-${n++}`;
  const caption = (o: MostraOpera) => [o.titolo, o.anno, o.tecnica].filter(Boolean).join(" · ");
  const field = (key: string) => {
    const value = mostra[key];
    return typeof value === "string" && value.trim() ? value.trim() : "";
  };

  const intro: ExhibitionBlock[] = [];
  const text = [mostra.testoIntroduttivo, mostra.testoMostra].filter((s) => typeof s === "string" && s.trim()).join("\n\n");
  if (text) {
    const tr: Record<string, string> = {};
    for (const l of LANGS) {
      const parts = [mostra[`testoIntroduttivo_${l}`], mostra[`testoMostra_${l}`]].filter((s) => typeof s === "string" && (s as string).trim());
      if (parts.length) tr[`text_${l}`] = paragraphs(parts.join("\n\n"));
    }
    intro.push({ id: next("testo"), type: "paragraph", backgroundColor: "black", alignment: "left", text: paragraphs(text), ...tr } as ExhibitionBlock);
  }
  if (typeof mostra.videoUrl === "string" && mostra.videoUrl.trim()) {
    intro.push({ id: next("video"), type: "video_embed", backgroundColor: "black", videoUrl: mostra.videoUrl.trim() });
  }
  const grande = field("immagineGrande");
  if (grande) {
    intro.push({ id: next("grande"), type: "image_fullscreen", images: [{ url: grande }] });
  }

  const art = (o: MostraOpera, bg: "black" | "light", extra: Record<string, unknown> = {}): LaidImage => ({
    url: o.immagine as string,
    caption: caption(o),
    captionColor: bg === "light" ? "black" : "white",
    captionPosition: "top-left",
    watermarkMode: "both",
    watermarkEnabled: true,
    isSold: o.venduta === true,
    ...(o.prodottoStoreSlug ? { productSlug: o.prodottoStoreSlug } : {}),
    ...extra,
  });
  const title = (label: string, bg: "black" | "light"): ExhibitionBlock => ({
    id: next("titolo"),
    type: "text",
    backgroundColor: bg,
    alignment: "center",
    text: `<p><strong>${escape(label)}</strong></p>`,
  });
  const pairs = (list: MostraOpera[], bg: "black" | "light", extra: (o: MostraOpera) => Record<string, unknown>): ExhibitionBlock[] => {
    const out: ExhibitionBlock[] = [];
    for (let i = 0; i < list.length; i += 2) {
      const chunk = list.slice(i, i + 2);
      const images = chunk.map((o) => art(o, bg, extra(o)));
      out.push(
        chunk.length === 2
          ? { id: next("coppia"), type: "images_side_by_side_aligned", backgroundColor: bg, images }
          : { id: next("singola"), type: "image_half_centered", backgroundColor: bg, images },
      );
    }
    return out;
  };

  const originali: ExhibitionBlock[] = pairs(by("originale"), "black", () => ({}));

  const rest: ExhibitionBlock[] = [];
  const edizioni = by("edizione_limitata");
  if (edizioni.length) {
    const tiratura = Number(mostra.edizioneLimitata?.tiratura || 0);
    rest.push(title(field("titoloEdizioni") || titles.edizioni, "black"));
    rest.push(...pairs(edizioni, "black", () => ({
      linkToWriterCollection: true,
      isLimitedEdition: true,
      ...(tiratura ? { limitedEditionQuantity: tiratura } : {}),
    })));
  }
  const stampe = by("pod_grandi_formati");
  if (stampe.length) {
    rest.push(title(field("testoStampe") || titles.stampe, "black"));
    for (const photo of stampe.filter((opera) => opera.piena)) {
      rest.push({ id: next("foto"), type: "image_fullscreen", images: [art(photo, "black", { linkToWriterCollection: true })] });
    }
    rest.push(...pairs(stampe.filter((opera) => !opera.piena), "light", () => ({ linkToWriterCollection: true })));
  }
  const apparel = by("pod_abbigliamento");
  if (apparel.length) {
    rest.push(title(field("titoloAbbigliamento") || titles.abbigliamento, "light"));
    for (let i = 0; i < apparel.length; i += 4) {
      rest.push({
        id: next("abbigliamento"),
        type: "images_grid_4",
        backgroundColor: "light",
        images: apparel.slice(i, i + 4).map((opera) => ({
          url: opera.immagine as string,
          caption: caption(opera),
          captionColor: "black" as const,
          captionPosition: "top-left" as const,
          watermarkMode: "text" as const,
          watermarkEnabled: true,
          linkToWriterCollection: true,
          ...(opera.prodottoStoreSlug ? { productSlug: opera.prodottoStoreSlug } : {}),
        })),
      });
    }
  }
  return [
    { key: "intro", blocks: intro },
    { key: "originali", blocks: originali },
    { key: "rest", blocks: rest },
  ];
}
