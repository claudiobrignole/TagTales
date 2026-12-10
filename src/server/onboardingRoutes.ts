/**
 * Candidature, inviti e contratti quadro (dicembre 2026).
 *
 * Percorso: candidatura pubblica (writer o agente) → email all'amministratore → ok o diniego →
 * con l'ok parte un link di invito → la persona si registra dal link → il server le assegna il ruolo
 * e prepara il contratto quadro (contratto artista fai da te, oppure accordo quadro agente) →
 * firme con link email di candidato e Naito, poi Tag Tales per ultima → si possono caricare le opere.
 *
 *   POST /api/candidature                      candidatura pubblica
 *   GET  /api/candidature                      elenco (admin)
 *   POST /api/candidature/:id/decisione        ok o diniego (admin)
 *   POST /api/candidature/:id/reinvia          nuovo link di invito (admin)
 *   GET  /api/inviti/:token                    dati dell'invito (pubblico, con il link)
 *   POST /api/inviti/:token/accetta            registrazione completata: ruolo e contratto quadro
 *   GET  /api/quadro/mio                       stato del contratto quadro dell'utente
 *   POST /api/quadro/reinvia-link              nuovo link di firma all'utente
 *   POST /api/mostre/:id/invia-fai-da-te       conferma elettronica delle opere e invio (fai da te)
 *   POST /api/agente/artisti                   l'agente aggiunge un artista o invita uno già presente
 *   POST /api/agente/richieste/:id/risposta    l'artista accetta o rifiuta l'invito di un agente
 *   POST /api/scrittori/:id/separa             artista o agente chiudono la collaborazione
 *
 * Un artista ha al massimo un agente alla volta (scrittori.agenteId). Le mostre già firmate restano
 * all'agente che le ha firmate; per l'articolo 10.2 del contratto di mostra l'artista può chiedere per iscritto
 * di spostarle a un altro agente o al fai da te, e lo spostamento lo fa l'amministratore.
 */
import type { Express, Request, Response } from "express";
import type { Firestore } from "firebase-admin/firestore";
import { newSigningToken, renderTemplate, renderTranslations, sha256, type ContractParty } from "../utils/contractSigning.ts";
import { rateLimit, requireAdmin, requireSignedIn, type AuthDeps, type RequestUser } from "../utils/apiAuthServer.ts";
import { NAITO, SUPER_ADMIN_EMAIL } from "../constants/admin.ts";
import { validateMostraForSubmit } from "../utils/mostraValidation.ts";
import { agentLinkEmail, candidateEmail } from "./emailTexts.ts";
import { FieldValue } from "firebase-admin/firestore";
import { withMeasuredSizes } from "./imageMeasure.ts";

export type OnboardingDeps = AuthDeps & {
  sendEmail: (to: string, subject: string, html: string) => Promise<unknown>;
  siteOrigin: () => string;
};

export type TipoCandidatura = "writer" | "agente";
export type TipoQuadro = "fai_da_te" | "accordo_quadro";

const INVITE_DAYS = 30;
const SIGN_DAYS = 21;

const escapeHtml = (value: string) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const clean = (value: unknown, max = 300) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function clientIp(req: Request): string | null {
  const forwarded = String(req.header("x-forwarded-for") || "").split(",")[0].trim();
  return forwarded || req.ip || null;
}

/** Normalizza e valida i link (Instagram, sito, altri profili): solo http(s), al massimo 5. */
export function cleanLinks(input: unknown): string[] {
  const raw = Array.isArray(input) ? input : String(input ?? "").split(/[\s,]+/);
  const out: string[] = [];
  for (const item of raw) {
    let value = String(item ?? "").trim();
    if (!value) continue;
    if (/^@[\w.]{1,30}$/.test(value)) value = `https://instagram.com/${value.slice(1)}`;
    if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
    try {
      const url = new URL(value);
      if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) continue;
      out.push(url.toString().slice(0, 300));
    } catch {
      continue;
    }
    if (out.length >= 5) break;
  }
  return Array.from(new Set(out));
}

export type CandidaturaInput = {
  tipo: TipoCandidatura;
  nome: string;
  nomeArte: string;
  realta: string;
  email: string;
  paese: string;
  citta: string;
  links: string[];
  messaggio: string;
  lingua: string;
};

/** Controlla i dati della candidatura. Restituisce l'elenco dei campi mancanti o errati. */
export function validateCandidatura(body: any): { data: CandidaturaInput; errors: string[] } {
  const tipo: TipoCandidatura = body?.tipo === "agente" ? "agente" : "writer";
  const data: CandidaturaInput = {
    tipo,
    nome: clean(body?.nome, 120),
    nomeArte: clean(body?.nomeArte, 80),
    realta: clean(body?.realta, 120),
    email: clean(body?.email, 200).toLowerCase(),
    paese: clean(body?.paese, 80),
    citta: clean(body?.citta, 80),
    links: cleanLinks(body?.links),
    messaggio: String(body?.messaggio ?? "").trim().slice(0, 2000),
    lingua: ["it", "en", "fr", "de", "es"].includes(String(body?.lingua)) ? String(body.lingua) : "en",
  };
  const errors: string[] = [];
  if (!data.nome) errors.push("nome");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push("email");
  if (!data.paese) errors.push("paese");
  if (!data.links.length) errors.push("links");
  if (tipo === "writer" && !data.nomeArte) errors.push("nomeArte");
  if (tipo === "agente" && !data.realta) errors.push("realta");
  return { data, errors };
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "writer";
}

async function uniqueSlug(db: Firestore, base: string): Promise<string> {
  let slug = slugify(base);
  for (let i = 2; i < 50; i++) {
    const taken = await db.collection("scrittori").where("slug", "==", slug).limit(1).get();
    if (taken.empty) return slug;
    slug = `${slugify(base)}-${i}`;
  }
  return `${slugify(base)}-${Date.now().toString(36)}`;
}

