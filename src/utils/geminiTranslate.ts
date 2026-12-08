import { GoogleGenAI } from "@google/genai";
import { translateMarkup } from "./translateContent.ts";

const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-flash-latest"];

const LANGUAGE_NAMES: Record<string, string> = { it: "Italian", en: "English", fr: "French", de: "German", es: "Spanish" };

function promptFor(chunk: string, target = "en", source = "Italian"): string {
  if (target !== "en") {
    return `You translate ${source} into ${LANGUAGE_NAMES[target] || target} for Tag Tales, an online graffiti writing gallery.
Return only the translated text.
Keep every HTML tag, attribute, line break, and placeholder written as [[TT0]].
Keep the words "graffiti", "writing", "writer" and "writers" unchanged.
Never translate or inflect the names "Tag Tales Gallery", "Tag Tales" and "Aelle", nor the words "writer" and "writers": write them exactly like that, also in German (for example "die Writer", never "Writern" or "writern").
Keep unchanged the titles of books, magazines, albums, films, exhibitions and artworks, even without quotes (for example "Time Against Us" stays "Time Against Us" and the exhibition "First Line" stays "First Line"), and all proper names of people, crews and brands.
Do not add markdown, quotes, or commentary.

${chunk}`;
  }
  const sourceClause = source === "any" ? "the following text" : source;
  return `You translate ${sourceClause} into English for Tag Tales, a graffiti writing magazine and art gallery.
Return only the English text.
If the input is already in natural English, return it unchanged.
Keep every HTML tag, attribute, line break, and placeholder written as [[TT0]].
Never translate or inflect the names "Tag Tales Gallery", "Tag Tales" and "Aelle", nor the words "writer" and "writers": write them exactly like that, also in German (for example "die Writer", never "Writern" or "writern").
Keep unchanged the titles of books, magazines, albums, films, exhibitions and artworks, even without quotes (for example "Time Against Us" stays "Time Against Us" and the exhibition "First Line" stays "First Line"), and all proper names of people, crews and brands.
Do not add markdown, quotes, or commentary.

${chunk}`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Errori temporanei di Gemini (troppe richieste, servizio occupato): si riprova con attese crescenti. */
function isTransient(message: string): boolean {
  return /429|RESOURCE_EXHAUSTED|rate|quota|503|UNAVAILABLE|overloaded|500|INTERNAL|deadline|timeout|ECONNRESET|fetch failed/i.test(message);
}

async function translateChunk(ai: GoogleGenAI, chunk: string, target = "en", source = "Italian"): Promise<string> {
  const waits = [2000, 8000, 20000, 45000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await translateChunkOnce(ai, chunk, target, source);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt >= waits.length || !isTransient(message)) throw error;
      await sleep(waits[attempt]);
    }
  }
}

async function translateChunkOnce(ai: GoogleGenAI, chunk: string, target = "en", source = "Italian"): Promise<string> {
  let lastError: unknown;
  for (const model of MODELS) {
    for (const disableThinking of [true, false]) {
      try {
        const response = await ai.models.generateContent({
          model,
          config: {
            temperature: 0,
            ...(disableThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
          },
          contents: promptFor(chunk, target, source),
        });
        const text = response.text?.trim();
        if (!text) throw new Error("Empty translation");
        return text;
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);
        const missingModel = /404|not found|no longer available|not available/i.test(message);
        const thinkingRejected = /thinking/i.test(message);
        if (thinkingRejected && disableThinking) continue;
        if (missingModel) break;
        throw error;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Traduzione non disponibile");
}

export async function translateToEnglish(ai: GoogleGenAI, source: string, fromLang = "Italian"): Promise<string> {
  if (!source.trim()) return source;
  return translateMarkup(source, (chunk) => translateChunk(ai, chunk, "en", fromLang));
}

export async function translateFieldMap(
  ai: GoogleGenAI,
  fields: Record<string, string>,
): Promise<Record<string, string>> {
  const translated: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== "string" || !value.trim()) {
      translated[key] = "";
      continue;
    }
    translated[key] = await translateToEnglish(ai, value);
  }
  return translated;
}

/** Traduce dall'inglese in italiano, francese, tedesco o spagnolo. */
export async function translateFromEnglish(ai: GoogleGenAI, source: string, target: "it" | "fr" | "de" | "es"): Promise<string> {
  if (!source.trim()) return source;
  return translateMarkup(source, (chunk) => translateChunk(ai, chunk, target, "English"));
}
