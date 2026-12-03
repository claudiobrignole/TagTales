import { describe, expect, it } from "vitest";
import { isPublicEmailRecipient, rateLimit } from "./apiAuthServer";

describe("isPublicEmailRecipient", () => {
  it("lets the public contact form write only to the gallery", () => {
    expect(isPublicEmailRecipient("claudio@brignole.ch")).toBe(true);
    expect(isPublicEmailRecipient("Claudio@Brignole.ch ")).toBe(true);
    expect(isPublicEmailRecipient("someone@example.com")).toBe(false);
    expect(isPublicEmailRecipient(["claudio@brignole.ch", "x@example.com"])).toBe(false);
    expect(isPublicEmailRecipient("")).toBe(false);
  });
});

describe("rateLimit", () => {
  it("blocks after the allowed number of requests from the same IP", () => {
    const limiter = rateLimit(2, 60_000);
    const statuses: number[] = [];
    const res: any = { status: (code: number) => { statuses.push(code); return { json: () => undefined }; } };
    let passed = 0;
    for (let i = 0; i < 3; i++) limiter({ ip: "1.2.3.4", header: () => undefined } as any, res, () => { passed++; });
    expect(passed).toBe(2);
    expect(statuses).toEqual([429]);
  });
});