/** Contratto quadro firmato dall'utente? Vale anche l'esenzione decisa dall'amministratore. */
export async function quadroFirmato(db: Firestore, uid: string): Promise<boolean> {
  const user = (await db.collection("users").doc(uid).get()).data() || {};
  if (user.esenteContrattoQuadro === true) return true;
  if (!user.contrattoQuadroId) return false;
  const c = (await db.collection("contratti").doc(String(user.contrattoQuadroId)).get()).data();
  return Boolean(c && c.stato === "firmato" && c.titolareUid === uid);
}

const CATEGORIA_LABEL: Record<string, string> = {
  originale: "opera originale",
  edizione_limitata: "stampa in edizione limitata",
  pod_grandi_formati: "print-on-demand grandi formati",
  pod_abbigliamento: "print-on-demand abbigliamento",
};

/** Testo dell'Allegato A che l'artista fai da te conferma all'invio della mostra. */
export function allegatoFaiDaTe(mostraId: string, mostra: any): string {
  const ed = mostra.edizioneLimitata || {};
  const libro = mostra.libro || {};
  const edizione =
    ed.tipo === "a_tempo" ? `edizione a tempo, vendita aperta fino al ${ed.fineVendita || "______"}` : ed.tipo === "fissa" ? `tiratura fissa di ${ed.tiratura || "___"} copie` : "nessuna";
  const modalitaLibro =
    libro.modalita === "spedito" ? "spedito dall'Artista" : libro.modalita === "stampa_su_richiesta" ? "stampato su richiesta dallo store" : "nessuno";
  const opere: any[] = Array.isArray(mostra.opereContratto) ? mostra.opereContratto : [];
  const elenco = opere
    .map((o, i) => `${i + 1}. ${o.titolo || "______"} (${o.anno || "____"}), ${o.tecnica || "______"}. Uso: ${CATEGORIA_LABEL[String(o.categoria)] || o.categoria || "______"}${o.prezzoNettoEur ? `. Prezzo netto: ${o.prezzoNettoEur} euro` : ""}`)
    .join("\n");
  return [
    `ALLEGATO A ALLA MOSTRA ${mostraId}`,
    "",
    `Titolo della mostra: ${mostra.titolo || mostra.title || "______"}`,
    `Edizione limitata: ${edizione}`,
    `Libro o catalogo: ${modalitaLibro}${typeof libro.quotaTagTalesEur === "number" ? `, quota di Naito ${libro.quotaTagTalesEur} euro per copia` : ""}`,
    `Archivio dopo la fine della vendita: ${mostra.archivioDopoFine === true ? "sì" : "no"}`,
    "",
    "Opere:",
    elenco || "______",
    "",
    "L'Artista conferma che le opere sono sue, realizzate a mano senza intelligenza artificiale, e concede le licenze dell'articolo 4 del Contratto artista per questa mostra.",
  ].join("\n");
}

