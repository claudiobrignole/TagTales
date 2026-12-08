/**
 * TagTales Gallery — Generatore Video Guide Multilingua (1080×1350 4:5 Social & Web)
 * Design System ufficiale: Shamgod + Karla, #F2EEE8 / #121212 / #FF4F00
 * - Layout grafico tipografico ad alto impatto con numeri, tipologie e formati in evidenza
 * - Voiceover neurale Gemini 2.5 Flash Preview TTS con dizione madrelingua e ritmo vivace
 * - Beat originale Hip-Hop Boom Bap 84 BPM sintetizzato (100% royalty-free)
 *
 * Uso:
 *   node scripts/video-guide/render-guide-video.ts --role writer --lang it
 */
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { chromium } from "playwright";
import { GoogleGenAI } from "@google/genai";
import { EXTRA_SCRIPTS, EXTRA_TTS_STYLES, type Scene, type StatBlock } from "./scripts-i18n.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
dotenv.config({ path: path.join(ROOT, ".env") });

const require = createRequire(import.meta.url);
const FFMPEG_BIN: string =
  process.env.FFMPEG_PATH ||
  (() => {
    try {
      return require("/Users/claudio2/.gemini/antigravity/brain/e002d307-5121-44b7-8a36-87270b14d417/scratch/video-tools/node_modules/ffmpeg-static");
    } catch {
      return "ffmpeg";
    }
  })();

const VIDEO_W = 1080;
const VIDEO_H = 1350;

const TTS_STYLE_BY_LANG: Record<string, { voice: string; instruction: string }> = {
  it: {
    voice: "Orus",
    instruction:
      "Leggi con voce naturale da speaker madrelingua italiano, ritmo brillante e scorrevole, dizione chiara con tutte le doppie ben pronunciate (es. 'tùtte', 'fàtto', 'affidàbile'), accento corretto su 'càndidati', e pronuncia inglese naturale per 'Tag Tales', 'graffiti writing', 'store' e 'print on demand'. Non aggiungere commenti, leggi solo il testo seguente:",
  },
  ...EXTRA_TTS_STYLES,
};

