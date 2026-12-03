import { describe, expect, it } from "vitest";
import { checkNotify } from "./notifyPolicy";

const writer = { uid: "abcdef123", isAdmin: false };
const admin = { uid: "adminuid1", isAdmin: true };

describe("checkNotify", () => {
  it("senza login permette solo contatto alla galleria e richiesta opera all'agente", () => {
    expect(checkNotify(null, "admin", "public_contact_message")).toBeNull();
    expect(checkNotify(null, "agenteDellaMostra:m1", "original_request")).toBeNull();
    expect(checkNotify(null, "admin", "payout_request")?.status).toBe(403);
    expect(checkNotify(null, "agenteDellaMostra:m1", "new_contract")?.status).toBe(403);
    expect(checkNotify(null, "uid:abcdef123", "welcome")?.status).toBe(401);
  });

  it("un utente registrato non scrive ad altri utenti", () => {
    expect(checkNotify(writer, "uid:abcdef123", "welcome")).toBeNull();
    expect(checkNotify(writer, "uid:abcdef123", "payout_paid")?.status).toBe(403);
    expect(checkNotify(writer, "uid:altroutente", "welcome")?.status).toBe(403);
    expect(checkNotify(writer, "uid:altroutente", "new_contract")?.status).toBe(403);
  });

  it("un utente registrato scrive all'admin solo con i modelli previsti", () => {
    expect(checkNotify(writer, "admin", "payout_request")).toBeNull();
    expect(checkNotify(writer, "admin", "chat_message_received")).toBeNull();
    expect(checkNotify(writer, "admin", "artwork_approved")?.status).toBe(403);
  });

  it("l'admin puo' tutto ma non indirizzi liberi", () => {
    expect(checkNotify(admin, "uid:altroutente", "new_contract")).toBeNull();
    expect(checkNotify(admin, "qualcuno@example.com", "welcome")?.status).toBe(400);
  });
});