export function registerOnboardingRoutes(app: Express, deps: OnboardingDeps) {
  const signedIn = requireSignedIn(deps);
  const adminOnly = requireAdmin(deps);
  const publicLimited = rateLimit(5, 60 * 60 * 1000);
  const tokenLimited = rateLimit(30, 10 * 60 * 1000);
  const db = () => deps.getDb();
  const candidature = () => db().collection("candidature");

  const fail = (res: Response, error: unknown, label: string) => {
    console.error(`[onboarding] ${label}:`, error instanceof Error ? error.message : error);
    res.status(500).json({ error: "Operazione non riuscita" });
  };

  // Account dell'artista di una scheda: il campo uid, oppure la scheda creata con l'id dell'account (fai da te).
  const writerAccount = async (writerId: string, w: Record<string, any>): Promise<string | null> => {
    if (w.uid) return String(w.uid);
    const u = await db().collection("users").doc(writerId).get();
    return u.exists ? writerId : null;
  };
  const agentName = async (uid: string, userDoc?: Record<string, any>): Promise<string> => {
    const pub = (await db().collection("agenti_pubblici").doc(uid).get()).data() || {};
    const ag = (await db().collection("agenti").doc(uid).get()).data() || {};
    const u = userDoc || (await db().collection("users").doc(uid).get()).data() || {};
    return String(pub.realta || pub.nome || ag.nome || u.displayName || u.email || "Agente");
  };

  // ---- Candidatura pubblica -------------------------------------------------------------
  app.post("/api/candidature", publicLimited, async (req, res) => {
    try {
      // Campo trappola per i programmi automatici: le persone non lo vedono e non lo compilano.
      if (String(req.body?.sitoWeb2 || "").trim()) return res.status(201).json({ ok: true });
      const { data, errors } = validateCandidatura(req.body);
      if (errors.length) return res.status(400).json({ error: "Dati mancanti", campi: errors });
      const recent = await candidature().where("email", "==", data.email).limit(5).get();
      if (recent.docs.some((d) => d.data().stato === "nuova")) {
        return res.status(409).json({ error: "Hai già una candidatura in valutazione", code: "gia_presente" });
      }
      const now = new Date().toISOString();
      const ref = await candidature().add({ ...data, stato: "nuova", createdAt: now, updatedAt: now, ip: clientIp(req) });
      const origin = deps.siteOrigin();
      const kind = data.tipo === "agente" ? "agente (galleria, crew o collettivo)" : "writer";
      await Promise.allSettled([
        deps.sendEmail(
          SUPER_ADMIN_EMAIL,
          `Nuova candidatura ${kind}: ${data.tipo === "agente" ? data.realta : data.nomeArte}`,
          `<p>Nuova candidatura come <strong>${kind}</strong>.</p>
<p>${escapeHtml(data.nome)}${data.nomeArte ? ` (${escapeHtml(data.nomeArte)})` : ""}${data.realta ? `, ${escapeHtml(data.realta)}` : ""}<br>${escapeHtml(data.citta)} ${escapeHtml(data.paese)}<br>${escapeHtml(data.email)}</p>
<p>${data.links.map((l) => `<a href="${escapeHtml(l)}">${escapeHtml(l)}</a>`).join("<br>")}</p>
${data.messaggio ? `<p>${escapeHtml(data.messaggio).replace(/\n/g, "<br>")}</p>` : ""}
<p><a href="${escapeHtml(origin)}/app/admin/candidature">Apri le candidature e rispondi</a></p>`,
        ),
        (() => {
          const m = candidateEmail(data.lingua, "ricevuta", { nome: data.nome });
          return deps.sendEmail(data.email, m.subject, m.html);
        })(),
      ]);
      res.status(201).json({ ok: true, id: ref.id });
    } catch (error) {
      fail(res, error, "candidatura");
    }
  });

  // ---- Amministrazione -----------------------------------------------------------------
  app.get("/api/candidature", adminOnly, async (_req, res) => {
    try {
      const snap = await candidature().orderBy("createdAt", "desc").limit(300).get();
      const rows = await Promise.all(
        snap.docs.map(async (d) => {
          const c = d.data();
          let contratto: any = null;
          if (c.contrattoQuadroId) {
            const k = (await db().collection("contratti").doc(String(c.contrattoQuadroId)).get()).data();
            if (k) contratto = { id: c.contrattoQuadroId, stato: k.stato, firme: Object.fromEntries(Object.entries(k.firme || {}).map(([r, s]: any) => [r, Boolean(s)])), documentoHash: k.documentoHash };
          }
          const { invito, ip, ...rest } = c;
          return { id: d.id, ...rest, invitoScadeIl: invito?.scadeIl || null, invitoUsatoAt: invito?.usatoAt || null, contratto };
        }),
      );
      res.setHeader("Cache-Control", "no-store");
      res.json(rows);
    } catch (error) {
      fail(res, error, "elenco candidature");
    }
  });

  const sendInvite = async (id: string, c: any, messaggio = "") => {
    const link = newSigningToken(INVITE_DAYS);
    await candidature().doc(id).update({
      invito: { tokenHash: link.tokenHash, scadeIl: link.tokenExpiresAt, inviatoAt: new Date().toISOString() },
      updatedAt: new Date().toISOString(),
    });
    const m = candidateEmail(c.lingua, "approvata", { nome: c.nome, link: `${deps.siteOrigin()}/invito/${link.token}`, messaggio });
    await deps.sendEmail(c.email, m.subject, m.html);
  };

  app.post("/api/candidature/:id/decisione", adminOnly, async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const ref = candidature().doc(String(req.params.id));
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: "Candidatura non trovata" });
      const c = snap.data() as any;
      const esito = req.body?.esito === "approvata" ? "approvata" : req.body?.esito === "rifiutata" ? "rifiutata" : "";
      if (!esito) return res.status(400).json({ error: "Esito non valido" });
      if (c.stato !== "nuova") return res.status(409).json({ error: "Candidatura già decisa" });
      const messaggio = String(req.body?.messaggio || "").trim().slice(0, 2000);
      await ref.update({ stato: esito, decisaAt: new Date().toISOString(), decisaDa: user.uid, messaggioDecisione: messaggio, updatedAt: new Date().toISOString() });
      if (esito === "approvata") {
        await sendInvite(ref.id, c, messaggio);
      } else {
        const m = candidateEmail(c.lingua, "rifiutata", { nome: c.nome, messaggio });
        await deps.sendEmail(c.email, m.subject, m.html);
      }
      res.json({ ok: true, stato: esito });
    } catch (error) {
      fail(res, error, "decisione");
    }
  });

  app.post("/api/candidature/:id/reinvia", adminOnly, async (req, res) => {
    try {
      const ref = candidature().doc(String(req.params.id));
      const c = (await ref.get()).data() as any;
      if (!c) return res.status(404).json({ error: "Candidatura non trovata" });
      if (c.stato !== "approvata") return res.status(409).json({ error: "La candidatura non è approvata" });
      if (c.invito?.usatoAt) return res.status(409).json({ error: "L'invito è già stato usato" });
      await sendInvite(ref.id, c);
      res.json({ ok: true });
    } catch (error) {
      fail(res, error, "reinvio invito");
    }
  });

  // ---- Invito ---------------------------------------------------------------------------
  const findInvite = async (token: string) => {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    const snap = await candidature().where("invito.tokenHash", "==", sha256(token)).limit(1).get();
    const d = snap.docs[0];
    if (!d) return null;
    const c = d.data() as any;
    if (c.stato !== "approvata") return null;
    if (c.invito?.scadeIl && new Date(c.invito.scadeIl).getTime() < Date.now()) return null;
    return { id: d.id, ref: d.ref, c };
  };

  app.get("/api/inviti/:token", tokenLimited, async (req, res) => {
    try {
      const found = await findInvite(String(req.params.token));
      if (!found) return res.status(404).json({ error: "Invito non valido o scaduto" });
      res.setHeader("Cache-Control", "no-store");
      res.json({ tipo: found.c.tipo, nome: found.c.nome, nomeArte: found.c.nomeArte || "", realta: found.c.realta || "", email: found.c.email, usato: Boolean(found.c.invito?.usatoAt) });
    } catch (error) {
      fail(res, error, "lettura invito");
    }
  });

  /** Crea il contratto quadro e invia i link di firma a candidato e Naito. */
  const createQuadro = async (uid: string, email: string, c: any, candidaturaId: string) => {
    const tipo: TipoQuadro = c.tipo === "agente" ? "accordo_quadro" : "fai_da_te";
    const templates = await db().collection("contratti_testi").where("tipo", "==", tipo).where("attivo", "==", true).limit(1).get();
    if (templates.empty) throw new Error(`Nessun testo attivo per ${tipo}`);
    const template = templates.docs[0];
    const tpl = template.data() as any;
    const values: Record<string, string> = {
      "naito.nome": NAITO.nome,
      "naito.indirizzo": NAITO.indirizzo,
      "naito.numeroImpresa": NAITO.numeroImpresa || "in attesa di iscrizione",
      "naito.email": NAITO.email,
      "artista.nome": c.nome,
      "artista.nomeArte": c.nomeArte || "",
      "artista.paese": [c.citta, c.paese].filter(Boolean).join(", "),
      "artista.email": email,
      "agente.nome": c.nome,
      "agente.realta": c.realta || "",
      "agente.indirizzo": c.citta || "",
      "agente.paese": c.paese || "",
      "agente.datiFiscali": "da indicare nel profilo agente",
      "agente.email": email,
    };
    const testo = renderTemplate(String(tpl.testo || ""), values);
    const titolo = tipo === "fai_da_te" ? `Contratto artista: ${c.nomeArte || c.nome}` : `Accordo quadro agente: ${c.realta || c.nome}`;
    const ruolo = tipo === "fai_da_te" ? "artista" : "agente";
    const own = newSigningToken(SIGN_DAYS);
    const naito = newSigningToken(SIGN_DAYS);
    const firmatari: ContractParty[] = [
      { ruolo: "tagtales", nome: "Tag Tales Gallery by Brignole", email: SUPER_ADMIN_EMAIL },
      { ruolo, nome: c.nome, email, uid, tokenHash: own.tokenHash, tokenExpiresAt: own.tokenExpiresAt },
      { ruolo: "naito", nome: NAITO.nome, email: NAITO.email, tokenHash: naito.tokenHash, tokenExpiresAt: naito.tokenExpiresAt },
    ];
    const now = new Date().toISOString();
    const ref = await db().collection("contratti").add({
      tipo,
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
      titolareUid: uid,
      candidaturaId,
      ...(tipo === "fai_da_te" ? { artistaId: uid, artistaEmail: email } : { agenteId: uid }),
      tokenHashes: [own.tokenHash, naito.tokenHash],
      lingua: c.lingua || "en",
      createdAt: now,
      createdBy: uid,
    });
    const origin = deps.siteOrigin();
    const mine = candidateEmail(c.lingua, "firma", { nome: c.nome, titolo, link: `${origin}/firma/${own.token}?lang=${c.lingua || "en"}` });
    const forNaito = candidateEmail("it", "firma", { nome: "Luna", titolo, link: `${origin}/firma/${naito.token}?lang=it` });
    await Promise.allSettled([deps.sendEmail(email, mine.subject, mine.html), deps.sendEmail(NAITO.email, forNaito.subject, forNaito.html)]);
    return ref.id;
  };

  app.post("/api/inviti/:token/accetta", tokenLimited, signedIn, async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const found = await findInvite(String(req.params.token));
      if (!found) return res.status(404).json({ error: "Invito non valido o scaduto" });
      const { c, ref } = found;
      if (c.invito?.usatoAt && c.invito?.usatoDa !== user.uid) return res.status(409).json({ error: "Invito già usato da un altro account" });
      if (user.isAdmin) return res.status(409).json({ error: "Esci dall'account amministratore per accettare l'invito" });

      const usersRef = db().collection("users").doc(user.uid);
      const existing = (await usersRef.get()).data() || {};
      if (existing.contrattoQuadroId) return res.json({ ok: true, contrattoId: existing.contrattoQuadroId });

      const now = new Date().toISOString();
      const role = c.tipo === "agente" ? "agente" : "artist";
      const email = user.email || c.email;
      await usersRef.set(
        {
          uid: user.uid,
          email,
          fullName: c.nome,
          role,
          candidaturaId: found.id,
          createdAt: existing.createdAt || now,
          language: c.lingua || "en",
          updatedAt: now,
        },
        { merge: true },
      );
      if (c.tipo === "agente") {
        await db().collection("agenti").doc(user.uid).set(
          {
            nome: c.nome,
            nomeRealta: c.realta || "",
            paese: c.paese || "",
            citta: c.citta || "",
            email,
            linkInstagram: c.links?.[0] || "",
            stato: "candidato",
            fiducia: false,
            createdAt: now,
            updatedAt: now,
          },
          { merge: true },
        );
      } else {
        const writerRef = db().collection("scrittori").doc(user.uid);
        if (!(await writerRef.get()).exists) {
          await writerRef.set({
            uid: user.uid,
            nickname: c.nomeArte || c.nome,
            nomeCompleto: c.nome,
            emailContatto: email,
            paese: c.paese || "",
            citta: c.citta || "",
            instagram: (c.links || []).find((l: string) => /instagram\.com/i.test(l)) || "",
            slug: await uniqueSlug(db(), c.nomeArte || c.nome),
            published: false,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
      const contrattoId = await createQuadro(user.uid, email, c, found.id);
      await usersRef.update({ contrattoQuadroId: contrattoId });
      if (c.tipo === "agente") await db().collection("agenti").doc(user.uid).update({ accordoQuadroId: contrattoId });
      await ref.update({ invito: { ...c.invito, usatoAt: now, usatoDa: user.uid }, contrattoQuadroId: contrattoId, uid: user.uid, updatedAt: now });
      res.status(201).json({ ok: true, contrattoId });
    } catch (error) {
      fail(res, error, "accettazione invito");
    }
  });

  // ---- Contratto quadro dell'utente ------------------------------------------------------
  app.get("/api/quadro/mio", signedIn, async (_req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const u = (await db().collection("users").doc(user.uid).get()).data() || {};
      if (u.esenteContrattoQuadro === true) return res.json({ stato: "esente" });
      if (!u.contrattoQuadroId) return res.json({ stato: "assente" });
      const c = (await db().collection("contratti").doc(String(u.contrattoQuadroId)).get()).data();
      if (!c) return res.json({ stato: "assente" });
      const mine = (c.firmatari || []).find((p: any) => p.uid === user.uid);
      res.setHeader("Cache-Control", "no-store");
      res.json({
        id: u.contrattoQuadroId,
        tipo: c.tipo,
        stato: c.stato,
        titolo: c.titolo,
        email: mine?.email || "",
        firme: Object.fromEntries(Object.entries(c.firme || {}).map(([r, s]) => [r, Boolean(s)])),
      });
    } catch (error) {
      fail(res, error, "stato contratto quadro");
    }
  });

  /**
   * Account nati prima delle candidature (writer o agenti già presenti): chiedono da soli il contratto
   * quadro dall'area riservata. Il contratto arriva via email come per i nuovi iscritti.
   */
  // ---- L'agente aggiunge un artista: la scheda writer si crea e si collega a lui da sola -------------
  // Niente collegamento manuale da Tag Tales. All'account dell'artista la scheda si collega quando firma il contratto di mostra.
  app.post("/api/agente/artisti", signedIn, rateLimit(20, 60 * 60 * 1000), async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const u = (await db().collection("users").doc(user.uid).get()).data() || {};
      if (!["agente", "agent"].includes(String(u.role || ""))) return res.status(403).json({ error: "Solo per agenti" });
      const nickname = clean(req.body?.nickname, 80);
      const nomeCompleto = clean(req.body?.nomeCompleto, 120);
      const email = clean(req.body?.email, 200).toLowerCase();
      if (!nickname || !nomeCompleto || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Servono nome d'arte, nome e cognome, email valida", code: "campi" });
      }
      const now = new Date().toISOString();
      const ownEmail = String(user.email || "").trim().toLowerCase();
      const isSelf = Boolean(ownEmail && email === ownEmail);

      // 1. Cerca scheda writer per emailContatto oppure tramite account in users (se emailContatto mancava o aveva maiuscole).
      let existing = (await db().collection("scrittori").where("emailContatto", "==", email).limit(1).get()).docs[0] || null;
      if (!existing) {
        const userByEmail = await db().collection("users").where("email", "==", email).limit(1).get();
        if (!userByEmail.empty) {
          const matchedUid = userByEmail.docs[0].id;
          const byUid = await db().collection("scrittori").where("uid", "==", matchedUid).limit(1).get();
          if (!byUid.empty) {
            existing = byUid.docs[0];
          } else {
            const byId = await db().collection("scrittori").doc(matchedUid).get();
            if (byId.exists) existing = byId as any;
          }
        }
      }

      if (existing) {
        const w = existing.data() || {};
        if (w.agenteId && w.agenteId !== user.uid) return res.status(409).json({ error: "Questo artista è già collegato a un altro agente", code: "altro_agente" });
        if (w.agenteId === user.uid) return res.json({ id: existing.id, nickname: w.nickname, gia: true });
        const agenteNome = await agentName(user.uid, u);
        if (isSelf) {
          await existing.ref.update({
            uid: user.uid,
            agenteId: user.uid,
            agenteNome,
            agenteDal: now,
            published: true,
            updatedAt: now,
          });
          return res.json({ id: existing.id, nickname: w.nickname || nickname, self: true });
        }
        // Scheda già esistente senza agente (per esempio un artista fai da te): non la si prende in automatico,
        // si manda un invito che l'artista accetta dalla sua area.
        const artistUid = await writerAccount(existing.id, w);
        if (!artistUid) return res.status(409).json({ error: "Questo artista ha già una scheda su Tag Tales: scrivi a tagtales@brignole.ch", code: "esiste" });
        const richiesta = db().collection("richieste_agente").doc(`${existing.id}_${user.uid}`);
        const prev = (await richiesta.get()).data();
        if (prev?.stato === "in_attesa") return res.status(202).json({ id: existing.id, invito: true, gia: true });
        await richiesta.set({ scrittoreId: existing.id, artistaUid: artistUid, agenteId: user.uid, agenteNome, nickname: w.nickname || "", stato: "in_attesa", createdAt: now, updatedAt: now });
        const artist = (await db().collection("users").doc(artistUid).get()).data() || {};
        const to = String(artist.email || w.emailContatto || "");
        if (to) {
          const m = agentLinkEmail(artist.language, "invito", { nome: String(w.nickname || artist.displayName || ""), altro: agenteNome, link: `${deps.siteOrigin()}/app` });
          await deps.sendEmail(to, m.subject, m.html).catch((e) => console.warn("Email invito agente:", e?.message || e));
        }
        return res.status(202).json({ id: existing.id, invito: true });
      }

      // 2. Controllo anti-doppione sul nome d'arte (case-insensitive): evita di creare un doppione se l'agente ha usato un'email diversa.
      const normalizedNick = nickname.toLowerCase();
      const allWritersSnap = await db().collection("scrittori").select("nickname", "slug").get();
      const nickCollision = allWritersSnap.docs.find((d) => {
        const data = d.data() || {};
        return String(data.nickname || "").trim().toLowerCase() === normalizedNick;
      });
      if (nickCollision) {
        return res.status(409).json({
          error: "Esiste già un writer con questo nome d'arte su Tag Tales: verifica di aver inserito la stessa email con cui è registrato, oppure scrivi a tagtales@brignole.ch.",
          code: "nome_esistente",
        });
      }
      const agenteNome = await agentName(user.uid, u);
      const ref = await db().collection("scrittori").add({
        ...(isSelf ? { uid: user.uid, agenteDal: now } : {}),
        nickname,
        nomeCompleto,
        emailContatto: email,
        paese: clean(req.body?.paese, 80),
        citta: clean(req.body?.citta, 80),
        agenteId: user.uid,
        agenteNome,
        slug: await uniqueSlug(db(), nickname),
        published: isSelf,
        creatoDaAgente: true,
        createdAt: now,
        updatedAt: now,
      });
      res.status(201).json({ id: ref.id, nickname, ...(isSelf ? { self: true } : {}) });
    } catch (error) {
      fail(res, error, "nuovo artista");
    }
  });

  // Agente che è anche writer: attiva o collega la propria scheda writer (appare sia come agente che come writer).
  app.post("/api/agente/mio-writer", signedIn, rateLimit(20, 60 * 60 * 1000), async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const u = (await db().collection("users").doc(user.uid).get()).data() || {};
      if (!["agente", "agent"].includes(String(u.role || ""))) return res.status(403).json({ error: "Solo per agenti" });
      const nickname = clean(req.body?.nickname, 80);
      const nomeCompleto = clean(req.body?.nomeCompleto || u.displayName || "", 120);
      if (!nickname || !nomeCompleto) {
        return res.status(400).json({ error: "Servono nome d'arte e nome completo", code: "campi" });
      }
      const now = new Date().toISOString();
      const email = String(user.email || u.email || "").trim().toLowerCase();
      const agenteNome = await agentName(user.uid, u);
      const profileFields = {
        nickname,
        nomeCompleto,
        paese: clean(req.body?.paese, 80),
        citta: clean(req.body?.citta, 80),
        bio: String(req.body?.bio || "").trim().slice(0, 2000),
        fotoProfilo: clean(req.body?.fotoProfilo, 500),
        linkInstagram: clean(req.body?.linkInstagram, 200),
        sitoWeb: clean(req.body?.sitoWeb, 200),
      };

      const byUid = await db().collection("scrittori").where("uid", "==", user.uid).limit(1).get();
      const byEmail = byUid.empty && email
        ? await db().collection("scrittori").where("emailContatto", "==", email).limit(1).get()
        : null;
      const existing = !byUid.empty ? byUid.docs[0] : byEmail && !byEmail.empty ? byEmail.docs[0] : null;

      if (existing) {
        const w = existing.data();
        if (w.agenteId && w.agenteId !== user.uid) {
          return res.status(409).json({ error: "Questa scheda writer è già collegata a un altro agente", code: "altro_agente" });
        }
        await existing.ref.update({
          ...profileFields,
          uid: user.uid,
          agenteId: user.uid,
          agenteNome,
          agenteDal: w.agenteDal || now,
          published: true,
          updatedAt: now,
        });
        return res.json({ id: existing.id, ...profileFields });
      }

      const ref = await db().collection("scrittori").add({
        ...profileFields,
        uid: user.uid,
        emailContatto: email,
        agenteId: user.uid,
        agenteNome,
        agenteDal: now,
        slug: await uniqueSlug(db(), nickname),
        published: true,
        creatoDaAgente: true,
        createdAt: now,
        updatedAt: now,
      });
      res.status(201).json({ id: ref.id, ...profileFields });
    } catch (error) {
      fail(res, error, "mio writer agente");
    }
  });

  // Agente che è anche writer: aggiorna la propria scheda writer (bio, foto, tag, social).
  app.patch("/api/agente/mio-writer", signedIn, rateLimit(40, 60 * 60 * 1000), async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const u = (await db().collection("users").doc(user.uid).get()).data() || {};
      if (!["agente", "agent"].includes(String(u.role || ""))) return res.status(403).json({ error: "Solo per agenti" });
      const snap = await db().collection("scrittori").where("uid", "==", user.uid).where("agenteId", "==", user.uid).limit(1).get();
      if (snap.empty) return res.status(404).json({ error: "Scheda writer personale non trovata" });
      const target = snap.docs[0];
      const nickname = clean(req.body?.nickname, 80);
      const nomeCompleto = clean(req.body?.nomeCompleto, 120);
      if (!nickname || !nomeCompleto) return res.status(400).json({ error: "Servono nome d'arte e nome completo" });
      const updates = {
        nickname,
        nomeCompleto,
        paese: clean(req.body?.paese, 80),
        citta: clean(req.body?.citta, 80),
        bio: String(req.body?.bio || "").trim().slice(0, 2000),
        fotoProfilo: clean(req.body?.fotoProfilo, 500),
        linkInstagram: clean(req.body?.linkInstagram, 200),
        sitoWeb: clean(req.body?.sitoWeb, 200),
        updatedAt: new Date().toISOString(),
      };
      await target.ref.update(updates);
      res.json({ id: target.id, ...updates });
    } catch (error) {
      fail(res, error, "aggiorna mio writer agente");
    }
  });

  // L'artista risponde all'invito di un agente.
  app.post("/api/agente/richieste/:id/risposta", signedIn, rateLimit(20, 60 * 60 * 1000), async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const ref = db().collection("richieste_agente").doc(String(req.params.id));
      const r = (await ref.get()).data();
      if (!r || r.artistaUid !== user.uid) return res.status(404).json({ error: "Invito non trovato" });
      if (r.stato !== "in_attesa") return res.status(409).json({ error: "Invito già chiuso", code: "chiuso" });
      const accetta = req.body?.accetta === true;
      const now = new Date().toISOString();
      const writerRef = db().collection("scrittori").doc(String(r.scrittoreId));
      if (accetta) {
        const ok = await db().runTransaction(async (tx) => {
          const w = (await tx.get(writerRef)).data();
          if (!w || w.agenteId) return false;
          tx.update(writerRef, { agenteId: r.agenteId, agenteNome: r.agenteNome || "", agenteDal: now, updatedAt: now });
          tx.update(ref, { stato: "accettata", rispostaAt: now, updatedAt: now });
          return true;
        });
        if (!ok) return res.status(409).json({ error: "Hai già un agente: prima chiudi la collaborazione attuale", code: "ha_agente" });
        // Gli altri inviti in attesa per lo stesso artista non valgono più.
        const others = await db().collection("richieste_agente").where("scrittoreId", "==", r.scrittoreId).where("stato", "==", "in_attesa").get();
        await Promise.all(others.docs.map((d) => d.ref.update({ stato: "superata", updatedAt: now })));
      } else {
        await ref.update({ stato: "rifiutata", rispostaAt: now, updatedAt: now });
      }
      const agent = (await db().collection("users").doc(String(r.agenteId)).get()).data() || {};
      const to = String(agent.email || "");
      if (to) {
        const m = agentLinkEmail(agent.language, accetta ? "accettato" : "rifiutato", { nome: String(r.agenteNome || ""), altro: String(r.nickname || ""), link: `${deps.siteOrigin()}/app` });
        await deps.sendEmail(to, m.subject, m.html).catch((e) => console.warn("Email risposta invito:", e?.message || e));
      }
      res.json({ ok: true, stato: accetta ? "accettata" : "rifiutata" });
    } catch (error) {
      fail(res, error, "risposta invito agente");
    }
  });

  // Artista o agente chiudono la collaborazione. Le mostre già firmate non cambiano finché l'artista non chiede di spostarle (art. 10.2).
  app.post("/api/scrittori/:id/separa", signedIn, rateLimit(10, 60 * 60 * 1000), async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const writerRef = db().collection("scrittori").doc(String(req.params.id));
      const w = (await writerRef.get()).data();
      if (!w || !w.agenteId) return res.status(404).json({ error: "Nessuna collaborazione da chiudere" });
      const artistUid = await writerAccount(writerRef.id, w);
      const byArtist = Boolean(artistUid && artistUid === user.uid);
      const byAgent = w.agenteId === user.uid;
      if (!byArtist && !byAgent && !user.isAdmin) return res.status(403).json({ error: "Non puoi chiudere questa collaborazione" });
      const now = new Date().toISOString();
      const agenteId = String(w.agenteId);
      const agenteNome = String(w.agenteNome || (await agentName(agenteId)));
      await writerRef.update({
        agenteId: FieldValue.delete(),
        agenteNome: FieldValue.delete(),
        agenteDal: FieldValue.delete(),
        agentiPrecedenti: FieldValue.arrayUnion({ agenteId, agenteNome, dal: String(w.agenteDal || w.createdAt || ""), fino: now, chiusaDa: byArtist ? "artista" : byAgent ? "agente" : "admin" }),
        updatedAt: now,
      });
      const origin = deps.siteOrigin();
      const notify = async (uid: string | null, nome: string, altro: string) => {
        if (!uid) return;
        const p = (await db().collection("users").doc(uid).get()).data() || {};
        if (!p.email) return;
        const m = agentLinkEmail(p.language, "separazione", { nome, altro, link: `${origin}/app` });
        await deps.sendEmail(String(p.email), m.subject, m.html).catch((e) => console.warn("Email separazione:", e?.message || e));
      };
      await Promise.allSettled([
        byAgent ? notify(artistUid, String(w.nickname || ""), agenteNome) : Promise.resolve(),
        byArtist || user.isAdmin ? notify(agenteId, agenteNome, String(w.nickname || "")) : Promise.resolve(),
        deps.sendEmail(SUPER_ADMIN_EMAIL, `Collaborazione chiusa: ${String(w.nickname || writerRef.id)} e ${agenteNome}`, `<p>La collaborazione tra <strong>${escapeHtml(String(w.nickname || writerRef.id))}</strong> e <strong>${escapeHtml(agenteNome)}</strong> è stata chiusa da ${byArtist ? "l'artista" : byAgent ? "l'agente" : "un amministratore"}. Le mostre già firmate restano all'agente; l'artista può chiedere di spostarle (articolo 10.2 del contratto di mostra).</p>`),
      ]);
      res.json({ ok: true });
    } catch (error) {
      fail(res, error, "separazione artista agente");
    }
  });

  app.post("/api/quadro/richiedi", signedIn, rateLimit(5, 60 * 60 * 1000), async (_req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const usersRef = db().collection("users").doc(user.uid);
      const u = (await usersRef.get()).data() || {};
      if (u.contrattoQuadroId) return res.json({ ok: true, contrattoId: u.contrattoQuadroId, email: user.email });
      if (u.esenteContrattoQuadro === true) return res.status(409).json({ error: "Account già abilitato" });
      const role = String(u.role || "");
      const agente = ["agente", "agent"].includes(role);
      if (!agente && !["artist", "artista", "writer"].includes(role)) return res.status(403).json({ error: "Ruolo non previsto" });
      const writer = agente ? {} : (await db().collection("scrittori").doc(user.uid).get()).data() || {};
      const scheda = agente ? (await db().collection("agenti").doc(user.uid).get()).data() || {} : {};
      const nome = String(scheda.nome || u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" ") || writer.nomeCompleto || user.email);
      const c = {
        tipo: agente ? "agente" : "writer",
        nome,
        nomeArte: String(u.artistName || writer.nickname || ""),
        realta: String(scheda.nomeRealta || ""),
        paese: String(scheda.paese || u.country || writer.paese || ""),
        citta: String(scheda.citta || u.city || writer.citta || ""),
        lingua: String(u.language || "it").toLowerCase(),
      };
      const contrattoId = await createQuadro(user.uid, user.email, c, "");
      await usersRef.update({ contrattoQuadroId: contrattoId });
      if (agente) await db().collection("agenti").doc(user.uid).set({ accordoQuadroId: contrattoId }, { merge: true });
      res.status(201).json({ ok: true, contrattoId, email: user.email });
    } catch (error) {
      fail(res, error, "richiesta contratto quadro");
    }
  });

  app.post("/api/quadro/reinvia-link", signedIn, rateLimit(5, 60 * 60 * 1000), async (_req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const u = (await db().collection("users").doc(user.uid).get()).data() || {};
      if (!u.contrattoQuadroId) return res.status(404).json({ error: "Nessun contratto" });
      const ref = db().collection("contratti").doc(String(u.contrattoQuadroId));
      const c = (await ref.get()).data() as any;
      const idx = (c?.firmatari || []).findIndex((p: any) => p.uid === user.uid);
      if (!c || idx < 0) return res.status(404).json({ error: "Nessun contratto" });
      const party = c.firmatari[idx];
      if (c.firme?.[party.ruolo]) return res.status(409).json({ error: "Hai già firmato" });
      const link = newSigningToken(SIGN_DAYS);
      const firmatari = c.firmatari.map((p: any, i: number) => (i === idx ? { ...p, tokenHash: link.tokenHash, tokenExpiresAt: link.tokenExpiresAt } : p));
      const tokenHashes = [...(c.tokenHashes || []).filter((h: string) => h !== party.tokenHash), link.tokenHash];
      await ref.update({ firmatari, tokenHashes, updatedAt: new Date().toISOString() });
      const m = candidateEmail(party.ruolo === "naito" ? "it" : c.lingua || "en", "firma", { nome: party.nome, titolo: c.titolo, link: `${deps.siteOrigin()}/firma/${link.token}?lang=${party.ruolo === "naito" ? "it" : c.lingua || "en"}` });
      await deps.sendEmail(party.email, m.subject, m.html);
      res.json({ ok: true, email: party.email });
    } catch (error) {
      fail(res, error, "reinvio link di firma");
    }
  });

  // ---- Invio della mostra fai da te con conferma elettronica dell'Allegato A ---------------
  app.post("/api/mostre/:id/invia-fai-da-te", signedIn, async (req, res) => {
    try {
      const user = res.locals.user as RequestUser;
      const mostraRef = db().collection("mostre").doc(String(req.params.id));
      const mostra = (await mostraRef.get()).data() as any;
      if (!mostra) return res.status(404).json({ error: "Mostra non trovata" });
      if (mostra.creatoDa !== user.uid || mostra.formula !== "fai_da_te") return res.status(403).json({ error: "Non è una tua mostra fai da te" });
      if ((mostra.statoFlusso || "bozza") !== "bozza") return res.status(409).json({ error: "La mostra è già stata inviata" });
      if (!(await quadroFirmato(db(), user.uid))) return res.status(409).json({ error: "Prima serve il contratto artista firmato", code: "quadro" });
      if (req.body?.accetto !== true) return res.status(400).json({ error: "Serve la conferma esplicita" });
      const nome = clean(req.body?.nome, 120);
      if (!nome) return res.status(400).json({ error: "Scrivi nome e cognome" });
      // Le misure delle immagini si leggono dai file su Storage; se un file non si riesce a leggere, quella opera non viene bloccata.
      const measured = await withMeasuredSizes(Array.isArray(mostra.opereContratto) ? mostra.opereContratto : []);
      const sizeKey = /^(print|print-large|apparel-size|apparel-png):(\d+)$/;
      const problems = validateMostraForSubmit({ ...mostra, opereContratto: measured.opere }).filter((p) => {
        const m = p.match(sizeKey);
        return !(m && measured.unmeasured.includes(Number(m[2])));
      });
      if (problems.length) return res.status(409).json({ error: "La mostra non è completa", problemi: problems });

      const u = (await db().collection("users").doc(user.uid).get()).data() || {};
      const contrattoId = String(u.contrattoQuadroId || "esente");
      const testo = allegatoFaiDaTe(mostraRef.id, mostra);
      const now = new Date().toISOString();
      const conferma = { nome, email: user.email, uid: user.uid, confermatoAt: now, ip: clientIp(req), userAgent: String(req.header("user-agent") || "").slice(0, 300) };
      const hash = sha256(testo);
      await db().collection("contratti").doc(contrattoId).collection("allegati").doc(mostraRef.id).set({ mostraId: mostraRef.id, testo, documentoHash: hash, conferma });
      await mostraRef.update({ statoFlusso: "inviata", inviataAt: now, updatedAt: now, allegatoA: { contrattoId, documentoHash: hash, confermatoAt: now } });
      await deps.sendEmail(
        SUPER_ADMIN_EMAIL,
        `Mostra fai da te da approvare: ${mostra.titolo || mostraRef.id}`,
        `<p>${escapeHtml(nome)} ha inviato la mostra <strong>${escapeHtml(mostra.titolo || mostraRef.id)}</strong> e confermato l'elenco delle opere.</p><p><a href="${escapeHtml(deps.siteOrigin())}/app/admin/exhibitions">Apri le mostre da approvare</a></p>`,
      ).catch(() => {});
      res.json({ ok: true, statoFlusso: "inviata" });
    } catch (error) {
      fail(res, error, "invio fai da te");
    }
  });
}

