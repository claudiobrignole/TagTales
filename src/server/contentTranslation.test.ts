import { describe, expect, it } from "vitest";
import { applyTranslations, englishSources, missingEnglishSources, sourceHash } from "./contentTranslation";

const doc = {
  titolo: "Prima linea",
  titolo_en: "First line",
  intro_en: "<p>Hello</p>",
  slug_en: "first-line",
  blocks: [
    { type: "paragraph", text: "Ciao", text_en: "Hi" },
    { type: "faq", faqItems: [{ question_en: "Why?", answer_en: "Because." }] },
  ],
};

describe("traduzione dei contenuti", () => {
  it("raccoglie i testi inglesi, anche nei blocchi", () => {
    const sources = englishSources(doc);
    expect(sources.slug).toBeUndefined();
    expect(sources).toMatchObject({ titolo: "First line", intro: "<p>Hello</p>", "blocks.0.text": "Hi", "blocks.1.faqItems.0.question": "Why?" });
  });

  it("rimette le traduzioni al posto giusto", () => {
    const update = applyTranslations(doc, "fr", { titolo: "Première ligne", "blocks.0.text": "Salut", "blocks.1.faqItems.0.answer": "Parce que." });
    expect(update.titolo_fr).toBe("Première ligne");
    expect(update.blocks[0].text_fr).toBe("Salut");
    expect(update.blocks[0].text).toBe("Ciao");
    expect(update.blocks[1].faqItems[0].answer_fr).toBe("Parce que.");
  });

  it("l'impronta cambia solo se cambia l'inglese", () => {
    expect(sourceHash(englishSources(doc))).toBe(sourceHash(englishSources({ ...doc, titolo: "Altro" })));
    expect(sourceHash(englishSources(doc))).not.toBe(sourceHash(englishSources({ ...doc, titolo_en: "Other" })));
  });
});

describe("missingEnglishSources", () => {
  it("prende l'italiano solo dove manca l'inglese, anche nei blocchi", () => {
    const out = missingEnglishSources({
      titolo: "Domande frequenti",
      contenuto: "Testo",
      contenuto_en: "Already English",
      slug: "faq",
      blocks: [{ type: "large_title", text: "Contattaci" }, { type: "image", url: "x.jpg" }],
    });
    expect(out).toEqual({ titolo: "Domande frequenti", "blocks.0.text": "Contattaci" });
  });
});
