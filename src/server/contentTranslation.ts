/**
 * Traduzione dei contenuti in francese, tedesco e spagnolo, lato server.
 * Parte dai campi inglesi (`campo_en`, anche dentro i blocchi) e scrive `campo_fr`, `campo_de`, `campo_es`.
 * Un'impronta per lingua evita di ritradurre ciò che non è cambiato.
 */
import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";

export const TRANSLATABLE_COLLECTIONS = ["mostre", "scrittori", "articoli", "pagine"] as const;
export const FOREIGN_LANGS = ["fr", "de", "es"] as const;
export type ForeignLang = (typeof FOREIGN_LANGS)[number];

type Translate = (text: string, lang: ForeignLang) => Promise<string>;
type TranslateToEnglish = (text: string) => Promise<string>;

/**
 * Versione delle regole di traduzione: entra nell'impronta, così quando cambiano le istruzioni
 * (per esempio sui titoli) tutti i contenuti vengono ritradotti al giro successivo.
 */
export const TRANSLATION_RULES_VERSION = "3";

/**
 * Campi che non si traducono mai: titoli delle mostre e nomi dei writer restano come in inglese
 * (per esempio la mostra "FIRST LINE" di Shaone resta "FIRST LINE" in tutte le lingue).
 */
const KEEP_AS_IS: Record<string, Set<string>> = {
  mostre: new Set(["titolo", "preTitolo"]),
  scrittori: new Set(["nome", "nomeArte", "name", "preTitolo", "titolo"]),
};

/** Campi di testo italiani da cui si può ricavare l'inglese quando manca. */
const ITALIAN_TEXT_KEYS = new Set([
  "titolo", "title", "sottotitolo", "subtitle", "contenuto", "content", "text", "testo",
  "descrizione", "description", "estratto", "excerpt", "bio", "biografia", "caption", "didascalia",
  "domanda", "risposta", "question", "answer", "label", "nomeMostra", "intro", "introduzione",
  "testoIntroduttivo", "testoMostra",
]);

const NESTED_LISTS = ["faqItems", "accordionItems", "items"];
/** Campi che non sono testo da tradurre: indirizzi, slug, collegamenti. */
const SKIP = /slug|url|link|email|href|instagram|youtube|image|immagine|foto/i;

/** Testi inglesi da tradurre, con un percorso che dice dove rimetterli. */
export function englishSources(data: Record<string, any>): Record<string, string> {
  const out: Record<string, string> = {};
  const take = (obj: Record<string, any>, prefix: string) => {
    for (const [key, value] of Object.entries(obj || {})) {
      if (key.endsWith("_en") && !SKIP.test(key) && typeof value === "string" && value.trim()) out[`${prefix}${key.slice(0, -3)}`] = value;
    }
  };
  take(data, "");
  if (Array.isArray(data.blocks)) {
    data.blocks.forEach((block: any, i: number) => {
      if (!block || typeof block !== "object") return;
      take(block, `blocks.${i}.`);
      for (const list of NESTED_LISTS) {
        if (Array.isArray(block[list])) {
          block[list].forEach((item: any, j: number) => item && typeof item === "object" && take(item, `blocks.${i}.${list}.${j}.`));
        }
      }
    });
  }
  return out;
}

export function sourceHash(sources: Record<string, string>): string {
  return createHash("sha256")
    .update(TRANSLATION_RULES_VERSION + JSON.stringify(Object.entries(sources).sort()))
    .digest("hex")
    .slice(0, 16);
}

/**
 * Testi italiani che non hanno ancora la versione inglese (campo `_en` assente o vuoto).
 * Non tocca mai un inglese già scritto da una persona.
 */
export function missingEnglishSources(data: Record<string, any>): Record<string, string> {
  const out: Record<string, string> = {};
  const take = (obj: Record<string, any>, prefix: string) => {
    for (const [key, value] of Object.entries(obj || {})) {
      if (!ITALIAN_TEXT_KEYS.has(key) || typeof value !== "string" || !value.trim()) continue;
      const en = obj[`${key}_en`];
      if (typeof en === "string" && en.trim()) continue;
      out[`${prefix}${key}`] = value;
    }
  };
  take(data, "");
  if (Array.isArray(data.blocks)) {
    data.blocks.forEach((block: any, i: number) => {
      if (!block || typeof block !== "object") return;
      take(block, `blocks.${i}.`);
      for (const list of NESTED_LISTS) {
        if (Array.isArray(block[list])) {
          block[list].forEach((item: any, j: number) => item && typeof item === "object" && take(item, `blocks.${i}.${list}.${j}.`));
        }
      }
    });
  }
  return out;
}

