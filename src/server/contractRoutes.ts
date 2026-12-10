/**
 * Indirizzi del server per la firma dei contratti (fase B3).
 *
 *   POST /api/contracts/mostra/:mostraId     crea il contratto di mostra (agente della mostra o admin)
 *   GET  /api/contracts/token/:token         legge il contratto dal link ricevuto via email (artista)
 *   POST /api/contracts/token/:token/sign    firma dal link
 *   GET  /api/contracts/:id                  legge il contratto (firmatari registrati o admin)
 *   POST /api/contracts/:id/sign             firma da utente registrato (agente) o admin (Tag Tales)
 *   GET  /api/contracts/:id/pdf              PDF con testo e registro firme
 *   GET  /api/contracts/token/:token/pdf     PDF dal link
 */
import type { Express, Request, Response } from "express";
import type { Firestore } from "firebase-admin/firestore";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { agentLinkEmail, candidateEmail } from "./emailTexts.ts";
import { FieldValue } from "firebase-admin/firestore";
import { withMeasuredSizes } from "./imageMeasure.ts";
import { validateMostraForSubmit } from "../utils/mostraValidation.ts";
import {
  addSignature,
  newSigningToken,
  partyForToken,
  renderTemplate,
  renderTranslations,
  sha256,
  signatureLog,
  SigningError,
  type ContractParty,
  type ContractRole,
  type SignableContract,
} from "../utils/contractSigning.ts";
import { requireSignedIn, rateLimit, type AuthDeps, type RequestUser } from "../utils/apiAuthServer.ts";
import { NAITO, SUPER_ADMIN_EMAIL } from "../constants/admin.ts";
import { notifyQuadroStatus } from "./onboardingRoutes.ts";

export type ContractRouteDeps = AuthDeps & {
  sendEmail: (to: string, subject: string, html: string) => Promise<unknown>;
  /** Public site origin for signing links, e.g. https://tagtalesgallery.com */
  siteOrigin: () => string;
};

type StoredContract = SignableContract & {
  titolo: string;
  testo: string;
  /** Traduzioni di cortesia (non vincolanti; fa fede linguaLegale). */
  traduzioni?: Record<string, string>;
  linguaLegale?: string;
  testoVersioneId: string;
  testoVersione: string;
  testoHash: string;
  mostraId?: string;
  agenteId?: string;
  artistaId?: string | null;
  artistaEmail?: string;
  createdAt: string;
  createdBy: string;
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function clientIp(req: Request): string | null {
  const forwarded = String(req.header("x-forwarded-for") || "").split(",")[0].trim();
  return forwarded || req.ip || null;
}

/** Contract data without secrets (token hashes stay on the server). */
function publicView(id: string, c: StoredContract) {
  return {
    id,
    titolo: c.titolo,
    tipo: c.tipo,
    stato: c.stato,
    testo: c.testo,
    traduzioni: c.traduzioni || {},
    linguaLegale: c.linguaLegale || "it",
    testoVersione: c.testoVersione,
    documentoHash: c.documentoHash,
    mostraId: c.mostraId ?? null,
    firmatari: c.firmatari.map((p) => ({ ruolo: p.ruolo, nome: p.nome, email: p.email })),
    firme: Object.fromEntries(
      Object.entries(c.firme).map(([role, s]) => [role, s ? { nome: s.nome, firmatoAt: s.firmatoAt, metodo: s.metodo } : null]),
    ),
  };
}

/** Text with the characters the standard PDF font cannot draw replaced. */
function pdfSafe(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ€]/g, "?");
}

