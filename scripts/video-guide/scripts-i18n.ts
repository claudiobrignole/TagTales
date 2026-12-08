export type StatBlock = {
  big: string;
  label: string;
  sub: string;
  accent?: boolean;
};

export type Scene = {
  id: string;
  theme: "dark" | "light" | "orange";
  kicker: string;
  title: string;
  titleHuge?: boolean;
  subtitle?: string;
  narration: string;
  caption: string;
  stats?: StatBlock[];
  bullets?: string[];
  cta?: string;
};

export const EXTRA_TTS_STYLES: Record<string, { voice: string; instruction: string }> = {
  en: {
    voice: "Orus",
    instruction:
      "Read as a natural native English speaker with a crisp, confident, brisk editorial rhythm. Pronounce 'Tag Tales', 'graffiti writing', and all numbers clearly and naturally. Do not add any commentary, read only the text below:",
  },
  fr: {
    voice: "Orus",
    instruction:
      "Lis avec une voix naturelle de locuteur natif français, rythme fluide et dynamique, articulation claire. Prononce naturellement en anglais 'Tag Tales', 'graffiti writing' et 'store'. N'ajoute aucun commentaire, lis uniquement le texte suivant :",
  },
  de: {
    voice: "Orus",
    instruction:
      "Lies mit einer natürlichen, muttersprachlichen deutschen Sprecherstimme, flüssigem und klarem Tempo. Sprich 'Tag Tales', 'Graffiti Writing' und 'Store' natürlich englisch aus. Füge keine Kommentare hinzu, lies nur den folgenden Text:",
  },
  es: {
    voice: "Orus",
    instruction:
      "Lee con voz natural de locutor nativo español, ritmo ágil y claro, dicción limpia. Pronuncia de forma natural en inglés 'Tag Tales', 'graffiti writing' y 'store'. No añadas comentarios, lee únicamente el siguiente texto:",
  },
};

