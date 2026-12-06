/**
 * Testi delle email legate a candidature e contratti, nelle cinque lingue del sito.
 * Si scrive a ciascuno nella sua lingua: quella della candidatura o quella impostata nell'area riservata.
 */
export const INVITE_DAYS = 30;
export const SIGN_DAYS = 21;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const EMAIL_LANGS = ["it", "en", "fr", "de", "es"] as const;
type EmailLang = (typeof EMAIL_LANGS)[number];
export const emailLang = (lingua: unknown): EmailLang =>
  EMAIL_LANGS.includes(String(lingua) as EmailLang) ? (String(lingua) as EmailLang) : "en";

/** Titolo del contratto nella lingua di chi riceve l'email (il titolo salvato resta in italiano). */
export function localizeContractTitle(titolo: string, lingua: unknown): string {
  const l = emailLang(lingua);
  const prefixes: Record<string, Record<EmailLang, string>> = {
    "Contratto artista:": { it: "Contratto artista:", en: "Artist contract:", fr: "Contrat d'artiste :", de: "Künstlervertrag:", es: "Contrato de artista:" },
    "Accordo quadro agente:": { it: "Accordo quadro agente:", en: "Agent framework agreement:", fr: "Accord-cadre d'agent :", de: "Rahmenvertrag Agent:", es: "Acuerdo marco de agente:" },
    "Contratto di mostra:": { it: "Contratto di mostra:", en: "Exhibition contract:", fr: "Contrat d'exposition :", de: "Ausstellungsvertrag:", es: "Contrato de exposición:" },
  };
  for (const [it, tr] of Object.entries(prefixes)) if (titolo.startsWith(it)) return tr[l] + titolo.slice(it.length);
  return titolo;
}

type EmailKind = "ricevuta" | "approvata" | "rifiutata" | "firma" | "pronto";

