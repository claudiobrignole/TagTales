import fs from "fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { decodeMediaSrc, encodeMediaSrc, isResizable, mediaImgProps, mediaUrl } from "../utils/mediaUrl";
import os from "os";
import path from "path";
import { exhibitionMedia, makeMaster, renderMedia } from "./mediaRoutes";

const src = "https://firebasestorage.googleapis.com/v0/b/gen-lang-client-0591253558.firebasestorage.app/o/a%2Fà.webp?alt=media&token=1";

describe("immagini leggere", () => {
  it("codifica l'indirizzo e lo rilegge identico", () => {
    expect(decodeMediaSrc(encodeMediaSrc(src))).toBe(src);
    expect(mediaUrl(src, 800, "both")).toMatch(/^\/media\/800\/both\/[\w-]+\.webp$/);
    expect(mediaImgProps("/logo.png")).toEqual({ src: "/logo.png" });
  });

  it("accetta solo le nostre immagini", () => {
    expect(isResizable(src)).toBe(true);
    expect(isResizable("https://cdn.fourthwall.com/offer/x.jpeg")).toBe(true);
    for (const bad of ["", "/logo.png", "http://cdn.fourthwall.com/x.jpg", "https://evil.com/x.png", "https://firebasestorage.googleapis.com/v0/b/altro.app/o/x",
      "https://cdn.fourthwall.com.evil.com/x.png", "https://169.254.169.254/x", src.replace(".webp", ".mp4")]) {
      expect(isResizable(bad)).toBe(false);
    }
  });

  it("riduce, converte e firma nei metadati solo con la filigrana", async () => {
    const input = fs.readFileSync("public/pwa-512x512.png");
    const marked = await sharp(await renderMedia(input, src, 480, "both")).metadata();
    expect([marked.format, marked.width]).toEqual(["webp", 480]);
    expect(marked.exif?.toString("latin1")).toContain("tagtalesgallery.com TTG|");
    expect((await sharp(await renderMedia(input, src, 480, "none")).metadata()).exif).toBeUndefined();
  }, 30000);

  it("dal file di stampa (TIFF CMYK 6000×9000) ricava una copia leggera", async () => {
    const file = path.join(os.tmpdir(), `stampa-${process.pid}.tif`);
    await sharp({ create: { width: 6000, height: 9000, channels: 3, background: "#ff4f00" } }).toColourspace("cmyk").tiff({ compression: "lzw" }).toFile(file);
    try {
      const master = await makeMaster(file);
      expect(await sharp(master).metadata()).toMatchObject({ format: "webp", width: 1920, height: 2880, space: "srgb" });
      const shown = await sharp(await renderMedia(master, src, 1200, "both")).metadata();
      expect([shown.width, shown.height]).toEqual([1200, 1800]);
    } finally {
      fs.unlinkSync(file);
    }
  }, 60000);

  it("tratta allo stesso modo ogni tipo di mostra", () => {
    const opereContratto = [
      { titolo: "A", categoria: "originale", immagine: src },
      { titolo: "B", categoria: "edizione_limitata", immagine: src },
      { titolo: "C", categoria: "pod_grandi_formati", immagine: src, piena: true },
      { titolo: "D", categoria: "pod_abbigliamento", immagine: src },
    ];
    for (const template of ["first_line", "classica", undefined]) {
      expect(exhibitionMedia({ id: "x", template, opereContratto }).map((i) => i.mode), template).toEqual(["both", "both", "both", "text"]);
    }
    const blocks = [{ type: "images_grid_4", images: [{ url: src, watermarkMode: "logo" }, { url: src }, { url: "" }] }, { type: "image_fullscreen", hidden: true, images: [{ url: src }] }];
    expect(exhibitionMedia({ blocks }).map((i) => i.mode)).toEqual(["logo", "none"]);
  });
});
