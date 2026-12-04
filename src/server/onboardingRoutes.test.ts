import { describe, expect, it } from "vitest";
import { allegatoFaiDaTe, cleanLinks, validateCandidatura } from "./onboardingRoutes";
import { addSignature, type SignableContract } from "../utils/contractSigning";

describe("candidatura", () => {
  it("normalizza i link e accetta @nome di Instagram", () => {
    expect(cleanLinks(["@shaone", "www.esempio.it", "javascript:alert(1)", "nonunlink"])).toEqual([
      "https://instagram.com/shaone",
      "https://www.esempio.it/",
    ]);
  });

  it("chiede il nome d'arte al writer e la realtà all'agente", () => {
    const base = { nome: "Mario Rossi", email: "mario@example.com", paese: "Italia", links: ["instagram.com/mario"] };
    expect(validateCandidatura({ ...base, tipo: "writer" }).errors).toEqual(["nomeArte"]);
    expect(validateCandidatura({ ...base, tipo: "agente" }).errors).toEqual(["realta"]);
    expect(validateCandidatura({ ...base, tipo: "writer", nomeArte: "MR" }).errors).toEqual([]);
  });

  it("rifiuta email e link mancanti", () => {
    const { errors } = validateCandidatura({ tipo: "writer", nome: "A", nomeArte: "B", email: "no", paese: "CH", links: [] });
    expect(errors).toContain("email");
    expect(errors).toContain("links");
  });
});

describe("allegato A fai da te", () => {
  it("elenca le opere con uso e prezzo", () => {
    const testo = allegatoFaiDaTe("m1", {
      titolo: "First Line",
      edizioneLimitata: { tipo: "fissa", tiratura: 30 },
      libro: { modalita: "nessuno" },
      opereContratto: [{ titolo: "Tag", anno: "2024", tecnica: "spray", categoria: "edizione_limitata", prezzoNettoEur: 150 }],
    });
    expect(testo).toContain("Titolo della mostra: First Line");
    expect(testo).toContain("tiratura fissa di 30 copie");
    expect(testo).toContain("1. Tag (2024), spray. Uso: stampa in edizione limitata. Prezzo netto: 150 euro");
  });
});

describe("contratto quadro a tre firme", () => {
  const base: SignableContract = {
    tipo: "fai_da_te",
    stato: "in_attesa",
    documentoHash: "h",
    firmatari: [
      { ruolo: "tagtales", nome: "Tag Tales", email: "t@t" },
      { ruolo: "artista", nome: "A", email: "a@a", uid: "u1" },
      { ruolo: "naito", nome: "Naito", email: "n@n" },
    ],
    firme: {},
  };
  const sign = (c: SignableContract, ruolo: any) => {
    const next = addSignature(c, ruolo, { nome: "X", email: "x@x", accetto: true, documentoHash: "h", metodo: "link_email" }, {});
    return { ...c, ...next };
  };

  it("Tag Tales firma per ultima e il contratto passa da pronto a firmato", () => {
    expect(() => sign(base, "tagtales")).toThrow(/ultima/);
    const a = sign(base, "artista");
    expect(a.stato).toBe("in_attesa");
    const n = sign(a, "naito");
    expect(n.stato).toBe("pronto_per_invio");
    expect(sign(n, "tagtales").stato).toBe("firmato");
  });
});