const PDF_COURTESY_NOTE: Record<string, Record<string, string>> = {
  en: {
    it: "TRADUZIONE DI CORTESIA (ITALIANO). Il testo legalmente vincolante e la versione in inglese riportata di seguito con il registro delle firme elettroniche.",
    fr: "TRADUCTION DE COURTOISIE (FRANCAIS). Le texte juridiquement contraignant est la version anglaise ci-apres, accompagnee du registre des signatures electroniques.",
    de: "UEBERSETZUNG ZUR BESSEREN LESBARKEIT (DEUTSCH). Rechtlich verbindlich ist ausschliesslich die nachfolgende englische Fassung mit dem elektronischen Signaturprotokoll.",
    es: "TRADUCCION DE CORTESIA (ESPANOL). El texto legalmente vinculante es la version en ingles que figura a continuacion junto con el registro de firmas electronicas.",
  },
  it: {
    en: "COURTESY TRANSLATION (ENGLISH). The legally binding text is the Italian version below with the electronic signature log.",
    fr: "TRADUCTION DE COURTOISIE (FRANCAIS). Le texte juridiquement contraignant est la version italienne ci-apres avec le registre des signatures.",
    de: "UEBERSETZUNG ZUR BESSEREN LESBARKEIT (DEUTSCH). Rechtlich verbindlich ist die nachfolgende italienische Fassung mit dem Signaturprotokoll.",
    es: "TRADUCCION DE CORTESIA (ESPANOL). El texto legalmente vinculante es la version en italiano que figura a continuacion con el registro de firmas.",
  },
};

export async function contractPdf(c: StoredContract, preferredLang?: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const size = 10;
  const margin = 56;
  const width = 595.28;
  const height = 841.89;
  const maxWidth = width - margin * 2;
  let page = pdf.addPage([width, height]);
  let y = height - margin;

  const newPage = () => {
    page = pdf.addPage([width, height]);
    y = height - margin;
  };
  const writeLine = (line: string, f = font, s = size) => {
    if (y < margin) newPage();
    page.drawText(line, { x: margin, y, size: s, font: f });
    y -= s * 1.45;
  };
  const writeParagraph = (text: string, f = font, s = size) => {
    for (const raw of pdfSafe(text).split("\n")) {
      const words = raw.split(/\s+/);
      let line = "";
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (f.widthOfTextAtSize(candidate, s) > maxWidth && line) {
          writeLine(line, f, s);
          line = word;
        } else {
          line = candidate;
        }
      }
      writeLine(line, f, s);
    }
  };

  const legalLang = (c.linguaLegale || "it").toLowerCase().slice(0, 2);
  const reqLang = (preferredLang || legalLang).toLowerCase().slice(0, 2);
  const courtesyText = reqLang !== legalLang ? c.traduzioni?.[reqLang] : undefined;

  if (courtesyText) {
    const note = PDF_COURTESY_NOTE[legalLang]?.[reqLang] || "";
    writeParagraph(c.titolo, bold, 14);
    if (note) {
      y -= 4;
      writeParagraph(note, bold, 9);
    }
    y -= 6;
    writeParagraph(courtesyText);
    newPage();
  }

  writeParagraph(c.titolo, bold, 14);
  writeParagraph(
    legalLang === "en"
      ? `Binding English version — Text version: ${c.testoVersione}`
      : `Versione del testo: ${c.testoVersione}`,
    bold,
    9,
  );
  y -= 6;
  writeParagraph(c.testo);
  y -= 10;
  writeParagraph(signatureLog(c), bold, 9);
  pdf.setTitle(pdfSafe(c.titolo));
  pdf.setCreator("Tag Tales Gallery");
  return pdf.save();
}

