import { describe, expect, it, vi } from "vitest";
import { hashStoreText, isStoreTargetLang, translateStoreTexts } from "./storeTranslate";

function makeMemoryDb(initial: Record<string, { translated: string }> = {}) {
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
    const generateContent = vi.fn().mockResolvedValue({ text: "Aggiungi al carrello" });
    const fakeAi = { models: { generateContent } } as any;

    const out = await translateStoreTexts(db, fakeAi, "it", ["Add to cart"]);
    expect(out).toEqual({ "Add to cart": "Aggiungi al carrello" });
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(db.store.has(`it_${hashStoreText("Add to cart")}`)).toBe(true);
  });
});
