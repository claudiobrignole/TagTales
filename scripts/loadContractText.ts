/**
 * Carica un testo di contratto versionato in Firestore (contratti_testi) e lo rende quello attivo.
 * I contratti gia' creati restano legati alla versione con cui sono stati firmati.
 *
 * Uso (dalla cartella del progetto, con serviceAccountKey.json presente):
 *   node --experimental-strip-types scripts/loadContractText.ts docs/contratti/mostra-0.2.md mostra 0.2
 *
 * Tipi: mostra | accordo_quadro | fai_da_te
 * Segnaposti disponibili per "mostra": vedi docs/plans/B3-firma-digitale.md
 */
import fs from "node:fs";
import path from "node:path";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";

const [file, tipo, versione] = process.argv.slice(2);
if (!file || !tipo || !versione || !["mostra", "accordo_quadro", "fai_da_te"].includes(tipo)) {
  console.error("Uso: node --experimental-strip-types scripts/loadContractText.ts <file.md> <mostra|accordo_quadro|fai_da_te> <versione>");
  process.exit(1);
}

const root = process.cwd();
const keyPath = [path.join(root, "serviceAccountKey.json"), path.join(root, "var/serviceAccountKey.json")].find((p) => fs.existsSync(p));
if (!keyPath) {
  console.error("Manca serviceAccountKey.json nella cartella del progetto.");
  process.exit(1);
}
const config = JSON.parse(fs.readFileSync(path.join(root, "firebase-applet-config.json"), "utf8"));
const app = initializeApp({ credential: cert(JSON.parse(fs.readFileSync(keyPath, "utf8"))), projectId: config.projectId });
const db = getFirestore(app, config.firestoreDatabaseId);

const testo = fs.readFileSync(path.resolve(root, file), "utf8");
const id = `${tipo}-${versione}`;
const existing = await db.collection("contratti_testi").doc(id).get();
if (existing.exists) {
  console.error(`La versione ${id} esiste gia': i testi firmati non si sovrascrivono. Usa un nuovo numero di versione.`);
  process.exit(1);
}

const batch = db.batch();
const active = await db.collection("contratti_testi").where("tipo", "==", tipo).where("attivo", "==", true).get();
active.forEach((d) => batch.update(d.ref, { attivo: false }));
batch.set(db.collection("contratti_testi").doc(id), {
  tipo,
  versione,
  testo,
  testoHash: createHash("sha256").update(testo, "utf8").digest("hex"),
  attivo: true,
  createdAt: new Date().toISOString(),
});
await batch.commit();
console.log(`Caricato ${id} come testo attivo (${active.size} versione/i precedente/i disattivata/e).`);
