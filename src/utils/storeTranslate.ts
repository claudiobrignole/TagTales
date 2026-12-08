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

/**
 * Traduce un batch di stringhe inglesi dello store Fourthwall usando cache Firestore (`store_translations`)
 * e chiamando Gemini solo per i testi mai visti prima.
 */
export async function translateStoreTexts(
  db: any,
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
  const missing: { text: string; docId: string }[] = [];

  const col = db.collection("store_translations");
  const docRefs = unique.map((text) => ({
    text,
    docId: `${lang}_${hashStoreText(text)}`,
  }));

  // Lettura cache in batch
  const snaps = await Promise.all(docRefs.map((entry) => col.doc(entry.docId).get()));
  snaps.forEach((snap: any, i: number) => {
    const { text, docId } = docRefs[i];
    const cached = snap.exists ? snap.data()?.translated : undefined;
    if (typeof cached === "string" && cached.trim()) {
      result[text] = cached;
    } else {
      missing.push({ text, docId });
    }
  });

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
    await col.doc(docId).set(
      {
        lang,
        source: text,
        translated,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
  }

  return result;
}