/** Testi delle email al candidato, nelle cinque lingue del sito: si usa la lingua in cui ha scritto la candidatura. */
export function candidateEmail(lingua: string, kind: EmailKind, vars: Record<string, string>) {
  const l = emailLang(lingua);
  const name = escapeHtml(vars.nome || "");
  const link = escapeHtml(vars.link || "");
  const titolo = escapeHtml(localizeContractTitle(vars.titolo || "", l));
  const note = vars.messaggio ? `<p>${escapeHtml(vars.messaggio).replace(/\n/g, "<br>")}</p>` : "";
  const sign = "<p>Tag Tales Gallery</p>";
  const T: Record<EmailLang, Record<EmailKind, [string, string]>> = {
    it: {
      ricevuta: ["Candidatura ricevuta", `<p>Ciao ${name},</p><p>abbiamo ricevuto la tua candidatura a Tag Tales Gallery. Guardiamo i lavori che ci hai indicato e ti rispondiamo via email.</p>`],
      approvata: ["Benvenuto su Tag Tales Gallery", `<p>Ciao ${name},</p><p>la tua candidatura è stata accettata.</p>${note}<p>Da questo link ti registri, firmi il contratto e poi prepari la tua prima mostra:</p><p><a href="${link}">Inizia la registrazione</a></p><p>Il link è personale e vale ${INVITE_DAYS} giorni.</p>`],
      rifiutata: ["La tua candidatura a Tag Tales Gallery", `<p>Ciao ${name},</p><p>grazie per esserti candidato. Per ora non possiamo accogliere la tua candidatura.</p>${note}`],
      firma: [`Contratto da firmare: ${titolo}`, `<p>Ciao ${name},</p><p>ti chiediamo di leggere e firmare il contratto <strong>${titolo}</strong>.</p><p><a href="${link}">Apri il contratto e firma</a></p><p>Il link è personale e vale ${SIGN_DAYS} giorni.</p>`],
      pronto: ["Contratto firmato: puoi preparare la tua mostra", `<p>Ciao ${name},</p><p>il contratto è firmato da tutti. Ora puoi entrare nella tua area riservata e preparare la tua prima mostra.</p><p><a href="${link}">Vai all'area riservata</a></p>`],
    },
    en: {
      ricevuta: ["Application received", `<p>Hi ${name},</p><p>we have received your application to Tag Tales Gallery. We will look at the work you linked and reply by email.</p>`],
      approvata: ["Welcome to Tag Tales Gallery", `<p>Hi ${name},</p><p>your application has been accepted.</p>${note}<p>Use this link to register, sign the contract and then prepare your first show:</p><p><a href="${link}">Start registration</a></p><p>The link is personal and valid for ${INVITE_DAYS} days.</p>`],
      rifiutata: ["Your application to Tag Tales Gallery", `<p>Hi ${name},</p><p>thank you for applying. For now we cannot accept your application.</p>${note}`],
      firma: [`Contract to sign: ${titolo}`, `<p>Hi ${name},</p><p>please read and sign the contract <strong>${titolo}</strong>. You can read it in English; you sign the Italian text, which prevails.</p><p><a href="${link}">Open the contract and sign</a></p><p>The link is personal and valid for ${SIGN_DAYS} days.</p>`],
      pronto: ["Contract signed: you can prepare your show", `<p>Hi ${name},</p><p>the contract has been signed by everyone. You can now log in and prepare your first show.</p><p><a href="${link}">Go to your dashboard</a></p>`],
    },
    fr: {
      ricevuta: ["Candidature reçue", `<p>Salut ${name},</p><p>nous avons bien reçu ta candidature à Tag Tales Gallery. Nous regardons les travaux que tu nous as indiqués et nous te répondons par e-mail.</p>`],
      approvata: ["Bienvenue sur Tag Tales Gallery", `<p>Salut ${name},</p><p>ta candidature a été acceptée.</p>${note}<p>Avec ce lien tu t'inscris, tu signes le contrat puis tu prépares ta première exposition :</p><p><a href="${link}">Commencer l'inscription</a></p><p>Le lien est personnel et valable ${INVITE_DAYS} jours.</p>`],
      rifiutata: ["Ta candidature à Tag Tales Gallery", `<p>Salut ${name},</p><p>merci pour ta candidature. Pour le moment, nous ne pouvons pas l'accepter.</p>${note}`],
      firma: [`Contrat à signer : ${titolo}`, `<p>Salut ${name},</p><p>merci de lire et de signer le contrat <strong>${titolo}</strong>. Tu peux le lire en français ; tu signes le texte italien, qui fait foi.</p><p><a href="${link}">Ouvrir le contrat et signer</a></p><p>Le lien est personnel et valable ${SIGN_DAYS} jours.</p>`],
      pronto: ["Contrat signé : tu peux préparer ton exposition", `<p>Salut ${name},</p><p>le contrat a été signé par tout le monde. Tu peux maintenant te connecter et préparer ta première exposition.</p><p><a href="${link}">Aller à ton espace</a></p>`],
    },
    de: {
      ricevuta: ["Bewerbung erhalten", `<p>Hallo ${name},</p><p>wir haben deine Bewerbung bei Tag Tales Gallery erhalten. Wir schauen uns die angegebenen Arbeiten an und antworten dir per E-Mail.</p>`],
      approvata: ["Willkommen bei Tag Tales Gallery", `<p>Hallo ${name},</p><p>deine Bewerbung wurde angenommen.</p>${note}<p>Über diesen Link registrierst du dich, unterschreibst den Vertrag und bereitest dann deine erste Ausstellung vor:</p><p><a href="${link}">Registrierung starten</a></p><p>Der Link ist persönlich und ${INVITE_DAYS} Tage gültig.</p>`],
      rifiutata: ["Deine Bewerbung bei Tag Tales Gallery", `<p>Hallo ${name},</p><p>danke für deine Bewerbung. Im Moment können wir sie leider nicht annehmen.</p>${note}`],
      firma: [`Vertrag zur Unterschrift: ${titolo}`, `<p>Hallo ${name},</p><p>bitte lies und unterschreibe den Vertrag <strong>${titolo}</strong>. Du kannst ihn auf Deutsch lesen; unterschrieben wird der italienische Text, der massgebend ist.</p><p><a href="${link}">Vertrag öffnen und unterschreiben</a></p><p>Der Link ist persönlich und ${SIGN_DAYS} Tage gültig.</p>`],
      pronto: ["Vertrag unterschrieben: du kannst deine Ausstellung vorbereiten", `<p>Hallo ${name},</p><p>der Vertrag wurde von allen unterschrieben. Du kannst dich jetzt anmelden und deine erste Ausstellung vorbereiten.</p><p><a href="${link}">Zu deinem Bereich</a></p>`],
    },
    es: {
      ricevuta: ["Solicitud recibida", `<p>Hola ${name}:</p><p>hemos recibido tu solicitud para Tag Tales Gallery. Miraremos los trabajos que nos has indicado y te responderemos por email.</p>`],
      approvata: ["Bienvenido a Tag Tales Gallery", `<p>Hola ${name}:</p><p>tu solicitud ha sido aceptada.</p>${note}<p>Con este enlace te registras, firmas el contrato y luego preparas tu primera exposición:</p><p><a href="${link}">Empezar el registro</a></p><p>El enlace es personal y vale ${INVITE_DAYS} días.</p>`],
      rifiutata: ["Tu solicitud a Tag Tales Gallery", `<p>Hola ${name}:</p><p>gracias por presentar tu solicitud. Por ahora no podemos aceptarla.</p>${note}`],
      firma: [`Contrato para firmar: ${titolo}`, `<p>Hola ${name}:</p><p>te pedimos que leas y firmes el contrato <strong>${titolo}</strong>. Puedes leerlo en español; firmas el texto italiano, que es el que prevalece.</p><p><a href="${link}">Abrir el contrato y firmar</a></p><p>El enlace es personal y vale ${SIGN_DAYS} días.</p>`],
      pronto: ["Contrato firmado: ya puedes preparar tu exposición", `<p>Hola ${name}:</p><p>el contrato ya está firmado por todos. Ahora puedes entrar en tu área y preparar tu primera exposición.</p><p><a href="${link}">Ir a tu área</a></p>`],
    },
  };
  const [subject, body] = T[l][kind];
  return { subject, html: body + sign };
}