/** Values for the placeholders of the contratto di mostra template. */
async function mostraValues(db: Firestore, mostraId: string, mostra: any, agente: any, artista: { nome: string; email: string; nomeArte?: string }) {
  const ed = mostra.edizioneLimitata || {};
  const libro = mostra.libro || {};
  const edizione =
    ed.tipo === "a_tempo"
      ? `Edizione a tempo, vendita aperta fino al ${ed.fineVendita || "______"}`
      : ed.tipo === "fissa"
        ? `Tiratura fissa di ${ed.tiratura || "___"} copie`
        : "Nessuna";
  const modalitaLibro =
    libro.modalita === "spedito" ? "Spedito da Agente o Artista" : libro.modalita === "stampa_su_richiesta" ? "Stampato su richiesta da Aelle + Tag Tales Store" : "Nessuno";
  const opere: any[] = Array.isArray(mostra.opereContratto) ? mostra.opereContratto : [];
  const CATEGORIA_LABEL: Record<string, string> = {
    originale: "opera originale",
    edizione_limitata: "stampa in edizione limitata",
    pod_grandi_formati: "print-on-demand grandi formati",
    pod_abbigliamento: "print-on-demand abbigliamento",
  };
  const allegatoA = opere.length
    ? opere
        .map((o, i) => `${i + 1}. ${o.titolo || "______"} (${o.anno || "____"}), ${o.tecnica || "______"}. Categoria: ${CATEGORIA_LABEL[String(o.categoria)] || o.categoria || "______"}${o.prezzoNettoEur ? `. Prezzo netto: ${o.prezzoNettoEur} euro` : ""}`)
        .join("\n")
    : "______";
  return {
    "mostra.id": mostraId,
    "mostra.titolo": mostra.titolo || mostra.title || "",
    "mostra.dataPubblicazione": mostra.dataPubblicazione || "",
    "mostra.edizioneLimitata": edizione,
    "mostra.libro": modalitaLibro,
    "mostra.quotaLibroEur": libro.quotaTagTalesEur ?? "",
    "mostra.pianoComunicazione": mostra.pianoComunicazione || "",
    "mostra.spedisce": mostra.spedisce === "artista" ? "Artista" : "Agente",
    "mostra.archivioDopoFine": mostra.archivioDopoFine === true ? "Sì" : "No",
    "mostra.allegatoA": allegatoA,
    "agente.nome": agente?.nome || "",
    "agente.realta": agente?.nomeRealta || "",
    "agente.paese": agente?.paese || "",
    "agente.email": agente?.email || "",
    "agente.accordoQuadroId": agente?.accordoQuadroId || "",
    "artista.nome": artista.nome,
    "artista.nomeArte": artista.nomeArte || "",
    "artista.email": artista.email,
    "naito.nome": NAITO.nome,
    "naito.indirizzo": NAITO.indirizzo,
    "naito.numeroImpresa": NAITO.numeroImpresa || "in attesa di iscrizione",
    "naito.email": NAITO.email,
  };
}

