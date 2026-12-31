import type { SiteLangCode } from "../utils/lang";

export type AboutCopy = {
  seoTitle: string;
  seoDescription: string;
  kicker: string;
  title: string;
  lead: string;
  manifestoIntro: string;
  pillarsTitle: string;
  pillars: Array<{ num: string; title: string; text: string }>;
  heritageKicker: string;
  heritageTitle: string;
  heritageParagraphs: string[];
  credoQuote: string;
  credoAttribution: string;
  coversTitle: string;
  coversSubtitle: string;
  covers: Array<{ src: string; issue: string; caption: string }>;
  archiveCta: string;
  founderKicker: string;
  founderTitle: string;
  founderIntro: string;
  progression: Array<{ src: string; year: string; caption: string; position: string }>;
  contactTitle: string;
  contactSubtitle: string;
  contactName: string;
  contactEmail: string;
  contactMessage: string;
  contactGdpr: string;
  contactGdprError: string;
  contactSend: string;
  contactSending: string;
  contactSent: string;
  contactError: string;
  applyPrompt: string;
  applyCta: string;
};

const COVERS_BASE = [
  { src: "/about-img/al-09.webp", issue: "AL #09 · 1993" },
  { src: "/about-img/al-16-ll-cool-j.webp", issue: "AL #16 · LL COOL J" },
  { src: "/about-img/al-23-eron.webp", issue: "AL #23 · ERON" },
  { src: "/about-img/al-38-phase2.webp", issue: "AL #38 · PHASE 2 (1999)" },
];

