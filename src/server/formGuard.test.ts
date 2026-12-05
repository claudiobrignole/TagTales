import { describe, expect, it } from "vitest";
import { checkFormToken, contentSpamReason, escapeHtml, issueFormToken, makeLimiter } from "./formGuard";

describe("gettone dei moduli", () => {
  it("accetta un gettone valido dopo qualche secondo", () => {
    const t0 = 1_000_000_000_000;
    const token = issueFormToken(t0);
    expect(checkFormToken(token, t0 + 10_000)).toBe("ok");
    expect(checkFormToken(token, t0 + 1_000)).toBe("too_fast");
    expect(checkFormToken(token, t0 + 13 * 3600_000)).toBe("expired");
  });
  it("rifiuta gettoni assenti o alterati", () => {
    const token = issueFormToken(1_000);
    expect(checkFormToken(undefined)).toBe("missing");
    expect(checkFormToken(token.replace(/^1000/, "999"), 20_000)).toBe("invalid");
    expect(checkFormToken("a.b.c")).toBe("invalid");
  });
});

describe("contenuto", () => {
  it("ferma l'autopromozione come nel caso Tourist Cove", () => {
    expect(contentSpamReason({
      name: "Lisa Hartmann",
      email: "lisa@touristcove.com",
      message: "A reminder, the quick link to register: touristcove.com Being listed in the catalog is free!",
    })).toBe("autopromozione");
  });
  it("ferma i link nel nome e i troppi link", () => {
    expect(contentSpamReason({ name: "Buy http://x.io", email: "a@b.it", message: "ciao" })).toBe("link nel nome");
    expect(contentSpamReason({ name: "A", email: "a@b.it", message: "https://a.io https://b.io https://c.io https://d.io" })).toBe("troppi link");
  });
  it("lascia passare un messaggio normale con un link Instagram", () => {
    expect(contentSpamReason({ name: "Marco", email: "marco@gmail.com", message: "Ciao, vorrei esporre. Il mio profilo: https://instagram.com/marco" })).toBeNull();
  });
});

describe("limiti e testo", () => {
  it("limita gli invii per chiave", () => {
    const allow = makeLimiter(2, 1000);
    expect(allow("ip", 0)).toBe(true);
    expect(allow("ip", 10)).toBe(true);
    expect(allow("ip", 20)).toBe(false);
    expect(allow("ip", 2000)).toBe(true);
  });
  it("trasforma l'HTML in testo", () => {
    expect(escapeHtml('<a href="x">ok</a>')).toBe("&lt;a href=&quot;x&quot;&gt;ok&lt;/a&gt;");
  });
});
