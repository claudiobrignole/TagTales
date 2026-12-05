/**
 * Immagini della sezione "Cosa puoi portare a casa", prese dall'ultima mostra.
 * Mostre nuove: dalle opere del contratto (categoria). Mostre composte a blocchi:
 * dai blocchi immagine, riconoscendo le sezioni dai titoli di testo e le edizioni limitate dal flag.
 */
export type Showcase = { originals?: string; limited?: string; apparel?: string };

const strip = (html: unknown) => String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").toLowerCase();

function sectionOf(text: string): keyof Showcase | null {
  if (/t-?shirt|felp|hoodie|abbigliament|apparel|clothing/.test(text)) return "apparel";
  if (/edizion[ei] limitat|limited/.test(text)) return "limited";
  if (/original/.test(text)) return "originals";
  if (/poster|print on demand|print-on-demand|stamp/.test(text)) return null;
  return undefined as any;
}

/** Le tre immagini scelte a mano dall'amministratore nella scheda della mostra. */
export type HomeImmagini = { originali?: string; edizioneLimitata?: string; abbigliamento?: string };

/** Tutte le immagini della mostra, senza doppioni né video: tra queste si scelgono quelle della home. */
export function collectExhibitionImages(mostra: any): string[] {
  const urls: string[] = [];
  const add = (u: unknown) => {
    const url = String(u || "").trim();
    if (url && !/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) && !urls.includes(url)) urls.push(url);
  };
  for (const o of Array.isArray(mostra?.opereContratto) ? mostra.opereContratto : []) add(o?.immagine);
  for (const block of Array.isArray(mostra?.blocks) ? mostra.blocks : []) {
    for (const image of Array.isArray(block?.images) ? block.images : []) add(image?.url);
  }
  add(mostra?.bannerHero);
  return urls;
}

export function pickShowcaseImages(mostra: any): Showcase {
  const out: Showcase = {};
  if (!mostra) return out;
  const opere: any[] = Array.isArray(mostra.opereContratto) ? mostra.opereContratto : [];
  const fromWorks = (categoria: string) => opere.find((o) => o?.categoria === categoria && o?.immagine)?.immagine;
  out.originals = fromWorks("originale");
  out.limited = fromWorks("edizione_limitata");
  out.apparel = fromWorks("pod_abbigliamento");

  let section: keyof Showcase | null = null;
  let firstContact: string | undefined;
  for (const block of Array.isArray(mostra.blocks) ? mostra.blocks : []) {
    if (!block) continue;
    if (!Array.isArray(block.images)) {
      const found = sectionOf(strip(block.text || block.title || block.titolo));
      if (found !== undefined) section = found;
      continue;
    }
    for (const image of block.images) {
      const url = image?.url;
      if (!url) continue;
      const limited = image.isLimitedEdition === true || Number(image.limitedEditionQuantity) > 0;
      if (limited) out.limited ||= url;
      else if (section === "originals") out.originals ||= url;
      if (section === "apparel") out.apparel ||= url;
      if (!limited && image.contactLink) firstContact ||= url;
    }
  }
  out.originals ||= firstContact;
  // La scelta a mano vince sempre su quella automatica.
  const manual: HomeImmagini = mostra.homeImmagini || {};
  if (manual.originali) out.originals = manual.originali;
  if (manual.edizioneLimitata) out.limited = manual.edizioneLimitata;
  if (manual.abbigliamento) out.apparel = manual.abbigliamento;
  return out;
}
