import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mostraToFirstLineSections } from "../utils/mostraToBlocks";
import { decodeMediaSrc } from "../utils/mediaUrl";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string, f?: string) => f || k, i18n: { language: "it" } }) }));

const file = (n: string) => `https://firebasestorage.googleapis.com/v0/b/gen-lang-client-0591253558.firebasestorage.app/o/mostre%2F${n}?alt=media&token=t`;

/** Le prossime mostre (fai da te e agenti) usano il modello First Line con i file di stampa originali. */
describe("immagini delle prossime mostre", () => {
  it("nessun file di stampa arriva al visitatore: solo copie leggere con la filigrana giusta", async () => {
    const { default: Layout } = await import("./ModularExhibitionLayout");
    const cat = ["originale", "originale", "edizione_limitata", "pod_grandi_formati", "pod_abbigliamento"];
    const opereContratto = cat.map((categoria, i) => ({ titolo: `O${i}`, categoria, immagine: file(`${i}.tif`) }));
    const html = mostraToFirstLineSections({ id: "nuova", immagineGrande: file("grande.webp"), opereContratto }, { originali: "o", edizioni: "e", stampe: "s", abbigliamento: "a" })
      .map((s) => renderToStaticMarkup(createElement(Layout, { blocks: s.blocks })))
      .join("");
    expect(html).not.toContain("firebasestorage");
    const shown = [...html.matchAll(/ src="\/media\/1200\/(\w+)\/([\w-]+)\.webp"/g)].map((m) => [m[1], decodeMediaSrc(m[2]).match(/2F(.+)\?/)![1]]);
    expect(shown).toEqual([["none", "grande.webp"], ["both", "0.tif"], ["both", "1.tif"], ["both", "2.tif"], ["both", "3.tif"], ["text", "4.tif"]]);
  });

  it("un'opera venduta in un negozio esterno ha Acquista diretto", async () => {
    const { default: Layout } = await import("./ModularExhibitionLayout");
    const shop = (contactLink: string) =>
      renderToStaticMarkup(createElement(Layout, { blocks: [{ id: "l", type: "image_half_centered", images: [{ url: "/a.webp", contactType: "shop", contactLink }] }] as any }));
    expect(shop("https://www.hard2buff.it/prodotto/x/")).toMatch(/<a href="https:\/\/www\.hard2buff\.it\/prodotto\/x\/"[^>]*>Acquista<\/a>/);
    expect(shop("javascript:alert(1)")).not.toContain("<a ");
  });
});