const SCRIPTS: Record<string, Scene[]> = {
  ...EXTRA_SCRIPTS,
  "writer:it": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "GUIDA WRITER · TAG TALES",
      title: "COME FUNZIONA\nTAG TALES",
      subtitle: "Mostre e minimostre online dedicate esclusivamente al graffiti writing autentico, fatto a mano.",
      narration:
        "Benvenuto su Tag Tales: lo spazio online per mostre e minimostre di graffiti writing autentico, fatto a mano, senza intelligenza artificiale.",
      caption: "Mostre e minimostre di graffiti writing autentico · 0% AI.",
      stats: [
        { big: "0%", label: "INTELLIGENZA ARTIFICIALE", sub: "Solo opere reali, disegnate a mano" },
        { big: "0%", label: "COMMISSIONI ORIGINALI", sub: "Il ricavato resta interamente a te", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "PASSO 01 · INGRESSO IN GALLERIA",
      title: "ENTRA IN\n3 PASSAGGI",
      narration:
        "Invia la tua richiesta su Tag Tales. Approvato il portfolio, ricevi l'invito alla tua area riservata e firmi l'accordo quadro digitale.",
      caption: "1. Invia richiesta · 2. Ricevi l'invito · 3. Firma l'accordo quadro.",
      stats: [
        { big: "01", label: "RICHIESTA ONLINE", sub: "Compila il modulo su tagtalesgallery.com con i tuoi link" },
        { big: "02", label: "INVITO PERSONALE", sub: "Accesso immediato alla tua dashboard writer" },
        { big: "03", label: "ACCORDO QUADRO", sub: "Contratto firmato in digitale in pochi minuti", accent: true },
      ],
    },
    {
      id: "03-numeri",
      theme: "dark",
      kicker: "PASSO 02 · MOSTRE E MINIMOSTRE",
      title: "DA 2 A 10 OPERE\nPER CATEGORIA",
      narration:
        "Per ogni mostra o minimostra carichi da due a dieci opere per ciascuna tipologia: originali senza commissioni, stampe in edizione limitata, grandi formati e abbigliamento.",
      caption: "Minimo 2, massimo 10 opere per ogni tipologia.",
      stats: [
        { big: "2–10", label: "OPERE ORIGINALI", sub: "Vendita diretta · 0% commissioni", accent: true },
        { big: "2–10", label: "EDIZIONI LIMITATE", sub: "Tiratura 20–100 copie o a tempo" },
        { big: "2–10", label: "GRANDI FORMATI", sub: "Poster 61×91 · Tele 51×76 e 102×152" },
        { big: "2–10", label: "ABBIGLIAMENTO", sub: "T-Shirt e Felpe spedite nel mondo" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "PASSO 03 · SPECIFICHE TECNICHE",
      title: "FORMATO FILE\nE TESTI STORE",
      narration:
        "Per poster e tele servono file due terzi da almeno seimila per novemila pixel; per t-shirt e felpe, PNG trasparenti da almeno tremilaseicento per quattromilaottocento pixel. Scrivi titolo e descrizione nella tua lingua: li traduciamo noi in automatico.",
      caption: "6000×9000 px (2:3) per stampe · PNG 3600×4800 px per abbigliamento.",
      stats: [
        { big: "6000×9000", label: "POSTER E TELE (2:3)", sub: "Almeno 150 DPI · Poster 61×91 · Tele 51×76 e 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRT E FELPE (PNG)", sub: "Sfondo trasparente obbligatorio · Niente JPG", accent: true },
        { big: "5 LINGUE", label: "TRADUZIONE AUTOMATICA", sub: "Scrivi nella tua lingua: traduciamo noi per lo store" },
      ],
    },
    {
      id: "05-sigillo",
      theme: "dark",
      kicker: "PASSO 04 · APPROVAZIONE & SIGILLO",
      title: "SIGILLO FATTO\nA MANO",
      narration:
        "Confermi il contratto firmato in digitale in pochi minuti e invii la mostra. Dopo il controllo umano, ricevi il sigillo numerato Fatto a mano — visibile sulla pagina della mostra e sul tuo profilo writer — e i prodotti vanno nella tua collezione sullo store.",
      caption: "Sigillo «Fatto a mano» sulla mostra e sul profilo writer.",
      bullets: [
        "Contratto firmato in digitale in pochi minuti",
        "Verifica umana su file e autenticità (zero AI)",
        "Sigillo «Fatto a mano · TT-2026-...» su mostra e profilo",
        "Collezione dedicata su store.aelle.hiphop in 5 lingue",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "PASSO 05 · GUADAGNI & PAGAMENTI",
      title: "QUOTE FISSE\nSOGLIA 500 €",
      narration:
        "Ogni vendita sullo store aggiorna la dashboard con quote fisse in euro per ogni tipologia di prodotto, da sette a centosessantaquattro euro, mentre sugli originali incassi il cento per cento. Da quando raggiungi i cinquecento euro puoi richiedere in ogni momento il bonifico.",
      caption: "Quote fisse da 7€ a 164€ · 0% sugli originali · Bonifico da 500 €.",
      stats: [
        { big: "100%", label: "SUGLI ORIGINALI", sub: "Contatto diretto dal collezionista, zero trattenute" },
        { big: "DA 7€ A 164€", label: "QUOTE FISSE", sub: "Quote fisse in euro per ogni tipologia di prodotto" },
        { big: "500 €", label: "SOGLIA BONIFICO", sub: "Da quando raggiungi i 500 € puoi richiedere in ogni momento il bonifico", accent: true },
      ],
    },
    {
      id: "06b-writer-agente",
      theme: "dark",
      kicker: "FAI DA TE O CON UN AGENTE",
      title: "PENSA SOLO\nA DIPINGERE",
      narration:
        "Preferisci farti aiutare e pensare solo a dipingere? Affidati a un agente che curi le tue mostre: puoi scegliere tra quelli selezionati da Tag Tales oppure una persona di tua fiducia che ti rappresenti, definendo insieme con un accordo la sua percentuale sulle vendite, in particolare sugli originali.",
      caption: "Affidati a un agente definendo con un accordo la percentuale sulle vendite.",
      bullets: [
        "Formula Fai da te: gestisci le tue mostre in autonomia",
        "Formula con Agente: tu dipingi, al resto pensa chi ti rappresenta",
        "Scegli un agente selezionato da Tag Tales o una persona di tua fiducia",
        "Definisci con un accordo la sua percentuale sulle vendite, specialmente sugli originali",
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "PORTA IL TUO STILE\nIN TUTTO IL MONDO\nGRATIS",
      subtitle: "Zero intelligenza artificiale. Solo graffiti writing autentico.",
      narration:
        "Zero intelligenza artificiale, solo stile originale. Porta il tuo stile in tutto il mondo gratis: inizia ora su Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],
  "agent:it": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "GUIDA AGENTI · TAG TALES",
      title: "CURA LE MOSTRE\nDEI TUOI WRITER",
      subtitle: "Per gallerie, crew, curatori e persone di fiducia che rappresentano writer di graffiti writing autentico.",
      narration:
        "Benvenuto su Tag Tales. Se sei una galleria, una crew, un curatore o una persona di fiducia di un writer, puoi gestire mostre e minimostre online senza intelligenza artificiale.",
      caption: "Mostre e minimostre gestite per i tuoi writer · 0% AI.",
      stats: [
        { big: "0%", label: "INTELLIGENZA ARTIFICIALE", sub: "Solo graffiti writing autentico, fatto a mano" },
        { big: "100%", label: "GESTIONE CENTRALIZZATA", sub: "Writer, mostre, contratti e vendite in un'unica dashboard", accent: true },
      ],
    },
    {
      id: "02-onboarding",
      theme: "light",
      kicker: "PASSO 01 · INGRESSO AGENTI",
      title: "ATTIVA IL TUO\nPROFILO AGENTE",
      narration:
        "Invia la tua richiesta su Tag Tales. Dopo l'approvazione ricevi l'accesso alla dashboard agenti e firmi l'accordo quadro digitale.",
      caption: "1. Invia richiesta · 2. Accedi alla dashboard · 3. Firma l'accordo quadro.",
      stats: [
        { big: "01", label: "RICHIESTA ONLINE", sub: "Compila il modulo su tagtalesgallery.com come agente" },
        { big: "02", label: "DASHBOARD AGENTI", sub: "Accesso immediato alla tua area riservata" },
        { big: "03", label: "ACCORDO QUADRO", sub: "Contratto firmato in digitale in pochi minuti", accent: true },
      ],
    },
    {
      id: "03-writer",
      theme: "dark",
      kicker: "PASSO 02 · I TUOI WRITER",
      title: "INVITA E GESTISCI\nI TUOI WRITER",
      narration:
        "Dalla dashboard inviti i writer che rappresenti e organizzi mostre e minimostre da due a dieci opere per categoria. Chiediamo almeno una mostra all'anno, senza nessuna penale.",
      caption: "Da 2 a 10 opere per categoria · Almeno 1 mostra/anno · Nessuna penale.",
      stats: [
        { big: "2–10", label: "OPERE PER CATEGORIA", sub: "Originali, edizioni limitate, stampe e abbigliamento", accent: true },
        { big: "1+", label: "MOSTRA ALL'ANNO", sub: "Nessuna penale · Collaborazione chiara e flessibile" },
        { big: "1 A 1", label: "RAPPORTO TRASPARENTE", sub: "Ogni writer sceglie il proprio agente in area riservata" },
      ],
    },
    {
      id: "04-formati",
      theme: "light",
      kicker: "PASSO 03 · FILE & STORE",
      title: "CARICA I FILE\nAL RESTO PENSIAMO NOI",
      narration:
        "Carichi i file dei tuoi writer: seimila per novemila pixel per poster e tele, PNG trasparente tremilaseicento per quattromilaottocento pixel per t-shirt e felpe. I testi li traduciamo noi in automatico in cinque lingue.",
      caption: "6000×9000 px (2:3) stampe · PNG 3600×4800 px abbigliamento · 5 lingue.",
      stats: [
        { big: "6000×9000", label: "POSTER E TELE (2:3)", sub: "Almeno 150 DPI · Poster 61×91 · Tele 51×76 e 102×152 cm" },
        { big: "3600×4800", label: "T-SHIRT E FELPE (PNG)", sub: "Sfondo trasparente obbligatorio · Niente JPG", accent: true },
        { big: "5 LINGUE", label: "TRADUZIONE AUTOMATICA", sub: "Scrivi nella tua lingua: traduciamo noi per lo store" },
      ],
    },
    {
      id: "05-approvazione",
      theme: "dark",
      kicker: "PASSO 04 · FIRMA & SIGILLO",
      title: "SIGILLO FATTO\nA MANO",
      narration:
        "Per ogni mostra confermate il contratto firmato in digitale in pochi minuti. Dopo il controllo umano, la mostra riceve il sigillo numerato Fatto a mano e i prodotti vanno online sullo store.",
      caption: "Contratto digitale rapido · Sigillo «Fatto a mano» · Store internazionale.",
      bullets: [
        "Contratto firmato in digitale in pochi minuti",
        "Verifica umana su file e autenticità (zero AI)",
        "Sigillo «Fatto a mano» sulla mostra e sul profilo del writer",
        "Collezione dedicata su store.aelle.hiphop in 5 lingue",
      ],
    },
    {
      id: "06-royalties",
      theme: "light",
      kicker: "PASSO 05 · GUADAGNI & BONIFICI",
      title: "QUOTE FISSE\nSOGLIA 500 €",
      narration:
        "Monitori in tempo reale tutte le vendite dei tuoi writer con quote fisse in euro per ogni tipologia di prodotto, da sette a centosessantaquattro euro. Sugli originali Tag Tales non trattiene nulla: negozi liberamente la tua percentuale con un accordo diretto con il writer che rappresenti. Da quando raggiungi i cinquecento euro puoi richiedere in ogni momento il bonifico.",
      caption: "Accordo libero sugli originali · Quote fisse 7€–164€ · Bonifico da 500 €.",
      stats: [
        { big: "ACCORDO", label: "PERCENTUALE ORIGINALI", sub: "Tag Tales prende 0%: negozi tu la percentuale con un accordo con il writer" },
        { big: "DA 7€ A 164€", label: "QUOTE FISSE", sub: "Quote fisse in euro per ogni tipologia di prodotto" },
        { big: "500 €", label: "SOGLIA BONIFICO", sub: "Da quando raggiungi i 500 € puoi richiedere in ogni momento il bonifico", accent: true },
      ],
    },
    {
      id: "07-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "PORTA I TUOI WRITER\nIN TUTTO IL MONDO\nGRATIS",
      subtitle: "Zero intelligenza artificiale. Solo graffiti writing autentico.",
      narration:
        "Zero intelligenza artificiale, solo stile originale. Porta i tuoi writer in tutto il mondo gratis: inizia ora come agente su Tag Tales.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],
  "overview:it": [
    {
      id: "01-intro",
      theme: "dark",
      kicker: "TAG TALES · GRAFFITI WRITING",
      title: "LA GALLERIA ONLINE\nDEL GRAFFITI WRITING",
      subtitle: "Un unico spazio dedicato esclusivamente al graffiti writing autentico, fatto a mano, per collezionisti, writer e agenti.",
      narration:
        "Benvenuto su Tag Tales: la galleria online dedicata al graffiti writing autentico, fatto a mano, senza intelligenza artificiale. Un unico spazio per collezionisti, writer e agenti.",
      caption: "Collezionisti, Writer e Agenti · 100% fatto a mano · 0% AI.",
      stats: [
        { big: "0%", label: "INTELLIGENZA ARTIFICIALE", sub: "Solo opere reali, verificate una per una" },
        { big: "3 RUOLI", label: "UN UNICO ECOSISTEMA", sub: "Collezionisti, Writer e Agenti", accent: true },
      ],
    },
    {
      id: "02-collezionisti",
      theme: "light",
      kicker: "01 · PER I COLLEZIONISTI",
      title: "OPERE AUTENTICHE\nFATTE A MANO",
      narration:
        "Sei un collezionista? Scopri mostre e minimostre con il sigillo numerato Fatto a mano. Acquista poster, tele, edizioni limitate e abbigliamento sullo store, oppure contatta direttamente il writer per le opere originali.",
      caption: "Sigillo «Fatto a mano» · Originali diretti · Store spedito nel mondo.",
      stats: [
        { big: "100%", label: "FATTO A MANO", sub: "Sigillo numerato su ogni mostra e profilo writer", accent: true },
        { big: "4 TIPI", label: "OPERE & MERCH", sub: "Originali, Edizioni Limitate, Poster/Tele e Abbigliamento" },
        { big: "5 LINGUE", label: "STORE INTERNAZIONALE", sub: "Spedizioni in tutto il mondo dalla collezione del writer" },
      ],
    },
    {
      id: "03-writers",
      theme: "dark",
      kicker: "02 · PER I WRITER",
      title: "ESPONI GRATIS\nIN TUTTO IL MONDO",
      narration:
        "Sei un writer? Crea mostre e minimostre caricando da due a dieci opere per categoria. Zero commissioni sugli originali, quote fisse in euro per ogni tipologia di prodotto da sette a centosessantaquattro euro, e da quando raggiungi i cinquecento euro puoi richiedere in ogni momento il bonifico.",
      caption: "2–10 opere per categoria · 0% originali · Quote fisse da 7€ a 164€.",
      stats: [
        { big: "0%", label: "COMMISSIONI ORIGINALI", sub: "Il ricavato resta interamente a te", accent: true },
        { big: "DA 7€ A 164€", label: "QUOTE FISSE", sub: "Quote fisse in euro per ogni tipologia di prodotto" },
        { big: "500 €", label: "SOGLIA BONIFICO", sub: "Da quando raggiungi i 500 € puoi richiedere in ogni momento il bonifico" },
      ],
    },
    {
      id: "04-writer-agente",
      theme: "light",
      kicker: "FAI DA TE O CON UN AGENTE",
      title: "PENSA SOLO\nA DIPINGERE",
      narration:
        "Preferisci farti aiutare e pensare solo a dipingere? Affidati a un agente che curi le tue mostre: puoi scegliere tra quelli selezionati da Tag Tales oppure una persona di tua fiducia che ti rappresenti.",
      caption: "Scegli un agente selezionato da Tag Tales o una persona di tua fiducia.",
      bullets: [
        "Formula Fai da te: gestisci le tue mostre in autonomia",
        "Formula con Agente: tu dipingi, al resto pensa chi ti rappresenta",
        "Scegli un agente selezionato da Tag Tales o una persona di tua fiducia",
        "Contratto firmato in digitale in pochi minuti, sempre trasparente",
      ],
    },
    {
      id: "05-agenti",
      theme: "dark",
      kicker: "03 · PER GLI AGENTI",
      title: "CURA E PROMUOVI\nI TUOI WRITER",
      narration:
        "Sei una galleria, una crew, un curatore o rappresenti un writer? Come agente su Tag Tales gestisci mostre, file e vendite da un'unica dashboard, con traduzione automatica in cinque lingue e quote fisse trasparenti.",
      caption: "Dashboard dedicata · Traduzione in 5 lingue · Quote fisse trasparenti.",
      stats: [
        { big: "1", label: "DASHBOARD UNICA", sub: "Invita writer, carica file e segui tutte le vendite", accent: true },
        { big: "5 LINGUE", label: "STORE AUTOMATICO", sub: "Scrivi nella tua lingua: traduciamo noi in automatico" },
        { big: "2–10", label: "OPERE PER CATEGORIA", sub: "Mostre e minimostre complete in pochi passaggi" },
      ],
    },
    {
      id: "06-outro",
      theme: "orange",
      kicker: "EVERY WRITER'S STORY BEGINS WITH A TAG",
      title: "SOLO\nGRAFFITI",
      titleHuge: true,
      subtitle: "Collezionisti, writer e agenti. Zero intelligenza artificiale, solo graffiti writing autentico.",
      narration:
        "Collezionisti, writer e agenti: zero intelligenza artificiale, solo graffiti autentici fatti a mano. Scopri Tag Tales ora.",
      caption: "tagtalesgallery.com",
      cta: "TAGTALESGALLERY.COM",
    },
  ],
};

function pcmToWav(pcm: Buffer, sampleRate: number, numChannels: number): Buffer {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function generateBoomBapBeatWav(durationSec: number, outPath: string): void {
  const sr = 44100;
  const totalSamples = Math.ceil((durationSec + 2) * sr);
  const mix = new Float32Array(totalSamples);

  const bpm = 86;
  const beatDur = 60 / bpm;
  const stepDur = beatDur / 4;

  const chords = [
    { bass: 73.42, notes: [146.83, 174.61, 220.0, 261.63, 329.63] },
    { bass: 98.0, notes: [196.0, 233.08, 293.66, 349.23, 440.0] },
    { bass: 65.41, notes: [130.81, 164.81, 233.08, 293.66, 329.63] },
    { bass: 55.0, notes: [164.81, 196.0, 220.0, 261.63, 329.63] },
  ];

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const kickSteps = new Set([0, 7, 10]);
  const snareSteps = new Set([4, 12]);
  const hatSteps = new Set([0, 2, 4, 6, 8, 10, 12, 14]);
  const totalSteps = Math.ceil(durationSec / stepDur);

  for (let step = 0; step < totalSteps; step++) {
    const bar = Math.floor(step / 16);
    const inBar = step % 16;
    const swingOffset = inBar % 2 === 1 ? stepDur * 0.14 : 0;
    const t0 = step * stepDur + swingOffset;
    const startIdx = Math.floor(t0 * sr);
    if (startIdx >= totalSamples) break;

    const chord = chords[bar % chords.length];

    if (inBar === 0 || inBar === 10) {
      const chordLen = Math.floor((inBar === 0 ? beatDur * 3.8 : beatDur * 1.4) * sr);
      const gain = inBar === 0 ? 0.17 : 0.1;
      for (let i = 0; i < chordLen && startIdx + i < totalSamples; i++) {
        const t = i / sr;
        const env = Math.min(1, t / 0.02) * Math.exp(-t * 1.1);
        let sample = 0;
        for (const f of chord.notes) {
          sample += Math.sin(2 * Math.PI * f * t) * 0.72 + Math.sin(2 * Math.PI * f * 2 * t) * 0.18;
        }
        mix[startIdx + i] += (sample / chord.notes.length) * env * gain;
      }
    }

    if (inBar === 0 || inBar === 7 || inBar === 10) {
      const bassLen = Math.floor(beatDur * 0.95 * sr);
      const freq = inBar === 10 ? chord.bass * 1.5 : chord.bass;
      for (let i = 0; i < bassLen && startIdx + i < totalSamples; i++) {
        const t = i / sr;
        const env = Math.min(1, t / 0.008) * Math.exp(-t * 3.1);
        mix[startIdx + i] += Math.tanh((Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(4 * Math.PI * freq * t)) * 1.35) * env * 0.28;
      }
    }

    if (kickSteps.has(inBar)) {
      const kickLen = Math.floor(0.28 * sr);
      let phase = 0;
      for (let i = 0; i < kickLen && startIdx + i < totalSamples; i++) {
        const t = i / sr;
        const freq = 42 + 115 * Math.exp(-t * 32);
        phase += (2 * Math.PI * freq) / sr;
        const env = Math.exp(-t * 10.5);
        const click = Math.exp(-t * 180) * (rand() * 2 - 1) * 0.14;
        mix[startIdx + i] += (Math.tanh(Math.sin(phase) * 2.1) * env * 0.48) + click;
      }
    }

    if (snareSteps.has(inBar)) {
      const snareLen = Math.floor(0.2 * sr);
      for (let i = 0; i < snareLen && startIdx + i < totalSamples; i++) {
        const t = i / sr;
        const noise = (rand() * 2 - 1) * Math.exp(-t * 18);
        const body = Math.sin(2 * Math.PI * 195 * t) * Math.exp(-t * 26);
        const snap = Math.sin(2 * Math.PI * 420 * t) * Math.exp(-t * 65);
        mix[startIdx + i] += Math.tanh((noise * 0.32 + body * 0.26 + snap * 0.12) * 1.35);
      }
    }

    if (hatSteps.has(inBar)) {
      const hatLen = Math.floor(0.05 * sr);
      const vel = inBar % 4 === 0 ? 0.105 : 0.062;
      let prev = 0;
      for (let i = 0; i < hatLen && startIdx + i < totalSamples; i++) {
        const t = i / sr;
        const w = rand() * 2 - 1;
        const hp = w - prev * 0.85;
        prev = w;
        mix[startIdx + i] += hp * Math.exp(-t * 65) * vel;
      }
    }
  }

  const pcm = Buffer.alloc(totalSamples * 2);
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const fadeIn = Math.min(1, t / 1.0);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 1.8));
    const crackle = rand() > 0.9992 ? (rand() * 2 - 1) * 0.035 : 0;
    const v = Math.max(-0.95, Math.min(0.95, (mix[i] + crackle) * fadeIn * fadeOut));
    pcm.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  fs.writeFileSync(outPath, pcmToWav(pcm, sr, 1));
}

function fileDataUrl(absPath: string, mime: string): string {
  return `data:${mime};base64,${fs.readFileSync(absPath).toString("base64")}`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
}

function formatSrtTime(sec: number): string {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(r, 3)}`;
}

function buildSceneHtml(
  scene: Scene,
  index: number,
  total: number,
  durationSec: number,
  videoW: number,
  videoH: number,
  assets: { shamgodUrl: string; logoBlackUrl: string; logoWhiteUrl: string; sprayUrl: string },
): string {
  const isLandscape = videoW > videoH;
  const bg = scene.theme === "dark" ? "#121212" : scene.theme === "orange" ? "#FF4F00" : "#F2EEE8";
  const fg = scene.theme === "light" ? "#121212" : "#FFFFFF";
  const muted = scene.theme === "light" ? "#59554E" : "rgba(255,255,255,0.82)";
  const accent = scene.theme === "orange" ? "#121212" : "#FF4F00";
  const logo = scene.theme === "light" ? assets.logoBlackUrl : assets.logoWhiteUrl;
  const dotColor = scene.theme === "light" ? "rgba(18,18,18,0.09)" : "rgba(255,255,255,0.07)";

  const statsCount = scene.stats?.length ?? 0;
  const gridClass = isLandscape
    ? statsCount === 4
      ? "stats-4"
      : statsCount === 3
        ? "stats-3"
        : "stats-2"
    : statsCount === 4
      ? "stats-2x2"
      : statsCount === 2
        ? "stats-2"
        : "stats-stack";

  const statsHtml = scene.stats
    ? `<div class="stats ${gridClass}">${scene.stats
        .map(
          (s, i) => `
      <div class="stat ${s.accent ? "stat-accent" : ""}" style="animation-delay:${0.3 + i * 0.2}s">
        <div class="stat-big">${escapeHtml(s.big)}</div>
        <div class="stat-body">
          <div class="stat-label">${escapeHtml(s.label)}</div>
          <div class="stat-sub">${escapeHtml(s.sub)}</div>
        </div>
      </div>`,
        )
        .join("")}</div>`
    : "";

  const bulletsHtml = scene.bullets
    ? `<ul class="bullets">${scene.bullets
        .map((b, i) => `<li style="animation-delay:${0.32 + i * 0.22}s"><span class="dot"></span><span>${escapeHtml(b)}</span></li>`)
        .join("")}</ul>`
    : "";

  const titleLines = scene.title.split("\n").length;
  const h1Size = scene.titleHuge
    ? isLandscape
      ? "230px"
      : "245px"
    : isLandscape
      ? titleLines >= 3
        ? "116px"
        : scene.stats || scene.bullets
          ? "118px"
          : "148px"
      : statsCount === 4
        ? "118px"
        : scene.stats
          ? "132px"
          : titleLines >= 3
            ? "132px"
            : "158px";

  const hasLongStatBig = Boolean(scene.stats?.some((s) => s.big.length >= 10));
  const statBigSize = isLandscape
    ? statsCount === 4
      ? "88px"
      : statsCount === 3
        ? hasLongStatBig
          ? "74px"
          : "90px"
        : "112px"
    : statsCount === 4
      ? "98px"
      : statsCount === 3
        ? hasLongStatBig
          ? "72px"
          : "86px"
        : "120px";

  const statRowInPortrait3 = !isLandscape && statsCount === 3;
  const statBigMinW = statRowInPortrait3 ? (hasLongStatBig ? "295px" : "260px") : "auto";

  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Shamgod';
    src: url('${assets.shamgodUrl}') format('woff2');
    font-weight: 700;
    font-style: normal;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${videoW}px; height: ${videoH}px; overflow: hidden;
    background: ${bg}; color: ${fg};
    font-family: 'Karla', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif;
  }
  .stage {
    position: relative; width: ${videoW}px; height: ${videoH}px;
    padding: ${isLandscape ? "44px 86px 46px 86px" : "50px 68px 54px 68px"};
    display: flex; flex-direction: column; justify-content: space-between;
    background-image: radial-gradient(${dotColor} 1.5px, transparent 0);
    background-size: 36px 36px;
  }
  .spray {
    position: absolute; right: ${isLandscape ? "-60px" : "-110px"}; top: -40px;
    width: ${isLandscape ? "660px" : "560px"}; opacity: ${scene.theme === "orange" ? "0.14" : "0.22"};
    pointer-events: none; transform: rotate(-10deg);
    animation: floatSpray ${durationSec.toFixed(2)}s ease-in-out infinite alternate;
  }
  @keyframes floatSpray {
    from { transform: rotate(-10deg) scale(1); }
    to { transform: rotate(-5deg) scale(1.05); }
  }
  .topbar {
    position: relative; z-index: 2;
    display: flex; align-items: center; justify-content: space-between;
  }
  .logo { height: 98px; width: auto; }
  .step-pill {
    font-size: 18px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
    padding: 10px 24px; border-radius: 9999px;
    border: 2px solid ${scene.theme === "light" ? "#121212" : "rgba(255,255,255,0.35)"};
  }
  .content {
    position: relative; z-index: 2;
    display: flex; flex-direction: column; gap: ${isLandscape ? "22px" : "28px"};
    margin: auto 0;
  }
  .kicker {
    font-size: 20px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase;
    color: ${accent};
    opacity: 0; transform: translateY(14px);
    animation: rise 0.45s cubic-bezier(0.22,1,0.36,1) 0.06s forwards;
  }
  h1 {
    font-family: 'Shamgod', Impact, sans-serif;
    font-size: ${h1Size};
    line-height: 0.84; letter-spacing: 0; text-transform: uppercase;
    opacity: 0; transform: translateY(22px);
    animation: rise 0.55s cubic-bezier(0.22,1,0.36,1) 0.15s forwards;
  }
  .subtitle {
    font-size: ${isLandscape ? "28px" : "30px"}; line-height: 1.38; color: ${muted}; font-weight: 500;
    max-width: ${isLandscape ? "1280px" : "none"};
    opacity: 0; transform: translateY(16px);
    animation: rise 0.5s cubic-bezier(0.22,1,0.36,1) 0.28s forwards;
  }
  .stats { display: grid; gap: ${isLandscape ? "24px" : "22px"}; margin-top: 6px; }
  .stats-2 { grid-template-columns: repeat(2, 1fr); }
  .stats-3 { grid-template-columns: repeat(3, 1fr); }
  .stats-4 { grid-template-columns: repeat(4, 1fr); }
  .stats-2x2 { grid-template-columns: repeat(2, 1fr); }
  .stats-stack { grid-template-columns: 1fr; }
  .stat {
    background: ${scene.theme === "light" ? "#FFFFFF" : "rgba(255,255,255,0.07)"};
    border: 2px solid ${scene.theme === "light" ? "#EAE3D9" : "rgba(255,255,255,0.16)"};
    border-radius: 26px;
    padding: ${isLandscape ? "28px 30px" : statsCount === 4 ? "26px 24px" : "28px 30px"};
    display: flex;
    flex-direction: ${statRowInPortrait3 ? "row" : "column"};
    align-items: ${statRowInPortrait3 ? "center" : "flex-start"};
    gap: ${statRowInPortrait3 ? "28px" : "12px"};
    opacity: 0; transform: translateY(22px);
    animation: rise 0.55s cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .stat-accent { background: #FF4F00; border-color: #FF4F00; color: #FFFFFF; }
  .stat-accent .stat-big { color: #FFFFFF; }
  .stat-accent .stat-sub { color: rgba(255,255,255,0.92); }
  .stat-big {
    font-family: 'Shamgod', Impact, sans-serif;
    font-size: ${statBigSize};
    line-height: 0.82; text-transform: uppercase;
    color: ${accent};
    flex: 0 0 auto;
    min-width: ${statBigMinW};
    white-space: nowrap;
  }
  .stat-body { display: flex; flex-direction: column; gap: 6px; }
  .stat-label {
    font-size: 19px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase;
  }
  .stat-sub {
    font-size: ${isLandscape ? "21px" : "22px"}; line-height: 1.32; color: ${muted}; font-weight: 500;
  }
  .bullets {
    list-style: none;
    display: ${isLandscape ? "grid" : "flex"};
    ${isLandscape ? "grid-template-columns: repeat(2, 1fr);" : "flex-direction: column;"}
    gap: 20px; margin-top: 8px;
  }
  .bullets li {
    display: flex; align-items: center; gap: 20px;
    background: ${scene.theme === "light" ? "#FFFFFF" : "rgba(255,255,255,0.06)"};
    border: 2px solid ${scene.theme === "light" ? "#EAE3D9" : "rgba(255,255,255,0.14)"};
    border-radius: 22px; padding: 22px 26px;
    font-size: 25px; font-weight: 600; line-height: 1.28;
    opacity: 0; transform: translateX(-18px);
    animation: slideIn 0.5s cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .dot { width: 16px; height: 16px; border-radius: 9999px; background: #FF4F00; flex: 0 0 auto; }
  .cta {
    display: inline-flex; align-self: flex-start;
    margin-top: 10px; padding: 22px 42px; border-radius: 9999px;
    background: ${accent}; color: #FFFFFF;
    font-size: 23px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
    opacity: 0; transform: translateY(16px);
    animation: rise 0.5s cubic-bezier(0.22,1,0.36,1) 0.45s forwards;
  }
  .footer-caption {
    position: relative; z-index: 2;
    background: ${scene.theme === "light" ? "#121212" : "rgba(0,0,0,0.45)"};
    color: #FFFFFF;
    padding: 16px 26px; border-radius: 18px;
    font-size: 22px; font-weight: 600; line-height: 1.3; text-align: center;
    border: 1px solid ${scene.theme === "light" ? "#121212" : "rgba(255,255,255,0.16)"};
  }
  @keyframes rise { to { opacity: 1; transform: translateY(0); } }
  @keyframes slideIn { to { opacity: 1; transform: translateX(0); } }
</style>
</head>
<body>
  <div class="stage">
    <img class="spray" src="${assets.sprayUrl}" alt="" />
    <div class="topbar">
      <img class="logo" src="${logo}" alt="Tag Tales" />
      <div class="step-pill">${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}</div>
    </div>
    <div class="content">
      <div class="kicker">${escapeHtml(scene.kicker)}</div>
      <h1>${escapeHtml(scene.title)}</h1>
      ${scene.subtitle ? `<p class="subtitle">${escapeHtml(scene.subtitle)}</p>` : ""}
      ${statsHtml}
      ${bulletsHtml}
      ${scene.cta ? `<div class="cta">${escapeHtml(scene.cta)}</div>` : ""}
    </div>
    <div class="footer-caption">${escapeHtml(scene.caption)}</div>
  </div>
</body>
</html>`;
}

let flashExhausted = false;

async function generateVoiceoverWav(ai: GoogleGenAI, lang: string, text: string, outPath: string): Promise<number> {
  const style = TTS_STYLE_BY_LANG[lang] || { voice: "Orus", instruction: "Read naturally at a brisk, engaging pace:" };
  const cacheDir = path.join(__dirname, "out", "tts-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const hash = crypto.createHash("sha256").update(`${lang}|${style.voice}|${text.trim()}`).digest("hex").slice(0, 16);
  const cachePath = path.join(cacheDir, `${lang}-${style.voice}-${hash}.wav`);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 1000) {
    fs.copyFileSync(cachePath, outPath);
    const durSec = (fs.statSync(cachePath).size - 44) / 48000;
    console.log(`    ♻️ Audio da cache (${durSec.toFixed(2)}s)`);
    return durSec;
  }
  if (process.argv.includes("--reuse-wav") && fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) {
    fs.copyFileSync(outPath, cachePath);
    const durSec = (fs.statSync(outPath).size - 44) / 48000;
    console.log(`    ♻️ Audio riusato da workDir e salvato in cache (${durSec.toFixed(2)}s)`);
    return durSec;
  }

  const wordCount = text.trim().split(/\s+/).length;
  const maxExpectedSec = Math.max(10, wordCount * 0.56 + 3.5);
  const models = ["gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"];
  let modelIdx = flashExhausted ? 1 : 0;
  let lastErr: unknown;

  for (let attempt = 1; attempt <= 5; attempt++) {
    const model = models[modelIdx];
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ parts: [{ text: `${style.instruction}\n\n${text}` }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: style.voice } } },
        },
      });
      const b64 = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64) throw new Error("Gemini TTS non ha restituito audio.");
      const pcm = Buffer.from(b64, "base64");
      const durSec = pcm.length / 48000;
      if (durSec > maxExpectedSec && attempt < 5) {
        console.log(`    ⚠️ Audio anomalo (${durSec.toFixed(1)}s > ${maxExpectedSec.toFixed(1)}s, possibile ripetizione TTS), rigenero...`);
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      const wavBuf = pcmToWav(pcm, 24000, 1);
      fs.writeFileSync(outPath, wavBuf);
      fs.writeFileSync(cachePath, wavBuf);
      return durSec;
    } catch (err: any) {
      lastErr = err;
      const isQuota = err?.status === 429 || String(err?.message || "").includes("429") || String(err?.message || "").includes("RESOURCE_EXHAUSTED");
      if (isQuota && modelIdx === 0) {
        flashExhausted = true;
        modelIdx = 1;
        console.log(`    ⚠️ Quota 429 su ${model}, passo a ${models[modelIdx]}...`);
        continue;
      }
      if (attempt < 5) {
        const waitMs = attempt * 4000;
        console.log(`    ⚠️ Tentativo TTS ${attempt} fallito, riprovo tra ${waitMs / 1000}s...`);
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
  }
  throw lastErr;
}

