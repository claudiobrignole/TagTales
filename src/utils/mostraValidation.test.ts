import { describe, expect, it } from "vitest";
import { validateMostraForSubmit, type OperaDraft } from "./mostraValidation";

function opera(partial: Partial<OperaDraft> & Pick<OperaDraft, "categoria">): OperaDraft {
  return {
    titolo: "Opera",
    anno: "2026",
    tecnica: "spray",
    immagine: "https://example.com/a.jpg",
    latoLungo: 4000,
    png: partial.categoria === "pod_abbigliamento",
    prezzoNettoEur: partial.categoria === "edizione_limitata" ? 80 : undefined,
    titoloProdotto: partial.categoria === "originale" ? undefined : "Opera Store Title",
    descrizioneProdotto: partial.categoria === "originale" ? undefined : "Descrizione prodotto per lo store.",
    supportiStampa: partial.categoria === "pod_grandi_formati" ? ["poster"] : undefined,
    ...partial,
  };
}

function validDraft() {
  const opere: OperaDraft[] = [
    opera({ categoria: "originale", latoLungo: 100 }),
    opera({ categoria: "pod_grandi_formati", latoLungo: 9000 }),
    opera({ categoria: "pod_grandi_formati", latoLungo: 9000 }),
    opera({ categoria: "pod_abbigliamento", immagine: "https://example.com/a.png" }),
    opera({ categoria: "pod_abbigliamento", immagine: "https://example.com/b.png" }),
  ];
  return {
    titolo: "Muro",
    testoIntroduttivo: "Testo",
    scrittoreId: "w1",
    template: "classica",
    immagineCopertina: "https://example.com/cover.jpg",
    pianoComunicazione: "Storie e mail",
    spedisce: "agente",
    dataPubblicazione: "2026-12-01",
    libro: { modalita: "nessuno" },
    edizioneLimitata: { tipo: "fissa" as const, tiratura: 20 },
    opereContratto: opere,
  };
}

describe("validateMostraForSubmit", () => {
  it("accepts a complete sheet", () => {
    expect(validateMostraForSubmit(validDraft())).toEqual([]);
  });

  it("blocks category counts and apparel that is not a large PNG", () => {
    const draft = validDraft();
    draft.opereContratto = draft.opereContratto.filter((item) => item.categoria !== "pod_abbigliamento");
    draft.opereContratto.push(opera({ categoria: "pod_abbigliamento", latoLungo: 1000, png: false, immagine: "https://example.com/a.jpg" }));
    const errors = validateMostraForSubmit(draft);
    expect(errors).toContain("count:pod_abbigliamento");
    expect(errors).toContain("apparel-size:3");
    expect(errors).toContain("apparel-png:3");
  });

  it("requires a print run between 20 and 100", () => {
    const draft = validDraft();
    draft.edizioneLimitata = { tipo: "fissa", tiratura: 10 };
    expect(validateMostraForSubmit(draft)).toContain("field:tiratura");
  });

  it("asks 9000 pixels for canvases and posters", () => {
    const draft = validDraft();
    draft.opereContratto[1] = opera({ categoria: "pod_grandi_formati", latoLungo: 4000 });
    expect(validateMostraForSubmit(draft)).toContain("print-large:1");
  });

  it("requires product description for sellable works and print supports for large formats", () => {
    const draft = validDraft();
    draft.opereContratto[1] = opera({
      categoria: "pod_grandi_formati",
      latoLungo: 9000,
      descrizioneProdotto: "",
      supportiStampa: [],
    });
    const errors = validateMostraForSubmit(draft);
    expect(errors).toContain("product-description:1");
    expect(errors).toContain("print-support:1");
  });
});
