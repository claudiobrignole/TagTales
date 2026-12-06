import { describe, expect, it } from "vitest";
import { isLocalDevRequest } from "./isLocalDevRequest";

const req = (headers: Record<string, string>, remoteAddress: string) => ({
  get: (name: string) => headers[name.toLowerCase()],
  socket: { remoteAddress },
});

describe("isLocalDevRequest", () => {
  it("accetta solo richieste locali senza proxy", () => {
    expect(isLocalDevRequest(req({ host: "localhost:3000" }, "127.0.0.1"))).toBe(true);
    expect(isLocalDevRequest(req({ host: "localhost:3000" }, "::1"))).toBe(true);
  });
  it("rifiuta un Host falsificato o una richiesta passata da un proxy", () => {
    expect(isLocalDevRequest(req({ host: "localhost:3000" }, "203.0.113.5"))).toBe(false);
    expect(isLocalDevRequest(req({ host: "localhost:3000", "x-forwarded-for": "203.0.113.5" }, "127.0.0.1"))).toBe(false);
    expect(isLocalDevRequest(req({ host: "tagtalesgallery.com" }, "127.0.0.1"))).toBe(false);
  });
});
