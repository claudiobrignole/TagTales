import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Una pubblicazione non deve mai ricaricare la pagina a chi sta leggendo. */
describe("nessuna ricarica automatica", () => {
  it("il service worker nuovo aspetta e la libreria non può ricaricare", () => {
    const config = readFileSync("vite.config.ts", "utf8");
    expect(config).toMatch(/skipWaiting: false/);
    expect(config).toMatch(/clientsClaim: false/);
    expect(config).toMatch(/registerType: 'prompt'/);
    expect(readFileSync("src/main.tsx", "utf8")).toMatch(/onNeedReload: \(\) => \{\}/);
  });
});