export function registerContractRoutes(app: Express, deps: ContractRouteDeps) {
  const signedIn = requireSignedIn(deps);
  const limited = rateLimit(30, 10 * 60 * 1000);
  const contracts = () => deps.getDb().collection("contratti");

  const sendError = (res: Response, error: unknown) => {
    if (error instanceof SigningError) return res.status(409).json({ error: error.message, code: error.code });
    console.error("Contracts error:", error instanceof Error ? error.message : error);
    return res.status(500).json({ error: "Errore sul contratto" });
  };

  // Create the contratto di mostra from the active template. Used by the agent (and admin) route and by the admin transfer.
  const createMostraContract = async (user: RequestUser, mostraId: string, reqBody: any): Promise<{ status: number; body: any }> => {
      const db = deps.getDb();
      const mostraRef = db.collection("mostre").doc(String(mostraId));
      const mostraSnap = await mostraRef.get();
      if (!mostraSnap.exists) return { status: 404, body: { error: "Mostra non trovata" } };
      const mostra = mostraSnap.data() as any;
      if (mostra.formula !== "agente" || !mostra.agenteId) return { status: 400, body: { error: "Non è una mostra con agente" } };
      if (!user.isAdmin && mostra.agenteId !== user.uid) return { status: 403, body: { error: "Non è una tua mostra" } };
      if (!user.isAdmin && mostra.statoFlusso && mostra.statoFlusso !== "bozza") return { status: 409, body: { error: "La mostra è già stata inviata" } };

      if (mostra.contrattoMostraId) {
        const existing = await contracts().doc(String(mostra.contrattoMostraId)).get();
        if (existing.exists && (existing.data() as any).stato !== "annullato") {
          return { status: 409, body: { error: "Esiste già un contratto per questa mostra", id: existing.id } };
        }
      }

      // Un artista ha un solo agente alla volta: se nel frattempo si è separato, l'agente non può più proporre mostre nuove con lui.
      if (!user.isAdmin && mostra.scrittoreId) {
        const linked = (await db.collection("scrittori").doc(String(mostra.scrittoreId)).get()).data() || {};
        if (linked.agenteId !== mostra.agenteId) return { status: 409, body: { error: "Questo artista non è più collegato a te", code: "non_collegato" } };
      }

      // Il contratto fotografa la scheda: la si controlla anche qui, con le misure vere dei file, come per il fai da te.
      if (!user.isAdmin) {
        const measured = await withMeasuredSizes(Array.isArray(mostra.opereContratto) ? mostra.opereContratto : []);
        const sizeKey = /^(print|print-large|apparel-size|apparel-png):(\d+)$/;
        const problems = validateMostraForSubmit({ ...mostra, opereContratto: measured.opere }).filter((p) => {
          const m = p.match(sizeKey);
          return !(m && measured.unmeasured.includes(Number(m[2])));
        });
        if (problems.length) return { status: 409, body: { error: "La mostra non è completa", problemi: problems } };
      }

      const libroMostra = mostra.libro || {};
      if (libroMostra.modalita && libroMostra.modalita !== "nessuno" && typeof libroMostra.quotaTagTalesEur !== "number") {
        return { status: 409, body: { error: "Manca la quota Tag Tales sul libro: la fissa l'amministratore prima del contratto" } };
      }

      const templates = await db.collection("contratti_testi").where("tipo", "==", "mostra").where("attivo", "==", true).limit(1).get();
      if (templates.empty) return { status: 409, body: { error: "Nessun testo attivo del contratto di mostra" } };
      const template = templates.docs[0];
      const tpl = template.data() as any;

      const agenteSnap = await db.collection("agenti").doc(String(mostra.agenteId)).get();
      const agente = agenteSnap.data() || {};
      if (!user.isAdmin && agente.accordoQuadroId) {
        const quadro = (await db.collection("contratti").doc(String(agente.accordoQuadroId)).get()).data();
        if (!quadro || quadro.stato !== "firmato") return { status: 409, body: { error: "Prima serve l'accordo quadro firmato da tutte le parti", code: "quadro" } };
      }
      const agenteUser = await (await deps.getAuth()).getUser(String(mostra.agenteId));

      let writer: any = {};
      if (mostra.scrittoreId) {
        const w = await db.collection("scrittori").doc(String(mostra.scrittoreId)).get();
        writer = w.data() || {};
      }
      const artistaEmail = String(reqBody?.artistaEmail || writer.emailContatto || "").trim().toLowerCase();
      const artistaNome = String(reqBody?.artistaNome || writer.nomeCompleto || writer.nickname || "").trim();
      if (!artistaEmail || !artistaNome) return { status: 400, body: { error: "Servono nome ed email dell'artista" } };

      const values = await mostraValues(db, mostraRef.id, mostra, { ...agente, email: agente.email || agenteUser.email }, {
        nome: artistaNome,
        email: artistaEmail,
        nomeArte: writer.nickname,
      });
      const testo = renderTemplate(String(tpl.testo || ""), values);
      const artistaLink = newSigningToken();
      const agenteLink = newSigningToken();
      const naitoLink = newSigningToken();

      const firmatari: ContractParty[] = [
        { ruolo: "tagtales", nome: "Tag Tales Gallery by Brignole", email: SUPER_ADMIN_EMAIL },
        {
          ruolo: "agente",
          nome: String(agente.nome || agenteUser.displayName || ""),
          email: String(agente.email || agenteUser.email || ""),
          uid: String(mostra.agenteId),
          tokenHash: agenteLink.tokenHash,
          tokenExpiresAt: agenteLink.tokenExpiresAt,
        },
        {
          ruolo: "artista",
          nome: artistaNome,
          email: artistaEmail,
          uid: writer.uid || null,
          tokenHash: artistaLink.tokenHash,
          tokenExpiresAt: artistaLink.tokenExpiresAt,
        },
        {
          // Naito gestisce lo store: vende, incassa e paga le quote. Firma Luna Naito dal proprio link.
          ruolo: "naito",
          nome: NAITO.nome,
          email: NAITO.email,
          tokenHash: naitoLink.tokenHash,
          tokenExpiresAt: naitoLink.tokenExpiresAt,
        },
      ];

      const titolo = `Contratto di mostra: ${values["mostra.titolo"] || mostraRef.id}`;
      const doc: StoredContract = {
        tipo: "mostra",
        stato: "in_attesa",
        titolo,
        testo,
        traduzioni: renderTranslations(tpl.traduzioni, values),
        linguaLegale: String(tpl.linguaLegale || "it"),
        testoVersioneId: template.id,
        testoVersione: String(tpl.versione || template.id),
        testoHash: sha256(String(tpl.testo || "")),
        documentoHash: sha256(testo),
        firmatari,
        firme: {},
        mostraId: mostraRef.id,
        agenteId: String(mostra.agenteId),
        artistaId: writer.uid || null,
        artistaEmail,
        createdAt: new Date().toISOString(),
        createdBy: user.uid,
      };
      const ref = await contracts().add({ ...doc, tokenHashes: [agenteLink.tokenHash, artistaLink.tokenHash, naitoLink.tokenHash] });
      await mostraRef.update({ contrattoMostraId: ref.id, updatedAt: new Date().toISOString() });

      const origin = deps.siteOrigin();
      const langOf = async (uid?: string | null) => {
        if (!uid) return "";
        const l = String((await db.collection("users").doc(uid).get()).data()?.language || "").toLowerCase();
        return ["it", "en", "fr", "de", "es"].includes(l) ? l : "";
      };
      const agenteLang = (await langOf(String(mostra.agenteId))) || "en";
      const artistaLang = (await langOf(writer.uid)) || agenteLang;
      const mail = (lang: string, nome: string, token: string) =>
        candidateEmail(lang, "firma", { nome, titolo, link: `${origin}/firma/${token}?lang=${lang}` });
      const toArtista = mail(artistaLang, artistaNome, artistaLink.token);
      const toAgente = mail(agenteLang, firmatari[1].nome, agenteLink.token);
      const toNaito = mail("it", "Luna", naitoLink.token);
      await Promise.allSettled([
        deps.sendEmail(artistaEmail, toArtista.subject, toArtista.html),
        deps.sendEmail(firmatari[1].email, toAgente.subject, toAgente.html),
        deps.sendEmail(NAITO.email, toNaito.subject, toNaito.html),
      ]);
      return { status: 201, body: { id: ref.id, stato: doc.stato } };
  };

  app.post("/api/contracts/mostra/:mostraId", signedIn, async (req, res) => {
    try {
      const r = await createMostraContract(res.locals.user as RequestUser, String(req.params.mostraId), req.body);
      res.status(r.status).json(r.body);
    } catch (error) {
      sendError(res, error);
    }
  });

  /** Quando l'artista firma il contratto di mostra, la sua scheda writer si collega al suo account (se ne ha uno). */
  const linkWriterAccount = async (contract: StoredContract) => {
    if (contract.tipo !== "mostra" || !contract.mostraId) return;
    const db = deps.getDb();
    const mostra = (await db.collection("mostre").doc(contract.mostraId).get()).data() || {};
    if (!mostra.scrittoreId) return;
    const writerRef = db.collection("scrittori").doc(String(mostra.scrittoreId));
    const writer = (await writerRef.get()).data() || {};
    if (writer.uid) return;
    const email = String(contract.artistaEmail || "").toLowerCase();
    if (!email) return;
    try {
      const account = await (await deps.getAuth()).getUserByEmail(email);
      await writerRef.update({ uid: account.uid, updatedAt: new Date().toISOString() });
    } catch {
      // L'artista non ha ancora un account: la scheda resta dell'agente finché non si registra.
    }
  };

  const findByToken = async (token: string) => {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    // tokenHashes holds the SHA-256 of every live signing link of the contract.
    const snap = await contracts().where("tokenHashes", "array-contains", sha256(token)).limit(1).get();
    for (const d of snap.docs) {
      const c = d.data() as StoredContract;
      if (!Array.isArray(c.firmatari)) continue;
      const party = partyForToken(c, token);
      if (party) return { id: d.id, contract: c, party };
    }
    return null;
  };

  // Articolo 10.2 del contratto di mostra: dopo la fine del rapporto con l'agente, su richiesta scritta dell'artista,
  // l'amministratore sposta la mostra a un altro agente (nuovo contratto di mostra a quattro firme) oppure alla
  // formula fai da te (vale il contratto artista; le quote da quel momento vanno all'artista).
  app.post("/api/admin/mostre/:id/sposta", signedIn, async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      if (!user.isAdmin) return res.status(403).json({ error: "Solo per l'amministratore" });
      const db = deps.getDb();
      const mostraRef = db.collection("mostre").doc(String(req.params.id));
      const mostra = (await mostraRef.get()).data() as any;
      if (!mostra || mostra.eliminata) return res.status(404).json({ error: "Mostra non trovata" });
      if (mostra.formula !== "agente" || !mostra.agenteId) return res.status(400).json({ error: "Non è una mostra con agente", code: "non_agente" });
      const verso = String(req.body?.verso || "");
      if (!["agente", "fai_da_te"].includes(verso)) return res.status(400).json({ error: "Destinazione non valida" });
      const oldAgent = String(mostra.agenteId);
      const oldContractId = mostra.contrattoMostraId ? String(mostra.contrattoMostraId) : null;
      const writerRef = mostra.scrittoreId ? db.collection("scrittori").doc(String(mostra.scrittoreId)) : null;
      const writer = writerRef ? ((await writerRef.get()).data() as any) || {} : {};
      if (writer.agenteId === oldAgent) {
        return res.status(409).json({ error: "L'artista è ancora collegato a questo agente: prima va chiusa la collaborazione", code: "ancora_collegato" });
      }
      const now = new Date().toISOString();
      const titolo = String(mostra.titolo || mostraRef.id);
      const nameOf = async (uid: string) => {
        const pub = (await db.collection("agenti_pubblici").doc(uid).get()).data() || {};
        const ag = (await db.collection("agenti").doc(uid).get()).data() || {};
        const u = (await db.collection("users").doc(uid).get()).data() || {};
        return String(pub.realta || pub.nome || ag.nome || u.displayName || u.email || "Agente");
      };
      const mailTo = async (uid: string | null, kind: "spostata" | "fai_da_te", nome: string, altro: string) => {
        if (!uid) return;
        const p = (await db.collection("users").doc(uid).get()).data() || {};
        if (!p.email) return;
        const m = agentLinkEmail(p.language, kind, { nome, altro, mostra: titolo, link: `${deps.siteOrigin()}/app` });
        await deps.sendEmail(String(p.email), m.subject, m.html).catch((e) => console.warn("Email spostamento:", e?.message || e));
      };
      const oldAgentName = await nameOf(oldAgent);
      const artistUid = writer.uid ? String(writer.uid) : writerRef && (await db.collection("users").doc(writerRef.id).get()).exists ? writerRef.id : null;
      const step = { da: oldAgent, verso, at: now, da_admin: user.uid, contrattoPrecedente: oldContractId };

      if (verso === "agente") {
        const newAgent = String(req.body?.agenteId || "");
        if (!newAgent || newAgent === oldAgent) return res.status(400).json({ error: "Scegli un agente diverso" });
        const role = String((await db.collection("users").doc(newAgent).get()).data()?.role || "");
        if (!["agente", "agent"].includes(role)) return res.status(400).json({ error: "Non è un agente" });
        const quadroId = (await db.collection("agenti").doc(newAgent).get()).data()?.accordoQuadroId;
        const quadro = quadroId ? (await contracts().doc(String(quadroId)).get()).data() : null;
        if (!quadro || quadro.stato !== "firmato") return res.status(409).json({ error: "Il nuovo agente non ha l'accordo quadro firmato", code: "quadro" });
        if (writer.agenteId && writer.agenteId !== newAgent) return res.status(409).json({ error: "L'artista è collegato a un altro agente", code: "altro_agente" });
        if (!writer.emailContatto && !artistUid) return res.status(400).json({ error: "Manca l'email dell'artista nella scheda writer", code: "email_artista" });
        const newAgentName = await nameOf(newAgent);
        await mostraRef.update({ agenteId: newAgent, contrattoMostraId: FieldValue.delete(), contrattoMostraPrecedenteId: oldContractId, spostamenti: FieldValue.arrayUnion({ ...step, a: newAgent }), updatedAt: now });
        const r = await createMostraContract(user, mostraRef.id, {});
        if (r.status !== 201) {
          await mostraRef.update({ agenteId: oldAgent, contrattoMostraId: oldContractId || FieldValue.delete(), updatedAt: now });
          return res.status(r.status).json(r.body);
        }
        if (writerRef && !writer.agenteId) await writerRef.update({ agenteId: newAgent, agenteNome: newAgentName, agenteDal: now, updatedAt: now });
        if (oldContractId) await contracts().doc(oldContractId).update({ chiusoPerSpostamento: now, sostituitoDa: r.body.id });
        await mailTo(oldAgent, "spostata", oldAgentName, String(writer.nickname || ""));
        return res.json({ ok: true, verso, contrattoId: r.body.id });
      }

      // Fai da te: serve l'account dell'artista con il contratto artista firmato.
      if (!artistUid) return res.status(409).json({ error: "L'artista non ha un account: va prima invitato come writer fai da te", code: "serve_account" });
      const quadroId = (await db.collection("users").doc(artistUid).get()).data()?.contrattoQuadroId;
      const quadro = quadroId ? (await contracts().doc(String(quadroId)).get()).data() : null;
      if (!quadro || quadro.tipo !== "fai_da_te" || quadro.stato !== "firmato") {
        return res.status(409).json({ error: "L'artista non ha ancora il contratto artista firmato", code: "serve_contratto_artista" });
      }
      const old = oldContractId ? ((await contracts().doc(oldContractId).get()).data() as any) || {} : {};
      await contracts().doc(String(quadroId)).collection("allegati").doc(mostraRef.id).set({
        mostraId: mostraRef.id,
        testo: `Mostra "${titolo}": opere, usi e prezzi dell'Allegato A del contratto di mostra ${oldContractId || ""}, che prosegue con la formula fai da te secondo l'articolo 10.2 del contratto di mostra.`,
        documentoHash: String(old.documentoHash || ""),
        conferma: { tipo: "spostamento_art_10_2", contrattoMostraId: oldContractId, at: now, da: user.uid },
      });
      await mostraRef.update({
        formula: "fai_da_te",
        agenteId: FieldValue.delete(),
        agentePrecedenteId: oldAgent,
        creatoDa: artistUid,
        contrattoMostraId: FieldValue.delete(),
        contrattoMostraPrecedenteId: oldContractId,
        spostamenti: FieldValue.arrayUnion({ ...step, a: "fai_da_te" }),
        updatedAt: now,
      });
      if (oldContractId) await contracts().doc(oldContractId).update({ chiusoPerSpostamento: now, sostituitoDa: `fai_da_te:${quadroId}` });
      await Promise.allSettled([
        mailTo(artistUid, "fai_da_te", String(writer.nickname || ""), oldAgentName),
        mailTo(oldAgent, "spostata", oldAgentName, String(writer.nickname || "")),
      ]);
      res.json({ ok: true, verso });
    } catch (error) {
      sendError(res, error);
    }
  });

  app.get("/api/contracts/token/:token", limited, async (req, res) => {
    try {
      const found = await findByToken(String(req.params.token));
      if (!found) return res.status(404).json({ error: "Link non valido o scaduto" });
      res.setHeader("Cache-Control", "no-store");
      res.json({ ...publicView(found.id, found.contract), ruolo: found.party.ruolo, firmato: Boolean(found.contract.firme[found.party.ruolo]) });
    } catch (error) {
      sendError(res, error);
    }
  });

  app.post("/api/contracts/token/:token/sign", limited, async (req, res) => {
    try {
      const found = await findByToken(String(req.params.token));
      if (!found) return res.status(404).json({ error: "Link non valido o scaduto" });
      const ref = contracts().doc(found.id);
      const result = await deps.getDb().runTransaction(async (tx) => {
        const fresh = (await tx.get(ref)).data() as StoredContract;
        const next = addSignature(
          fresh,
          found.party.ruolo,
          {
            nome: String(req.body?.nome || ""),
            email: found.party.email,
            uid: null,
            accetto: req.body?.accetto === true,
            documentoHash: String(req.body?.documentoHash || ""),
            metodo: "link_email",
          },
          { ip: clientIp(req), userAgent: req.header("user-agent") || null },
        );
        tx.update(ref, { firme: next.firme, stato: next.stato, updatedAt: new Date().toISOString() });
        return next;
      });
      if (result.stato !== found.contract.stato) await notifyQuadroStatus(deps, found.contract, result.stato);
      if (found.party.ruolo === "artista") await linkWriterAccount(found.contract).catch((e) => console.warn("Collegamento writer:", e?.message || e));
      res.json({ stato: result.stato });
    } catch (error) {
      sendError(res, error);
    }
  });

  const loadForUser = async (id: string, user: RequestUser) => {
    const snap = await contracts().doc(id).get();
    if (!snap.exists) return null;
    const c = snap.data() as StoredContract;
    const party = c.firmatari?.find((p) => p.uid && p.uid === user.uid);
    if (!user.isAdmin && !party) return null;
    return { contract: c, party, ref: snap.ref };
  };

  app.get("/api/contracts/:id", signedIn, async (req, res) => {
    try {
      const found = await loadForUser(String(req.params.id), res.locals.user);
      if (!found) return res.status(404).json({ error: "Contratto non trovato" });
      res.json(publicView(String(req.params.id), found.contract));
    } catch (error) {
      sendError(res, error);
    }
  });

  app.post("/api/contracts/:id/sign", signedIn, async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const found = await loadForUser(String(req.params.id), user);
      if (!found) return res.status(404).json({ error: "Contratto non trovato" });
      // The admin signs for Tag Tales; any other logged-in party signs for its own role.
      const role: ContractRole | undefined = found.party ? found.party.ruolo : user.isAdmin ? "tagtales" : undefined;
      const asAdminForGallery = user.isAdmin && req.body?.ruolo === "tagtales";
      const signRole: ContractRole | undefined = asAdminForGallery ? "tagtales" : role;
      if (!signRole) return res.status(403).json({ error: "Non sei tra i firmatari" });
      const result = await deps.getDb().runTransaction(async (tx) => {
        const fresh = (await tx.get(found.ref)).data() as StoredContract;
        const next = addSignature(
          fresh,
          signRole,
          {
            nome: String(req.body?.nome || ""),
            email: user.email,
            uid: user.uid,
            accetto: req.body?.accetto === true,
            documentoHash: String(req.body?.documentoHash || ""),
            metodo: "accesso",
          },
          { ip: clientIp(req), userAgent: req.header("user-agent") || null },
        );
        tx.update(found.ref, { firme: next.firme, stato: next.stato, updatedAt: new Date().toISOString() });
        return next;
      });
      if (result.stato !== found.contract.stato) await notifyQuadroStatus(deps, found.contract, result.stato);
      if (role === "artista") await linkWriterAccount(found.contract).catch((e) => console.warn("Collegamento writer:", e?.message || e));
      res.json({ stato: result.stato });
    } catch (error) {
      sendError(res, error);
    }
  });

  const sendPdf = async (res: Response, contract: StoredContract, lang?: string) => {
    const bytes = await contractPdf(contract, lang);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="contratto-${(contract.mostraId || "tagtales").replace(/[^a-zA-Z0-9_-]/g, "")}.pdf"`);
    res.setHeader("Cache-Control", "no-store");
    res.send(Buffer.from(bytes));
  };

  app.get("/api/contracts/:id/pdf", signedIn, async (req, res) => {
    try {
      const found = await loadForUser(String(req.params.id), res.locals.user);
      if (!found) return res.status(404).json({ error: "Contratto non trovato" });
      const lang = typeof req.query.lang === "string" ? req.query.lang : undefined;
      await sendPdf(res, found.contract, lang);
    } catch (error) {
      sendError(res, error);
    }
  });

  app.get("/api/contracts/token/:token/pdf", limited, async (req, res) => {
    try {
      const found = await findByToken(String(req.params.token));
      if (!found) return res.status(404).json({ error: "Link non valido o scaduto" });
      const lang = typeof req.query.lang === "string" ? req.query.lang : undefined;
      await sendPdf(res, found.contract, lang);
    } catch (error) {
      sendError(res, error);
    }
  });
}
