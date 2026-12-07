import { describe, expect, it } from "vitest";
import { isChiusoPerSpostamento } from "./movedContract";

describe("isChiusoPerSpostamento", () => {
  it("riconosce un contratto chiuso perché la mostra è stata spostata", () => {
    expect(isChiusoPerSpostamento({ chiusoPerSpostamento: "2026-12-06T23:51:47.405Z" })).toBe(true);
    expect(isChiusoPerSpostamento({ chiusoPerSpostamento: null })).toBe(false);
    expect(isChiusoPerSpostamento(undefined)).toBe(false);
  });
});
