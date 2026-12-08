import { describe, expect, it, vi } from "vitest";
import { getStoreDictionary, hashStoreText, isStoreTargetLang, translateStoreTexts } from "./storeTranslate";

function makeMemoryDb(initial: Record<string, { lang?: string; source?: string; translated: string }> = {}) {
  const store = new Map<string, any>(Object.entries(initial));
  return {
    store,
    collection: () => ({
      doc: (id: string) => ({
        get: async () => ({
          exists: store.has(id),
          data: () => store.get(id),
        }),
        set: async (data: any) => {
          store.set(id, data);
        },
      }),
      where: (_field: string, _op: string, value: string) => ({
        get: async () => ({
          docs: Array.from(store.values())
            .filter((row) => row.lang === value)
            .map((row) => ({ data: () => row })),
        }),
      }),
    }),
  };
}

describe("storeTranslate", () => {
  it("validates supported target languages", () => {
    expect(isStoreTargetLang("it")).toBe(true);
    expect(isStoreTargetLang("fr")).toBe(true);
    expect(isStoreTargetLang("de")).toBe(true);
    expect(isStoreTargetLang("es")).toBe(true);
    expect(isStoreTargetLang("en")).toBe(false);
  });

  it("serves cached translations from Firestore without calling Gemini", async () => {
    const key = `it_${hashStoreText("Add to cart")}`;
    const db = makeMemoryDb({ [key]: { translated: "Aggiungi al carrello" } });
    const generateContent = vi.fn();
    const fakeAi = { models: { generateContent } } as any;

    const out = await translateStoreTexts(db, fakeAi, "it", ["Add to cart"]);
    expect(out).toEqual({ "Add to cart": "Aggiungi al carrello" });
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("calls Gemini only for uncached strings and saves them to Firestore", async () => {
    const db = makeMemoryDb();
    const generateContent = vi.fn().mockResolvedValue({ text: "Stampa in edizione limitata" });
    const fakeAi = { models: { generateContent } } as any;

    const out = await translateStoreTexts(db, fakeAi, "it", ["Limited edition print"]);
    expect(out).toEqual({ "Limited edition print": "Stampa in edizione limitata" });
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(db.store.has(`it_${hashStoreText("Limited edition print")}`)).toBe(true);
  });

  it("still translates via Gemini when Firestore is unavailable (db = null)", async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: "Spedizione in tutto il mondo" });
    const fakeAi = { models: { generateContent } } as any;

    const out = await translateStoreTexts(null, fakeAi, "it", ["Worldwide shipping"]);
    expect(out).toEqual({ "Worldwide shipping": "Spedizione in tutto il mondo" });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("loads the full cached dictionary for a language in one call", async () => {
    const db = makeMemoryDb({
      fr_1: { lang: "fr", source: "Shop the collection", translated: "Découvrir la collection" },
      it_1: { lang: "it", source: "Shop the collection", translated: "Scopri la collezione" },
    });
    const dict = await getStoreDictionary(db, "fr");
    expect(dict).toEqual({ "Shop the collection": "Découvrir la collection" });
  });
});
