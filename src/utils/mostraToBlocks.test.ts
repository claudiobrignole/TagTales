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
        immagineGrande: "grande.jpg",
        edizioneLimitata: { tiratura: 30 },
        opereContratto: [
          { titolo: "O1", categoria: "originale", immagine: "a" },
          { titolo: "E1", categoria: "edizione_limitata", immagine: "b" },
          { titolo: "E2", categoria: "edizione_limitata", immagine: "c" },
          { titolo: "P1", categoria: "pod_grandi_formati", immagine: "d" },
          { titolo: "P2", categoria: "pod_grandi_formati", immagine: "p" },
          { titolo: "T1", categoria: "pod_abbigliamento", immagine: "e" },
        ],
      },
      titles,
    );
    const blocks = sections.flatMap((section) => section.blocks);
    expect(blocks.map((block) => block.type)).toEqual([
      "paragraph",
      "video_embed",
      "image_fullscreen",
      "image_half_centered",
      "text",
      "images_side_by_side_aligned",
      "text",
      "images_side_by_side_aligned",
      "text",
      "images_grid_4",
    ]);
    expect(blocks[0]).toMatchObject({ alignment: "left", backgroundColor: "black" });
    expect(blocks[2].images?.[0]).toMatchObject({ url: "grande.jpg" });
    expect(blocks[2].images?.[0]?.watermarkMode).toBeUndefined();
    expect(blocks[3].images?.[0]).toMatchObject({ watermarkMode: "both", watermarkEnabled: true });
    expect(blocks[5].images?.[0]).toMatchObject({ isLimitedEdition: true, limitedEditionQuantity: 30, watermarkMode: "both", linkToWriterCollection: true });
    expect(blocks[7]).toMatchObject({ backgroundColor: "light" });
    expect(blocks[7].images?.[0]).toMatchObject({ watermarkMode: "both", linkToWriterCollection: true });
    expect(blocks[9].images?.[0]).toMatchObject({ watermarkMode: "text", linkToWriterCollection: true });
  });

  it("ricostruisce la scheda dai blocchi di una mostra già composta", () => {
    const scheda = blocksToFirstLineScheda([
      { type: "paragraph", text: "<p>Dagli anni 80.</p><p>Napoli.</p>", backgroundColor: "black" },
      { type: "video_embed", videoUrl: "https://vimeo.com/1" },
      { type: "image_fullscreen", images: [{ url: "grande.jpg" }] },
      { type: "images_side_by_side_aligned", backgroundColor: "black", images: [{ url: "a.jpg", caption: "Uno" }, { url: "b.jpg", caption: "Due" }] },
      { type: "images_grid_4", backgroundColor: "black", images: [{ url: "dettaglio.jpg", watermarkMode: "text" }] },
      { type: "text", text: "<p>Edizioni limitate</p>" },
      { type: "images_side_by_side_aligned", images: [{ url: "e.jpg", caption: "Stampa", isLimitedEdition: true, limitedEditionQuantity: 20 }] },
      { type: "text", text: "<p>Foto originali su carta</p>" },
      { type: "image_fullscreen", images: [{ url: "foto.jpg", caption: "Foto" }] },
      { type: "text", text: "<p>Poster print on demand</p>" },
      { type: "images_side_by_side_aligned", backgroundColor: "light", images: [{ url: "p.jpg", caption: "Poster" }] },
      { type: "text", text: "<p>T-shirts e felpe</p>" },
      { type: "images_grid_4", backgroundColor: "light", images: [{ url: "c.jpg", caption: "Felpa" }] },
      { type: "paragraph", hidden: true, text: "<p>Nascosto</p>" },
    ]);
    expect(scheda.testoIntroduttivo).toBe("Dagli anni 80.\n\nNapoli.");
    expect(scheda.videoUrl).toBe("https://vimeo.com/1");
    expect(scheda.immagineGrande).toBe("grande.jpg");
    expect(scheda.opereContratto?.map((opera) => opera.categoria)).toEqual([
      "originale",
      "originale",
      "edizione_limitata",
      "pod_grandi_formati",
      "pod_grandi_formati",
      "pod_abbigliamento",
    ]);
    expect(scheda.opereContratto?.[3].piena).toBe(true);
    expect(scheda.titoloEdizioni).toBe("Edizioni limitate");
    expect(scheda.testoStampe).toContain("Foto originali");
    expect(scheda.testoStampe).toContain("Poster");
    expect(scheda.titoloAbbigliamento).toBe("T-shirts e felpe");
    expect(scheda.edizioneLimitata?.tiratura).toBe(20);
  });

  it("preserva grassetto e corsivo HTML nel testo introduttivo", () => {
    const sections = mostraToFirstLineSections(
      {
        id: "m2",
        testoIntroduttivo: "<p>Storia <strong>vera</strong> in <em>corsivo</em>.</p>",
      },
      titles,
    );
    const introBlock = sections[0]?.blocks[0];
    expect(introBlock?.type).toBe("paragraph");
    expect(introBlock?.text).toContain("<strong>vera</strong>");
    expect(introBlock?.text).toContain("<em>corsivo</em>");
  });
});
