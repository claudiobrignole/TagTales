import { describe, expect, it } from "vitest";
import { aspettaFirme, etichettaTab } from "./candidatureTabs";

const rows = [
  { stato: "nuova", contratto: null },
  { stato: "approvata", contratto: { stato: "in_attesa" } },
  { stato: "approvata", contratto: { stato: "pronto_per_invio" } },
  { stato: "approvata", contratto: { stato: "firmato" } },
  { stato: "rifiutata", contratto: null },
];

describe("etichettaTab", () => {
  it("conta le nuove da sole e, sulle approvate, anche i contratti ancora da firmare", () => {
    expect(etichettaTab("nuova", "Da valutare", rows)).toBe("Da valutare (1)");
    expect(etichettaTab("approvata", "Approvate", rows)).toBe("Approvate (3, 2 in attesa di firme)");
    expect(etichettaTab("rifiutata", "Rifiutate", rows)).toBe("Rifiutate (1)");
    expect(etichettaTab("tutte", "Tutte", rows)).toBe("Tutte (5)");
  });

  it("non aggiunge il conteggio firme se i contratti approvati sono già firmati", () => {
    const chiuse = [{ stato: "approvata", contratto: { stato: "firmato" } }];
    expect(etichettaTab("approvata", "Approvate", chiuse)).toBe("Approvate (1)");
    expect(aspettaFirme(chiuse[0])).toBe(false);
  });
});
