import { describe, expect, it } from "vitest";
import { NAITO } from "../constants/admin";
import { adminKnowledge, publicKnowledge, publicRefusal } from "./chatKnowledge";

describe("chatKnowledge", () => {
  it("dà al pubblico i fatti correnti e non le procedure da amministratore", () => {
    const text = publicKnowledge();
    expect(text).toContain(NAITO.nome);
    expect(text).toContain("Via Monte Carmen 10");
    expect(text).toContain("almeno una mostra all'anno");
    expect(text).toContain("in attesa di iscrizione");
    expect(text).not.toContain("claudio+10");
    expect(text).not.toContain("Due frecce");
    expect(text.toLowerCase()).not.toContain("fourthwall");
  });

  it("tiene nel manuale interno gli account di prova e il punto in cui si scarica la fattura", () => {
    const text = adminKnowledge();
    expect(text).toContain("claudio+13");
    expect(text).toContain("Fattura PDF");
    expect(text).toContain(NAITO.email);
    expect(publicRefusal().toLowerCase()).toContain("amministratore");
  });
});
