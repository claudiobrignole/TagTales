import { describe, expect, it } from "vitest";
import {
  assertAllowedImageUrl,
  buildFourthwallProductName,
  DEFAULT_PROFIT_MARGIN_USD,
  DEFAULT_SUPPORT_SIZES,
  mergeCollectionProductIds,
  pickRenderableRegion,
  readImageDimensions,
} from "./fourthwallPublisher";
import { classifyFourthwallProduct } from "./fourthwallSplit";
import { withStoreLang } from "./fourthwallStore";

describe("fourthwallPublisher helpers", () => {
  it("builds English product names that fourthwallSplit classifies accurately", () => {
    const tee = buildFourthwallProductName("Wild Style", "Shaone", "tshirt");
    const hoodie = buildFourthwallProductName("Wild Style", "Shaone", "felpa");
    const poster = buildFourthwallProductName("Wild Style", "Shaone", "poster");

    expect(tee).toBe("Wild Style by Shaone T-Shirt");
    expect(hoodie).toBe("Wild Style by Shaone Crewneck Sweatshirt");
    expect(poster).toBe("Wild Style by Shaone Poster");

    expect(classifyFourthwallProduct({ name: tee })).toBe("tshirt");
    expect(classifyFourthwallProduct({ name: hoodie })).toBe("felpa");
    expect(classifyFourthwallProduct({ name: poster, sizeName: '24" x 36"' })).toBe("poster_a1");
  });

  it("picks the renderable front region from customizableAreas", () => {
    const region = pickRenderableRegion([
      { regionId: "back_dtf", name: "Back", available: true, supportsBackendRendering: true },
      { regionId: "front_dtf", name: "Front", available: true, supportsBackendRendering: true },
      { regionId: "label_inside", name: "Label", available: true, supportsBackendRendering: false },
    ]);
    expect(region).toBe("front_dtf");
  });

  it("merges collection product IDs without overwriting existing products or adding duplicates", () => {
    expect(mergeCollectionProductIds(["p1", "p2"], "p3")).toEqual(["p1", "p2", "p3"]);
    expect(mergeCollectionProductIds(["p1", "p2"], "p2")).toEqual(["p1", "p2"]);
  });

  it("blocks non-Firebase Storage URLs (SSRF guard)", () => {
    expect(() => assertAllowedImageUrl("http://127.0.0.1/secret.png")).toThrow();
    expect(() => assertAllowedImageUrl("https://evil.example.com/a.png")).toThrow();
    expect(
      assertAllowedImageUrl("https://firebasestorage.googleapis.com/v0/b/tagtales/o/mostre%2Fa.png?alt=media").hostname,
    ).toBe("firebasestorage.googleapis.com");
  });

  it("reads width and height from a PNG header buffer", () => {
    const png = Buffer.alloc(24);
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    png.writeUInt32BE(3600, 16);
    png.writeUInt32BE(4800, 20);
    expect(readImageDimensions(png)).toEqual({ width: 3600, height: 4800, contentType: "image/png" });
  });

  it("appends ?lang= for non-English store links only", () => {
    expect(withStoreLang("https://store.aelle.hiphop/collections/shaone", "it")).toBe(
      "https://store.aelle.hiphop/collections/shaone?lang=it",
    );
    expect(withStoreLang("https://store.aelle.hiphop/collections/shaone", "fr")).toBe(
      "https://store.aelle.hiphop/collections/shaone?lang=fr",
    );
    expect(withStoreLang("https://store.aelle.hiphop/collections/shaone", "en")).toBe(
      "https://store.aelle.hiphop/collections/shaone",
    );
  });

  it("sets TagTales store list profit margins and 24x36 poster size by default", () => {
    expect(DEFAULT_PROFIT_MARGIN_USD.tshirt).toBe(23.55);
    expect(DEFAULT_PROFIT_MARGIN_USD.felpa).toBe(32.25);
    expect(DEFAULT_PROFIT_MARGIN_USD.poster).toBe(51);
    expect(DEFAULT_SUPPORT_SIZES.poster).toEqual(['24" x 36"']);
  });
});
