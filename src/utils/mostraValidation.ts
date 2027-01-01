export const OPERA_CATEGORIE = [
  "originale",
  "edizione_limitata",
  "pod_grandi_formati",
  "pod_abbigliamento",
] as const;

export type OperaCategoria = (typeof OPERA_CATEGORIE)[number];

export const POD_SUPPORTI_STAMPA = ["poster", "tela_51x76", "tela_102x152"] as const;
export type PodSupportoStampa = (typeof POD_SUPPORTI_STAMPA)[number];

export const POD_SUPPORTI_ABBIGLIAMENTO = ["tshirt", "felpa"] as const;
export type PodSupportoAbbigliamento = (typeof POD_SUPPORTI_ABBIGLIAMENTO)[number];

export type PodSupporto = PodSupportoStampa | PodSupportoAbbigliamento;

export type ProdottoStoreRecord = {
  supporto: PodSupporto;
  id: string;
  slug: string;
  stato: "bozza" | "pubblicato";
  createdAt: string;
};

export function expectedPodSupports(opera: { categoria?: string; supportiStampa?: string[] }): PodSupporto[] {
  if (opera.categoria === "pod_abbigliamento") return [...POD_SUPPORTI_ABBIGLIAMENTO];
  if (opera.categoria === "pod_grandi_formati") {
    const valid = new Set<string>(POD_SUPPORTI_STAMPA);
    return (Array.isArray(opera.supportiStampa) ? opera.supportiStampa : []).filter((s): s is PodSupportoStampa =>
      valid.has(s),
    );
  }
  return [];
}

export type OperaDraft = {
  titolo: string;
  anno?: string;
  tecnica?: string;
  categoria: OperaCategoria;
  immagine?: string;
  /** Percorso privato del file di stampa; `immagine` è la copia leggera per il sito. */
  fileStampa?: string;
  prezzoNettoEur?: number | "";
  latoLungo?: number;
  png?: boolean;
  /** Foto a tutta pagina. Tele e poster restano in coppia. Vale solo per i grandi formati. */
  piena?: boolean;
  /** Dati prodotto per lo store Fourthwall (richiesti a writer/agente per opere vendibili). */
  titoloProdotto?: string;
  descrizioneProdotto?: string;
  titoloProdottoEn?: string;
  descrizioneProdottoEn?: string;
  supportiStampa?: PodSupportoStampa[];
  prodottoStoreId?: string;
  prodottoStoreSlug?: string;
  prodottiStore?: ProdottoStoreRecord[];
};

/** Lato lungo minimo dei file per tele e poster (6000×9000 px in proporzione 2:3). */
export const POD_LARGE_MIN_PX = 9000;

export const LIMITS: Record<OperaCategoria, { min: number; max: number }> = {
  originale: { min: 2, max: 10 },
  edizione_limitata: { min: 2, max: 10 },
  pod_grandi_formati: { min: 2, max: 10 },
  pod_abbigliamento: { min: 2, max: 10 },
};

export type MostraDraft = {
  titolo?: string;
  testoIntroduttivo?: string;
  scrittoreId?: string;
  template?: string;
  immagineCopertina?: string;
  pianoComunicazione?: string;
  spedisce?: string;
  dataPubblicazione?: string;
  libro?: { modalita?: string };
  edizioneLimitata?: { tipo?: string; tiratura?: number | ""; fineVendita?: string };
  opereContratto?: OperaDraft[];
};

/** Messaggi bloccanti prima dell'invio. Chiavi stabili, tradotte in interfaccia. */
export function validateMostraForSubmit(mostra: MostraDraft): string[] {
  const errors: string[] = [];
  const required: (keyof MostraDraft)[] = [
    "titolo",
    "testoIntroduttivo",
    "scrittoreId",
    "template",
    "immagineCopertina",
    "pianoComunicazione",
    "spedisce",
    "dataPubblicazione",
  ];
  for (const key of required) {
    const raw = String(mostra[key] || "");
    const plain = key === "testoIntroduttivo" ? raw.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").trim() : raw.trim();
    if (!plain) errors.push(`field:${key}`);
  }
  if (!mostra.libro?.modalita) errors.push("field:libro");
  const edition = mostra.edizioneLimitata;
  if (edition?.tipo !== "fissa" && edition?.tipo !== "a_tempo") {
    errors.push("field:edizione");
  } else if (edition.tipo === "fissa") {
    const n = Number(edition.tiratura);
    if (!Number.isInteger(n) || n < 20 || n > 100) errors.push("field:tiratura");
  } else if (!edition.fineVendita) {
    errors.push("field:fineVendita");
  }

  const opere = mostra.opereContratto || [];
  for (const categoria of OPERA_CATEGORIE) {
    const count = opere.filter((opera) => opera.categoria === categoria).length;
    const limit = LIMITS[categoria];
    if (count < limit.min || count > limit.max) errors.push(`count:${categoria}`);
  }

  opere.forEach((opera, index) => {
    if (!opera.titolo?.trim() || !opera.anno?.trim() || !opera.tecnica?.trim() || !opera.immagine) {
      errors.push(`opera:${index}`);
    }
    if (opera.categoria === "edizione_limitata" && !(Number(opera.prezzoNettoEur) > 0)) {
      errors.push(`price:${index}`);
    }
    const isSellable = opera.categoria !== "originale";
    if (isSellable && !opera.descrizioneProdotto?.trim()) {
      errors.push(`product-description:${index}`);
    }
    if (opera.categoria === "pod_grandi_formati" && expectedPodSupports(opera).length === 0) {
      errors.push(`print-support:${index}`);
    }
    const longSide = Number(opera.latoLungo || 0);
    // Tele e poster stampati dallo store: il formato più grande è la tela 102×152 cm (40×60"), a 150 DPI servono 9000 pixel sul lato lungo.
    if (opera.categoria === "pod_grandi_formati" && longSide < POD_LARGE_MIN_PX) errors.push(`print-large:${index}`);
    // Le edizioni limitate le stampa l'artista: qui serve solo un'immagine nitida per la mostra.
    if (opera.categoria === "edizione_limitata" && longSide < 3000) errors.push(`print:${index}`);
    if (opera.categoria === "pod_abbigliamento") {
      if (longSide < 3600) errors.push(`apparel-size:${index}`);
      if (!opera.png) errors.push(`apparel-png:${index}`);
    }
  });

  return errors;
}

/**
 * Misura un'immagine caricandola come <img>: funziona anche senza CORS sul bucket di Storage
 * (con fetch il browser blocca la lettura e ogni immagine risultava troppo piccola).
 */
export function inspectImageFile(url: string): Promise<{ latoLungo: number; png: boolean }> {
  const png = /\.png($|\?)/i.test(url) || /\.png$/i.test(decodeURIComponent(url.split("?")[0] || ""));
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve({ latoLungo: Math.max(img.naturalWidth, img.naturalHeight), png });
    img.onerror = () => resolve({ latoLungo: 0, png });
    img.src = url;
  });
}
