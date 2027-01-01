/**
 * Modello ad agenti (fase B2, dicembre 2026).
 * Tipi dei dati nuovi su Firestore. Le regole di accesso sono in firestore.rules,
 * la specifica completa in docs/plans/B2-ruoli-e-dati.md.
 */

/** Ruoli in users/{uid}.role. "artista" e "artist" restano come sinonimi storici di "writer". */
export type UserRole = "admin" | "writer" | "artista" | "artist" | "agente" | "user";

/** agenti/{uid}: scheda dell'agente, id del documento = uid Firebase dell'agente. */
export type Agente = {
  nome: string;
  /** Galleria, crew o collettivo. */
  nomeRealta?: string;
  paese?: string;
  citta?: string;
  email: string;
  telefono?: string;
  linkInstagram?: string;
  /** Dati per fatture e bonifici. */
  datiFiscali?: { codiceFiscaleOIva?: string; indirizzo?: string; iban?: string; intestatario?: string };
  /** Solo amministratore. */
  stato: "candidato" | "attivo" | "sospeso" | "cessato";
  /** Solo amministratore: approvazione rapida dopo tre mostre senza problemi. */
  fiducia: boolean;
  /** Solo amministratore: accordo quadro firmato. */
  accordoQuadroId?: string;
  accordoQuadroFirmatoAt?: string;
  /** Solo amministratore: mostre approvate nell'anno contrattuale in corso. */
  mostreAnno?: number;
  createdAt?: string;
  updatedAt?: string;
};

/**
 * Campi aggiunti a scrittori/{id}.
 * agenteId: uid dell'agente che rappresenta il writer; se presente, le quote vanno all'agente.
 * slugLocked: lo slug coincide con la collection Fourthwall e non cambia dopo la pubblicazione.
 */
export type WriterAgentFields = {
  agenteId?: string;
  slugLocked?: boolean;
};

export type FormulaMostra = "diretta" | "fai_da_te" | "agente";

export type StatoFlussoMostra = "bozza" | "inviata" | "approvata" | "pubblicata" | "archiviata";

/** Campi aggiunti a mostre/{id}. Le mostre esistenti senza questi campi restano "diretta". */
export type MostraAgentFields = {
  formula?: FormulaMostra;
  /** uid di chi ha creato la mostra (agente o writer). */
  creatoDa?: string;
  agenteId?: string;
  statoFlusso?: StatoFlussoMostra;
  inviataAt?: string;
  approvataAt?: string;
  approvataDa?: string;
  /** Numero del sigillo "Fatto a mano", assegnato all'approvazione. */
  sigilloNumero?: string;
  /** Id in contratti/ del contratto di mostra a tre firme. Lo imposta il server. */
  contrattoMostraId?: string;
  /** Writer della mostra (scrittori/{id}): nome ed email dell'artista nel contratto. */
  scrittoreId?: string;
  dataPubblicazione?: string;
  /** Promozione minima al lancio (contratto di mostra, articolo 8). */
  pianoComunicazione?: string;
  /** Chi spedisce stampe e libri spediti in proprio. */
  spedisce?: "agente" | "artista";
  /** Scelta dell'artista: la mostra resta come archivio dopo la fine del contratto (art. 9.3). */
  archivioDopoFine?: boolean;
  sottotitolo?: string;
  testoIntroduttivo?: string;
  template?: "first_line";
  immagineCopertina?: string;
  /** Allegato A del contratto di mostra. */
  opereContratto?: {
    titolo: string;
    anno?: string;
    tecnica?: string;
    categoria: "originale" | "edizione_limitata" | "pod_grandi_formati" | "pod_abbigliamento";
    immagine?: string;
    /** Percorso privato del file di stampa; `immagine` è la copia leggera per il sito. */
    fileStampa?: string;
    prezzoNettoEur?: number;
    /** Titolo e descrizione del prodotto sullo store Fourthwall (scritti da writer/agente). */
    titoloProdotto?: string;
    descrizioneProdotto?: string;
    /** Traduzione inglese generata con Gemini (modificabile dall'admin prima del caricamento). */
    titoloProdottoEn?: string;
    descrizioneProdottoEn?: string;
    /** Solo per pod_grandi_formati: supporti scelti (poster, tela 51x76, tela 102x152). */
    supportiStampa?: ("poster" | "tela_51x76" | "tela_102x152")[];
    /** Collegamento prodotto principale sullo store (retrocompatibile con edizioni limitate). */
    prodottoStoreId?: string;
    prodottoStoreSlug?: string;
    /** Prodotti POD creati sullo store (es. T-Shirt + Felpa, o Poster + Tela). */
    prodottiStore?: {
      supporto: "poster" | "tela_51x76" | "tela_102x152" | "tshirt" | "felpa";
      id: string;
      slug: string;
      stato: "bozza" | "pubblicato";
      createdAt: string;
    }[];
  }[];
  libro?: {
    modalita: "nessuno" | "spedito" | "stampa_su_richiesta";
    /** Quota Tag Tales per copia, fissata nel contratto di mostra. */
    quotaTagTalesEur?: number;
    /** Id prodotto Fourthwall: va copiato in fourthwall_product_config/{id}.bookPlatformFeeEur. */
    fourthwallProductId?: string;
  };
  edizioneLimitata?: {
    tipo: "fissa" | "a_tempo";
    /** Solo per tiratura fissa: da 20 a 100 copie. */
    tiratura?: number;
    /** Solo per edizione a tempo: fine della vendita, data ISO. */
    fineVendita?: string;
  };
};

/** Campi aggiunti a royalties/{id} dal connettore Fourthwall. */
export type RoyaltyAgentFields = {
  agentId: string | null;
  beneficiaryId: string;
  beneficiaryType: "artist" | "agent";
};
