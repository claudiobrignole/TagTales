import { describe, expect, it } from "vitest";
import { mostraToFirstLineSections } from "./mostraToBlocks";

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
});