export const ABOUT_CONTENT: Record<SiteLangCode, AboutCopy> = {
  it: {
    seoTitle: "Su di noi | Tag Tales Gallery & Aelle Hip Hop Magazine",
    seoDescription:
      "La filosofia di Tag Tales Gallery e il retaggio storico di Aelle Hip Hop Magazine (1991–2001), fondata a Genova da Claudio «Sid» Brignole.",
    kicker: "TAG TALES GALLERY · RADICI NEL 1991",
    title: "SU DI NOI",
    lead: "La storia di ogni writer inizia con una tag.",
    manifestoIntro:
      "Tag Tales non è una galleria d'arte tradizionale e non vuole esserlo. Siamo nati per colmare il vuoto tra la strada e il collezionismo, dedicando uno spazio esclusivo al graffiti writing autentico, senza mescolarlo a street art, quadri d'arredo o immagini generate dall'intelligenza artificiale.",
    pillarsTitle: "DA WRITER, PER WRITER",
    pillars: [
      {
        num: "0% IA",
        title: "SOLO FATTO A MANO",
        text: "Nessun algoritmo, nessuna immagine sintetica. Ogni mostra viene verificata da persone reali e riceve il sigillo numerato «Fatto a mano».",
      },
      {
        num: "0%",
        title: "COMMISSIONI ORIGINALI",
        text: "Sulle opere originali Tag Tales non trattiene nulla: il writer fissa il prezzo, parla direttamente con il collezionista e incassa il 100%.",
      },
      {
        num: "FISSE",
        title: "QUOTE DICHIARATE PRIMA",
        text: "Mostre e minimostre con quote fisse in euro dichiarate prima su stampe e abbigliamento, in formula fai da te oppure con un agente.",
      },
    ],
    heritageKicker: "LE RADICI · 1991-2001",
    heritageTitle: "AELLE HIP HOP MAGAZINE",
    heritageParagraphs: [
      "Tutto cominciò a Genova, in Italia, nel 1991, quando un ragazzo fresco di diploma da graphic designer, Claudio Brignole, per tutti semplicemente Sid, assemblò una fanzine partendo da una manciata di fogli fotocopiati. La battezzò Alleanza Latina, ispirato dalla Latin Alliance di Kid Frost incontrato l'anno prima al Palladium di Vicenza.",
      "Distribuita in poche decine di copie ai concerti e nei negozi di dischi, finì tra le mani di un'altra giovanissima appassionata genovese, Paola «ZKR» Zukar, che rintracciò Sid e si unì al progetto. Dal numero 7 la fanzine passò al colore diventando Aelle; nel settembre 1995 (numero 13) arrivò nelle edicole di tutta Italia, trasformandosi poi nel mensile AL Magazine fino al cinquantatreesimo e ultimo numero nel marzo 2001.",
      "In un'epoca in cui Internet era appena agli albori, Aelle è stata «il nostro internet»: cronaca delle jam, decine di pagine dedicate al writing, interviste ai pionieri internazionali e agli artisti che avrebbero scritto la storia dell'hip hop italiano. Nel 2022 quel patrimonio è tornato online nell'archivio aelle.hiphop. Oggi Tag Tales ne raccoglie l'eredità: allora si usava la carta per dare dignità al movimento; oggi usiamo il digitale per renderlo sostenibile e globale.",
    ],
    credoQuote:
      "«AL Magazine è un periodico indipendente, libero nelle scelte e nei contenuti. Non ha influenze di tipo politico, ideologico o commerciale...»",
    credoAttribution: "Dal «Credo di AL Magazine», pubblicato su ogni numero (1991–2001)",
    coversTitle: "COPERTINE STORICHE",
    coversSubtitle: "Quattro numeri simbolo dall'archivio di Aelle / AL Magazine, tra writing, rap e cultura originale.",
    covers: [
      { ...COVERS_BASE[0], caption: "Nov–Dic 1993 · 12 pagine a colori di aerosol art" },
      { ...COVERS_BASE[1], caption: "Speciale LL Cool J · La stagione delle edicole" },
      { ...COVERS_BASE[2], caption: "Copertina firmata da Eron · Il writing italiano" },
      { ...COVERS_BASE[3], caption: "Lug–Ago 1999 · Phase 2, «Dominion Reality»" },
    ],
    archiveCta: "Leggi tutta la storia su aelle.hiphop",
    founderKicker: "CHI C'È DIETRO",
    founderTitle: "CLAUDIO «SID» BRIGNOLE",
    founderIntro:
      "Dai primi pezzi sul muro alla fine degli anni '80, alla redazione di Aelle nei vicoli di Genova, fino a Tag Tales Gallery: più di trentacinque anni nella stessa cultura, e qualche capello bianco in più.",
    progression: [
      {
        src: "/about-img/sid-1989.webp",
        year: "1989",
        caption: "Sid davanti al suo pezzo, 1989",
        position: "object-top",
      },
      {
        src: "/about-img/sid-anni-90.webp",
        year: "ANNI '90",
        caption: "Con Paola ZKR nella redazione di Aelle, Genova",
        position: "object-center",
      },
      {
        src: "/about-img/sid-attuale.webp",
        year: "OGGI",
        caption: "Claudio «Sid» Brignole oggi",
        position: "object-top",
      },
    ],
    contactTitle: "CONTATTACI",
    contactSubtitle: "Domande su mostre, collaborazioni o archivio? Scrivici direttamente.",
    contactName: "Nome",
    contactEmail: "Email",
    contactMessage: "Messaggio",
    contactGdpr: "Accetto l'informativa sulla privacy per ricevere risposta al mio messaggio.",
    contactGdprError: "Accetta l'informativa sulla privacy prima di inviare.",
    contactSend: "Invia messaggio",
    contactSending: "Invio in corso...",
    contactSent: "Messaggio inviato. Ti risponderemo al più presto.",
    contactError: "Invio non riuscito. Riprova tra poco o scrivi a tagtales@brignole.ch.",
    applyPrompt: "Sei un writer o un agente e vuoi esporre su Tag Tales?",
    applyCta: "Invia la tua richiesta",
  },
  en: {
    seoTitle: "About Us | Tag Tales Gallery & Aelle Hip Hop Magazine",
    seoDescription:
      "The philosophy behind Tag Tales Gallery and the historic legacy of Aelle Hip Hop Magazine (1991–2001), founded in Genoa by Claudio 'Sid' Brignole.",
    kicker: "TAG TALES GALLERY · ROOTED IN 1991",
    title: "ABOUT US",
    lead: "Every writer's story begins with a tag.",
    manifestoIntro:
      "Tag Tales is not a traditional art gallery, and it doesn't want to be. We were born to bridge the gap between the street and collectors, offering a space dedicated exclusively to authentic, handmade graffiti writing, never mixed with generic street art, decor paintings, or AI-generated imagery.",
    pillarsTitle: "BY WRITERS, FOR WRITERS",
    pillars: [
      {
        num: "0% AI",
        title: "100% HANDMADE",
        text: "No algorithms, no synthetic art. Every exhibition is reviewed by real humans and receives the numbered 'Handmade' seal.",
      },
      {
        num: "0%",
        title: "COMMISSION ON ORIGINALS",
        text: "Tag Tales takes zero commission on original works: writers set their price, deal directly with collectors, and keep 100%.",
      },
      {
        num: "FIXED",
        title: "SHARES DECLARED UPFRONT",
        text: "Exhibitions and mini-exhibitions with transparent fixed euro payouts on prints and apparel, solo or represented by an agent.",
      },
    ],
    heritageKicker: "THE ROOTS · 1991-2001",
    heritageTitle: "AELLE HIP HOP MAGAZINE",
    heritageParagraphs: [
      "It all started in Genoa, Italy, in 1991, when a freshly graduated graphic designer, Claudio Brignole, known to everyone simply as Sid, stapled together a photocopied fanzine called Alleanza Latina, inspired by Kid Frost's Latin Alliance whom he had met in 1990 in Vicenza.",
      "Hand-distributed in small batches at jams and record shops, it reached another young Genoa hip hop head, Paola 'ZKR' Zukar, who tracked Sid down and joined forces. From issue #7 the zine went full color as Aelle; in September 1995 (issue #13) it hit newsstands nationwide across Italy, later becoming the monthly AL Magazine until its 53rd and final print issue in March 2001.",
      "Before social media existed, Aelle was 'our internet': jam reports, dozens of pages of aerosol art, interviews with global pioneers and the voices who shaped Italian hip hop. In 2022 the historic archive came back online at aelle.hiphop. Today Tag Tales carries that torch forward: back then paper gave dignity to the movement; today digital makes it sustainable and worldwide.",
    ],
    credoQuote:
      "“AL Magazine is an independent periodical, free in its choices and content. It has no political, ideological, or commercial bias...”",
    credoAttribution: "From the 'AL Magazine Credo', printed in every issue (1991–2001)",
    coversTitle: "ICONIC COVERS",
    coversSubtitle: "Four landmark issues from the Aelle / AL Magazine archive, bridging writing, rap, and authentic culture.",
    covers: [
      { ...COVERS_BASE[0], caption: "Nov–Dec 1993 · 12 full-color pages of aerosol art" },
      { ...COVERS_BASE[1], caption: "LL Cool J feature · The national newsstand era" },
      { ...COVERS_BASE[2], caption: "Cover art by Eron · Italian writing pioneers" },
      { ...COVERS_BASE[3], caption: "Jul–Aug 1999 · Phase 2, 'Dominion Reality'" },
    ],
    archiveCta: "Read the full story on aelle.hiphop",
    founderKicker: "BEHIND THE GALLERY",
    founderTitle: "CLAUDIO 'SID' BRIGNOLE",
    founderIntro:
      "From late-80s walls to the Aelle newsroom in the alleys of Genoa, Italy, all the way to Tag Tales Gallery: over thirty-five years in the same culture, and a few extra gray hairs along the way.",
    progression: [
      {
        src: "/about-img/sid-1989.webp",
        year: "1989",
        caption: "Sid in front of his piece, 1989",
        position: "object-top",
      },
      {
        src: "/about-img/sid-anni-90.webp",
        year: "1990s",
        caption: "With Paola ZKR in the Aelle newsroom, Genoa, Italy",
        position: "object-center",
      },
      {
        src: "/about-img/sid-attuale.webp",
        year: "TODAY",
        caption: "Claudio 'Sid' Brignole today",
        position: "object-top",
      },
    ],
    contactTitle: "CONTACT US",
    contactSubtitle: "Questions about exhibitions, collaborations, or the archive? Drop us a line.",
    contactName: "Name",
    contactEmail: "Email",
    contactMessage: "Message",
    contactGdpr: "I accept the privacy policy so you can reply to my message.",
    contactGdprError: "Please accept the privacy policy before sending.",
    contactSend: "Send message",
    contactSending: "Sending...",
    contactSent: "Message sent. We will reply shortly.",
    contactError: "Could not send message. Please try again or email tagtales@brignole.ch.",
    applyPrompt: "Are you a writer or an agent ready to exhibit on Tag Tales?",
    applyCta: "Apply now",
  },
  fr: {
    seoTitle: "À propos | Tag Tales Gallery & Aelle Hip Hop Magazine",
    seoDescription:
      "La philosophie de Tag Tales Gallery et l'héritage historique d'Aelle Hip Hop Magazine (1991–2001), fondé à Gênes par Claudio « Sid » Brignole.",
    kicker: "TAG TALES GALLERY · RACINES EN 1991",
    title: "À PROPOS",
    lead: "L'histoire de chaque writer commence par un tag.",
    manifestoIntro:
      "Tag Tales n'est pas une galerie d'art traditionnelle et ne veut pas l'être. Nous sommes nés pour relier la rue aux collectionneurs dans un espace dédié exclusivement au graffiti writing authentique, fait main, sans street art générique ni intelligence artificielle.",
    pillarsTitle: "PAR DES WRITERS, POUR LES WRITERS",
    pillars: [
      {
        num: "0% IA",
        title: "100% FAIT MAIN",
        text: "Aucun algorithme, aucune image synthétique. Chaque exposition est vérifiée par des humains et reçoit le sceau numéroté « Fait main ».",
      },
      {
        num: "0%",
        title: "COMMISSION ORIGINAUX",
        text: "Sur les œuvres originales, Tag Tales ne prélève rien : le writer fixe son prix, traite directement avec le collectionneur et garde 100 %.",
      },
      {
        num: "FIXES",
        title: "PARTS ANNONCÉES À L'AVANCE",
        text: "Expositions et mini-expositions avec parts fixes en euros annoncées à l'avance sur les tirages et vêtements, en solo ou avec un agent.",
      },
    ],
    heritageKicker: "LES RACINES · 1991-2001",
    heritageTitle: "AELLE HIP HOP MAGAZINE",
    heritageParagraphs: [
      "Tout commence à Gênes, en Italie, en 1991, lorsqu'un jeune graphiste fraîchement diplômé, Claudio Brignole, connu de tous sous le nom de Sid, assemble un fanzine photocopié baptisé Alleanza Latina, inspiré par la Latin Alliance de Kid Frost rencontré en 1990 à Vicence.",
      "Distribué à la main dans les jams et chez les disquaires, il tombe entre les mains d'une autre passionnée génoise, Paola « ZKR » Zukar, qui retrouve Sid et rejoint l'aventure. Dès le numéro 7 le fanzine passe en couleur sous le nom Aelle ; en septembre 1995 (numéro 13) il arrive dans tous les kiosques d'Italie, puis devient le mensuel AL Magazine jusqu'au 53e et dernier numéro en mars 2001.",
      "Avant les réseaux sociaux, Aelle était « notre internet » : reportages de jams, dizaines de pages dédiées au graffiti, interviews des pionniers. En 2022, les archives reviennent en ligne sur aelle.hiphop. Aujourd'hui Tag Tales prolonge cet héritage : hier le papier donnait de la dignité au mouvement ; aujourd'hui le numérique le rend durable et mondial.",
    ],
    credoQuote:
      "« AL Magazine est un périodique indépendant, libre dans ses choix et ses contenus. Sans influence politique, idéologique ou commerciale... »",
    credoAttribution: "Extrait du « Credo d'AL Magazine », publié dans chaque numéro (1991–2001)",
    coversTitle: "COUVERTURES HISTORIQUES",
    coversSubtitle: "Quatre numéros emblématiques des archives d'Aelle / AL Magazine, entre writing, rap et culture authentique.",
    covers: [
      { ...COVERS_BASE[0], caption: "Nov–Déc 1993 · 12 pages couleur d'aerosol art" },
      { ...COVERS_BASE[1], caption: "Spécial LL Cool J · L'ère des kiosques" },
      { ...COVERS_BASE[2], caption: "Couverture par Eron · Les pionniers italiens" },
      { ...COVERS_BASE[3], caption: "Juil–Août 1999 · Phase 2, « Dominion Reality »" },
    ],
    archiveCta: "Lire toute l'histoire sur aelle.hiphop",
    founderKicker: "DERRIÈRE LA GALERIE",
    founderTitle: "CLAUDIO « SID » BRIGNOLE",
    founderIntro:
      "Des murs de la fin des années 80 à la rédaction d'Aelle dans les ruelles de Gênes, en Italie, jusqu'à Tag Tales Gallery : plus de trente-cinq ans dans la même culture, et quelques cheveux blancs en plus.",
    progression: [
      {
        src: "/about-img/sid-1989.webp",
        year: "1989",
        caption: "Sid devant sa pièce, 1989",
        position: "object-top",
      },
      {
        src: "/about-img/sid-anni-90.webp",
        year: "ANNÉES 90",
        caption: "Avec Paola ZKR à la rédaction d'Aelle, Gênes (Italie)",
        position: "object-center",
      },
      {
        src: "/about-img/sid-attuale.webp",
        year: "AUJOURD'HUI",
        caption: "Claudio « Sid » Brignole aujourd'hui",
        position: "object-top",
      },
    ],
    contactTitle: "CONTACTEZ-NOUS",
    contactSubtitle: "Des questions sur les expositions, collaborations ou archives ? Écris-nous.",
    contactName: "Nom",
    contactEmail: "Email",
    contactMessage: "Message",
    contactGdpr: "J'accepte la politique de confidentialité afin de recevoir une réponse.",
    contactGdprError: "Merci d'accepter la politique de confidentialité avant d'envoyer.",
    contactSend: "Envoyer",
    contactSending: "Envoi en cours...",
    contactSent: "Message envoyé. Nous te répondrons rapidement.",
    contactError: "Échec de l'envoi. Réessaie ou écris à tagtales@brignole.ch.",
    applyPrompt: "Tu es writer ou agent et tu veux exposer sur Tag Tales ?",
    applyCta: "Envoyer ta demande",
  },
  de: {
    seoTitle: "Über uns | Tag Tales Gallery & Aelle Hip Hop Magazine",
    seoDescription:
      "Die Philosophie der Tag Tales Gallery und das historische Erbe des Aelle Hip Hop Magazine (1991–2001), gegründet in Genua von Claudio 'Sid' Brignole.",
    kicker: "TAG TALES GALLERY · WURZELN SEIT 1991",
    title: "ÜBER UNS",
    lead: "Die Geschichte jedes Writers beginnt mit einem Tag.",
    manifestoIntro:
      "Tag Tales ist keine traditionelle Kunstgalerie und will es auch nicht sein. Wir verbinden Straße und Sammler in einem Raum ausschließlich für authentisches, handgemachtes Graffiti Writing, ohne Street-Art-Mix, Deko-Bilder oder KI.",
    pillarsTitle: "VON WRITERN, FÜR WRITER",
    pillars: [
      {
        num: "0% KI",
        title: "100% HANDGEMACHT",
        text: "Keine Algorithmen, keine synthetischen Bilder. Jede Ausstellung wird menschlich geprüft und erhält das nummerierte «Handgemacht»-Siegel.",
      },
      {
        num: "0%",
        title: "PROVISION ORIGINALE",
        text: "Bei Originalwerken nimmt Tag Tales null Prozent: der Writer bestimmt den Preis, spricht direkt mit Sammlern und behält 100 %.",
      },
      {
        num: "FEST",
        title: "BETRÄGE VORAB FESTGELEGT",
        text: "Ausstellungen und Mini-Ausstellungen mit festen Euro-Beträgen auf Drucke und Bekleidung, allein oder mit Agent.",
      },
    ],
    heritageKicker: "DIE WURZELN · 1991-2001",
    heritageTitle: "AELLE HIP HOP MAGAZINE",
    heritageParagraphs: [
      "Alles begann 1991 in Genua, Italien, als ein frisch diplomierter Grafikdesigner, Claudio Brignole, für alle einfach Sid, aus ein paar fotokopierten Blättern ein Fanzine namens Alleanza Latina zusammenstellte, inspiriert von Kid Frosts Latin Alliance.",
      "In kleinen Auflagen auf Jams und in Plattenläden verteilt, landete es bei Paola «ZKR» Zukar, die Sid ausfindig machte und einstieg. Ab Ausgabe 7 erschien das Heft in Farbe als Aelle; im September 1995 (Ausgabe 13) kam es landesweit an alle Kioske Italiens und wuchs später zum monatlichen AL Magazine bis zur 53. und letzten Druckausgabe im März 2001.",
      "Vor dem Zeitalter der sozialen Medien war Aelle «unser Internet»: Jam-Berichte, unzählige Graffiti-Seiten und Interviews mit den Pionieren der Szene. 2022 kehrte das Archiv unter aelle.hiphop online zurück. Heute führt Tag Tales dieses Erbe fort: damals gab Papier der Bewegung Würde; heute macht das Digitale sie nachhaltig und weltweit.",
    ],
    credoQuote:
      "«AL Magazine ist eine unabhängige Zeitschrift, frei in ihren Entscheidungen und Inhalten. Ohne politischen, ideologischen oder kommerziellen Einfluss...»",
    credoAttribution: "Aus dem «Credo von AL Magazine», in jeder Ausgabe gedruckt (1991–2001)",
    coversTitle: "HISTORISCHE COVER",
    coversSubtitle: "Vier legendäre Ausgaben aus dem Archiv von Aelle / AL Magazine zwischen Writing, Rap und echter Kultur.",
    covers: [
      { ...COVERS_BASE[0], caption: "Nov–Dez 1993 · 12 Farbseiten Aerosol Art" },
      { ...COVERS_BASE[1], caption: "LL Cool J Special · Die Kiosk-Ära" },
      { ...COVERS_BASE[2], caption: "Cover von Eron · Italienisches Writing" },
      { ...COVERS_BASE[3], caption: "Jul–Aug 1999 · Phase 2, «Dominion Reality»" },
    ],
    archiveCta: "Die ganze Geschichte auf aelle.hiphop lesen",
    founderKicker: "HINTER DER GALERIE",
    founderTitle: "CLAUDIO «SID» BRIGNOLE",
    founderIntro:
      "Von den Wänden der späten 80er über die Aelle-Redaktion in den Gassen von Genua, Italien, bis zur Tag Tales Gallery: über fünfunddreißig Jahre in derselben Kultur, und ein paar graue Haare mehr.",
    progression: [
      {
        src: "/about-img/sid-1989.webp",
        year: "1989",
        caption: "Sid vor seinem Piece, 1989",
        position: "object-top",
      },
      {
        src: "/about-img/sid-anni-90.webp",
        year: "90ER JAHRE",
        caption: "Mit Paola ZKR in der Aelle-Redaktion, Genua (Italien)",
        position: "object-center",
      },
      {
        src: "/about-img/sid-attuale.webp",
        year: "HEUTE",
        caption: "Claudio «Sid» Brignole heute",
        position: "object-top",
      },
    ],
    contactTitle: "KONTAKT",
    contactSubtitle: "Fragen zu Ausstellungen, Kooperationen oder dem Archiv? Schreib uns direkt.",
    contactName: "Name",
    contactEmail: "E-Mail",
    contactMessage: "Nachricht",
    contactGdpr: "Ich akzeptiere die Datenschutzerklärung, um eine Antwort zu erhalten.",
    contactGdprError: "Bitte akzeptiere zuerst die Datenschutzerklärung.",
    contactSend: "Nachricht senden",
    contactSending: "Wird gesendet...",
    contactSent: "Nachricht gesendet. Wir melden uns bald.",
    contactError: "Senden fehlgeschlagen. Bitte versuche es erneut oder schreibe an tagtales@brignole.ch.",
    applyPrompt: "Du bist Writer oder Agent und möchtest auf Tag Tales ausstellen?",
    applyCta: "Jetzt bewerben",
  },
  es: {
    seoTitle: "Sobre nosotros | Tag Tales Gallery & Aelle Hip Hop Magazine",
    seoDescription:
      "La filosofía de Tag Tales Gallery y el legado histórico de Aelle Hip Hop Magazine (1991–2001), fundada en Génova por Claudio «Sid» Brignole.",
    kicker: "TAG TALES GALLERY · RAÍCES EN 1991",
    title: "SOBRE NOSOTROS",
    lead: "La historia de cada writer comienza con un tag.",
    manifestoIntro:
      "Tag Tales no es una galería de arte tradicional y no quiere serlo. Nacimos para unir la calle y el coleccionismo en un espacio dedicado exclusivamente al graffiti writing auténtico, hecho a mano, sin street art genérico ni inteligencia artificial.",
    pillarsTitle: "DE WRITERS, PARA WRITERS",
    pillars: [
      {
        num: "0% IA",
        title: "100% HECHO A MANO",
        text: "Sin algoritmos ni imágenes sintéticas. Cada exposición es verificada por personas reales y recibe el sello numerado «Hecho a mano».",
      },
      {
        num: "0%",
        title: "COMISIÓN EN ORIGINALES",
        text: "En las obras originales Tag Tales no cobra nada: el writer fija su precio, trata directamente con el coleccionista y se queda el 100 %.",
      },
      {
        num: "FIJAS",
        title: "CUOTAS DECLARADAS ANTES",
        text: "Exposiciones y mini-exposiciones con cuotas fijas en euros declaradas de antemano en láminas y ropa, por tu cuenta o con un agente.",
      },
    ],
    heritageKicker: "LAS RAÍCES · 1991-2001",
    heritageTitle: "AELLE HIP HOP MAGAZINE",
    heritageParagraphs: [
      "Todo comenzó en Génova, Italia, en 1991, cuando un joven recién diplomado en diseño gráfico, Claudio Brignole, conocido por todos como Sid, montó un fanzine con unas pocas hojas fotocopiadas llamado Alleanza Latina, inspirado por la Latin Alliance de Kid Frost.",
      "Distribuido mano a mano en jams y tiendas de discos, llegó a Paola «ZKR» Zukar, que encontró a Sid y se sumó al proyecto. Desde el número 7 pasó al color como Aelle; en septiembre de 1995 (número 13) llegó a los quioscos de toda Italia, convirtiéndose en la revista mensual AL Magazine hasta su número 53 y último en marzo de 2001.",
      "Antes de las redes sociales, Aelle fue «nuestro internet»: crónicas de jams, decenas de páginas de graffiti y entrevistas a pioneros. En 2022 el archivo volvió online en aelle.hiphop. Hoy Tag Tales recoge ese testigo: entonces el papel daba dignidad al movimiento; hoy lo digital lo hace sostenible y global.",
    ],
    credoQuote:
      "«AL Magazine es una publicación independiente, libre en sus decisiones y contenidos. Sin influencias políticas, ideológicas ni comerciales...»",
    credoAttribution: "Del «Credo de AL Magazine», impreso en cada número (1991–2001)",
    coversTitle: "PORTADAS HISTÓRICAS",
    coversSubtitle: "Cuatro números icónicos del archivo de Aelle / AL Magazine, entre writing, rap y cultura real.",
    covers: [
      { ...COVERS_BASE[0], caption: "Nov–Dic 1993 · 12 páginas a color de aerosol art" },
      { ...COVERS_BASE[1], caption: "Especial LL Cool J · La etapa en quioscos" },
      { ...COVERS_BASE[2], caption: "Portada de Eron · Pioneros del writing italiano" },
      { ...COVERS_BASE[3], caption: "Jul–Ago 1999 · Phase 2, «Dominion Reality»" },
    ],
    archiveCta: "Lee toda la historia en aelle.hiphop",
    founderKicker: "QUIÉN ESTÁ DETRÁS",
    founderTitle: "CLAUDIO «SID» BRIGNOLE",
    founderIntro:
      "De los muros de finales de los 80 a la redacción de Aelle en las callejuelas de Génova, Italia, hasta Tag Tales Gallery: más de treinta y cinco años en la misma cultura, y algunas canas más.",
    progression: [
      {
        src: "/about-img/sid-1989.webp",
        year: "1989",
        caption: "Sid frente a su pieza, 1989",
        position: "object-top",
      },
      {
        src: "/about-img/sid-anni-90.webp",
        year: "AÑOS 90",
        caption: "Con Paola ZKR en la redacción de Aelle, Génova (Italia)",
        position: "object-center",
      },
      {
        src: "/about-img/sid-attuale.webp",
        year: "HOY",
        caption: "Claudio «Sid» Brignole hoy",
        position: "object-top",
      },
    ],
    contactTitle: "CONTÁCTANOS",
    contactSubtitle: "¿Preguntas sobre exposiciones, colaboraciones o el archivo? Escríbenos.",
    contactName: "Nombre",
    contactEmail: "Email",
    contactMessage: "Mensaje",
    contactGdpr: "Acepto la política de privacidad para recibir respuesta a mi mensaje.",
    contactGdprError: "Acepta la política de privacidad antes de enviar.",
    contactSend: "Enviar mensaje",
    contactSending: "Enviando...",
    contactSent: "Mensaje enviado. Te responderemos pronto.",
    contactError: "No se pudo enviar. Inténtalo de nuevo o escribe a tagtales@brignole.ch.",
    applyPrompt: "¿Eres writer o agente y quieres exponer en Tag Tales?",
    applyCta: "Enviar solicitud",
  },
};