/** Avvisi quando cambia lo stato di un contratto quadro (chiamato dalle rotte di firma). */
export async function notifyQuadroStatus(deps: OnboardingDeps, contract: any, stato: string) {
  if (!["fai_da_te", "accordo_quadro"].includes(contract?.tipo)) return;
  const origin = deps.siteOrigin();
  if (stato === "pronto_per_invio") {
    await deps
      .sendEmail(
        SUPER_ADMIN_EMAIL,
        `Da firmare per Tag Tales: ${contract.titolo}`,
        `<p>Hanno firmato tutti tranne Tag Tales: <strong>${escapeHtml(contract.titolo)}</strong>.</p><p><a href="${escapeHtml(origin)}/app/admin/candidature">Apri le candidature e firma</a></p>`,
      )
      .catch(() => {});
  }
  if (stato === "firmato") {
    const party = (contract.firmatari || []).find((p: any) => p.uid && p.uid === contract.titolareUid);
    if (!party) return;
    const m = candidateEmail(contract.lingua || "en", "pronto", { nome: party.nome, link: `${origin}/app/mostre` });
    await deps.sendEmail(party.email, m.subject, m.html).catch(() => {});
    if (contract.tipo === "accordo_quadro") {
      const uid = String(contract.titolareUid);
      const now = new Date().toISOString();
      await deps.getDb().collection("agenti").doc(uid).set({ stato: "attivo", accordoQuadroFirmatoAt: now }, { merge: true });
      // Con l'accordo firmato la scheda pubblica compare nella pagina Agenti.
      const a = (await deps.getDb().collection("agenti").doc(uid).get()).data() || {};
      await deps.getDb().collection("agenti_pubblici").doc(uid).set(
        { uid, nome: a.nome || "", realta: a.nomeRealta || "", paese: a.paese || "", citta: a.citta || "", instagram: a.linkInstagram || "", visibile: true, createdAt: now, updatedAt: now },
        { merge: true },
      );
    }
  }
}
