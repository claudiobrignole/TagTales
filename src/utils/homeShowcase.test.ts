import { describe, expect, it } from "vitest";
import { collectExhibitionImages, pickShowcaseImages } from "./homeShowcase";

describe("pickShowcaseImages", () => {
  it("usa le opere del contratto nelle mostre nuove", () => {
    expect(
      pickShowcaseImages({
        opereContratto: [
          { categoria: "pod_abbigliamento", immagine: "a.png" },
          { categoria: "originale", immagine: "o.jpg" },
          { categoria: "edizione_limitata", immagine: "l.jpg" },
        ],
      }),
    ).toEqual({ originals: "o.jpg", limited: "l.jpg", apparel: "a.png" });
  });

  it("riconosce le sezioni nelle mostre a blocchi", () => {
    const mostra = {
      blocks: [
        { type: "text", text: "<p>LE TAVOLE ORIGINALI</p>" },
        { type: "images_side_by_side_aligned", images: [{ url: "lim.jpg", isLimitedEdition: true }, { url: "orig.jpg", contactLink: "x" }] },
        { type: "text", text: "POSTER IN PRINT ON DEMAND" },
        { type: "images_side_by_side_aligned", images: [{ url: "poster.jpg" }] },
        { type: "text", text: "T-SHIRTS &amp; FELPE" },
        { type: "images_grid_4", images: [{ url: "tee.jpg" }] },
      ],
    };
    expect(pickShowcaseImages(mostra)).toEqual({ originals: "orig.jpg", limited: "lim.jpg", apparel: "tee.jpg" });
  });

  it("la scelta a mano vince su quella automatica", () => {
    const mostra = { opereContratto: [{ categoria: "originale", immagine: "o.jpg" }], homeImmagini: { originali: "scelta.jpg" } };
    expect(pickShowcaseImages(mostra).originals).toBe("scelta.jpg");
  });

  it("raccoglie le immagini senza doppioni e senza video", () => {
    expect(collectExhibitionImages({ bannerHero: "v.mp4", blocks: [{ images: [{ url: "a.jpg" }, { url: "a.jpg" }, { url: "b.jpg" }] }] })).toEqual(["a.jpg", "b.jpg"]);
  });
});
