import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import type { Express } from "express";
import type { Bucket } from "@google-cloud/storage";
import { getStorage } from "firebase-admin/storage";
import sharp from "sharp";
import { printPathOf, storagePathOf } from "../utils/printFile.ts";
import { makeMaster } from "./mediaRoutes.ts";
import { rateLimit, requireAdmin, requireSignedIn, type AuthDeps } from "../utils/apiAuthServer.ts";

const BUCKET = "gen-lang-client-0591253558.firebasestorage.app";
const MAX_BYTES = 200 * 1024 * 1024;
const EXT: Record<string, string> = { png: "png", jpeg: "jpg", tiff: "tif" };

export const printBucket = (): Bucket => getStorage().bucket(BUCKET) as unknown as Bucket;

export type PrintFileResult = { immagine: string; fileStampa: string; latoLungo: number; png: boolean };

export class PrintFileError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/**
 * Prende un file appena caricato in `mostre/`, ne ricava la copia per il sito e sposta l'originale nella cartella privata.
 * L'originale pubblico si cancella solo quando la copia privata e quella per il sito esistono.
 */
export async function privatizePrintFile(bucket: Bucket, sourcePath: string, owner: string): Promise<PrintFileResult> {
  const source = bucket.file(sourcePath);
  const [meta] = await source.getMetadata();
  if (Number(meta.size || 0) > MAX_BYTES) throw new PrintFileError("File troppo grande", 413);
  const id = crypto.randomBytes(12).toString("hex");
  const tmp = path.join(os.tmpdir(), `stampa-${id}`);
  try {
    await source.download({ destination: tmp });
    const info = await sharp(tmp).metadata().catch(() => null);
    const ext = EXT[String(info?.format)];
    if (!ext || !info?.width || !info.height) throw new PrintFileError("Formato non valido: servono PNG, JPG o TIFF", 415);

    const token = crypto.randomUUID();
    const webPath = `mostre/web-${id}.webp`;
    await bucket.file(webPath).save(await makeMaster(tmp), {
      resumable: false,
      contentType: "image/webp",
      metadata: { cacheControl: "public, max-age=31536000", metadata: { firebaseStorageDownloadTokens: token } },
    });
    const fileStampa = `stampe/${owner}/${id}.${ext}`;
    // Metadati nuovi: il vecchio codice di accesso pubblico non deve seguire il file.
    await bucket.upload(tmp, { destination: fileStampa, contentType: meta.contentType, metadata: { cacheControl: "private, no-store" } });
    await source.delete({ ignoreNotFound: true });
    return {
      immagine: `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(webPath)}?alt=media&token=${token}`,
      fileStampa,
      latoLungo: Math.max(info.width, info.height),
      png: info.format === "png",
    };
  } finally {
    await fs.promises.unlink(tmp).catch(() => {});
  }
}

/** Legge dal file privato (anche solo l'inizio) per il server: misure e invio allo store. */
export async function readPrintFile(filePath: string, maxBytes?: number): Promise<Buffer> {
  const [buffer] = await printBucket().file(filePath).download(maxBytes ? { start: 0, end: maxBytes - 1 } : {});
  return buffer;
}

export function registerPrintFileRoutes(app: Express, deps: AuthDeps) {
  const signedIn = requireSignedIn(deps);
  const adminOnly = requireAdmin(deps);

  app.post("/api/mostre/file-stampa", signedIn, rateLimit(120, 60 * 60 * 1000), async (req, res) => {
    const user = res.locals.user;
    const source = storagePathOf(req.body?.url);
    if (!source || !/^mostre\/[\w.-]+$/.test(source) || source.startsWith("mostre/web-")) return res.status(400).json({ error: "File non valido" });
    try {
      const bucket = printBucket();
      const [exists] = await bucket.file(source).exists();
      if (!exists) return res.status(404).json({ error: "File non trovato" });
      const [meta] = await bucket.file(source).getMetadata();
      if (!user.isAdmin && meta.metadata?.proprietario !== user.uid) return res.status(403).json({ error: "Il file non è tuo" });
      return res.json(await privatizePrintFile(bucket, source, user.uid));
    } catch (error) {
      console.error("File di stampa:", error instanceof Error ? error.message : error);
      if (error instanceof PrintFileError) return res.status(error.status).json({ error: error.message });
      return res.status(500).json({ error: "Operazione non riuscita" });
    }
  });

  // L'amministratore scarica il file con un collegamento che scade dopo 10 minuti.
  app.get("/api/admin/mostre/:id/file-stampa/:index", adminOnly, async (req, res) => {
    try {
      const snap = await deps.getDb().collection("mostre").doc(String(req.params.id)).get();
      const file = printPathOf(snap.data()?.opereContratto?.[Number(req.params.index)]);
      if (!file) return res.status(404).json({ error: "Nessun file di stampa" });
      const [url] = await printBucket().file(file).getSignedUrl({ action: "read", expires: Date.now() + 10 * 60 * 1000, promptSaveAs: path.basename(file) });
      res.setHeader("Cache-Control", "no-store");
      return res.json({ url });
    } catch (error) {
      console.error("Link file di stampa:", error instanceof Error ? error.message : error);
      return res.status(500).json({ error: "Operazione non riuscita" });
    }
  });

  // Dice solo se il server può lavorare sull'archivio: serve a verificare la pubblicazione.
  app.get("/api/file-stampa/stato", rateLimit(20, 60 * 1000), async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const needed = ["storage.objects.get", "storage.objects.create", "storage.objects.delete"];
    try {
      const [granted] = await printBucket().iam.testPermissions(needed);
      res.json({ pronto: needed.every((p) => (granted as Record<string, boolean>)[p]) });
    } catch (error) {
      console.error("Archivio file di stampa:", error instanceof Error ? error.message : error);
      res.json({ pronto: false });
    }
  });
}
