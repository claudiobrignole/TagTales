import { describe, expect, it } from "vitest";
import { pickShowcaseImages } from "./homeShowcase";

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
});
