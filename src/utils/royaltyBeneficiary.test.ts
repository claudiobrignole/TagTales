import { describe, expect, it } from "vitest";
import { royaltyBeneficiaries } from "./royaltyBeneficiary";

describe("royaltyBeneficiaries", () => {
  const writers = [
    { id: "w1", slug: "shaone", uid: "u1", agenteId: "agNuovo" },
    { id: "w2", slug: "senza", uid: null, agenteId: "ag2" },
    { id: "u3", slug: "solo", uid: "u3" },
  ];
  it("paga l'agente della mostra pubblicata, non quello collegato oggi alla scheda", () => {
    const r = royaltyBeneficiaries(writers, [{ scrittoreId: "w1", formula: "agente", agenteId: "agVecchio", published: true }]);
    expect(r.agentUidBySlug.shaone).toBe("agVecchio");
    expect(r.ambiguousSlugs).toEqual([]);
  });
  it("con beneficiari diversi sceglie la mostra più recente e segnala", () => {
    const r = royaltyBeneficiaries(writers, [
      { scrittoreId: "w1", formula: "agente", agenteId: "agVecchio", published: true, dataPubblicazione: "2026-01-01" },
      { scrittoreId: "w1", formula: "fai_da_te", published: true, dataPubblicazione: "2026-06-01" },
    ]);
    expect(r.agentUidBySlug.shaone).toBeUndefined();
    expect(r.ambiguousSlugs).toEqual(["shaone"]);
  });
  it("un writer senza account con agente si paga tramite l'agente", () => {
    const r = royaltyBeneficiaries(writers, []);
    expect(r.writerUidBySlug.senza).toBe("");
    expect(r.agentUidBySlug.senza).toBe("ag2");
    expect(r.writerUidBySlug.solo).toBe("u3");
    expect(r.agentUidBySlug.solo).toBeUndefined();
  });
  it("le mostre eliminate o non pubblicate non contano", () => {
    const r = royaltyBeneficiaries(writers, [{ scrittoreId: "u3", formula: "agente", agenteId: "x", published: false }, { scrittoreId: "u3", formula: "agente", agenteId: "y", published: true, eliminata: true }]);
    expect(r.agentUidBySlug.solo).toBeUndefined();
  });
});
