import fs from "fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { decodeMediaSrc, encodeMediaSrc, isResizable, mediaImgProps, mediaUrl } from "../utils/mediaUrl";
import { renderMedia } from "./mediaRoutes";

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
});