/** Applica le traduzioni al documento: restituisce i campi da aggiornare. */
export function applyTranslations(data: Record<string, any>, lang: ForeignLang | "en", translated: Record<string, string>): Record<string, any> {
  const update: Record<string, any> = {};
  let blocks: any[] | null = null;
  for (const [path, text] of Object.entries(translated)) {
    const parts = path.split(".");
    if (parts[0] !== "blocks") {
      update[`${path}_${lang}`] = text;
      continue;
    }
    blocks ??= JSON.parse(JSON.stringify(data.blocks || []));
    let target: any = blocks;
    for (const part of parts.slice(1, -1)) target = target?.[/^\d+$/.test(part) ? Number(part) : part];
    if (target && typeof target === "object") target[`${parts.at(-1)}_${lang}`] = text;
  }
  if (blocks) update.blocks = blocks;
  return update;
}

export async function translateDocument(
  db: Firestore,
  collection: string,
  id: string,
  translate: Translate,
  langs: readonly ForeignLang[] = FOREIGN_LANGS,
  toEnglish?: TranslateToEnglish,
): Promise<{ translated: (ForeignLang | "en")[]; skipped: ForeignLang[] }> {
  if (!(TRANSLATABLE_COLLECTIONS as readonly string[]).includes(collection)) throw new Error("Raccolta non traducibile");
  const ref = db.collection(collection).doc(id);
  const result = { translated: [] as (ForeignLang | "en")[], skipped: [] as ForeignLang[] };
  // Prima l'inglese che manca, ricavato dall'italiano: è la base per le altre lingue.
  if (toEnglish) {
    const first = (await ref.get()).data();
    if (!first) throw new Error("Documento non trovato");
    const missing = missingEnglishSources(first);
    if (Object.keys(missing).length) {
      const english: Record<string, string> = {};
      for (const [path, text] of Object.entries(missing)) english[path] = await toEnglish(text);
      await ref.update(applyTranslations(first, "en", english));
      result.translated.push("en");
    }
  }
  for (const lang of langs) {
    // Si rilegge a ogni lingua: i blocchi aggiornati per la lingua precedente restano.
    const data = (await ref.get()).data();
    if (!data) throw new Error("Documento non trovato");
    const sources = englishSources(data);
    const hash = sourceHash(sources);
    if (!Object.keys(sources).length || data.traduzioni?.[lang] === hash) {
      result.skipped.push(lang);
      continue;
    }
    const translated: Record<string, string> = {};
    const keep = KEEP_AS_IS[collection];
    for (const [path, text] of Object.entries(sources)) {
      translated[path] = keep?.has(path) ? text : await translate(text, lang);
    }
    await ref.update({ ...applyTranslations(data, lang, translated), [`traduzioni.${lang}`]: hash });
    result.translated.push(lang);
  }
  return result;
}

/**
 * Domande suggerite e pulsanti della chat di assistenza (`chat_config/{public,writers}`):
 * ogni voce ha `it` ed `en`; qui si aggiungono `fr`, `de`, `es` partendo dall'inglese.
 */
export async function translateChatConfig(db: Firestore, mode: string, translate: Translate): Promise<ForeignLang[]> {
  const ref = db.collection("chat_config").doc(mode);
  const data = (await ref.get()).data();
  if (!data) return [];
  const lists = ["icebreakers", "actionButtons"] as const;
  const sources: Record<string, string> = {};
  for (const list of lists) {
    (Array.isArray(data[list]) ? data[list] : []).forEach((item: any, i: number) => {
      if (item && typeof item.en === "string" && item.en.trim()) sources[`${list}.${i}`] = item.en;
    });
  }
  if (!Object.keys(sources).length) return [];
  const hash = sourceHash(sources);
  const done: ForeignLang[] = [];
  const next: Record<string, any[]> = {};
  for (const list of lists) next[list] = Array.isArray(data[list]) ? data[list].map((item: any) => ({ ...item })) : [];
  for (const lang of FOREIGN_LANGS) {
    if (data.traduzioni?.[lang] === hash) continue;
    for (const [path, text] of Object.entries(sources)) {
      const [list, index] = path.split(".");
      next[list][Number(index)][lang] = await translate(text, lang);
    }
    done.push(lang);
  }
  if (!done.length) return [];
  const update: Record<string, any> = {};
  for (const list of lists) if (Array.isArray(data[list])) update[list] = next[list];
  for (const lang of done) update[`traduzioni.${lang}`] = hash;
  await ref.update(update);
  return done;
}