async function main() {
  const role = process.argv.includes("--role") ? process.argv[process.argv.indexOf("--role") + 1] : "writer";
  const lang = process.argv.includes("--lang") ? process.argv[process.argv.indexOf("--lang") + 1] : "it";
  const formatArg = process.argv.includes("--format") ? process.argv[process.argv.indexOf("--format") + 1] : "";
  const isPortrait = formatArg ? formatArg === "4:5" : role === "overview";
  const videoW = isPortrait ? 1080 : 1920;
  const videoH = isPortrait ? 1350 : 1080;

  const key = `${role}:${lang}`;
  const scenes = SCRIPTS[key];
  if (!scenes) throw new Error(`Script non trovato per ${key}`);

  const outDir = path.join(__dirname, "out");
  const workDir = path.join(outDir, `work-v5-${role}-${lang}-${videoW}x${videoH}`);
  fs.mkdirSync(workDir, { recursive: true });

  const assets = {
    shamgodUrl: fileDataUrl(path.join(ROOT, "public/fonts/shamgod-bold-webfont.woff2"), "font/woff2"),
    logoBlackUrl: fileDataUrl(path.join(ROOT, "public/TagTales-tagline-medium.png"), "image/png"),
    logoWhiteUrl: fileDataUrl(path.join(ROOT, "public/TagTales-tagline-bianco-medium.png"), "image/png"),
    sprayUrl: fileDataUrl(path.join(ROOT, "public/spruzzo-arancio.webp"), "image/webp"),
  };

  const ai = new GoogleGenAI({ apiKey: (process.env.GEMINI_API_KEY || "").trim() });
  // Usa chromium-headless-shell (nessuna finestra macOS -> zero barra grigia in fondo!)
  const browser = await chromium.launch({ headless: true });

  const SPEED_FACTOR = 1.07; // +7% ritmo più brillante e scorrevole
  const segmentFiles: string[] = [];
  const srtLines: string[] = [];
  let cursorSec = 0;

  try {
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      console.log(`[${i + 1}/${scenes.length}] (${videoW}x${videoH}) Genero voce Gemini TTS (Orus) per "${scene.id}"...`);
      const wavPath = path.join(workDir, `${scene.id}.wav`);
      const rawAudioDur = await generateVoiceoverWav(ai, lang, scene.narration, wavPath);
      const effectiveAudioDur = rawAudioDur / SPEED_FACTOR;
      const sceneDur = Math.max(4.0, effectiveAudioDur + 0.65);
      console.log(`    Audio: ${rawAudioDur.toFixed(2)}s -> ${effectiveAudioDur.toFixed(2)}s (Scena: ${sceneDur.toFixed(2)}s)`);

      const htmlPath = path.join(workDir, `${scene.id}.html`);
      fs.writeFileSync(htmlPath, buildSceneHtml(scene, i, scenes.length, sceneDur, videoW, videoH, assets), "utf8");

      const vidDir = path.join(workDir, `vid-${scene.id}`);
      fs.mkdirSync(vidDir, { recursive: true });
      const ctx = await browser.newContext({
        viewport: { width: videoW, height: videoH },
        recordVideo: { dir: vidDir, size: { width: videoW, height: videoH } },
      });
      const page = await ctx.newPage();
      await page.goto(`file://${htmlPath}`, { waitUntil: "load" });
      await page.waitForTimeout(Math.round(sceneDur * 1000));
      const rawVideoPath = await page.video()!.path();
      await ctx.close();

      const segMp4 = path.join(workDir, `${scene.id}.mp4`);
      execFileSync(
        FFMPEG_BIN,
        [
          "-y",
          "-i", rawVideoPath,
          "-i", wavPath,
          "-t", sceneDur.toFixed(2),
          "-vf", `scale=${videoW}:${videoH}:flags=lanczos,fps=30,format=yuv420p`,
          "-c:v", "libx264",
          "-preset", "medium",
          "-crf", "20",
          "-af", `atempo=${SPEED_FACTOR},adelay=200|200,apad`,
          "-c:a", "aac",
          "-b:a", "192k",
          "-ar", "48000",
          "-shortest",
          segMp4,
        ],
        { stdio: "pipe" },
      );
      segmentFiles.push(segMp4);

      srtLines.push(
        `${i + 1}\n${formatSrtTime(cursorSec + 0.2)} --> ${formatSrtTime(cursorSec + effectiveAudioDur + 0.25)}\n${scene.caption}\n`,
      );
      cursorSec += sceneDur;
    }
  } finally {
    await browser.close();
  }

  const concatList = path.join(workDir, "concat.txt");
  fs.writeFileSync(concatList, segmentFiles.map((f) => `file '${f}'`).join("\n"), "utf8");
  const voiceOnlyMp4 = path.join(workDir, "voice-only.mp4");
  execFileSync(
    FFMPEG_BIN,
    ["-y", "-f", "concat", "-safe", "0", "-i", concatList, "-c", "copy", voiceOnlyMp4],
    { stdio: "pipe" },
  );

  console.log(`🥁 Sintetizzo beat Hip-Hop Boom Bap 86 BPM (${cursorSec.toFixed(1)}s) — mix Beat Forte...`);
  const beatWav = path.join(workDir, "boombap-86bpm.wav");
  generateBoomBapBeatWav(cursorSec, beatWav);

  const finalMp4 = path.join(outDir, `tagtales-guida-${role}-${lang}-${videoW}x${videoH}.mp4`);
  const finalSrt = path.join(outDir, `tagtales-guida-${role}-${lang}-${videoW}x${videoH}.srt`);

  // Mix definitivo: Beat Hip-Hop Boom Bap forte e incisivo
  execFileSync(
    FFMPEG_BIN,
    [
      "-y",
      "-i", voiceOnlyMp4,
      "-i", beatWav,
      "-filter_complex",
      "[0:a]volume=1.05[v];[1:a]equalizer=f=85:width_type=o:width=1.4:g=4,equalizer=f=2200:width_type=o:width=1.5:g=-2,volume=0.46[b];[v][b]amix=inputs=2:duration=first:normalize=0:dropout_transition=2,alimiter=limit=0.95[aout]",
      "-map", "0:v",
      "-map", "[aout]",
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "192k",
      "-ar", "48000",
      "-movflags", "+faststart",
      finalMp4,
    ],
    { stdio: "pipe" },
  );

  fs.writeFileSync(finalSrt, srtLines.join("\n"), "utf8");

  const sizeMb = (fs.statSync(finalMp4).size / (1024 * 1024)).toFixed(2);
  console.log(`\n🎬 VIDEO ${videoW}x${videoH} COMPLETATO: ${finalMp4} (${sizeMb} MB, ~${Math.round(cursorSec)}s)`);
}

main().catch((err) => {
  console.error("ERRORE RENDER VIDEO:", err);
  process.exit(1);
});
