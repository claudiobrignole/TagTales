import { describe, expect, it } from "vitest";
import {
  addSignature,
  newSigningToken,
  partyForToken,
  renderTemplate,
  sha256,
  SigningError,
  templateKeys,
  type SignableContract,
} from "./contractSigning";
import { contractPdf } from "../server/contractRoutes";

const testo = "Contratto per {{mostra.titolo}} tra {{agente.nome}} e {{artista.nome}}.";

function baseContract(): SignableContract & { tokens: Record<string, string> } {
  const artista = newSigningToken();
  const agente = newSigningToken();
  const naito = newSigningToken();
  const documento = renderTemplate(testo, { "mostra.titolo": "Skinny", "agente.nome": "Giorgia", "artista.nome": "Shaone" });
  return {
    tipo: "mostra",
    stato: "in_attesa",
    documentoHash: sha256(documento),
    firmatari: [
      { ruolo: "tagtales", nome: "Tag Tales", email: "claudio@brignole.ch" },
      { ruolo: "agente", nome: "Giorgia", email: "g@example.com", uid: "ag1", tokenHash: agente.tokenHash, tokenExpiresAt: agente.tokenExpiresAt },
      { ruolo: "artista", nome: "Shaone", email: "s@example.com", tokenHash: artista.tokenHash, tokenExpiresAt: artista.tokenExpiresAt },
      { ruolo: "naito", nome: "Naito", email: "n@example.com", tokenHash: naito.tokenHash, tokenExpiresAt: naito.tokenExpiresAt },
    ],
    firme: {},
    tokens: { artista: artista.token, agente: agente.token, naito: naito.token },
  };
}

const sign = (c: SignableContract, ruolo: "tagtales" | "agente" | "artista" | "naito", extra: Partial<{ documentoHash: string; accetto: boolean; nome: string }> = {}) =>
  addSignature(
    c,
    ruolo,
    { nome: extra.nome ?? "Nome Cognome", email: "x@example.com", accetto: extra.accetto ?? true, documentoHash: extra.documentoHash ?? c.documentoHash, metodo: "link_email" },
    { ip: "1.2.3.4", userAgent: "test" },
  );

describe("renderTemplate", () => {
  it("fills placeholders and marks missing ones with a blank line", () => {
    expect(renderTemplate(testo, { "mostra.titolo": "Skinny", "agente.nome": "Giorgia" })).toBe(
      "Contratto per Skinny tra Giorgia e ______.",
    );
    expect(templateKeys(testo)).toEqual(["mostra.titolo", "agente.nome", "artista.nome"]);
  });
});

describe("signing links", () => {
  it("finds the party from its link and refuses unknown or expired links", () => {
    const c = baseContract();
    expect(partyForToken(c, c.tokens.artista)?.ruolo).toBe("artista");
    expect(partyForToken(c, "0".repeat(64))).toBeNull();
    const later = new Date(Date.now() + 40 * 24 * 60 * 60 * 1000);
    expect(partyForToken(c, c.tokens.artista, later)).toBeNull();
  });
});

describe("addSignature", () => {
  it("moves to pronto_per_invio after agente, artista and Naito, firmato after Tag Tales", () => {
    const start = baseContract();
    let c: SignableContract = start;
    let r = sign(c, "artista");
    expect(r.stato).toBe("in_attesa");
    c = { ...c, ...r };
    r = sign(c, "agente");
    expect(r.stato).toBe("in_attesa");
    c = { ...c, ...r };
    expect(() => sign(c, "tagtales")).toThrow(/per ultima/);
    expect(partyForToken(c, start.tokens.naito)?.ruolo).toBe("naito");
    r = sign(c, "naito");
    expect(r.stato).toBe("pronto_per_invio");
    c = { ...c, ...r };
    r = sign(c, "tagtales");
    expect(r.stato).toBe("firmato");
    expect(r.firme.tagtales?.documentoHash).toBe(c.documentoHash);
  });

  it("refuses a changed document, a missing acceptance, a second signature and Tag Tales first", () => {
    const c = baseContract();
    expect(() => sign(c, "artista", { documentoHash: sha256("altro testo") })).toThrow(SigningError);
    expect(() => sign(c, "artista", { accetto: false })).toThrow(/accettazione/);
    expect(() => sign(c, "artista", { nome: "  " })).toThrow(/nome/);
    expect(() => sign(c, "tagtales")).toThrow(/per ultima/);
    const once = { ...c, ...sign(c, "artista") };
    expect(() => sign(once, "artista")).toThrow(/già firmato/);
  });

  it("rifiuta la firma di Tag Tales su un contratto chiuso perché la mostra è stata spostata", () => {
    const c = { ...baseContract(), stato: "pronto_per_invio" as const, chiusoPerSpostamento: "2026-12-06T23:51:47.405Z" };
    expect(() => sign(c, "tagtales")).toThrow(SigningError);
    try {
      sign(c, "tagtales");
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(SigningError);
      expect((error as SigningError).code).toBe("spostato");
    }
  });
});

describe("contractPdf", () => {
  it("produces a PDF with the text and the signature log", async () => {
    const c = baseContract();
    const signed = { ...c, ...sign(c, "artista") };
    const bytes = await contractPdf({
      ...signed,
      titolo: "Contratto di mostra: Skinny",
      testo: "Articolo 1. Oggetto con caratteri speciali: à è ì ò ù € “virgolette” — trattino.",
      testoVersione: "0.1",
      testoVersioneId: "t1",
      testoHash: "x",
      createdAt: new Date().toISOString(),
      createdBy: "ag1",
    } as any);
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(800);
  });
});

describe("renderTranslations", () => {
  it("compila le traduzioni con gli stessi valori e ignora le lingue mancanti", async () => {
    const { renderTranslations } = await import("./contractSigning");
    const out = renderTranslations({ en: "Artist: {{artista.nome}}", fr: "", xx: "no" }, { "artista.nome": "Shaone" });
    expect(out).toEqual({ en: "Artist: Shaone" });
    expect(renderTranslations(undefined, {})).toEqual({});
  });
});
