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
  return createHash("sha256").update(JSON.stringify(Object.entries(sources).sort())).digest("hex").slice(0, 16);
}

/** Applica le traduzioni al documento: restituisce i campi da aggiornare. */
export function applyTranslations(data: Record<string, any>, lang: ForeignLang, translated: Record<string, string>): Record<string, any> {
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
): Promise<{ translated: ForeignLang[]; skipped: ForeignLang[] }> {
  if (!(TRANSLATABLE_COLLECTIONS as readonly string[]).includes(collection)) throw new Error("Raccolta non traducibile");
  const ref = db.collection(collection).doc(id);
  const result = { translated: [] as ForeignLang[], skipped: [] as ForeignLang[] };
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
    for (const [path, text] of Object.entries(sources)) translated[path] = await translate(text, lang);
    await ref.update({ ...applyTranslations(data, lang, translated), [`traduzioni.${lang}`]: hash });
    result.translated.push(lang);
  }
  return result;
}
