import { describe, expect, it } from "vitest";
import { artistFeeEur, classifyFourthwallProduct } from "./fourthwallSplit";
import { planFourthwallOrder } from "./fourthwallOrderPlan";
import { fourthwallSignature, verifyFourthwallSignature } from "./fourthwallWebhook";

describe("classifyFourthwallProduct", () => {
  it("treats limited stock as a limited-edition print", () => {
    expect(classifyFourthwallProduct({ stockType: "LIMITED", unitCost: 0, name: "Skinny Plate" })).toBe(
      "stampa_limitata",
    );
  });

  it("separates tees, crewnecks and the 24x36 poster", () => {
    expect(classifyFourthwallProduct({ name: "B-Boy T-Shirt", stockType: "UNLIMITED", unitCost: 15.45 })).toBe("tshirt");
    expect(classifyFourthwallProduct({ name: "B-Boy Crewneck Sweatshirt", stockType: "UNLIMITED", unitCost: 21.75 })).toBe("felpa");
    expect(classifyFourthwallProduct({
      name: "Skinny Poster",
      stockType: "UNLIMITED",
      unitCost: 18,
      sizeName: '24" x 36"',
    })).toBe("poster_a1");
  });
});

describe("artistFeeEur", () => {
  it("pays the fixed tee fee in EUR even when the shop price is USD", () => {
    expect(artistFeeEur({
      kind: "tshirt",
      quantity: 2,
      promo: false,
      currency: "USD",
      lineNet: 62,
    })).toEqual({ feeAmount: 14, status: "pending", platformFeeEur: null, lineNetEur: null, fxRate: null });
  });

  it("uses the promo column when a promotion is on", () => {
    expect(artistFeeEur({
      kind: "felpa",
      quantity: 1,
      promo: true,
      currency: "USD",
      lineNet: 54,
    }).feeAmount).toBe(5);
  });

  it("keeps 90 EUR and gives the artist the rest of the euro net", () => {
    expect(artistFeeEur({
      kind: "stampa_limitata",
      quantity: 1,
      promo: false,
      currency: "EUR",
      lineNet: 150,
    })).toMatchObject({ feeAmount: 60, status: "pending", platformFeeEur: 90, fxRate: 1 });
  });

  it("converts a USD net at the supplied rate, then subtracts 90 EUR", () => {
    expect(artistFeeEur({
      kind: "stampa_limitata",
      quantity: 1,
      promo: false,
      currency: "USD",
      lineNet: 180,
      eurPerUnit: 0.92,
    })).toMatchObject({ feeAmount: 75.6, status: "pending", lineNetEur: 165.6, fxRate: 0.92 });
  });

  it("does not invent a rate when the conversion is missing", () => {
    expect(artistFeeEur({
      kind: "stampa_limitata",
      quantity: 1,
      promo: false,
      currency: "USD",
      lineNet: 180,
    }).status).toBe("needs_fx");
  });
});

describe("planFourthwallOrder", () => {
  const writers = { shaone: "uid-shaone" };

  it("credits the writer and ignores aelle products", () => {
    const plan = planFourthwallOrder({
      id: "order-1",
      status: "CONFIRMED",
      source: { type: "ORDER" },
      amounts: { subtotal: { value: 31, currency: "USD" }, tax: { value: 0, currency: "USD" }, discount: { value: 0, currency: "USD" } },
      offers: [
        { id: "tee", name: "B-Boy T-Shirt", variant: { id: "v1", quantity: 1, unitPrice: { value: 31, currency: "USD" }, price: { value: 31, currency: "USD" } } },
        { id: "aelle", name: "Aelle tee", variant: { id: "v2", quantity: 1, price: { value: 30, currency: "USD" } } },
      ],
    }, {
      tee: { writerSlug: "shaone", name: "B-Boy T-Shirt", stockType: "UNLIMITED", unitCost: 15.45 },
      aelle: { unmappedSlug: "aelle-original" },
    }, writers);

    expect(plan.lines).toHaveLength(1);
    expect(plan.lines[0]).toMatchObject({
      artistId: "uid-shaone",
      productType: "tshirt",
      feeAmount: 7,
      status: "pending",
      royaltyId: "fw_order-1_v1",
    });
    expect(plan.alerts.map((a) => a.reason)).toEqual(["unmapped_collection"]);
  });

  it("ignores sample orders", () => {
    const plan = planFourthwallOrder({
      id: "s1",
      source: { type: "SAMPLES_ORDER" },
      offers: [{ id: "tee", variant: { id: "v", quantity: 1, price: { value: 1, currency: "USD" } } }],
    }, { tee: { writerSlug: "shaone" } }, writers);
    expect(plan.ignoredReason).toBe("SAMPLES_ORDER");
    expect(plan.lines).toHaveLength(0);
  });
});

