import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { Readable, Transform } from "stream";
import { pipeline } from "stream/promises";
import type { Express } from "express";
import sharp from "sharp";
import { decodeMediaSrc, isResizable, MEDIA_WIDTHS, type MediaMode } from "../utils/mediaUrl.ts";
import { mostraToFirstLineSections, usesFirstLine } from "../utils/mostraToBlocks.ts";
import { resolveWatermarkMode } from "../utils/watermarkMode.ts";
import { buildWatermarkLayers } from "../utils/watermarkImageServer.ts";

const CACHE_DIR = path.join(os.tmpdir(), "tagtales-media");
const CACHE_MAX_FILES = 3000;
/** Come il limite di caricamento delle mostre in storage.rules. */
const MAX_BYTES = 200 * 1024 * 1024;
const MASTER_WIDTH = 1920;
const MAX_PARALLEL = 3;

const inFlight = new Map<string, Promise<Buffer>>();

/** Limita i lavori contemporanei, così il server resta libero per le pagine. */
function makeLimiter(max: number) {
  let running = 0;
  const queue: Array<() => void> = [];
  return async <T>(job: () => Promise<T>): Promise<T> => {
    if (running >= max) await new Promise<void>((resolve) => queue.push(resolve));
    else running++;
    try {
      return await job();
    } finally {
      const next = queue.shift();
      if (next) next();
      else running--;
    }
  };
}
const withDownload = makeLimiter(4);
const withRender = makeLimiter(3);

/** Legge dal disco o produce una volta sola, anche se arrivano più richieste insieme. */
function cached(name: string, produce: () => Promise<Buffer>): Promise<Buffer> {
  const pending = inFlight.get(name);
  if (pending) return pending;
  const file = path.join(CACHE_DIR, name);
  const job = (async () => {
    const stored = await fs.promises.readFile(file).catch(() => null);
    if (stored?.length) return stored;
    const output = await produce();
    // Scrittura in due tempi: nessuno legge mai un file a metà.
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.promises.mkdir(CACHE_DIR, { recursive: true })
      .then(() => fs.promises.writeFile(tmp, output))
      .then(() => fs.promises.rename(tmp, file))
      .catch(() => {});
    if (Math.random() < 0.02) void pruneCache();
    return output;
  })().finally(() => inFlight.delete(name));
  inFlight.set(name, job);
  return job;
}

const hash = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

