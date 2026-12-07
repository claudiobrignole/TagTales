import type { ExhibitionBlock } from "../components/AdminExhibitionBlocksEditor";

/**
 * Template "First Line": la mostra preparata da writer e agenti con la scheda viene impaginata
 * come la mostra di Shaone (testo su fondo nero, video, opere a coppie, abbigliamento a righe di quattro).
 */
export type MostraScheda = {
  id?: string;
  testoIntroduttivo?: string;
  testoMostra?: string;
  videoUrl?: string;
  opereContratto?: { titolo: string; anno?: string; tecnica?: string; categoria: string; immagine?: string }[];
  edizioneLimitata?: { tipo?: string; tiratura?: number };
  [key: string]: unknown;
};

export type FirstLineSection = { key: "intro" | "originali" | "rest"; blocks: ExhibitionBlock[] };

const LANGS = ["en", "fr", "de", "es"];

function localized(source: Record<string, unknown>, field: string, target: string) {
  const out: Record<string, string> = {};
  for (const l of LANGS) {
    const v = source[`${field}_${l}`];
    if (typeof v === "string" && v.trim()) out[`${target}_${l}`] = v;
  }
  return out;
}

const escape = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string);
const paragraphs = (s: string) => s.split(/\n{2,}/).map((p) => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`).join("");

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

/** Ricostruisce la scheda del template a partire dai blocchi di una mostra già composta, senza salvarla. */
export function blocksToFirstLineScheda(blocks: Array<Record<string, unknown>>, id?: string): MostraScheda {
  const texts: string[] = [];
  let videoUrl = "";
  let tiratura = 0;
  const opere: NonNullable<MostraScheda["opereContratto"]> = [];

  for (const block of blocks || []) {
    if (block.hidden === true) continue;
    const type = String(block.type || "");
    if (!videoUrl && type === "video_embed" && typeof block.videoUrl === "string" && block.videoUrl.trim()) {
      videoUrl = block.videoUrl.trim();
    }
    if ((type === "paragraph" || type === "text" || type === "text_with_image_half") && typeof block.text === "string") {
      const text = plainText(block.text);
      if (text && (type !== "text" || text.length >= 80)) texts.push(text);
    }
    const images = Array.isArray(block.images) ? block.images : [];
    for (const image of images) {
      if (!image || typeof image !== "object") continue;
      const row = image as Record<string, unknown>;
      const url = typeof row.url === "string" ? row.url.trim() : "";
      if (!url) continue;
      const limited = row.isLimitedEdition === true;
      const qty = Number(row.limitedEditionQuantity || 0);
      if (limited && qty > tiratura) tiratura = qty;
      const categoria = type === "images_grid_4"
        ? "pod_abbigliamento"
        : limited
          ? "edizione_limitata"
          : block.backgroundColor === "light"
            ? "pod_grandi_formati"
            : "originale";
      opere.push({
        titolo: typeof row.caption === "string" ? plainText(row.caption) : "",
        categoria,
        immagine: url,
      });
    }
  }

  return {
    id,
    testoIntroduttivo: texts.join("\n\n"),
    videoUrl,
    edizioneLimitata: tiratura ? { tiratura } : undefined,
    opereContratto: opere,
  };
}

export function mostraToFirstLineSections(
  mostra: MostraScheda,
  titles: { originali: string; edizioni: string; stampe: string; abbigliamento: string },
): FirstLineSection[] {
  const opere = (mostra.opereContratto || []).filter((o) => o.immagine);
  const by = (cat: string) => opere.filter((o) => o.categoria === cat);
  const id = mostra.id || "mostra";
  let n = 0;
  const next = (kind: string) => `${id}-${kind}-${n++}`;
  const caption = (o: { titolo: string; anno?: string; tecnica?: string }) => [o.titolo, o.anno, o.tecnica].filter(Boolean).join(" · ");

  const intro: ExhibitionBlock[] = [];
  const text = [mostra.testoIntroduttivo, mostra.testoMostra].filter((s) => typeof s === "string" && s.trim()).join("\n\n");
  if (text) {
    const tr: Record<string, string> = {};
    for (const l of LANGS) {
      const parts = [mostra[`testoIntroduttivo_${l}`], mostra[`testoMostra_${l}`]].filter((s) => typeof s === "string" && (s as string).trim());
      if (parts.length) tr[`text_${l}`] = paragraphs(parts.join("\n\n"));
    }
    intro.push({ id: next("testo"), type: "paragraph", backgroundColor: "black", text: paragraphs(text), ...tr } as ExhibitionBlock);
  }
  if (typeof mostra.videoUrl === "string" && mostra.videoUrl.trim()) {
    intro.push({ id: next("video"), type: "video_embed", backgroundColor: "black", videoUrl: mostra.videoUrl.trim() });
  }

  const title = (label: string, bg: "black" | "light"): ExhibitionBlock => ({ id: next("titolo"), type: "text", backgroundColor: bg, alignment: "center", text: `<p><strong>${escape(label)}</strong></p>` });
  const pairs = (list: typeof opere, bg: "black" | "light", extra: (o: (typeof opere)[number]) => Record<string, unknown>): ExhibitionBlock[] => {
    const out: ExhibitionBlock[] = [];
    for (let i = 0; i < list.length; i += 2) {
      const chunk = list.slice(i, i + 2);
      const images = chunk.map((o) => ({ url: o.immagine as string, caption: caption(o), captionColor: "black" as const, captionPosition: "top-left" as const, ...extra(o) }));
      out.push(
        chunk.length === 2
          ? { id: next("coppia"), type: "images_side_by_side_aligned", backgroundColor: bg, images }
          : { id: next("singola"), type: "image_half_centered", backgroundColor: bg, images },
      );
    }
    return out;
  };

  const originali: ExhibitionBlock[] = [];
  if (by("originale").length) {
    originali.push(title(titles.originali, "black"));
    originali.push(...pairs(by("originale"), "black", () => ({})));
  }

  const rest: ExhibitionBlock[] = [];
  if (by("edizione_limitata").length) {
    const tiratura = Number(mostra.edizioneLimitata?.tiratura || 0);
    rest.push(title(titles.edizioni, "black"));
    rest.push(...pairs(by("edizione_limitata"), "black", () => ({ linkToWriterCollection: true, isLimitedEdition: true, ...(tiratura ? { limitedEditionQuantity: tiratura } : {}) })));
  }
  if (by("pod_grandi_formati").length) {
    rest.push(title(titles.stampe, "light"));
    rest.push(...pairs(by("pod_grandi_formati"), "light", () => ({ linkToWriterCollection: true })));
  }
  const apparel = by("pod_abbigliamento");
  if (apparel.length) {
    rest.push(title(titles.abbigliamento, "light"));
    for (let i = 0; i < apparel.length; i += 4) {
      rest.push({
        id: next("abbigliamento"),
        type: "images_grid_4",
        backgroundColor: "light",
        images: apparel.slice(i, i + 4).map((o) => ({ url: o.immagine as string, caption: o.titolo, captionColor: "black" as const, linkToWriterCollection: true })),
      });
    }
  }
  return [
    { key: "intro", blocks: intro },
    { key: "originali", blocks: originali },
    { key: "rest", blocks: rest },
  ];
}
