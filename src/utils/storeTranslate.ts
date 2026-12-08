import crypto from "crypto";
import type { GoogleGenAI } from "@google/genai";
import { translateFromEnglish } from "./geminiTranslate.ts";

export const STORE_TARGET_LANGS = ["it", "fr", "de", "es"] as const;
export type StoreTargetLang = (typeof STORE_TARGET_LANGS)[number];

export function isStoreTargetLang(value: string): value is StoreTargetLang {
  return (STORE_TARGET_LANGS as readonly string[]).includes(value);
}

export function hashStoreText(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 24);
}

const memCache = new Map<string, string>();
const MAX_MEM_CACHE = 5000;
const dictCache = new Map<StoreTargetLang, { at: number; map: Record<string, string> }>();
const DICT_CACHE_MS = 5 * 60 * 1000;

function setMemCache(key: string, value: string): void {
  if (memCache.size >= MAX_MEM_CACHE) {
    const first = memCache.keys().next().value;
    if (first) memCache.delete(first);
  }
  memCache.set(key, value);
}

/**
 * Restituisce tutte le traduzioni già salvate su Firestore per una lingua (cachate 5 min),
 * così i nuovi visitatori dello store scaricano l'intero dizionario in una sola richiesta CDN.
 */
export async function getStoreDictionary(
  db: any | null,
  lang: StoreTargetLang,
): Promise<Record<string, string>> {
  const hit = dictCache.get(lang);
  if (hit && Date.now() - hit.at < DICT_CACHE_MS) {
    return hit.map;
  }
  const map: Record<string, string> = {};
  if (db) {
    try {
      const snap = await db.collection("store_translations").where("lang", "==", lang).get();
      for (const doc of snap.docs || []) {
        const data = doc.data?.() || {};
        const src = typeof data.source === "string" ? data.source.trim() : "";
        const tr = typeof data.translated === "string" ? data.translated.trim() : "";
        if (src && tr) {
          map[src] = tr;
          setMemCache(`${lang}_${hashStoreText(src)}`, tr);
        }
      }
    } catch {
      // Fallback silenzioso a dizionario vuoto se Firestore non è raggiungibile.
    }
  }
  dictCache.set(lang, { at: Date.now(), map });
  return map;
}

/**
 * Traduce un batch di stringhe inglesi dello store Fourthwall usando cache in memoria + Firestore (`store_translations`)
 * e chiamando Gemini solo per i testi mai visti prima.
 */
export async function translateStoreTexts(
  db: any | null,
  ai: GoogleGenAI,
  lang: StoreTargetLang,
  rawTexts: string[],
): Promise<Record<string, string>> {
  const unique = Array.from(
    new Set(
      rawTexts
        .map((t) => (typeof t === "string" ? t.trim() : ""))
        .filter((t) => t.length > 0 && t.length <= 2000),
    ),
  ).slice(0, 60);

  if (unique.length === 0) return {};

  const result: Record<string, string> = {};
  const toCheckDb: { text: string; docId: string }[] = [];

  for (const text of unique) {
    const docId = `${lang}_${hashStoreText(text)}`;
    const memHit = memCache.get(docId);
    if (memHit) {
      result[text] = memHit;
    } else {
      toCheckDb.push({ text, docId });
    }
  }

  if (toCheckDb.length === 0) return result;

  const missing: { text: string; docId: string }[] = [];
  const col = db ? db.collection("store_translations") : null;

  if (col) {
    try {
      const snaps = await Promise.all(toCheckDb.map((entry) => col.doc(entry.docId).get()));
      snaps.forEach((snap: any, i: number) => {
        const { text, docId } = toCheckDb[i];
        const cached = snap?.exists ? snap.data()?.translated : undefined;
        if (typeof cached === "string" && cached.trim()) {
          result[text] = cached;
          setMemCache(docId, cached);
        } else {
          missing.push({ text, docId });
        }
      });
    } catch {
      missing.push(...toCheckDb);
    }
  } else {
    missing.push(...toCheckDb);
  }

  if (missing.length === 0) return result;

  // Traduci i testi mancanti con Gemini in un singolo blocco delimitato per minimizzare le chiamate API
  const SEPARATOR = "\n<<<TT_SEG>>>\n";
  const combined = missing.map((m) => m.text).join(SEPARATOR);
  let translatedBatch: string[] | null = null;

  if (missing.length > 1 && combined.length < 12000) {
    try {
      const out = await translateFromEnglish(ai, combined, lang);
      const parts = out.split(/\s*<<<TT_SEG>>>\s*/);
      if (parts.length === missing.length) {
        translatedBatch = parts.map((p) => p.trim());
      }
    } catch {
      translatedBatch = null;
    }
  }

  for (let i = 0; i < missing.length; i++) {
    const { text, docId } = missing[i];
    const translated = translatedBatch?.[i] || (await translateFromEnglish(ai, text, lang));
    result[text] = translated;
    setMemCache(docId, translated);
    const cachedDict = dictCache.get(lang);
    if (cachedDict) cachedDict.map[text] = translated;
    if (col) {
      try {
        await col.doc(docId).set(
          {
            lang,
            source: text,
            translated,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch {
        // Cache persistente best-effort: non blocca la traduzione live.
      }
    }
  }

  return result;
}