describe("verifyFourthwallSignature", () => {
  it("accepts the base64 HMAC of the raw body", () => {
    const body = '{"type":"ORDER_PLACED"}';
    const header = fourthwallSignature(body, "secret");
    expect(verifyFourthwallSignature(body, header, "secret")).toBe(true);
    expect(verifyFourthwallSignature(body, header, "other")).toBe(false);
  });
});

describe("connettore: correzioni del 3 dicembre 2026", () => {
  it("recognises limited editions and books by name before the cost fallback", () => {
    expect(classifyFourthwallProduct({ name: "Skinny Plate 01, Limited Edition Print with Original Shaone Tag", unitCost: 0 })).toBe("stampa_limitata");
    expect(classifyFourthwallProduct({ name: "Shaone Black Book, catalogo della mostra", unitCost: 0 })).toBe("libro");
    expect(classifyFourthwallProduct({ name: "Zine by Shaone", unitCost: 0 })).toBe("libro");
  });

  it("pays the 24x36 poster 19 EUR (decided 3 Dec 2026)", () => {
    const kind = classifyFourthwallProduct({ name: "Skinny Poster by Shaone", sizeName: '24" x 36"' });
    expect(kind).toBe("poster_a1");
    expect(artistFeeEur({ kind, quantity: 1, promo: false, currency: "USD", lineNet: 69 }).feeAmount).toBe(19);
  });

  it("asks for configuration when a book has no fee set", () => {
    expect(artistFeeEur({ kind: "libro", quantity: 1, promo: false, currency: "EUR", lineNet: 40 }))
      .toMatchObject({ feeAmount: 0, status: "needs_config" });
  });

  it("uses the book fee from the exhibition contract", () => {
    expect(artistFeeEur({ kind: "libro", quantity: 2, promo: false, currency: "EUR", lineNet: 80, bookPlatformFeeEur: 12 }))
      .toMatchObject({ feeAmount: 56, status: "pending", platformFeeEur: 24 });
  });

  it("gives no fee and raises an alert for a Galleria price inside a writer collection", () => {
    const plan = planFourthwallOrder(
      {
        id: "ord_g",
        offers: [{ id: "p1", name: "Logo T-Shirt", variant: { id: "v1", quantity: 1, price: { value: 29, currency: "USD" } } }],
      },
      { p1: { writerSlug: "shaone", name: "Logo T-Shirt" } },
      { shaone: "uid1" },
    );
    expect(plan.lines[0]).toMatchObject({ status: "gallery_price", feeAmount: 0 });
    expect(plan.alerts[0]).toMatchObject({ reason: "gallery_price_in_writer_collection" });
  });

  it("still pays the licensed tee at 39 USD", () => {
    const plan = planFourthwallOrder(
      {
        id: "ord_l",
        offers: [{ id: "p2", name: "B-Boy by Shaone T-Shirt", variant: { id: "v2", quantity: 1, price: { value: 39, currency: "USD" } } }],
      },
      { p2: { writerSlug: "shaone", name: "B-Boy by Shaone T-Shirt" } },
      { shaone: "uid1" },
    );
    expect(plan.lines[0]).toMatchObject({ status: "pending", feeAmount: 7 });
    expect(plan.alerts).toHaveLength(0);
  });
});

describe("fase B2: quota all'agente", () => {
  it("credits the agent when the writer is represented, the artist otherwise", () => {
    const order = {
      id: "ord_a",
      offers: [{ id: "p2", name: "B-Boy by Shaone T-Shirt", variant: { id: "v2", quantity: 1, price: { value: 39, currency: "USD" } } }],
    };
    const products = { p2: { writerSlug: "shaone", name: "B-Boy by Shaone T-Shirt" } };
    const withAgent = planFourthwallOrder(order, products, { shaone: "uidW" }, {}, { shaone: "uidA" });
    expect(withAgent.lines[0]).toMatchObject({ artistId: "uidW", agentId: "uidA", beneficiaryId: "uidA", beneficiaryType: "agent", feeAmount: 7 });
    const direct = planFourthwallOrder(order, products, { shaone: "uidW" });
    expect(direct.lines[0]).toMatchObject({ agentId: null, beneficiaryId: "uidW", beneficiaryType: "artist" });
  });
});
