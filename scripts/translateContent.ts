/**
 * Traduce in francese, tedesco e spagnolo tutti i contenuti pubblicati (mostre, writer, magazine, pagine),
 * partendo dai testi inglesi. Si può rilanciare: salta ciò che è già tradotto e non è cambiato.
 *
 * Uso (dalla cartella del progetto, con serviceAccountKey.json e GEMINI_API_KEY in .env):
 *   node --experimental-strip-types scripts/translateContent.ts [raccolta] [limite]
 */
import fs from "node:fs";
import path from "node:path";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { GoogleGenAI } from "@google/genai";
import { TRANSLATABLE_COLLECTIONS, translateDocument } from "../src/server/contentTranslation.ts";
import { translateFromEnglish } from "../src/utils/geminiTranslate.ts";

const [onlyCollection, limitArg] = process.argv.slice(2);
const root = process.cwd();
const keyPath = [path.join(root, "serviceAccountKey.json"), path.join(root, "var/serviceAccountKey.json")].find((p) => fs.existsSync(p));
if (!keyPath) {
  console.error("Manca serviceAccountKey.json nella cartella del progetto.");
  process.exit(1);
}
const env = fs.existsSync(path.join(root, ".env")) ? fs.readFileSync(path.join(root, ".env"), "utf8") : "";
const apiKey = process.env.GEMINI_API_KEY || (env.match(/^GEMINI_API_KEY=(.*)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, "");
if (!apiKey) {
  console.error("Manca GEMINI_API_KEY.");
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(path.join(root, "firebase-applet-config.json"), "utf8"));
const app = initializeApp({ credential: cert(JSON.parse(fs.readFileSync(keyPath, "utf8"))), projectId: config.projectId });
const db = getFirestore(app, config.firestoreDatabaseId);
const ai = new GoogleGenAI({ apiKey });
const limit = Number(limitArg) || Infinity;

let done = 0;
for (const collection of TRANSLATABLE_COLLECTIONS) {
  if (onlyCollection && onlyCollection !== collection) continue;
  const snap = await db.collection(collection).where("published", "==", true).get();
  for (const doc of snap.docs) {
    if (done >= limit) break;
    try {
      const result = await translateDocument(db, collection, doc.id, (text, lang) => translateFromEnglish(ai, text, lang));
      console.log(`${collection}/${doc.id}: tradotto ${result.translated.join(", ") || "niente"}, saltato ${result.skipped.join(", ") || "niente"}`);
    } catch (error) {
      console.error(`${collection}/${doc.id}: errore`, error instanceof Error ? error.message : error);
    }
    done++;
  }
}
console.log(`Fatto: ${done} documenti controllati.`);
