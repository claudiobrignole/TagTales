import { describe, expect, it } from "vitest";
import { blocksToFirstLineScheda, mostraToFirstLineSections } from "./mostraToBlocks";

const titles = { originali: "Opere originali", edizioni: "Edizioni limitate", stampe: "Tele e poster", abbigliamento: "T-shirt e felpe" };

describe("mostraToFirstLineSections", () => {
  it("impagina testo, video e opere per categoria come First Line", () => {
    const sections = mostraToFirstLineSections(
      {
        id: "m1",
        testoIntroduttivo: "Intro",
        testoMostra: "Testo lungo",
        videoUrl: "https://youtu.be/x",
        edizioneLimitata: { tiratura: 30 },
        opereContratto: [
          { titolo: "O1", categoria: "originale", immagine: "a" },
          { titolo: "E1", categoria: "edizione_limitata", immagine: "b" },
          { titolo: "E2", categoria: "edizione_limitata", immagine: "c" },
          { titolo: "E3", categoria: "edizione_limitata", immagine: "d" },
          { titolo: "T1", categoria: "pod_abbigliamento", immagine: "e" },
        ],
      },
      titles,
    );
    const [intro, originali, rest] = sections;
    expect(intro.blocks.map((b) => b.type)).toEqual(["paragraph", "video_embed"]);
    expect(originali.blocks.map((b) => b.type)).toEqual(["text", "image_half_centered"]);
    expect(rest.blocks.map((b) => b.type)).toEqual(["text", "images_side_by_side_aligned", "image_half_centered", "text", "images_grid_4"]);
    expect(rest.blocks[1].images?.[0]).toMatchObject({ isLimitedEdition: true, limitedEditionQuantity: 30, linkToWriterCollection: true });
  });

  it("ricostruisce la scheda dai blocchi di una mostra già composta", () => {
    const scheda = blocksToFirstLineScheda([
      { type: "text", text: "<p><strong>Opere originali</strong></p>" },
      { type: "paragraph", text: "<p>Dagli anni 80.</p><p>Napoli.</p>", backgroundColor: "black" },
      { type: "video_embed", videoUrl: "https://vimeo.com/1" },
      { type: "images_side_by_side_aligned", backgroundColor: "black", images: [{ url: "a.jpg", caption: "Uno" }, { url: "b.jpg", caption: "Due", isLimitedEdition: true, limitedEditionQuantity: 20 }] },
      { type: "images_grid_4", backgroundColor: "light", images: [{ url: "c.jpg", caption: "Felpa" }] },
      { type: "paragraph", hidden: true, text: "<p>Nascosto</p>" },
    ]);
    expect(scheda.testoIntroduttivo).toBe("Dagli anni 80.\n\nNapoli.");
    expect(scheda.videoUrl).toBe("https://vimeo.com/1");
    expect(scheda.opereContratto?.map((opera) => opera.categoria)).toEqual(["originale", "edizione_limitata", "pod_abbigliamento"]);
    expect(scheda.edizioneLimitata?.tiratura).toBe(20);
  });
});
