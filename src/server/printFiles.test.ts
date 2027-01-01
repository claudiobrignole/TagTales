import fs from "fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { isResizable } from "../utils/mediaUrl";
import { printPathOf, storagePathOf } from "../utils/printFile";
import { withoutUnsoldWorks } from "./shaoneStoreUpdate";
import { privatizePrintFile } from "./printFiles";

/** Archivio finto in memoria, con le stesse chiamate usate dal server. */
function fakeBucket(files: Record<string, { data: Buffer; meta: any }>) {
  const bucket: any = {
    file: (name: string) => ({
      getMetadata: async () => [{ size: files[name].data.length, contentType: files[name].meta.contentType }],
      download: async ({ destination }: any) => fs.promises.writeFile(destination, files[name].data),
      save: async (data: Buffer, meta: any) => void (files[name] = { data, meta }),
      delete: async () => void delete files[name],
    }),
    upload: async (tmp: string, { destination, ...meta }: any) => void (files[destination] = { data: fs.readFileSync(tmp), meta }),
  };
  return bucket;
}

describe("file di stampa privati", () => {
  it("sposta l'originale intatto, senza codice pubblico, e lascia solo la copia leggera", async () => {
    const original = await sharp({ create: { width: 3000, height: 4500, channels: 4, background: "#ff4f0080" } }).png().toBuffer();
    const files: Record<string, any> = { "mostre/1-a.png": { data: original, meta: { contentType: "image/png" } } };
    const out = await privatizePrintFile(fakeBucket(files), "mostre/1-a.png", "uid1");
    expect(out).toMatchObject({ latoLungo: 4500, png: true });
    expect(Object.keys(files).sort()).toEqual([storagePathOf(out.immagine), out.fileStampa].sort());
    expect(out.fileStampa).toMatch(/^stampe\/uid1\/[a-f0-9]{24}\.png$/);
    expect(files[out.fileStampa].data.equals(original)).toBe(true);
    expect(JSON.stringify(files[out.fileStampa].meta)).not.toContain("Token");
    expect(await sharp(files[storagePathOf(out.immagine)!].data).metadata()).toMatchObject({ format: "webp", width: 1920, hasAlpha: true });
    expect(isResizable(out.immagine)).toBe(true);
    expect(printPathOf(out)).toBe(out.fileStampa);
    expect(printPathOf({ immagine: out.immagine, fileStampa: "stampe/altro/aaaaaaaaaaaaaaaaaaaaaaaa.png" })).toBeNull();
  }, 30000);

  it("un file non valido resta dov'è e non crea copie", async () => {
    const files: Record<string, any> = { "mostre/x.png": { data: Buffer.from("no"), meta: { contentType: "image/png" } } };
    await expect(privatizePrintFile(fakeBucket(files), "mostre/x.png", "u")).rejects.toMatchObject({ status: 415 });
    expect(Object.keys(files)).toEqual(["mostre/x.png"]);
  });

  it("gli indirizzi degli archivi privati non passano dal ridimensionamento", () => {
    for (const p of ["stampe%2Fu%2Fa.png", "invoices%2Fu%2Fa.png"]) {
      expect(isResizable(`https://firebasestorage.googleapis.com/v0/b/gen-lang-client-0591253558.firebasestorage.app/o/${p}?alt=media`)).toBe(false);
    }
  });

  it("non tocca una mostra diversa da quella attesa", () => {
    expect(withoutUnsoldWorks([])).toBeNull();
    expect(withoutUnsoldWorks(Array.from({ length: 23 }, () => ({ images: [] })))).toBeNull();
  });
});