/** Scarica su disco, non in memoria: i file di stampa di writer e agenti arrivano a 200 MB. */
async function download(src: string, file: string): Promise<void> {
  const response = await fetch(src, { redirect: "error", signal: AbortSignal.timeout(180000) });
  if (!response.ok || !response.body) throw new Error(`Upstream ${response.status}`);
  if (Number(response.headers.get("content-length") || 0) > MAX_BYTES) throw new Error("Image too large");
  let total = 0;
  const limit = new Transform({
    transform(chunk, _enc, done) {
      total += chunk.length;
      done(total > MAX_BYTES ? new Error("Image too large") : null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(response.body as any), limit, fs.createWriteStream(file));
}

/** Copia di lavoro: al massimo 1920 pixel di larghezza, in sRGB. Il file di stampa originale non si conserva. */
export async function makeMaster(file: string): Promise<Buffer> {
  return sharp(file, { sequentialRead: true })
    .rotate()
    .resize({ width: MASTER_WIDTH, withoutEnlargement: true })
    .toColourspace("srgb")
    .webp({ quality: 95, smartSubsample: true })
    .toBuffer();
}

/** L'originale si scarica una volta sola per tutte le misure. */
function getSource(src: string): Promise<Buffer> {
  const name = hash(src);
  return cached(`${name}.src`, () =>
    withDownload(async () => {
      const file = path.join(CACHE_DIR, `${name}.${process.pid}.original`);
      await fs.promises.mkdir(CACHE_DIR, { recursive: true });
      try {
        await download(src, file);
        return await makeMaster(file);
      } finally {
        await fs.promises.unlink(file).catch(() => {});
      }
    }),
  );
}

/** Riduce l'immagine e, se serve, incide la filigrana. La firma viaggia nei metadati di copyright. */
export async function renderMedia(input: Buffer, src: string, width: number, mode: MediaMode): Promise<Buffer> {
  const { data, info } = await sharp(input)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let image = sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
  if (mode !== "none") {
    const id = crypto.createHash("sha256").update(src).digest("hex").slice(0, 16);
    image = image
      .composite(await buildWatermarkLayers(info.width, info.height, mode))
      .withExif({ IFD0: { Copyright: `tagtalesgallery.com TTG|${id}` } });
  }
  return image.webp({ quality: 82 }).toBuffer();
}

async function pruneCache() {
  const files = await fs.promises.readdir(CACHE_DIR).catch(() => [] as string[]);
  if (files.length <= CACHE_MAX_FILES) return;
  const dated = await Promise.all(
    files.map(async (f) => ({ f, t: (await fs.promises.stat(path.join(CACHE_DIR, f)).catch(() => null))?.mtimeMs || 0 })),
  );
  dated.sort((a, b) => a.t - b.t);
  await Promise.all(dated.slice(0, files.length - CACHE_MAX_FILES + 300).map((x) => fs.promises.unlink(path.join(CACHE_DIR, x.f)).catch(() => {})));
}

export function getMedia(src: string, width: number, mode: MediaMode): Promise<Buffer> {
  return cached(`${hash(`1|${width}|${mode}|${src}`)}.webp`, async () => {
    const input = await getSource(src);
    return withRender(() => renderMedia(input, src, width, mode));
  });
}

/** Tutte le immagini di una mostra con la loro filigrana, qualunque sia il modo in cui è stata creata. */
export function exhibitionMedia(show: Record<string, any>): Array<{ url: string; mode: MediaMode }> {
  const fromBlocks = (blocks: any[]) =>
    blocks
      .filter((block) => block && !block.hidden)
      .flatMap((block) => (block.images || []).map((img: any) => ({ url: img?.url, mode: (img && resolveWatermarkMode(img)) || "none" })));
  const titles = { originali: "", edizioni: "", stampe: "", abbigliamento: "" };
  const images = usesFirstLine(show)
    ? mostraToFirstLineSections(show, titles).flatMap((section) => fromBlocks(section.blocks))
    : fromBlocks(show.blocks || []);
  return images.filter((img) => isResizable(img.url));
}

/** Prepara in anticipo le immagini delle mostre pubblicate, così nemmeno il primo visitatore aspetta. */
export async function warmExhibitionMedia(exhibitions: Array<Record<string, any>>) {
  for (const show of exhibitions) {
    for (const { url, mode } of exhibitionMedia(show)) {
      for (const width of MEDIA_WIDTHS) {
        await getMedia(url, width, width === 160 ? "none" : mode).catch((err) => console.warn("Immagine non preparata:", err?.message || err));
      }
    }
  }
}

export function registerMediaRoutes(app: Express) {
  app.get("/media/:width/:mode/:token.webp", async (req, res) => {
    const width = Number(req.params.width);
    const mode = req.params.mode as MediaMode;
    let src = "";
    try {
      src = decodeMediaSrc(req.params.token);
    } catch {
      /* indirizzo non valido */
    }
    if (!(MEDIA_WIDTHS as readonly number[]).includes(width) || !["none", "both", "text", "logo"].includes(mode) || !isResizable(src)) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(400).json({ error: "Invalid image request" });
    }
    try {
      const buffer = await getMedia(src, width, mode);
      res.setHeader("Content-Type", "image/webp");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.send(buffer);
    } catch (err: any) {
      console.error("Media error:", err?.message || err);
      // Mai rimandare all'originale: nelle mostre è il file di stampa, pesantissimo e senza filigrana.
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "Image unavailable" });
    }
  });
}
