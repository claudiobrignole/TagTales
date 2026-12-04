"""Testi dell'interfaccia per candidatura, invito e contratto quadro, nelle cinque lingue.
Uso: python3 scripts/i18n-onboarding.py (aggiunge o aggiorna le chiavi in src/locales/*.json)."""
import json

LANGS = ["it", "en", "fr", "de", "es"]

T = {
    "nav.apply": ["Esponi su Tag Tales", "Exhibit on Tag Tales", "Exposer sur Tag Tales", "Auf Tag Tales ausstellen", "Expón en Tag Tales"],
    "nav.applications": ["Candidature", "Applications", "Candidatures", "Bewerbungen", "Candidaturas"],
    "login.applyTab": ["Candidati", "Apply", "Postuler", "Bewerben", "Postúlate"],
    "login.inviteOnly": [
        "Gli account si creano dal link di invito, dopo l'approvazione della candidatura.",
        "Accounts are created from the invitation link, after your application is approved.",
        "Les comptes se créent depuis le lien d'invitation, après l'acceptation de ta candidature.",
        "Konten werden über den Einladungslink erstellt, nachdem deine Bewerbung angenommen wurde.",
        "Las cuentas se crean desde el enlace de invitación, después de que se apruebe tu candidatura.",
    ],
    "apply.seoTitle": ["Esponi su Tag Tales Gallery", "Exhibit on Tag Tales Gallery", "Expose sur Tag Tales Gallery", "Stelle auf Tag Tales Gallery aus", "Expón en Tag Tales Gallery"],
    "apply.seoDescription": [
        "Candidati gratis come writer o come galleria, crew o collettivo: mostre online, stampe e prodotti venduti in tutto il mondo.",
        "Apply for free as a writer or as a gallery, crew or collective: online exhibitions, prints and products sold worldwide.",
        "Postule gratuitement comme writer ou comme galerie, crew ou collectif : expositions en ligne, tirages et produits vendus dans le monde entier.",
        "Bewirb dich kostenlos als Writer oder als Galerie, Crew oder Kollektiv: Online-Ausstellungen, Drucke und Produkte, weltweit verkauft.",
        "Postúlate gratis como writer o como galería, crew o colectivo: exposiciones online, láminas y productos vendidos en todo el mundo.",
    ],
    "apply.title": ["Esponi su Tag Tales", "Exhibit on Tag Tales", "Expose sur Tag Tales", "Stell auf Tag Tales aus", "Expón en Tag Tales"],
    "apply.intro": [
        "Esporre è gratis. Mostraci i tuoi lavori: se sono in linea con la galleria ti mandiamo un link per registrarti, firmare il contratto e caricare le opere.",
        "Exhibiting is free. Show us your work: if it fits the gallery, we send you a link to register, sign the contract and upload your pieces.",
        "Exposer est gratuit. Montre-nous ton travail : s'il correspond à la galerie, on t'envoie un lien pour t'inscrire, signer le contrat et charger tes œuvres.",
        "Ausstellen ist kostenlos. Zeig uns deine Arbeiten: Wenn sie zur Galerie passen, schicken wir dir einen Link, um dich zu registrieren, den Vertrag zu unterschreiben und deine Werke hochzuladen.",
        "Exponer es gratis. Enséñanos tu trabajo: si encaja con la galería, te enviamos un enlace para registrarte, firmar el contrato y subir tus obras.",
    ],
    "apply.step1": ["Compili la candidatura con i link ai tuoi lavori.", "Fill in the application with links to your work.", "Tu remplis la candidature avec les liens vers ton travail.", "Du füllst die Bewerbung mit Links zu deinen Arbeiten aus.", "Rellenas la candidatura con enlaces a tu trabajo."],
    "apply.step2": ["Guardiamo i lavori e ti rispondiamo via email.", "We look at your work and reply by email.", "On regarde ton travail et on te répond par e-mail.", "Wir sehen uns deine Arbeiten an und antworten per E-Mail.", "Revisamos tu trabajo y te respondemos por email."],
    "apply.step3": ["Se è ok, ti registri dal link e firmi il contratto online.", "If it's a yes, you register from the link and sign the contract online.", "Si c'est oui, tu t'inscris depuis le lien et tu signes le contrat en ligne.", "Wenn es passt, registrierst du dich über den Link und unterschreibst den Vertrag online.", "Si es que sí, te registras desde el enlace y firmas el contrato online."],
    "apply.step4": ["Carichi le opere e prepari la tua mostra.", "You upload your work and prepare your exhibition.", "Tu charges tes œuvres et tu prépares ton exposition.", "Du lädst deine Werke hoch und bereitest deine Ausstellung vor.", "Subes tus obras y preparas tu exposición."],
    "apply.whoAreYou": ["Chi sei?", "Who are you?", "Qui es-tu ?", "Wer bist du?", "¿Quién eres?"],
    "apply.type.writer": ["Sono un writer", "I'm a writer", "Je suis writer", "Ich bin Writer", "Soy writer"],
    "apply.type.agente": ["Galleria, crew o collettivo", "Gallery, crew or collective", "Galerie, crew ou collectif", "Galerie, Crew oder Kollektiv", "Galería, crew o colectivo"],
    "apply.typeHint.writer": ["Esponi i tuoi lavori da solo, con la formula fai da te.", "You exhibit your own work, with the do-it-yourself formula.", "Tu exposes ton travail toi-même, avec la formule autonome.", "Du stellst deine Arbeiten selbst aus, mit der Do-it-yourself-Formel.", "Expones tu propio trabajo, con la fórmula hazlo tú mismo."],
    "apply.typeHint.agente": ["Presenti mostre di writer con cui collabori, come agente.", "You present exhibitions of writers you work with, as an agent.", "Tu présentes des expositions de writers avec qui tu travailles, comme agent.", "Du präsentierst als Agent Ausstellungen von Writern, mit denen du arbeitest.", "Presentas exposiciones de writers con los que colaboras, como agente."],
    "apply.fields.nome": ["Nome e cognome", "Full name", "Nom et prénom", "Vor- und Nachname", "Nombre y apellidos"],
    "apply.fields.nomeArte": ["Nome d'arte (tag)", "Writer name (tag)", "Nom de writer (tag)", "Writer-Name (Tag)", "Nombre artístico (tag)"],
    "apply.fields.realta": ["Nome della galleria, crew o collettivo", "Name of the gallery, crew or collective", "Nom de la galerie, du crew ou du collectif", "Name der Galerie, Crew oder des Kollektivs", "Nombre de la galería, crew o colectivo"],
    "apply.fields.email": ["Email", "Email", "E-mail", "E-Mail", "Email"],
    "apply.fields.paese": ["Paese", "Country", "Pays", "Land", "País"],
    "apply.fields.citta": ["Città", "City", "Ville", "Stadt", "Ciudad"],
    "apply.fields.links": ["Dove vediamo i tuoi lavori", "Where we can see your work", "Où voir ton travail", "Wo wir deine Arbeiten sehen", "Dónde vemos tu trabajo"],
    "apply.fields.messaggio": ["Qualcosa su di te", "Something about you", "Quelques mots sur toi", "Etwas über dich", "Algo sobre ti"],
    "apply.linksHint.writer": ["Il tuo profilo Instagram o un altro social, il tuo sito o un portfolio online. Almeno un link.", "Your Instagram or another social profile, your website or an online portfolio. At least one link.", "Ton Instagram ou un autre réseau, ton site ou un portfolio en ligne. Au moins un lien.", "Dein Instagram oder ein anderes Profil, deine Website oder ein Online-Portfolio. Mindestens ein Link.", "Tu Instagram u otra red, tu web o un portafolio online. Al menos un enlace."],
    "apply.linksHint.agente": ["Il profilo social o il sito della tua realtà, e se puoi i writer con cui lavori. Almeno un link.", "The social profile or website of your gallery, crew or collective, and if possible the writers you work with. At least one link.", "Le profil ou le site de ta structure et, si possible, les writers avec qui tu travailles. Au moins un lien.", "Das Profil oder die Website deiner Galerie, Crew oder deines Kollektivs und wenn möglich die Writer, mit denen du arbeitest. Mindestens ein Link.", "El perfil o la web de tu galería, crew o colectivo y, si puedes, los writers con los que trabajas. Al menos un enlace."],
    "apply.linkPlaceholder": ["Altro link (facoltativo)", "Another link (optional)", "Autre lien (facultatif)", "Weiterer Link (optional)", "Otro enlace (opcional)"],
    "apply.messageHint.writer": ["Da quanto dipingi, dove, cosa vorresti esporre.", "How long you've been painting, where, what you'd like to exhibit.", "Depuis quand tu peins, où, ce que tu aimerais exposer.", "Seit wann du malst, wo, was du ausstellen möchtest.", "Desde cuándo pintas, dónde, qué te gustaría exponer."],
    "apply.messageHint.agente": ["Chi siete, con quali writer lavorate, quante mostre pensate di portare.", "Who you are, which writers you work with, how many exhibitions you plan to bring.", "Qui vous êtes, avec quels writers vous travaillez, combien d'expositions vous pensez proposer.", "Wer ihr seid, mit welchen Writern ihr arbeitet, wie viele Ausstellungen ihr plant.", "Quiénes sois, con qué writers trabajáis, cuántas exposiciones pensáis traer."],
    "apply.consent": [
        "Accetto che Tag Tales usi questi dati per valutare la candidatura e rispondermi, come descritto nell'informativa sulla privacy.",
        "I agree that Tag Tales uses this data to assess my application and reply to me, as described in the privacy policy.",
        "J'accepte que Tag Tales utilise ces données pour évaluer ma candidature et me répondre, comme décrit dans la politique de confidentialité.",
        "Ich bin einverstanden, dass Tag Tales diese Daten nutzt, um meine Bewerbung zu prüfen und mir zu antworten, wie in der Datenschutzerklärung beschrieben.",
        "Acepto que Tag Tales use estos datos para valorar mi candidatura y responderme, como se describe en la política de privacidad.",
    ],
    "apply.submit": ["Invia la candidatura", "Send application", "Envoyer la candidature", "Bewerbung senden", "Enviar candidatura"],
    "apply.free": ["Candidarsi ed esporre non costa nulla.", "Applying and exhibiting cost nothing.", "Postuler et exposer ne coûte rien.", "Bewerben und Ausstellen kosten nichts.", "Postularse y exponer no cuesta nada."],
    "apply.sentTitle": ["Candidatura inviata", "Application sent", "Candidature envoyée", "Bewerbung gesendet", "Candidatura enviada"],
    "apply.sentText": ["Ti abbiamo mandato un'email di conferma. Guardiamo i tuoi lavori e ti rispondiamo presto.", "We've sent you a confirmation email. We'll look at your work and reply soon.", "On t'a envoyé un e-mail de confirmation. On regarde ton travail et on te répond vite.", "Wir haben dir eine Bestätigung geschickt. Wir sehen uns deine Arbeiten an und melden uns bald.", "Te hemos enviado un email de confirmación. Revisamos tu trabajo y te respondemos pronto."],
    "apply.errorDuplicate": ["Hai già una candidatura in valutazione con questa email.", "You already have an application under review with this email.", "Tu as déjà une candidature en cours avec cet e-mail.", "Mit dieser E-Mail läuft bereits eine Bewerbung.", "Ya tienes una candidatura en revisión con este email."],
    "apply.errorFields": ["Controlla questi campi: {{fields}}.", "Please check these fields: {{fields}}.", "Vérifie ces champs : {{fields}}.", "Bitte prüfe diese Felder: {{fields}}.", "Revisa estos campos: {{fields}}."],
    "apply.errorGeneric": ["Invio non riuscito. Riprova tra poco.", "Sending failed. Please try again shortly.", "L'envoi a échoué. Réessaie dans un instant.", "Senden fehlgeschlagen. Bitte versuche es gleich noch einmal.", "No se pudo enviar. Inténtalo de nuevo en un momento."],
    "invite.seoTitle": ["Invito a Tag Tales Gallery", "Invitation to Tag Tales Gallery", "Invitation à Tag Tales Gallery", "Einladung zu Tag Tales Gallery", "Invitación a Tag Tales Gallery"],
    "invite.welcome": ["Benvenuto, {{name}}", "Welcome, {{name}}", "Bienvenue, {{name}}", "Willkommen, {{name}}", "Bienvenido, {{name}}"],
    "invite.intro.writer": ["La tua candidatura è stata accettata. Crea il tuo account per firmare il contratto artista.", "Your application has been accepted. Create your account to sign the artist contract.", "Ta candidature a été acceptée. Crée ton compte pour signer le contrat d'artiste.", "Deine Bewerbung wurde angenommen. Erstelle dein Konto, um den Künstlervertrag zu unterschreiben.", "Tu candidatura ha sido aceptada. Crea tu cuenta para firmar el contrato de artista."],
    "invite.intro.agente": ["La vostra candidatura è stata accettata. Crea l'account per firmare l'accordo quadro agente.", "Your application has been accepted. Create the account to sign the agent framework agreement.", "Votre candidature a été acceptée. Crée le compte pour signer l'accord-cadre d'agent.", "Eure Bewerbung wurde angenommen. Erstelle das Konto, um die Agenten-Rahmenvereinbarung zu unterschreiben.", "Vuestra candidatura ha sido aceptada. Crea la cuenta para firmar el acuerdo marco de agente."],
    "invite.step1": ["Crei l'account con email e password, oppure con Google.", "Create your account with email and password, or with Google.", "Crée ton compte avec e-mail et mot de passe, ou avec Google.", "Erstelle dein Konto mit E-Mail und Passwort oder mit Google.", "Crea tu cuenta con email y contraseña, o con Google."],
    "invite.step2.writer": ["Ricevi via email il contratto artista e lo firmi online.", "You receive the artist contract by email and sign it online.", "Tu reçois le contrat d'artiste par e-mail et tu le signes en ligne.", "Du erhältst den Künstlervertrag per E-Mail und unterschreibst ihn online.", "Recibes el contrato de artista por email y lo firmas online."],
    "invite.step2.agente": ["Ricevi via email l'accordo quadro e lo firmi online.", "You receive the framework agreement by email and sign it online.", "Tu reçois l'accord-cadre par e-mail et tu le signes en ligne.", "Du erhältst die Rahmenvereinbarung per E-Mail und unterschreibst sie online.", "Recibes el acuerdo marco por email y lo firmas online."],
    "invite.step3.writer": ["Quando firmano anche Naito e Tag Tales, carichi le opere e prepari la mostra.", "Once Naito and Tag Tales have signed too, you upload your work and prepare the exhibition.", "Quand Naito et Tag Tales ont signé aussi, tu charges tes œuvres et tu prépares l'exposition.", "Sobald auch Naito und Tag Tales unterschrieben haben, lädst du deine Werke hoch und bereitest die Ausstellung vor.", "Cuando Naito y Tag Tales también hayan firmado, subes tus obras y preparas la exposición."],
    "invite.step3.agente": ["Quando firmano anche Naito e Tag Tales, prepari le mostre dei tuoi writer.", "Once Naito and Tag Tales have signed too, you prepare your writers' exhibitions.", "Quand Naito et Tag Tales ont signé aussi, tu prépares les expositions de tes writers.", "Sobald auch Naito und Tag Tales unterschrieben haben, bereitest du die Ausstellungen deiner Writer vor.", "Cuando Naito y Tag Tales también hayan firmado, preparas las exposiciones de tus writers."],
    "invite.mode.register": ["Nuovo account", "New account", "Nouveau compte", "Neues Konto", "Cuenta nueva"],
    "invite.mode.login": ["Ho già un account", "I already have an account", "J'ai déjà un compte", "Ich habe schon ein Konto", "Ya tengo cuenta"],
    "invite.password": ["Password (almeno 8 caratteri)", "Password (at least 8 characters)", "Mot de passe (au moins 8 caractères)", "Passwort (mindestens 8 Zeichen)", "Contraseña (al menos 8 caracteres)"],
    "invite.submit.register": ["Crea l'account", "Create account", "Créer le compte", "Konto erstellen", "Crear cuenta"],
    "invite.submit.login": ["Entra e continua", "Sign in and continue", "Se connecter et continuer", "Anmelden und weiter", "Entrar y continuar"],
    "invite.google": ["Continua con Google", "Continue with Google", "Continuer avec Google", "Mit Google fortfahren", "Continuar con Google"],
    "invite.doneTitle": ["Account creato", "Account created", "Compte créé", "Konto erstellt", "Cuenta creada"],
    "invite.doneText": ["Ti abbiamo mandato il contratto da firmare a {{email}}. Lo trovi anche nella tua area riservata.", "We've sent the contract to sign to {{email}}. You'll also find it in your dashboard.", "On t'a envoyé le contrat à signer à {{email}}. Tu le retrouves aussi dans ton espace.", "Wir haben dir den Vertrag zum Unterschreiben an {{email}} geschickt. Du findest ihn auch in deinem Bereich.", "Te hemos enviado el contrato para firmar a {{email}}. También lo encuentras en tu área privada."],
    "invite.goDashboard": ["Vai all'area riservata", "Go to your dashboard", "Aller à mon espace", "Zu meinem Bereich", "Ir a mi área"],
    "invite.invalidTitle": ["Invito non valido", "Invalid invitation", "Invitation non valide", "Ungültige Einladung", "Invitación no válida"],
    "invite.invalidText": ["Il link è scaduto o è già stato usato. Scrivi a tagtales@brignole.ch e te ne mandiamo uno nuovo.", "The link has expired or has already been used. Write to tagtales@brignole.ch and we'll send you a new one.", "Le lien a expiré ou a déjà été utilisé. Écris à tagtales@brignole.ch et on t'en envoie un nouveau.", "Der Link ist abgelaufen oder wurde schon benutzt. Schreib an tagtales@brignole.ch und wir schicken dir einen neuen.", "El enlace ha caducado o ya se ha usado. Escribe a tagtales@brignole.ch y te enviamos uno nuevo."],
    "invite.errorExists": ["Esiste già un account con questa email: entra con la tua password.", "An account with this email already exists: sign in with your password.", "Un compte existe déjà avec cet e-mail : connecte-toi avec ton mot de passe.", "Mit dieser E-Mail gibt es schon ein Konto: Melde dich mit deinem Passwort an.", "Ya existe una cuenta con este email: entra con tu contraseña."],
    "invite.errorWeak": ["La password è troppo debole.", "The password is too weak.", "Le mot de passe est trop faible.", "Das Passwort ist zu schwach.", "La contraseña es demasiado débil."],
    "invite.errorLogin": ["Email o password non corretti.", "Wrong email or password.", "E-mail ou mot de passe incorrect.", "E-Mail oder Passwort falsch.", "Email o contraseña incorrectos."],
    "invite.errorGeneric": ["Qualcosa non ha funzionato. Riprova o scrivi a tagtales@brignole.ch.", "Something went wrong. Try again or write to tagtales@brignole.ch.", "Quelque chose n'a pas marché. Réessaie ou écris à tagtales@brignole.ch.", "Etwas hat nicht funktioniert. Versuch es noch einmal oder schreib an tagtales@brignole.ch.", "Algo no ha funcionado. Inténtalo de nuevo o escribe a tagtales@brignole.ch."],
    "quadro.title": ["Contratto da firmare", "Contract to sign", "Contrat à signer", "Vertrag zum Unterschreiben", "Contrato por firmar"],
    "quadro.signFromEmail": ["Ti abbiamo mandato il link per firmare a {{email}}. Dopo le firme di Naito e Tag Tales potrai caricare le opere.", "We've sent the signing link to {{email}}. Once Naito and Tag Tales have signed, you can upload your work.", "On t'a envoyé le lien de signature à {{email}}. Après les signatures de Naito et Tag Tales, tu pourras charger tes œuvres.", "Wir haben dir den Link zum Unterschreiben an {{email}} geschickt. Nach den Unterschriften von Naito und Tag Tales kannst du deine Werke hochladen.", "Te hemos enviado el enlace para firmar a {{email}}. Cuando firmen Naito y Tag Tales podrás subir tus obras."],
    "quadro.waitingOthers": ["Hai firmato. Aspettiamo le firme di Naito e Tag Tales: ti avvisiamo via email.", "You've signed. We're waiting for Naito and Tag Tales to sign: we'll let you know by email.", "Tu as signé. On attend les signatures de Naito et Tag Tales : on te prévient par e-mail.", "Du hast unterschrieben. Wir warten auf die Unterschriften von Naito und Tag Tales und melden uns per E-Mail.", "Has firmado. Esperamos las firmas de Naito y Tag Tales: te avisamos por email."],
    "quadro.role.artista": ["Tu", "You", "Toi", "Du", "Tú"],
    "quadro.role.agente": ["Tu", "You", "Toi", "Du", "Tú"],
    "quadro.role.naito": ["Naito", "Naito", "Naito", "Naito", "Naito"],
    "quadro.role.tagtales": ["Tag Tales", "Tag Tales", "Tag Tales", "Tag Tales", "Tag Tales"],
    "quadro.signed": ["firmato", "signed", "signé", "unterschrieben", "firmado"],
    "quadro.pending": ["in attesa", "pending", "en attente", "ausstehend", "pendiente"],
    "quadro.resend": ["Rimandami il link", "Send me the link again", "Renvoie-moi le lien", "Link erneut senden", "Envíame el enlace otra vez"],
    "quadro.resent": ["Link inviato a {{email}}.", "Link sent to {{email}}.", "Lien envoyé à {{email}}.", "Link an {{email}} gesendet.", "Enlace enviado a {{email}}."],
    "quadro.resendError": ["Invio non riuscito.", "Sending failed.", "L'envoi a échoué.", "Senden fehlgeschlagen.", "No se pudo enviar."],
    "quadro.missingTitle": ["Contratto non ancora attivo", "Contract not active yet", "Contrat pas encore actif", "Vertrag noch nicht aktiv", "Contrato aún no activo"],
    "quadro.missingText": ["Per caricare le opere serve il contratto firmato. Scrivi a tagtales@brignole.ch e lo attiviamo.", "You need a signed contract to upload work. Write to tagtales@brignole.ch and we'll set it up.", "Il faut un contrat signé pour charger des œuvres. Écris à tagtales@brignole.ch et on l'active.", "Zum Hochladen brauchst du einen unterschriebenen Vertrag. Schreib an tagtales@brignole.ch und wir richten ihn ein.", "Para subir obras necesitas el contrato firmado. Escribe a tagtales@brignole.ch y lo activamos."],
    "mostraSheet.needConfirm": ["Scrivi nome e cognome e conferma l'elenco delle opere.", "Write your full name and confirm the list of works.", "Écris ton nom et confirme la liste des œuvres.", "Schreib deinen Namen und bestätige die Werkliste.", "Escribe tu nombre y confirma la lista de obras."],
    "mostraSheet.needQuadro": ["Prima serve il contratto artista firmato da tutti.", "You first need the artist contract signed by everyone.", "Il faut d'abord le contrat d'artiste signé par tous.", "Zuerst braucht es den von allen unterschriebenen Künstlervertrag.", "Primero hace falta el contrato de artista firmado por todos."],
    "mostraSheet.confirmIntro": [
        "Con l'invio confermi elettronicamente la scheda e l'elenco delle opere: diventano l'allegato A del tuo contratto artista per questa mostra.",
        "By sending, you electronically confirm the exhibition sheet and the list of works: they become annex A of your artist contract for this exhibition.",
        "En envoyant, tu confirmes électroniquement la fiche et la liste des œuvres : elles deviennent l'annexe A de ton contrat d'artiste pour cette exposition.",
        "Mit dem Senden bestätigst du das Ausstellungsblatt und die Werkliste elektronisch: Sie werden Anhang A deines Künstlervertrags für diese Ausstellung.",
        "Al enviar confirmas electrónicamente la ficha y la lista de obras: pasan a ser el anexo A de tu contrato de artista para esta exposición.",
    ],
    "mostraSheet.confirmWorks": [
        "Confermo che le opere sono mie, fatte a mano senza intelligenza artificiale, e concedo le licenze del contratto artista per questa mostra.",
        "I confirm the works are mine, handmade without artificial intelligence, and I grant the licences of the artist contract for this exhibition.",
        "Je confirme que les œuvres sont les miennes, faites à la main sans intelligence artificielle, et j'accorde les licences du contrat d'artiste pour cette exposition.",
        "Ich bestätige, dass die Werke von mir sind, von Hand ohne künstliche Intelligenz gemacht, und erteile die Lizenzen des Künstlervertrags für diese Ausstellung.",
        "Confirmo que las obras son mías, hechas a mano sin inteligencia artificial, y concedo las licencias del contrato de artista para esta exposición.",
    ],
}


def put(obj, path, value):
    parts = path.split(".")
    for p in parts[:-1]:
        if not isinstance(obj.get(p), dict):
            obj[p] = {}
        obj = obj[p]
    obj[parts[-1]] = value


for i, lang in enumerate(LANGS):
    path = f"src/locales/{lang}.json"
    data = json.load(open(path, encoding="utf-8"))
    for key, values in T.items():
        put(data, key, values[i])
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
print("ok", len(T), "chiavi")