export const EXTRA_SCRIPTS: Record<string, Scene[]> = {
  // =========================================================================
  // ENGLISH (EN) — €500 threshold expressed as ~$540 ("around 540 dollars")
  // =========================================================================
  "writer:en": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "WRITER GUIDE · TAG TALES",
      title: "HOW TAG TALES\nWORKS",
      subtitle: "Online exhibitions and mini-exhibitions dedicated exclusively to authentic, handmade graffiti writing.",
      narration:
        "Welcome to Tag Tales: the online space for exhibitions and mini-exhibitions of authentic, handmade graffiti writing, with zero artificial intelligence.",
      caption: "Authentic handmade graffiti exhibitions & mini-exhibitions · 0% AI.",
      stats: [
        { big: "0%", label: "ARTIFICIAL INTELLIGENCE", sub: "Real artworks only, drawn by hand" },
        { big: "0%", label: "COMMISSION ON ORIGINALS", sub: "You keep 100% of original sales", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "STEP 01 · JOIN THE GALLERY",
      title: "START IN\n3 STEPS",
      narration:
        "Submit your application on Tag Tales. Once your portfolio is approved, you receive an invite to your private dashboard and sign the digital framework agreement.",
      caption: "1. Apply online · 2. Get your invite · 3. Sign digitally in minutes.",
      stats: [
        { big: "01", label: "ONLINE APPLICATION", sub: "Submit your portfolio links at tagtalesgallery.com" },
        { big: "02", label: "PERSONAL INVITE", sub: "Instant access to your private writer dashboard" },
        { big: "03", label: "DIGITAL AGREEMENT", sub: "Signed online in just a few minutes", accent: true },
      ],
    },
    {
      id: "03-numeri",
      theme: "dark",
      kicker: "STEP 02 · EXHIBITIONS & MINI-EXHIBITIONS",
      title: "2 TO 10 WORKS\nPER CATEGORY",
      narration:
        "For every exhibition or mini-exhibition, you upload from two to ten artworks per category: originals with zero commission, limited edition prints, large formats, and apparel.",
      caption: "Minimum 2, maximum 10 artworks for every category.",
      stats: [
        { big: "2–10", label: "ORIGINAL ARTWORKS", sub: "Direct collector contact · 0% commission", accent: true },
        { big: "2–10", label: "LIMITED EDITIONS", sub: "Numbered runs of 20–100 or timed editions" },
        { big: "2–10", label: "LARGE FORMATS", sub: "Posters 24×36 in · Canvases 20×30 & 40×60 in" },
        { big: "2–10", label: "APPAREL", sub: "T-Shirts & Sweatshirts shipped worldwide" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "STEP 03 · FILE SPECS",
      title: "FILE FORMATS\n& STORE COPY",
      narration:
        "For posters and canvases, upload two-by-three files of at least six thousand by nine thousand pixels. For T-shirts and sweatshirts, upload transparent PNGs of at least thirty-six hundred by forty-eight hundred pixels. Write titles and descriptions in your own language: we translate them automatically.",
      caption: "6000×9000 px (2:3) prints · Transparent PNG 3600×4800 px apparel.",
      stats: [
        { big: "6000×9000", label: "POSTERS & CANVASES (2:3)", sub: "At least 150 DPI · Poster 61×91 · Canvas 51×76 & 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRTS & SWEATS (PNG)", sub: "Transparent background required · No JPG", accent: true },
        { big: "5 LANGS", label: "AUTO TRANSLATION", sub: "Write in your language: we translate for the store" },
      ],
    },
    {
      id: "05-sigillo",
      theme: "dark",
      kicker: "STEP 04 · APPROVAL & SEAL",
      title: "HANDMADE\nSEAL",
      narration:
        "Confirm the digital contract signed in a few minutes and submit your exhibition. After human review, you receive the numbered Handmade seal — displayed on your exhibition page and writer profile — and your products go live in your store collection.",
      caption: "Numbered «Handmade» seal on your exhibition and writer profile.",
      bullets: [
        "Digital contract signed in just a few minutes",
        "Human review on files and authenticity (zero AI)",
        "Numbered «Handmade» seal on exhibition & writer profile",
        "Dedicated collection on store.aelle.hiphop in 5 languages",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "STEP 05 · EARNINGS & PAYOUTS",
      title: "FIXED PAYOUTS\n~$540 THRESHOLD",
      narration:
        "Every store sale updates your dashboard with fixed euro payouts for every product type, from seven to one hundred and sixty-four euros, while on originals you keep one hundred percent. Once you reach around five hundred and forty dollars, you can request a bank transfer at any time.",
      caption: "Fixed payouts €7–€164 · 0% on originals · Payout anytime from ~$540.",
      stats: [
        { big: "100%", label: "ON ORIGINALS", sub: "Direct collector inquiry, zero fees taken" },
        { big: "€7 TO €164", label: "FIXED PAYOUTS", sub: "Fixed euro payouts for every product type" },
        { big: "~$540", label: "PAYOUT THRESHOLD", sub: "Once you reach ~$540 (€500), request a bank transfer anytime", accent: true },
      ],
    },
    {
      id: "06b-writer-agente",
      theme: "dark",
      kicker: "SOLO OR WITH AN AGENT",
      title: "JUST FOCUS\nON PAINTING",
      narration:
        "Prefer getting help so you can focus only on painting? Work with an agent who curates your exhibitions: choose one selected by Tag Tales or someone you trust to represent you, setting their percentage on sales — especially on originals — through a direct agreement together.",
      caption: "Work with an agent and set their sales percentage through a direct agreement.",
      bullets: [
        "DIY mode: manage your own exhibitions independently",
        "With an Agent: you paint, your representative handles the rest",
        "Choose a Tag Tales selected agent or someone you trust",
        "Agree directly on their sales percentage, especially on originals",
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "TAKE YOUR STYLE\nWORLDWIDE\nFOR FREE",
      subtitle: "Zero artificial intelligence. Pure authentic graffiti writing.",
      narration:
        "Zero artificial intelligence, pure original style. Take your style worldwide for free: get started now on Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "agent:en": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "AGENT GUIDE · TAG TALES",
      title: "CURATE YOUR\nWRITERS' SHOWS",
      subtitle: "For galleries, crews, curators, and trusted representatives of authentic graffiti writers.",
      narration:
        "Welcome to Tag Tales. Whether you are a gallery, a crew, a curator, or a trusted representative of a writer, you can manage online exhibitions and mini-exhibitions with zero artificial intelligence.",
      caption: "Curated exhibitions & mini-exhibitions for your writers · 0% AI.",
      stats: [
        { big: "0%", label: "ARTIFICIAL INTELLIGENCE", sub: "Authentic handmade graffiti writing only" },
        { big: "100%", label: "CENTRALIZED DASHBOARD", sub: "Writers, exhibitions, files & sales in one place", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "STEP 01 · AGENT ONBOARDING",
      title: "ACTIVATE YOUR\nAGENT PROFILE",
      narration:
        "Submit your application on Tag Tales. Once approved, you get access to the agent dashboard and sign the digital framework agreement.",
      caption: "1. Apply online · 2. Access agent dashboard · 3. Sign digitally.",
      stats: [
        { big: "01", label: "ONLINE APPLICATION", sub: "Apply as an agent at tagtalesgallery.com" },
        { big: "02", label: "AGENT DASHBOARD", sub: "Instant access to your private management area" },
        { big: "03", label: "DIGITAL AGREEMENT", sub: "Signed online in just a few minutes", accent: true },
      ],
    },
    {
      id: "03-writer",
      theme: "dark",
      kicker: "STEP 02 · YOUR WRITERS",
      title: "INVITE & MANAGE\nYOUR WRITERS",
      narration:
        "From your dashboard you invite the writers you represent and organize exhibitions and mini-exhibitions with two to ten artworks per category. We ask for at least one exhibition per year, with zero penalties.",
      caption: "2–10 works per category · At least 1 show/year · Zero penalties.",
      stats: [
        { big: "2–10", label: "WORKS PER CATEGORY", sub: "Originals, limited editions, prints & apparel", accent: true },
        { big: "1+", label: "SHOW PER YEAR", sub: "Zero penalties · Clear, flexible collaboration" },
        { big: "1 ON 1", label: "TRANSPARENT SETUP", sub: "Every writer confirms their agent in their dashboard" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "STEP 03 · FILES & STORE",
      title: "UPLOAD THE FILES\nWE HANDLE THE REST",
      narration:
        "Upload your writers' artwork files: six thousand by nine thousand pixels for posters and canvases, transparent PNG thirty-six hundred by forty-eight hundred pixels for T-shirts and sweatshirts. We automatically translate your descriptions into five languages.",
      caption: "6000×9000 px (2:3) prints · PNG 3600×4800 px apparel · 5 languages.",
      stats: [
        { big: "6000×9000", label: "POSTERS & CANVASES (2:3)", sub: "At least 150 DPI · Poster 61×91 · Canvas 51×76 & 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRTS & SWEATS (PNG)", sub: "Transparent background required · No JPG", accent: true },
        { big: "5 LANGS", label: "AUTO TRANSLATION", sub: "Write in your language: we translate for the store" },
      ],
    },
    {
      id: "05-approvazione",
      theme: "dark",
      kicker: "STEP 04 · SIGNING & SEAL",
      title: "HANDMADE\nSEAL",
      narration:
        "For each exhibition, confirm the digital contract signed in a few minutes. After human review, the exhibition receives the numbered Handmade seal and the products go live on the store.",
      caption: "Fast digital signing · «Handmade» seal · Worldwide store.",
      bullets: [
        "Digital contract signed in just a few minutes",
        "Human review on files and authenticity (zero AI)",
        "Numbered «Handmade» seal on exhibition & writer profile",
        "Dedicated collection on store.aelle.hiphop in 5 languages",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "STEP 05 · EARNINGS & PAYOUTS",
      title: "FIXED PAYOUTS\n~$540 THRESHOLD",
      narration:
        "Track all of your writers' sales in real time with fixed euro payouts for every product type, from seven to one hundred and sixty-four euros. On originals Tag Tales takes zero commission: you freely negotiate your own percentage through a direct agreement with the writer you represent. Once you reach around five hundred and forty dollars, you can request a bank transfer at any time.",
      caption: "Free agreement on originals · Fixed €7–€164 · Payout from ~$540.",
      stats: [
        { big: "AGREEMENT", label: "ORIGINALS PERCENTAGE", sub: "Tag Tales takes 0%: negotiate your share directly with the writer" },
        { big: "€7 TO €164", label: "FIXED PAYOUTS", sub: "Fixed euro payouts for every product type" },
        { big: "~$540", label: "PAYOUT THRESHOLD", sub: "Once you reach ~$540 (€500), request a bank transfer anytime", accent: true },
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "TAKE YOUR WRITERS\nWORLDWIDE\nFOR FREE",
      subtitle: "Zero artificial intelligence. Pure authentic graffiti writing.",
      narration:
        "Zero artificial intelligence, pure original style. Take your writers worldwide for free: start now as an agent on Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "overview:en": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "TAG TALES · GRAFFITI WRITING",
      title: "THE ONLINE GALLERY\nFOR GRAFFITI WRITING",
      subtitle: "One space dedicated exclusively to authentic, handmade graffiti writing — for collectors, writers, and agents.",
      narration:
        "Welcome to Tag Tales: the online gallery dedicated to authentic, handmade graffiti writing, with zero artificial intelligence. One space for collectors, writers, and agents.",
      caption: "Collectors, Writers & Agents · 100% handmade · 0% AI.",
      stats: [
        { big: "0%", label: "ARTIFICIAL INTELLIGENCE", sub: "Real artworks only, verified one by one" },
        { big: "3 ROLES", label: "ONE ECOSYSTEM", sub: "Collectors, Writers, and Agents", accent: true },
      ],
    },
    {
      id: "02-collezionisti",
      theme: "light",
      kicker: "01 · FOR COLLECTORS",
      title: "AUTHENTIC\nHANDMADE ART",
      narration:
        "Are you a collector? Discover exhibitions and mini-exhibitions verified with the numbered Handmade seal. Shop posters, canvases, limited editions, and apparel on the store, or contact the writer directly for original artworks.",
      caption: "«Handmade» seal · Direct originals · Worldwide store shipping.",
      stats: [
        { big: "100%", label: "HANDMADE", sub: "Numbered seal on every exhibition and writer profile", accent: true },
        { big: "4 TYPES", label: "ART & MERCH", sub: "Originals, Limited Editions, Posters/Canvases & Apparel" },
        { big: "5 LANGS", label: "GLOBAL STORE", sub: "Worldwide shipping from each writer's collection" },
      ],
    },
    {
      id: "03-writers",
      theme: "dark",
      kicker: "02 · FOR WRITERS",
      title: "EXHIBIT WORLDWIDE\nFOR FREE",
      narration:
        "Are you a writer? Build exhibitions and mini-exhibitions with two to ten artworks per category. Zero commission on originals, fixed euro payouts from seven to one hundred and sixty-four euros on store products, and once you reach around five hundred and forty dollars you can request a bank transfer at any time.",
      caption: "2–10 works per category · 0% originals · Fixed payouts €7–€164.",
      stats: [
        { big: "0%", label: "ON ORIGINALS", sub: "You keep 100% of original sales", accent: true },
        { big: "€7 TO €164", label: "FIXED PAYOUTS", sub: "Fixed euro payouts for every product type" },
        { big: "~$540", label: "PAYOUT THRESHOLD", sub: "Once you reach ~$540 (€500), request a bank transfer anytime" },
      ],
    },
    {
      id: "04-writer-agente",
      theme: "light",
      kicker: "SOLO OR WITH AN AGENT",
      title: "JUST FOCUS\nON PAINTING",
      narration:
        "Prefer getting help so you can focus only on painting? Work with an agent who curates your exhibitions: choose one selected by Tag Tales or someone you trust to represent you.",
      caption: "Choose a Tag Tales selected agent or someone you trust.",
      bullets: [
        "DIY mode: manage your exhibitions independently",
        "With an Agent: you paint, your representative handles the rest",
        "Choose a Tag Tales selected agent or someone you trust",
        "Digital contract signed in minutes, always transparent",
      ],
    },
    {
      id: "05-agenti",
      theme: "dark",
      kicker: "03 · FOR AGENTS",
      title: "CURATE & PROMOTE\nYOUR WRITERS",
      narration:
        "Are you a gallery, crew, curator, or representing a writer? As an agent on Tag Tales you manage exhibitions, files, and sales from one dashboard, with automatic translation into five languages and transparent fixed payouts.",
      caption: "One dashboard · Auto-translation in 5 languages · Fixed payouts.",
      stats: [
        { big: "1", label: "UNIFIED DASHBOARD", sub: "Invite writers, upload files, and track every sale", accent: true },
        { big: "5 LANGS", label: "AUTOMATIC STORE", sub: "Write in your language: we translate automatically" },
        { big: "2–10", label: "WORKS PER CATEGORY", sub: "Complete exhibitions and mini-exhibitions in minutes" },
      ],
    },
    {
      id: "06-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "ONLY\nGRAFFITI",
      titleHuge: true,
      subtitle: "Collectors, writers, and agents. Zero artificial intelligence, pure authentic graffiti writing.",
      narration:
        "Collectors, writers, and agents: zero artificial intelligence, only authentic handmade graffiti. Discover Tag Tales now.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  // =========================================================================
  // FRANÇAIS (FR)
  // =========================================================================
  "writer:fr": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "GUIDE WRITER · TAG TALES",
      title: "COMMENT FONCTIONNE\nTAG TALES",
      subtitle: "Expositions et mini-expositions en ligne dédiées exclusivement au graffiti writing authentique, fait main.",
      narration:
        "Bienvenue sur Tag Tales : l'espace en ligne pour des expositions et mini-expositions de graffiti writing authentique, fait main, sans intelligence artificielle.",
      caption: "Expositions et mini-expositions de graffiti authentique · 0% IA.",
      stats: [
        { big: "0%", label: "INTELLIGENCE ARTIFICIELLE", sub: "Uniquement de vraies œuvres, réalisées à la main" },
        { big: "0%", label: "COMMISSION ORIGINAUX", sub: "Le revenu te revient intégralement", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "ÉTAPE 01 · REJOINDRE LA GALERIE",
      title: "ENTRE EN\n3 ÉTAPES",
      narration:
        "Envoie ta demande sur Tag Tales. Une fois ton portfolio approuvé, tu reçois l'invitation à ton espace privé et tu signes l'accord-cadre numérique.",
      caption: "1. Demande en ligne · 2. Invitation privée · 3. Signature numérique.",
      stats: [
        { big: "01", label: "DEMANDE EN LIGNE", sub: "Remplis le formulaire sur tagtalesgallery.com avec tes liens" },
        { big: "02", label: "INVITATION PRIVÉE", sub: "Accès immédiat à ton tableau de bord writer" },
        { big: "03", label: "ACCORD-CADRE", sub: "Contrat signé en numérique en quelques minutes", accent: true },
      ],
    },
    {
      id: "03-numeri",
      theme: "dark",
      kicker: "ÉTAPE 02 · EXPOSITIONS & MINI-EXPOSITIONS",
      title: "DE 2 À 10 ŒUVRES\nPAR CATÉGORIE",
      narration:
        "Pour chaque exposition ou mini-exposition, tu charges de deux à dix œuvres par catégorie : originaux sans commission, éditions limitées, grands formats et vêtements.",
      caption: "Minimum 2, maximum 10 œuvres pour chaque catégorie.",
      stats: [
        { big: "2–10", label: "ŒUVRES ORIGINALES", sub: "Vente directe · 0% commission", accent: true },
        { big: "2–10", label: "ÉDITIONS LIMITÉES", sub: "Tirage 20–100 exemplaires ou limité dans le temps" },
        { big: "2–10", label: "GRANDS FORMATS", sub: "Posters 61×91 · Toiles 51×76 et 102×152 cm" },
        { big: "2–10", label: "VÊTEMENTS", sub: "T-Shirts et Sweats expédiés dans le monde" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "ÉTAPE 03 · FORMATS TECHNIQUES",
      title: "FORMATS FICHIERS\n& TEXTES STORE",
      narration:
        "Pour les posters et toiles, il faut des fichiers deux tiers d'au moins six mille par neuf mille pixels ; pour les t-shirts et sweats, des PNG transparents d'au moins trois mille six cents par quatre mille huit cents pixels. Écris dans ta langue : nous traduisons automatiquement.",
      caption: "6000×9000 px (2:3) impressions · PNG 3600×4800 px vêtements.",
      stats: [
        { big: "6000×9000", label: "POSTERS & TOILES (2:3)", sub: "Minimum 150 DPI · Poster 61×91 · Toiles 51×76 et 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRTS & SWEATS (PNG)", sub: "Fond transparent obligatoire · Pas de JPG", accent: true },
        { big: "5 LANGUES", label: "TRADUCTION AUTOMATIQUE", sub: "Écris dans ta langue : nous traduisons pour le store" },
      ],
    },
    {
      id: "05-sigillo",
      theme: "dark",
      kicker: "ÉTAPE 04 · VALIDATION & SCEAU",
      title: "SCEAU FAIT\nÀ LA MAIN",
      narration:
        "Tu confirmes le contrat signé en numérique en quelques minutes et tu envoies l'exposition. Après vérification humaine, tu reçois le sceau numéroté Fait main — visible sur ta page d'exposition et ton profil — et tes produits arrivent dans ta collection sur le store.",
      caption: "Sceau «Fait main» sur l'exposition et sur le profil writer.",
      bullets: [
        "Contrat signé en numérique en quelques minutes",
        "Vérification humaine des fichiers et de l'authenticité (zéro IA)",
        "Sceau numéroté «Fait main» sur l'exposition et le profil",
        "Collection dédiée sur store.aelle.hiphop en 5 langues",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "ÉTAPE 05 · REVENUS & VIREMENTS",
      title: "PARTS FIXES\nSEUIL 500 €",
      narration:
        "Chaque vente sur le store met à jour ton tableau de bord avec des parts fixes en euros pour chaque type de produit, de sept à cent soixante-quatre euros, tandis que sur les originaux tu encaisses cent pour cent. Dès que tu atteins cinq cents euros, tu peux demander le virement à tout moment.",
      caption: "Parts fixes de 7€ à 164€ · 0% originaux · Virement dès 500 €.",
      stats: [
        { big: "100%", label: "SUR LES ORIGINAUX", sub: "Contact direct avec le collectionneur, zéro frais" },
        { big: "DE 7€ À 164€", label: "PARTS FIXES", sub: "Parts fixes en euros pour chaque type de produit" },
        { big: "500 €", label: "SEUIL DE VIREMENT", sub: "Dès que tu atteins 500 €, demande ton virement à tout moment", accent: true },
      ],
    },
    {
      id: "06b-writer-agente",
      theme: "dark",
      kicker: "EN SOLO OU AVEC UN AGENT",
      title: "CONCENTRE-TOI\nSUR LA PEINTURE",
      narration:
        "Tu préfères te faire aider et penser uniquement à peindre ? Confie tes expositions à un agent : tu peux choisir parmi ceux sélectionnés par Tag Tales ou une personne de confiance qui te représente, en définissant ensemble par un accord son pourcentage sur les ventes, notamment sur les originaux.",
      caption: "Choisis un agent et définis son pourcentage par un accord direct.",
      bullets: [
        "Formule Solo : tu gères tes expositions en autonomie",
        "Avec un Agent : tu peins, ton représentant gère le reste",
        "Choisis un agent sélectionné par Tag Tales ou un proche de confiance",
        "Définis par un accord son pourcentage, surtout sur les originaux",
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "PORTE TON STYLE\nDANS LE MONDE\nGRATUITEMENT",
      subtitle: "Zéro intelligence artificielle. Uniquement du graffiti writing authentique.",
      narration:
        "Zéro intelligence artificielle, uniquement du style original. Porte ton style dans le monde entier gratuitement : commence dès maintenant sur Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "agent:fr": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "GUIDE AGENTS · TAG TALES",
      title: "GÈRE LES EXPOS\nDE TES WRITERS",
      subtitle: "Pour galeries, crews, curateurs et personnes de confiance représentant des writers authentiques.",
      narration:
        "Bienvenue sur Tag Tales. Si tu es une galerie, un crew, un curateur ou une personne de confiance d'un writer, tu peux gérer des expositions et mini-expositions en ligne sans intelligence artificielle.",
      caption: "Expositions et mini-expositions gérées pour tes writers · 0% IA.",
      stats: [
        { big: "0%", label: "INTELLIGENCE ARTIFICIELLE", sub: "Graffiti writing authentique fait main uniquement" },
        { big: "100%", label: "GESTION CENTRALISÉE", sub: "Writers, expos, fichiers et ventes dans un seul espace", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "ÉTAPE 01 · ACCÈS AGENT",
      title: "ACTIVE TON\nPROFIL AGENT",
      narration:
        "Envoie ta demande sur Tag Tales. Après validation, tu accèdes au tableau de bord agent et tu signes l'accord-cadre numérique.",
      caption: "1. Demande en ligne · 2. Tableau de bord agent · 3. Signature numérique.",
      stats: [
        { big: "01", label: "DEMANDE EN LIGNE", sub: "Postule comme agent sur tagtalesgallery.com" },
        { big: "02", label: "ESPACE AGENT", sub: "Accès immédiat à ton tableau de bord dédié" },
        { big: "03", label: "ACCORD-CADRE", sub: "Contrat signé en numérique en quelques minutes", accent: true },
      ],
    },
    {
      id: "03-writer",
      theme: "dark",
      kicker: "ÉTAPE 02 · TES WRITERS",
      title: "INVITE ET GÈRE\nTES WRITERS",
      narration:
        "Depuis ton espace, tu invites les writers que tu représentes et tu organises des expositions et mini-expositions de deux à dix œuvres par catégorie. Nous demandons au moins une exposition par an, sans aucune pénalité.",
      caption: "2 à 10 œuvres par catégorie · Au moins 1 expo/an · Zéro pénalité.",
      stats: [
        { big: "2–10", label: "ŒUVRES PAR CATÉGORIE", sub: "Originaux, éditions limitées, impressions et vêtements", accent: true },
        { big: "1+", label: "EXPOSITION PAR AN", sub: "Aucune pénalité · Collaboration claire et souple" },
        { big: "1 À 1", label: "RELATION TRANSPARENTE", sub: "Chaque writer confirme son agent dans son espace" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "ÉTAPE 03 · FICHIERS & STORE",
      title: "CHARGE LES FICHIERS\nON GÈRE LE RESTE",
      narration:
        "Tu charges les fichiers de tes writers : six mille par neuf mille pixels pour les posters et toiles, PNG transparent trois mille six cents par quatre mille huit cents pixels pour les t-shirts et sweats. Nous traduisons automatiquement tes textes en cinq langues.",
      caption: "6000×9000 px (2:3) · PNG 3600×4800 px vêtements · 5 langues.",
      stats: [
        { big: "6000×9000", label: "POSTERS & TOILES (2:3)", sub: "Minimum 150 DPI · Poster 61×91 · Toiles 51×76 et 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRTS & SWEATS (PNG)", sub: "Fond transparent obligatoire · Pas de JPG", accent: true },
        { big: "5 LANGUES", label: "TRADUCTION AUTOMATIQUE", sub: "Écris dans ta langue : nous traduisons pour le store" },
      ],
    },
    {
      id: "05-approvazione",
      theme: "dark",
      kicker: "ÉTAPE 04 · SIGNATURE & SCEAU",
      title: "SCEAU FAIT\nÀ LA MAIN",
      narration:
        "Pour chaque exposition, vous confirmez le contrat signé en numérique en quelques minutes. Après vérification humaine, l'exposition reçoit le sceau numéroté Fait main et les produits sont mis en ligne sur le store.",
      caption: "Signature rapide · Sceau «Fait main» · Store international.",
      bullets: [
        "Contrat signé en numérique en quelques minutes",
        "Vérification humaine des fichiers et de l'authenticité (zéro IA)",
        "Sceau «Fait main» sur l'exposition et le profil du writer",
        "Collection dédiée sur store.aelle.hiphop en 5 langues",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "ÉTAPE 05 · REVENUS & VIREMENTS",
      title: "PARTS FIXES\nSEUIL 500 €",
      narration:
        "Tu suis en temps réel toutes les ventes de tes writers avec des parts fixes en euros pour chaque type de produit, de sept à cent soixante-quatre euros. Sur les originaux, Tag Tales ne prélève rien : tu négocies librement ton pourcentage par un accord direct avec le writer que tu représentes. Dès que tu atteins cinq cents euros, tu peux demander le virement à tout moment.",
      caption: "Accord libre sur les originaux · Parts fixes 7€–164€ · Virement dès 500 €.",
      stats: [
        { big: "ACCORD", label: "POURCENTAGE ORIGINAUX", sub: "Tag Tales prend 0% : négocie librement ta part avec le writer" },
        { big: "DE 7€ À 164€", label: "PARTS FIXES", sub: "Parts fixes en euros pour chaque type de produit" },
        { big: "500 €", label: "SEUIL DE VIREMENT", sub: "Dès que tu atteins 500 €, demande le virement à tout moment", accent: true },
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "PORTE TES WRITERS\nDANS LE MONDE\nGRATUITEMENT",
      subtitle: "Zéro intelligence artificielle. Uniquement du graffiti writing authentique.",
      narration:
        "Zéro intelligence artificielle, uniquement du style original. Porte tes writers dans le monde entier gratuitement : commence dès maintenant comme agent sur Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "overview:fr": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "TAG TALES · GRAFFITI WRITING",
      title: "LA GALERIE EN LIGNE\nDU GRAFFITI WRITING",
      subtitle: "Un espace unique dédié au graffiti writing authentique, fait main, pour collectionneurs, writers et agents.",
      narration:
        "Bienvenue sur Tag Tales : la galerie en ligne dédiée au graffiti writing authentique, fait main, sans intelligence artificielle. Un seul espace pour collectionneurs, writers et agents.",
      caption: "Collectionneurs, Writers & Agents · 100% fait main · 0% IA.",
      stats: [
        { big: "0%", label: "INTELLIGENCE ARTIFICIELLE", sub: "Uniquement de vraies œuvres vérifiées une par une" },
        { big: "3 RÔLES", label: "UN SEUL ÉCOSYSTÈME", sub: "Collectionneurs, Writers et Agents", accent: true },
      ],
    },
    {
      id: "02-collezionisti",
      theme: "light",
      kicker: "01 · POUR LES COLLECTIONNEURS",
      title: "ŒUVRES AUTHENTIQUES\nFAITES MAIN",
      narration:
        "Tu es collectionneur ? Découvre des expositions et mini-expositions certifiées par le sceau numéroté Fait main. Achète posters, toiles, éditions limitées et vêtements sur le store, ou contacte directement le writer pour les originaux.",
      caption: "Sceau «Fait main» · Originaux directs · Livraison mondiale.",
      stats: [
        { big: "100%", label: "FAIT MAIN", sub: "Sceau numéroté sur chaque expo et profil writer", accent: true },
        { big: "4 TYPES", label: "ŒUVRES & MERCH", sub: "Originaux, Éditions Limitées, Posters/Toiles et Vêtements" },
        { big: "5 LANGUES", label: "STORE MONDIAL", sub: "Expédition internationale depuis la collection du writer" },
      ],
    },
    {
      id: "03-writers",
      theme: "dark",
      kicker: "02 · POUR LES WRITERS",
      title: "EXPOSE GRATUITEMENT\nDANS LE MONDE",
      narration:
        "Tu es writer ? Crée des expositions et mini-expositions avec deux à dix œuvres par catégorie. Zéro commission sur les originaux, parts fixes en euros de sept à cent soixante-quatre euros sur le store, et dès cinq cents euros tu peux demander ton virement à tout moment.",
      caption: "2–10 œuvres par catégorie · 0% originaux · Parts fixes 7€–164€.",
      stats: [
        { big: "0%", label: "COMMISSION ORIGINAUX", sub: "Le revenu te revient intégralement", accent: true },
        { big: "DE 7€ À 164€", label: "PARTS FIXES", sub: "Parts fixes en euros pour chaque type de produit" },
        { big: "500 €", label: "SEUIL DE VIREMENT", sub: "Dès que tu atteins 500 €, demande ton virement à tout moment" },
      ],
    },
    {
      id: "04-writer-agente",
      theme: "light",
      kicker: "EN SOLO OU AVEC UN AGENT",
      title: "CONCENTRE-TOI\nSUR LA PEINTURE",
      narration:
        "Tu préfères te faire aider et penser uniquement à peindre ? Confie tes expositions à un agent : tu peux choisir parmi ceux sélectionnés par Tag Tales ou une personne de confiance qui te représente.",
      caption: "Choisis un agent sélectionné par Tag Tales ou un proche de confiance.",
      bullets: [
        "Formule Solo : tu gères tes expositions en autonomie",
        "Avec un Agent : tu peins, ton représentant gère le reste",
        "Choisis un agent sélectionné par Tag Tales ou un proche de confiance",
        "Contrat signé en numérique en quelques minutes, toujours transparent",
      ],
    },
    {
      id: "05-agenti",
      theme: "dark",
      kicker: "03 · POUR LES AGENTS",
      title: "GÈRE ET PROMEUS\nTES WRITERS",
      narration:
        "Tu es une galerie, un crew, un curateur ou tu représentes un writer ? Comme agent sur Tag Tales, tu gères expositions, fichiers et ventes depuis un seul tableau de bord, avec traduction automatique en cinq langues et parts fixes transparentes.",
      caption: "Tableau de bord unique · Traduction en 5 langues · Parts fixes.",
      stats: [
        { big: "1", label: "TABLEAU DE BORD", sub: "Invite tes writers, charge les fichiers et suis les ventes", accent: true },
        { big: "5 LANGUES", label: "STORE AUTOMATIQUE", sub: "Écris dans ta langue : nous traduisons automatiquement" },
        { big: "2–10", label: "ŒUVRES PAR CATÉGORIE", sub: "Expositions et mini-expositions complètes en quelques étapes" },
      ],
    },
    {
      id: "06-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "QUE DU\nGRAFFITI",
      titleHuge: true,
      subtitle: "Collectionneurs, writers et agents. Zéro intelligence artificielle, uniquement du graffiti writing authentique.",
      narration:
        "Collectionneurs, writers et agents : zéro intelligence artificielle, uniquement du vrai graffiti fait main. Découvre Tag Tales maintenant.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  // =========================================================================
  // DEUTSCH (DE)
  // =========================================================================
  "writer:de": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "WRITER-GUIDE · TAG TALES",
      title: "SO FUNKTIONIERT\nTAG TALES",
      subtitle: "Online-Ausstellungen und Mini-Ausstellungen ausschließlich für authentisches, handgemachtes Graffiti Writing.",
      narration:
        "Willkommen bei Tag Tales: dem Online-Raum für Ausstellungen und Mini-Ausstellungen von authentischem, handgemachtem Graffiti Writing, ganz ohne künstliche Intelligenz.",
      caption: "Authentische handgemachte Graffiti-Ausstellungen · 0% KI.",
      stats: [
        { big: "0%", label: "KÜNSTLICHE INTELLIGENZ", sub: "Nur echte Werke, von Hand gezeichnet" },
        { big: "0%", label: "PROVISION ORIGINALE", sub: "Der Erlös bleibt zu 100% bei dir", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "SCHRITT 01 · BEITRITT",
      title: "START IN\n3 SCHRITTEN",
      narration:
        "Sende deine Anfrage auf Tag Tales. Nach Prüfung deines Portfolios erhältst du deine Einladung ins Dashboard und unterschreibst die digitale Rahmenvereinbarung.",
      caption: "1. Online bewerben · 2. Einladung erhalten · 3. Digital unterschreiben.",
      stats: [
        { big: "01", label: "ONLINE-ANFRAGE", sub: "Formular auf tagtalesgallery.com mit deinen Links ausfüllen" },
        { big: "02", label: "PERSÖNLICHE EINLADUNG", sub: "Sofortiger Zugang zu deinem Writer-Dashboard" },
        { big: "03", label: "RAHMENVEREINBARUNG", sub: "Digitaler Vertrag in wenigen Minuten unterschrieben", accent: true },
      ],
    },
    {
      id: "03-numeri",
      theme: "dark",
      kicker: "SCHRITT 02 · AUSSTELLUNGEN & MINI-AUSSTELLUNGEN",
      title: "2 BIS 10 WERKE\nPRO KATEGORIE",
      narration:
        "Für jede Ausstellung oder Mini-Ausstellung lädst du zwei bis zehn Werke pro Kategorie hoch: Originale ohne Provision, limitierte Editionen, Großformate und Bekleidung.",
      caption: "Mindestens 2, maximal 10 Werke pro Kategorie.",
      stats: [
        { big: "2–10", label: "ORIGINALWERKE", sub: "Direktverkauf · 0% Provision", accent: true },
        { big: "2–10", label: "LIMITIERTE EDITIONEN", sub: "Auflage 20–100 Stück oder zeitlich begrenzt" },
        { big: "2–10", label: "GROSSFORMATE", sub: "Poster 61×91 · Leinwand 51×76 & 102×152 cm" },
        { big: "2–10", label: "BEKLEIDUNG", sub: "T-Shirts & Sweatshirts weltweit versendet" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "SCHRITT 03 · DATEIFORMATE",
      title: "DATEIFORMATE\n& STORE-TEXTE",
      narration:
        "Für Poster und Leinwände brauchst du zwei-zu-drei-Dateien mit mindestens sechstausend mal neuntausend Pixeln; für T-Shirts und Sweatshirts transparente PNGs mit mindestens dreitausendsechshundert mal viertausendachthundert Pixeln. Schreib in deiner Sprache: wir übersetzen automatisch.",
      caption: "6000×9000 px (2:3) Drucke · Transparentes PNG 3600×4800 px.",
      stats: [
        { big: "6000×9000", label: "POSTER & LEINWAND (2:3)", sub: "Mind. 150 DPI · Poster 61×91 · Leinwand 51×76 & 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRTS & SWEATS (PNG)", sub: "Transparenter Hintergrund Pflicht · Kein JPG", accent: true },
        { big: "5 SPRACHEN", label: "AUTO-ÜBERSETZUNG", sub: "Schreib in deiner Sprache: wir übersetzen für den Store" },
      ],
    },
    {
      id: "05-sigillo",
      theme: "dark",
      kicker: "SCHRITT 04 · FREIGABE & SIEGEL",
      title: "HANDGEMACHT-\nSIEGEL",
      narration:
        "Du bestätigst den digitalen Vertrag in wenigen Minuten und reichst die Ausstellung ein. Nach menschlicher Prüfung erhältst du das nummerierte Handgemacht-Siegel — sichtbar auf Ausstellung und Profil — und deine Produkte gehen im Store online.",
      caption: "Nummeriertes «Handgemacht»-Siegel auf Ausstellung & Writer-Profil.",
      bullets: [
        "Digitaler Vertrag in wenigen Minuten unterschrieben",
        "Menschliche Prüfung von Dateien und Echtheit (null KI)",
        "Nummeriertes «Handgemacht»-Siegel auf Ausstellung & Profil",
        "Eigene Kollektion auf store.aelle.hiphop in 5 Sprachen",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "SCHRITT 05 · EINNAHMEN & AUSZAHLUNG",
      title: "FESTE BETRÄGE\nAB 500 €",
      narration:
        "Jeder Verkauf im Store aktualisiert dein Dashboard mit festen Euro-Beträgen für jeden Produkttyp, von sieben bis einhundertvierundsechzig Euro, während du bei Originalen hundert Prozent behältst. Sobald du fünfhundert Euro erreichst, kannst du jederzeit die Überweisung anfordern.",
      caption: "Feste Beträge 7€–164€ · 0% Originale · Auszahlung ab 500 €.",
      stats: [
        { big: "100%", label: "AUF ORIGINALE", sub: "Direkter Sammlerkontakt, null Gebühren" },
        { big: "7€ BIS 164€", label: "FESTE BETRÄGE", sub: "Feste Euro-Beträge für jeden Produkttyp" },
        { big: "500 €", label: "AUSZAHLUNGSSCHWELLE", sub: "Ab 500 € kannst du jederzeit die Überweisung anfordern", accent: true },
      ],
    },
    {
      id: "06b-writer-agente",
      theme: "dark",
      kicker: "ALLEIN ODER MIT AGENT",
      title: "KONZENTRIER DICH\nAUFS MALEN",
      narration:
        "Möchtest du Unterstützung, um dich ganz aufs Malen zu konzentrieren? Arbeite mit einem Agenten zusammen, der deine Ausstellungen betreut: wähle einen von Tag Tales ausgewählten Agenten oder eine Vertrauensperson und vereinbare mit ihr direkt eine prozentuale Beteiligung an den Verkäufen, besonders bei Originalen.",
      caption: "Mit Agent arbeiten und seine Beteiligung direkt vereinbaren.",
      bullets: [
        "Solo-Modus: verwalte deine Ausstellungen selbstständig",
        "Mit Agent: du malst, dein Vertreter kümmert sich um den Rest",
        "Wähle einen Tag Tales Agenten oder eine Vertrauensperson",
        "Vereinbare direkt den Prozentanteil, besonders bei Originalen",
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "BRING DEINEN STYLE\nKOSTENLOS\nIN DIE WELT",
      subtitle: "Null künstliche Intelligenz. Nur authentisches Graffiti Writing.",
      narration:
        "Null künstliche Intelligenz, nur echter eigener Style. Bring deinen Style kostenlos in die ganze Welt: starte jetzt auf Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "agent:de": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "AGENTEN-GUIDE · TAG TALES",
      title: "KURATIERE DIE SHOWS\nDEINER WRITER",
      subtitle: "Für Galerien, Crews, Kuratoren und Vertrauenspersonen authentischer Graffiti-Writer.",
      narration:
        "Willkommen bei Tag Tales. Ob Galerie, Crew, Kurator oder Vertrauensperson eines Writers: hier verwaltest du Online-Ausstellungen und Mini-Ausstellungen ganz ohne künstliche Intelligenz.",
      caption: "Ausstellungen und Mini-Ausstellungen für deine Writer · 0% KI.",
      stats: [
        { big: "0%", label: "KÜNSTLICHE INTELLIGENZ", sub: "Nur authentisches, handgemachtes Graffiti Writing" },
        { big: "100%", label: "ZENTRALES DASHBOARD", sub: "Writer, Ausstellungen, Dateien & Verkäufe an einem Ort", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "SCHRITT 01 · AGENTEN-ZUGANG",
      title: "AKTIVIERE DEIN\nAGENTEN-PROFIL",
      narration:
        "Sende deine Anfrage auf Tag Tales. Nach der Freigabe erhältst du Zugang zum Agenten-Dashboard und unterschreibst die digitale Rahmenvereinbarung.",
      caption: "1. Online bewerben · 2. Agenten-Dashboard · 3. Digital unterschreiben.",
      stats: [
        { big: "01", label: "ONLINE-ANFRAGE", sub: "Bewirb dich als Agent auf tagtalesgallery.com" },
        { big: "02", label: "AGENTEN-DASHBOARD", sub: "Sofortiger Zugang zu deinem Verwaltungsbereich" },
        { big: "03", label: "RAHMENVEREINBARUNG", sub: "Digitaler Vertrag in wenigen Minuten unterschrieben", accent: true },
      ],
    },
    {
      id: "03-writer",
      theme: "dark",
      kicker: "SCHRITT 02 · DEINE WRITER",
      title: "WRITER EINLADEN\n& VERWALTEN",
      narration:
        "Über dein Dashboard lädst du deine Writer ein und organisierst Ausstellungen und Mini-Ausstellungen mit zwei bis zehn Werken pro Kategorie. Wir wünschen uns mindestens eine Ausstellung pro Jahr, ganz ohne Vertragsstrafen.",
      caption: "2–10 Werke pro Kategorie · Mind. 1 Ausstellung/Jahr · Keine Strafen.",
      stats: [
        { big: "2–10", label: "WERKE PRO KATEGORIE", sub: "Originale, Editionen, Drucke & Bekleidung", accent: true },
        { big: "1+", label: "AUSSTELLUNG PRO JAHR", sub: "Keine Strafen · Klare, flexible Zusammenarbeit" },
        { big: "1 ZU 1", label: "TRANSPARENTE ZUORDNUNG", sub: "Jeder Writer bestätigt seinen Agenten im Dashboard" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "SCHRITT 03 · DATEIEN & STORE",
      title: "DATEIEN HOCHLADEN\nWIR MACHEN DEN REST",
      narration:
        "Lade die Dateien deiner Writer hoch: sechstausend mal neuntausend Pixel für Poster und Leinwände, transparentes PNG dreitausendsechshundert mal viertausendachthundert Pixel für T-Shirts und Sweatshirts. Deine Texte übersetzen wir automatisch in fünf Sprachen.",
      caption: "6000×9000 px (2:3) · PNG 3600×4800 px Bekleidung · 5 Sprachen.",
      stats: [
        { big: "6000×9000", label: "POSTER & LEINWAND (2:3)", sub: "Mind. 150 DPI · Poster 61×91 · Leinwand 51×76 & 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRTS & SWEATS (PNG)", sub: "Transparenter Hintergrund Pflicht · Kein JPG", accent: true },
        { big: "5 SPRACHEN", label: "AUTO-ÜBERSETZUNG", sub: "Schreib in deiner Sprache: wir übersetzen für den Store" },
      ],
    },
    {
      id: "05-approvazione",
      theme: "dark",
      kicker: "SCHRITT 04 · FREIGABE & SIEGEL",
      title: "HANDGEMACHT-\nSIEGEL",
      narration:
        "Für jede Ausstellung bestätigt ihr den digitalen Vertrag in wenigen Minuten. Nach menschlicher Prüfung erhält die Ausstellung das nummerierte Handgemacht-Siegel und die Produkte gehen im Store online.",
      caption: "Schnelle digitale Freigabe · «Handgemacht»-Siegel · Weltweiter Store.",
      bullets: [
        "Digitaler Vertrag in wenigen Minuten unterschrieben",
        "Menschliche Prüfung von Dateien und Echtheit (null KI)",
        "«Handgemacht»-Siegel auf Ausstellung und Writer-Profil",
        "Eigene Kollektion auf store.aelle.hiphop in 5 Sprachen",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "SCHRITT 05 · EINNAHMEN & AUSZAHLUNG",
      title: "FESTE BETRÄGE\nAB 500 €",
      narration:
        "Du verfolgst alle Verkäufe deiner Writer in Echtzeit mit festen Euro-Beträgen für jeden Produkttyp, von sieben bis einhundertvierundsechzig Euro. Bei Originalen nimmt Tag Tales null Prozent: du vereinbarst deinen Anteil frei direkt mit dem Writer, den du vertrittst. Sobald du fünfhundert Euro erreichst, kannst du jederzeit die Überweisung anfordern.",
      caption: "Freie Vereinbarung bei Originalen · 7€–164€ · Auszahlung ab 500 €.",
      stats: [
        { big: "ABSPRACHE", label: "ANTEIL ORIGINALE", sub: "Tag Tales nimmt 0%: vereinbare deinen Anteil direkt mit dem Writer" },
        { big: "7€ BIS 164€", label: "FESTE BETRÄGE", sub: "Feste Euro-Beträge für jeden Produkttyp" },
        { big: "500 €", label: "AUSZAHLUNGSSCHWELLE", sub: "Ab 500 € kannst du jederzeit die Überweisung anfordern", accent: true },
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "BRING DEINE WRITER\nKOSTENLOS\nIN DIE WELT",
      subtitle: "Null künstliche Intelligenz. Nur authentisches Graffiti Writing.",
      narration:
        "Null künstliche Intelligenz, nur echter eigener Style. Bring deine Writer kostenlos in die ganze Welt: starte jetzt als Agent auf Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "overview:de": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "TAG TALES · GRAFFITI WRITING",
      title: "DIE ONLINE-GALERIE\nFÜR GRAFFITI WRITING",
      subtitle: "Ein Raum ausschließlich für authentisches, handgemachtes Graffiti Writing — für Sammler, Writer und Agenten.",
      narration:
        "Willkommen bei Tag Tales: der Online-Galerie für authentisches, handgemachtes Graffiti Writing, ohne künstliche Intelligenz. Ein einziger Raum für Sammler, Writer und Agenten.",
      caption: "Sammler, Writer & Agenten · 100% handgemacht · 0% KI.",
      stats: [
        { big: "0%", label: "KÜNSTLICHE INTELLIGENZ", sub: "Nur echte Werke, einzeln geprüft" },
        { big: "3 ROLLEN", label: "EIN ÖKOSYSTEM", sub: "Sammler, Writer und Agenten", accent: true },
      ],
    },
    {
      id: "02-collezionisti",
      theme: "light",
      kicker: "01 · FÜR SAMMLER",
      title: "AUTHENTISCHE\nHANDARBEIT",
      narration:
        "Du bist Sammler? Entdecke Ausstellungen und Mini-Ausstellungen mit dem nummerierten Handgemacht-Siegel. Kaufe Poster, Leinwände, limitierte Editionen und Bekleidung im Store oder kontaktiere den Writer direkt für Originale.",
      caption: "«Handgemacht»-Siegel · Direkte Originale · Weltweiter Versand.",
      stats: [
        { big: "100%", label: "HANDGEMACHT", sub: "Nummeriertes Siegel auf jeder Show und jedem Profil", accent: true },
        { big: "4 TYPEN", label: "KUNST & MERCH", sub: "Originale, Editionen, Poster/Leinwände & Bekleidung" },
        { big: "5 SPRACHEN", label: "GLOBALER STORE", sub: "Weltweiter Versand aus der Kollektion des Writers" },
      ],
    },
    {
      id: "03-writers",
      theme: "dark",
      kicker: "02 · FÜR WRITER",
      title: "KOSTENLOS WELTWEIT\nAUSSTELLEN",
      narration:
        "Du bist Writer? Erstelle Ausstellungen und Mini-Ausstellungen mit zwei bis zehn Werken pro Kategorie. Null Provision auf Originale, feste Euro-Beträge von sieben bis einhundertvierundsechzig Euro im Store, und ab fünfhundert Euro kannst du jederzeit die Überweisung anfordern.",
      caption: "2–10 Werke pro Kategorie · 0% Originale · Feste Beträge 7€–164€.",
      stats: [
        { big: "0%", label: "PROVISION ORIGINALE", sub: "Der Erlös bleibt zu 100% bei dir", accent: true },
        { big: "7€ BIS 164€", label: "FESTE BETRÄGE", sub: "Feste Euro-Beträge für jeden Produkttyp" },
        { big: "500 €", label: "AUSZAHLUNGSSCHWELLE", sub: "Ab 500 € kannst du jederzeit die Überweisung anfordern" },
      ],
    },
    {
      id: "04-writer-agente",
      theme: "light",
      kicker: "ALLEIN ODER MIT AGENT",
      title: "KONZENTRIER DICH\nAUFS MALEN",
      narration:
        "Möchtest du Unterstützung, um dich ganz aufs Malen zu konzentrieren? Arbeite mit einem Agenten, der deine Ausstellungen betreut: wähle einen von Tag Tales ausgewählten Agenten oder eine Vertrauensperson, die dich vertritt.",
      caption: "Wähle einen Tag Tales Agenten oder eine Vertrauensperson.",
      bullets: [
        "Solo-Modus: verwalte deine Ausstellungen selbstständig",
        "Mit Agent: du malst, dein Vertreter kümmert sich um den Rest",
        "Wähle einen Tag Tales Agenten oder eine Vertrauensperson",
        "Digitaler Vertrag in wenigen Minuten, immer transparent",
      ],
    },
    {
      id: "05-agenti",
      theme: "dark",
      kicker: "03 · FÜR AGENTEN",
      title: "KURATIERE & FÖRDERE\nDEINE WRITER",
      narration:
        "Du bist eine Galerie, eine Crew, ein Kurator oder vertrittst einen Writer? Als Agent auf Tag Tales verwaltest du Ausstellungen, Dateien und Verkäufe in einem Dashboard — mit automatischer Übersetzung in fünf Sprachen und klaren festen Beträgen.",
      caption: "Ein Dashboard · Übersetzung in 5 Sprachen · Feste Beträge.",
      stats: [
        { big: "1", label: "ZENTRALES DASHBOARD", sub: "Writer einladen, Dateien hochladen & Verkäufe verfolgen", accent: true },
        { big: "5 SPRACHEN", label: "AUTO-STORE", sub: "Schreib in deiner Sprache: wir übersetzen automatisch" },
        { big: "2–10", label: "WERKE PRO KATEGORIE", sub: "Komplette Ausstellungen & Mini-Ausstellungen in Minuten" },
      ],
    },
    {
      id: "06-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "NUR\nGRAFFITI",
      titleHuge: true,
      subtitle: "Sammler, Writer und Agenten. Null künstliche Intelligenz, nur authentisches Graffiti Writing.",
      narration:
        "Sammler, Writer und Agenten: null künstliche Intelligenz, nur echtes handgemachtes Graffiti. Entdecke Tag Tales jetzt.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  // =========================================================================
  // ESPAÑOL (ES)
  // =========================================================================
  "writer:es": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "GUÍA WRITER · TAG TALES",
      title: "CÓMO FUNCIONA\nTAG TALES",
      subtitle: "Exposiciones y mini-exposiciones online dedicadas exclusivamente al graffiti writing auténtico, hecho a mano.",
      narration:
        "Bienvenido a Tag Tales: el espacio online para exposiciones y mini-exposiciones de graffiti writing auténtico, hecho a mano, sin inteligencia artificial.",
      caption: "Exposiciones y mini-exposiciones de graffiti auténtico · 0% IA.",
      stats: [
        { big: "0%", label: "INTELIGENCIA ARTIFICIAL", sub: "Solo obras reales, dibujadas a mano" },
        { big: "0%", label: "COMISIÓN ORIGINALES", sub: "El importe es íntegramente para ti", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "PASO 01 · ENTRAR EN LA GALERÍA",
      title: "ENTRA EN\n3 PASOS",
      narration:
        "Envía tu solicitud en Tag Tales. Una vez aprobado tu portfolio, recibes la invitación a tu panel privado y firmas el acuerdo marco digital.",
      caption: "1. Solicitud online · 2. Invitación personal · 3. Firma digital.",
      stats: [
        { big: "01", label: "SOLICITUD ONLINE", sub: "Rellena el formulario en tagtalesgallery.com con tus enlaces" },
        { big: "02", label: "INVITACIÓN PERSONAL", sub: "Acceso inmediato a tu panel privado de writer" },
        { big: "03", label: "ACUERDO MARCO", sub: "Contrato firmado en digital en pocos minutos", accent: true },
      ],
    },
    {
      id: "03-numeri",
      theme: "dark",
      kicker: "PASO 02 · EXPOSICIONES Y MINI-EXPOSICIONES",
      title: "DE 2 A 10 OBRAS\nPOR CATEGORÍA",
      narration:
        "Para cada exposición o mini-exposición subes de dos a diez obras por categoría: originales sin comisiones, ediciones limitadas, grandes formatos y ropa.",
      caption: "Mínimo 2, máximo 10 obras por cada categoría.",
      stats: [
        { big: "2–10", label: "OBRAS ORIGINALES", sub: "Venta directa · 0% comisiones", accent: true },
        { big: "2–10", label: "EDICIONES LIMITADAS", sub: "Tirada de 20–100 copias o por tiempo limitado" },
        { big: "2–10", label: "GRANDES FORMATOS", sub: "Pósters 61×91 · Lienzos 51×76 y 102×152 cm" },
        { big: "2–10", label: "ROPA", sub: "Camisetas y sudaderas enviadas a todo el mundo" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "PASO 03 · FORMATOS TÉCNICOS",
      title: "FORMATO ARCHIVOS\nY TEXTOS STORE",
      narration:
        "Para pósters y lienzos necesitas archivos dos tercios de al menos seis mil por nueve mil píxeles; para camisetas y sudaderas, PNG transparentes de al menos tres mil seiscientos por cuatro mil ochocientos píxeles. Escribe en tu idioma: nosotros traducimos automáticamente.",
      caption: "6000×9000 px (2:3) láminas · PNG 3600×4800 px ropa.",
      stats: [
        { big: "6000×9000", label: "PÓSTERS Y LIENZOS (2:3)", sub: "Mínimo 150 DPI · Póster 61×91 · Lienzos 51×76 y 102×152 cm" },
        { big: "3600×4800", label: "CAMISETAS Y SUDADERAS", sub: "PNG con fondo transparente obligatorio · Sin JPG", accent: true },
        { big: "5 IDIOMAS", label: "TRADUCCIÓN AUTOMÁTICA", sub: "Escribe en tu idioma: traducimos nosotros para el store" },
      ],
    },
    {
      id: "05-sigillo",
      theme: "dark",
      kicker: "PASO 04 · APROBACIÓN Y SELLO",
      title: "SELLO HECHO\nA MANO",
      narration:
        "Confirmas el contrato firmado en digital en pocos minutos y envías la exposición. Tras la revisión humana, recibes el sello numerado Hecho a mano — visible en tu exposición y en tu perfil — y tus productos se publican en tu colección del store.",
      caption: "Sello «Hecho a mano» en la exposición y en el perfil writer.",
      bullets: [
        "Contrato firmado en digital en pocos minutos",
        "Revisión humana de archivos y autenticidad (cero IA)",
        "Sello numerado «Hecho a mano» en exposición y perfil",
        "Colección dedicada en store.aelle.hiphop en 5 idiomas",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "PASO 05 · INGRESOS Y PAGOS",
      title: "CUOTAS FIJAS\nDESDE 500 €",
      narration:
        "Cada venta en el store actualiza tu panel con cuotas fijas en euros para cada tipo de producto, de siete a ciento sesenta y cuatro euros, mientras que en originales cobras el cien por cien. Desde que alcanzas quinientos euros puedes solicitar la transferencia en cualquier momento.",
      caption: "Cuotas fijas de 7€ a 164€ · 0% originales · Pago desde 500 €.",
      stats: [
        { big: "100%", label: "EN ORIGINALES", sub: "Contacto directo del coleccionista, cero comisiones" },
        { big: "DE 7€ A 164€", label: "CUOTAS FIJAS", sub: "Cuotas fijas en euros para cada tipo de producto" },
        { big: "500 €", label: "UMBRAL DE PAGO", sub: "Desde que alcanzas 500 € puedes pedir la transferencia cuando quieras", accent: true },
      ],
    },
    {
      id: "06b-writer-agente",
      theme: "dark",
      kicker: "POR TU CUENTA O CON AGENTE",
      title: "PIENSA SOLO\nEN PINTAR",
      narration:
        "¿Prefieres recibir ayuda y centrarte solo en pintar? Confía tus exposiciones a un agente: puedes elegir entre los seleccionados por Tag Tales o una persona de tu confianza que te represente, acordando juntos su porcentaje sobre las ventas, especialmente en los originales.",
      caption: "Trabaja con un agente y acuerda su porcentaje sobre las ventas.",
      bullets: [
        "Modo Independiente: gestionas tus exposiciones por tu cuenta",
        "Con Agente: tú pintas, tu representante se encarga del resto",
        "Elige un agente seleccionado por Tag Tales o alguien de confianza",
        "Define mediante un acuerdo su porcentaje, sobre todo en originales",
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "LLEVA TU ESTILO\nA TODO EL MUNDO\nGRATIS",
      subtitle: "Cero inteligencia artificial. Solo graffiti writing auténtico.",
      narration:
        "Cero inteligencia artificial, solo estilo original. Lleva tu estilo a todo el mundo gratis: empieza ahora en Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "agent:es": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "GUÍA AGENTES · TAG TALES",
      title: "GESTIONA LAS EXPOS\nDE TUS WRITERS",
      subtitle: "Para galerías, crews, comisarios y personas de confianza que representan a writers auténticos.",
      narration:
        "Bienvenido a Tag Tales. Si eres una galería, una crew, un comisario o una persona de confianza de un writer, puedes gestionar exposiciones y mini-exposiciones online sin inteligencia artificial.",
      caption: "Exposiciones y mini-exposiciones para tus writers · 0% IA.",
      stats: [
        { big: "0%", label: "INTELIGENCIA ARTIFICIAL", sub: "Solo graffiti writing auténtico, hecho a mano" },
        { big: "100%", label: "GESTIÓN CENTRALIZADA", sub: "Writers, expos, archivos y ventas en un solo panel", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "PASO 01 · ACCESO AGENTE",
      title: "ACTIVA TU\nPERFIL AGENTE",
      narration:
        "Envía tu solicitud en Tag Tales. Tras la aprobación, accedes al panel de agentes y firmas el acuerdo marco digital.",
      caption: "1. Solicitud online · 2. Panel de agentes · 3. Firma digital.",
      stats: [
        { big: "01", label: "SOLICITUD ONLINE", sub: "Solicita acceso como agente en tagtalesgallery.com" },
        { big: "02", label: "PANEL AGENTES", sub: "Acceso inmediato a tu área de gestión" },
        { big: "03", label: "ACUERDO MARCO", sub: "Contrato firmado en digital en pocos minutos", accent: true },
      ],
    },
    {
      id: "03-writer",
      theme: "dark",
      kicker: "PASO 02 · TUS WRITERS",
      title: "INVITA Y GESTIONA\nA TUS WRITERS",
      narration:
        "Desde tu panel invitas a los writers que representas y organizas exposiciones y mini-exposiciones de dos a diez obras por categoría. Pedimos al menos una exposición al año, sin ninguna penalización.",
      caption: "2–10 obras por categoría · Al menos 1 expo/año · Sin penalizaciones.",
      stats: [
        { big: "2–10", label: "OBRAS POR CATEGORÍA", sub: "Originales, ediciones limitadas, láminas y ropa", accent: true },
        { big: "1+", label: "EXPOSICIÓN AL AÑO", sub: "Sin penalizaciones · Colaboración clara y flexible" },
        { big: "1 A 1", label: "RELACIÓN TRANSPARENTE", sub: "Cada writer confirma a su agente en su panel" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "PASO 03 · ARCHIVOS Y STORE",
      title: "SUBE LOS ARCHIVOS\nDEL RESTO NOS ENCARGAMOS",
      narration:
        "Subes los archivos de tus writers: seis mil por nueve mil píxeles para pósters y lienzos, PNG transparente de tres mil seiscientos por cuatro mil ochocientos píxeles para camisetas y sudaderas. Traducimos tus textos automáticamente a cinco idiomas.",
      caption: "6000×9000 px (2:3) · PNG 3600×4800 px ropa · 5 idiomas.",
      stats: [
        { big: "6000×9000", label: "PÓSTERS Y LIENZOS (2:3)", sub: "Mínimo 150 DPI · Póster 61×91 · Lienzos 51×76 y 102×152 cm" },
        { big: "3600×4800", label: "CAMISETAS Y SUDADERAS", sub: "PNG con fondo transparente obligatorio · Sin JPG", accent: true },
        { big: "5 IDIOMAS", label: "TRADUCCIÓN AUTOMÁTICA", sub: "Escribe en tu idioma: traducimos nosotros para el store" },
      ],
    },
    {
      id: "05-approvazione",
      theme: "dark",
      kicker: "PASO 04 · FIRMA Y SELLO",
      title: "SELLO HECHO\nA MANO",
      narration:
        "Para cada exposición confirmáis el contrato firmado en digital en pocos minutos. Tras la revisión humana, la exposición recibe el sello numerado Hecho a mano y los productos se publican en el store.",
      caption: "Firma digital rápida · Sello «Hecho a mano» · Store mundial.",
      bullets: [
        "Contrato firmado en digital en pocos minutos",
        "Revisión humana de archivos y autenticidad (cero IA)",
        "Sello «Hecho a mano» en la exposición y el perfil del writer",
        "Colección dedicada en store.aelle.hiphop en 5 idiomas",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "PASO 05 · INGRESOS Y PAGOS",
      title: "CUOTAS FIJAS\nDESDE 500 €",
      narration:
        "Sigues en tiempo real todas las ventas de tus writers con cuotas fijas en euros para cada tipo de producto, de siete a ciento sesenta y cuatro euros. En originales Tag Tales no cobra nada: negocias libremente tu porcentaje mediante un acuerdo directo con el writer que representas. Desde que alcanzas quinientos euros puedes pedir la transferencia en cualquier momento.",
      caption: "Acuerdo libre en originales · Cuotas 7€–164€ · Pago desde 500 €.",
      stats: [
        { big: "ACUERDO", label: "PORCENTAJE ORIGINALES", sub: "Tag Tales cobra 0%: negocia libremente tu porcentaje con el writer" },
        { big: "DE 7€ A 164€", label: "CUOTAS FIJAS", sub: "Cuotas fijas en euros para cada tipo de producto" },
        { big: "500 €", label: "UMBRAL DE PAGO", sub: "Desde que alcanzas 500 € puedes pedir la transferencia cuando quieras", accent: true },
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "LLEVA A TUS WRITERS\nA TODO EL MUNDO\nGRATIS",
      subtitle: "Cero inteligencia artificial. Solo graffiti writing auténtico.",
      narration:
        "Cero inteligencia artificial, solo estilo original. Lleva a tus writers a todo el mundo gratis: empieza ahora como agente en Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],

  "overview:es": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "TAG TALES · GRAFFITI WRITING",
      title: "LA GALERÍA ONLINE\nDEL GRAFFITI WRITING",
      subtitle: "Un único espacio dedicado al graffiti writing auténtico, hecho a mano, para coleccionistas, writers y agentes.",
      narration:
        "Bienvenido a Tag Tales: la galería online dedicada al graffiti writing auténtico, hecho a mano, sin inteligencia artificial. Un único espacio para coleccionistas, writers y agentes.",
      caption: "Coleccionistas, Writers y Agentes · 100% hecho a mano · 0% IA.",
      stats: [
        { big: "0%", label: "INTELIGENCIA ARTIFICIAL", sub: "Solo obras reales, verificadas una por una" },
        { big: "3 ROLES", label: "UN SOLO ECOSISTEMA", sub: "Coleccionistas, Writers y Agentes", accent: true },
      ],
    },
    {
      id: "02-collezionisti",
      theme: "light",
      kicker: "01 · PARA COLECCIONISTAS",
      title: "OBRAS AUTÉNTICAS\nHECHAS A MANO",
      narration:
        "¿Eres coleccionista? Descubre exposiciones y mini-exposiciones verificadas con el sello numerado Hecho a mano. Compra pósters, lienzos, ediciones limitadas y ropa en el store, o contacta directamente al writer por las obras originales.",
      caption: "Sello «Hecho a mano» · Originales directos · Envío mundial.",
      stats: [
        { big: "100%", label: "HECHO A MANO", sub: "Sello numerado en cada exposición y perfil writer", accent: true },
        { big: "4 TIPOS", label: "OBRAS Y MERCH", sub: "Originales, Ediciones Limitadas, Pósters/Lienzos y Ropa" },
        { big: "5 IDIOMAS", label: "STORE MUNDIAL", sub: "Envíos internacionales desde la colección del writer" },
      ],
    },
    {
      id: "03-writers",
      theme: "dark",
      kicker: "02 · PARA WRITERS",
      title: "EXPÓN GRATIS\nEN TODO EL MUNDO",
      narration:
        "¿Eres writer? Crea exposiciones y mini-exposiciones subiendo de dos a diez obras por categoría. Cero comisiones en originales, cuotas fijas en euros de siete a ciento sesenta y cuatro euros en el store, y desde que alcanzas quinientos euros puedes pedir la transferencia en cualquier momento.",
      caption: "2–10 obras por categoría · 0% originales · Cuotas 7€–164€.",
      stats: [
        { big: "0%", label: "COMISIÓN ORIGINALES", sub: "El importe es íntegramente para ti", accent: true },
        { big: "DE 7€ A 164€", label: "CUOTAS FIJAS", sub: "Cuotas fijas en euros para cada tipo de producto" },
        { big: "500 €", label: "UMBRAL DE PAGO", sub: "Desde que alcanzas 500 € puedes pedir la transferencia cuando quieras" },
      ],
    },
    {
      id: "04-writer-agente",
      theme: "light",
      kicker: "POR TU CUENTA O CON AGENTE",
      title: "PIENSA SOLO\nEN PINTAR",
      narration:
        "¿Prefieres recibir ayuda y centrarte solo en pintar? Confía tus exposiciones a un agente: puedes elegir entre los seleccionados por Tag Tales o una persona de tu confianza que te represente.",
      caption: "Elige un agente seleccionado por Tag Tales o alguien de confianza.",
      bullets: [
        "Modo Independiente: gestionas tus exposiciones por tu cuenta",
        "Con Agente: tú pintas, tu representante se encarga del resto",
        "Elige un agente seleccionado por Tag Tales o alguien de confianza",
        "Contrato firmado en digital en pocos minutos, siempre transparente",
      ],
    },
    {
      id: "05-agenti",
      theme: "dark",
      kicker: "03 · PARA AGENTES",
      title: "GESTIONA Y PROMUEVE\nA TUS WRITERS",
      narration:
        "¿Eres una galería, una crew, un comisario o representas a un writer? Como agente en Tag Tales gestionas exposiciones, archivos y ventas desde un solo panel, con traducción automática a cinco idiomas y cuotas fijas transparentes.",
      caption: "Un solo panel · Traducción en 5 idiomas · Cuotas fijas.",
      stats: [
        { big: "1", label: "PANEL ÚNICO", sub: "Invita writers, sube archivos y sigue todas las ventas", accent: true },
        { big: "5 IDIOMAS", label: "STORE AUTOMÁTICO", sub: "Escribe en tu idioma: traducimos automáticamente" },
        { big: "2–10", label: "OBRAS POR CATEGORÍA", sub: "Exposiciones y mini-exposiciones completas en pocos pasos" },
      ],
    },
    {
      id: "06-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "SOLO\nGRAFFITI",
      titleHuge: true,
      subtitle: "Coleccionistas, writers y agentes. Cero inteligencia artificial, solo graffiti writing auténtico.",
      narration:
        "Coleccionistas, writers y agentes: cero inteligencia artificial, solo graffiti auténtico hecho a mano. Descubre Tag Tales ahora.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],
};
