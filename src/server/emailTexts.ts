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


type AgentLinkKind = "invito" | "accettato" | "rifiutato" | "separazione" | "spostata" | "fai_da_te";

/**
 * Email sul legame tra artista e agente: invito dell'agente, risposta dell'artista, separazione.
 * vars: nome (destinatario), altro (nome dell'altra parte), mostra (titolo), link (area riservata).
 */
export function agentLinkEmail(lingua: unknown, kind: AgentLinkKind, vars: Record<string, string>) {
  const l = emailLang(lingua);
  const name = escapeHtml(vars.nome || "");
  const other = `<strong>${escapeHtml(vars.altro || "")}</strong>`;
  const a = `<p><a href="${escapeHtml(vars.link || "")}">`;
  const show = `<strong>${escapeHtml(vars.mostra || "")}</strong>`;
  const T: Record<EmailLang, Record<AgentLinkKind, [string, string]>> = {
    it: {
      invito: ["Un agente vuole rappresentarti su Tag Tales", `<p>Ciao ${name},</p><p>${other} ti ha invitato a lavorare con lui come agente su Tag Tales Gallery. Se accetti, le tue prossime mostre potrà prepararle e proporle lui. Le mostre già firmate restano come sono.</p>${a}Rispondi dalla tua area riservata</a></p>`],
      accettato: ["Invito accettato", `<p>Ciao ${name},</p><p>${other} ha accettato il tuo invito: ora puoi preparare le sue mostre.</p>${a}Vai all'area riservata</a></p>`],
      rifiutato: ["Invito non accettato", `<p>Ciao ${name},</p><p>${other} non ha accettato il tuo invito.</p>`],
      separazione: ["Collaborazione chiusa su Tag Tales", `<p>Ciao ${name},</p><p>la collaborazione con ${other} su Tag Tales Gallery è chiusa. Le mostre già firmate restano online fino alla scadenza dei loro contratti. Come prevede il contratto di mostra, il writer può chiedere per iscritto a tagtales@brignole.ch di passarle a un altro agente, alla formula fai da te oppure di chiudere la vendita; le quote maturate fino a quella scelta restano all'agente.</p>`],
      spostata: ["Una tua mostra passa a un altro agente", `<p>Ciao ${name},</p><p>come prevede l'articolo 10.2 del contratto di mostra, il writer ${other} ha scelto di proseguire la mostra ${show} senza di te. Le quote maturate fino a oggi restano tue e vengono pagate come sempre; quelle future non più.</p>`],
      fai_da_te: ["La tua mostra passa alla formula fai da te", `<p>Ciao ${name},</p><p>come hai chiesto, la mostra ${show} prosegue con la formula fai da te, secondo l'articolo 10.2 del contratto di mostra e il tuo contratto artista. Da oggi le quote delle vendite arrivano direttamente a te; quelle maturate prima restano a ${other}.</p>${a}Vai all'area riservata</a></p>`],
    },
    en: {
      invito: ["An agent wants to represent you on Tag Tales", `<p>Hi ${name},</p><p>${other} has invited you to work with them as your agent on Tag Tales Gallery. If you accept, they can prepare and submit your next shows. Shows already signed stay as they are.</p>${a}Reply from your dashboard</a></p>`],
      accettato: ["Invitation accepted", `<p>Hi ${name},</p><p>${other} has accepted your invitation: you can now prepare their shows.</p>${a}Go to your dashboard</a></p>`],
      rifiutato: ["Invitation declined", `<p>Hi ${name},</p><p>${other} has declined your invitation.</p>`],
      separazione: ["Collaboration ended on Tag Tales", `<p>Hi ${name},</p><p>the collaboration with ${other} on Tag Tales Gallery has ended. Shows already signed stay online until their contracts expire. As the exhibition contract provides, the writer can ask in writing at tagtales@brignole.ch to move them to another agent, to the do-it-yourself formula, or to close the sale; shares earned up to that choice remain with the agent.</p>`],
      spostata: ["One of your shows moves to another agent", `<p>Hi ${name},</p><p>as article 10.2 of the exhibition contract provides, the writer ${other} has chosen to continue the show ${show} without you. Shares earned up to today remain yours and are paid as usual; future ones no longer.</p>`],
      fai_da_te: ["Your show moves to the do-it-yourself formula", `<p>Hi ${name},</p><p>as you asked, the show ${show} continues with the do-it-yourself formula, under article 10.2 of the exhibition contract and your artist contract. From today the shares from sales come directly to you; those earned before remain with ${other}.</p>${a}Go to your dashboard</a></p>`],
    },
    fr: {
      invito: ["Un agent veut te représenter sur Tag Tales", `<p>Salut ${name},</p><p>${other} t'invite à travailler avec lui comme agent sur Tag Tales Gallery. Si tu acceptes, il pourra préparer et proposer tes prochaines expositions. Les expositions déjà signées restent telles quelles.</p>${a}Répondre depuis ton espace</a></p>`],
      accettato: ["Invitation acceptée", `<p>Salut ${name},</p><p>${other} a accepté ton invitation : tu peux maintenant préparer ses expositions.</p>${a}Aller à ton espace</a></p>`],
      rifiutato: ["Invitation refusée", `<p>Salut ${name},</p><p>${other} n'a pas accepté ton invitation.</p>`],
      separazione: ["Collaboration terminée sur Tag Tales", `<p>Salut ${name},</p><p>la collaboration avec ${other} sur Tag Tales Gallery est terminée. Les expositions déjà signées restent en ligne jusqu'à l'échéance de leurs contrats. Comme le prévoit le contrat d'exposition, le writer peut demander par écrit à tagtales@brignole.ch de les confier à un autre agent, de passer à la formule autonome ou de clore la vente ; les parts acquises jusqu'à ce choix restent à l'agent.</p>`],
      spostata: ["Une de tes expositions passe à un autre agent", `<p>Salut ${name},</p><p>comme le prévoit l'article 10.2 du contrat d'exposition, le writer ${other} a choisi de poursuivre l'exposition ${show} sans toi. Les parts acquises jusqu'à aujourd'hui restent à toi et sont payées comme d'habitude ; les suivantes non.</p>`],
      fai_da_te: ["Ton exposition passe à la formule autonome", `<p>Salut ${name},</p><p>comme tu l'as demandé, l'exposition ${show} continue avec la formule autonome, selon l'article 10.2 du contrat d'exposition et ton contrat d'artiste. À partir d'aujourd'hui, les parts des ventes te reviennent directement ; celles acquises avant restent à ${other}.</p>${a}Aller à ton espace</a></p>`],
    },
    de: {
      invito: ["Ein Agent möchte dich bei Tag Tales vertreten", `<p>Hallo ${name},</p><p>${other} lädt dich ein, mit ihm als Agent bei Tag Tales Gallery zu arbeiten. Wenn du annimmst, kann er deine nächsten Ausstellungen vorbereiten und einreichen. Bereits unterschriebene Ausstellungen bleiben, wie sie sind.</p>${a}In deinem Bereich antworten</a></p>`],
      accettato: ["Einladung angenommen", `<p>Hallo ${name},</p><p>${other} hat deine Einladung angenommen: Du kannst jetzt die Ausstellungen vorbereiten.</p>${a}Zu deinem Bereich</a></p>`],
      rifiutato: ["Einladung abgelehnt", `<p>Hallo ${name},</p><p>${other} hat deine Einladung nicht angenommen.</p>`],
      separazione: ["Zusammenarbeit bei Tag Tales beendet", `<p>Hallo ${name},</p><p>die Zusammenarbeit mit ${other} bei Tag Tales Gallery ist beendet. Bereits unterschriebene Ausstellungen bleiben bis zum Ende ihrer Verträge online. Wie im Ausstellungsvertrag vorgesehen, kann der Writer schriftlich bei tagtales@brignole.ch verlangen, sie an einen anderen Agenten oder in die Do-it-yourself-Formel zu übertragen oder den Verkauf zu beenden; die bis zu dieser Wahl entstandenen Anteile bleiben beim Agenten.</p>`],
      spostata: ["Eine deiner Ausstellungen geht an einen anderen Agenten", `<p>Hallo ${name},</p><p>wie Artikel 10.2 des Ausstellungsvertrags vorsieht, hat der Writer ${other} entschieden, die Ausstellung ${show} ohne dich fortzuführen. Die bis heute entstandenen Anteile bleiben bei dir und werden wie gewohnt ausgezahlt; künftige nicht mehr.</p>`],
      fai_da_te: ["Deine Ausstellung wechselt in die Do-it-yourself-Formel", `<p>Hallo ${name},</p><p>wie gewünscht wird die Ausstellung ${show} in der Do-it-yourself-Formel fortgeführt, gemäss Artikel 10.2 des Ausstellungsvertrags und deinem Künstlervertrag. Ab heute gehen die Anteile aus den Verkäufen direkt an dich; die vorher entstandenen bleiben bei ${other}.</p>${a}Zu deinem Bereich</a></p>`],
    },
    es: {
      invito: ["Un agente quiere representarte en Tag Tales", `<p>Hola ${name}:</p><p>${other} te ha invitado a trabajar con él como agente en Tag Tales Gallery. Si aceptas, podrá preparar y proponer tus próximas exposiciones. Las exposiciones ya firmadas se quedan como están.</p>${a}Responde desde tu área</a></p>`],
      accettato: ["Invitación aceptada", `<p>Hola ${name}:</p><p>${other} ha aceptado tu invitación: ya puedes preparar sus exposiciones.</p>${a}Ir a tu área</a></p>`],
      rifiutato: ["Invitación rechazada", `<p>Hola ${name}:</p><p>${other} no ha aceptado tu invitación.</p>`],
      separazione: ["Colaboración terminada en Tag Tales", `<p>Hola ${name}:</p><p>la colaboración con ${other} en Tag Tales Gallery ha terminado. Las exposiciones ya firmadas siguen en línea hasta que venzan sus contratos. Como prevé el contrato de exposición, el writer puede pedir por escrito a tagtales@brignole.ch que pasen a otro agente, a la fórmula hazlo tú mismo o que se cierre la venta; las cuotas generadas hasta esa elección siguen siendo del agente.</p>`],
      spostata: ["Una de tus exposiciones pasa a otro agente", `<p>Hola ${name}:</p><p>como prevé el artículo 10.2 del contrato de exposición, el writer ${other} ha decidido continuar la exposición ${show} sin ti. Las cuotas generadas hasta hoy siguen siendo tuyas y se pagan como siempre; las futuras ya no.</p>`],
      fai_da_te: ["Tu exposición pasa a la fórmula hazlo tú mismo", `<p>Hola ${name}:</p><p>como pediste, la exposición ${show} continúa con la fórmula hazlo tú mismo, según el artículo 10.2 del contrato de exposición y tu contrato de artista. Desde hoy las cuotas de las ventas te llegan directamente; las generadas antes siguen siendo de ${other}.</p>${a}Ir a tu área</a></p>`],
    },
  };
  const [subject, body] = T[l][kind];
  return { subject, html: body + "<p>Tag Tales Gallery</p>" };
}
