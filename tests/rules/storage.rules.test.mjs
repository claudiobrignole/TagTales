import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { ref, uploadString, getBytes, deleteObject, listAll } from "firebase/storage";
import { readFileSync } from "fs";
import { beforeAll, afterAll, describe, it } from "vitest";
let env;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-tt", storage: { rules: readFileSync("storage.rules", "utf8"), host: "127.0.0.1", port: 9199 } });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const s = ctx.storage();
    await uploadString(ref(s, "exhibitions/a.jpg"), "x", "raw", { contentType: "image/jpeg" });
    await uploadString(ref(s, "mostre/b.jpg"), "x", "raw", { contentType: "image/jpeg" });
    await uploadString(ref(s, "stampe/w1/a.tif"), "x", "raw", { contentType: "image/tiff" });
    await uploadString(ref(s, "invoices/w1/f.pdf"), "x", "raw", { contentType: "application/pdf" });
  });
});
afterAll(async () => env.cleanup());
const anon = () => env.unauthenticatedContext().storage();
const writer = (uid = "w1") => env.authenticatedContext(uid, { email: `${uid}@x.it` }).storage();
const admin = () => env.authenticatedContext("adm", { email: "claudio@brignole.ch" }).storage();
const img = { contentType: "image/jpeg" };

describe("storage", () => {
  it("lettura pubblica delle immagini", async () => {
    await assertSucceeds(getBytes(ref(anon(), "exhibitions/a.jpg")));
    await assertSucceeds(getBytes(ref(anon(), "mostre/b.jpg")));
  });
  it("fatture private", async () => {
    await assertFails(getBytes(ref(anon(), "invoices/w1/f.pdf")));
    await assertFails(getBytes(ref(writer("w2"), "invoices/w1/f.pdf")));
    await assertSucceeds(getBytes(ref(writer("w1"), "invoices/w1/f.pdf")));
    await assertSucceeds(getBytes(ref(admin(), "invoices/w1/f.pdf")));
    await assertFails(listAll(ref(anon(), "invoices/w1")));
  });
  it("il writer carica la sua fattura ma non quella di altri", async () => {
    await assertSucceeds(uploadString(ref(writer("w1"), "invoices/w1/g.pdf"), "x", "raw", { contentType: "application/pdf" }));
    await assertFails(uploadString(ref(writer("w2"), "invoices/w1/h.pdf"), "x", "raw", { contentType: "application/pdf" }));
  });
  it("il writer aggiunge immagini alla scheda mostra ma non cancella", async () => {
    await assertSucceeds(uploadString(ref(writer(), "mostre/new.jpg"), "x", "raw", img));
    await assertFails(uploadString(ref(writer(), "mostre/new.txt"), "x", "raw", { contentType: "text/plain" }));
    await assertFails(uploadString(ref(writer(), "mostre/b.jpg"), "y", "raw", img));
    await assertFails(deleteObject(ref(writer(), "mostre/b.jpg")));
  });
  it("file di stampa chiusi a tutti, anche per chi li ha caricati", async () => {
    for (const who of [anon(), writer("w1"), writer("w2"), admin()]) {
      await assertFails(getBytes(ref(who, "stampe/w1/a.tif")));
      await assertFails(listAll(ref(who, "stampe/w1")));
      await assertFails(uploadString(ref(who, "stampe/w1/b.tif"), "x", "raw", img));
    }
  });
  it("solo l'amministratore elenca i file", async () => {
    await assertFails(listAll(ref(anon(), "mostre")));
    await assertFails(listAll(ref(writer(), "exhibitions")));
    await assertSucceeds(listAll(ref(admin(), "exhibitions")));
  });
  it("il writer non tocca le cartelle della galleria", async () => {
    await assertFails(uploadString(ref(writer(), "exhibitions/z.jpg"), "x", "raw", img));
    await assertFails(deleteObject(ref(writer(), "exhibitions/a.jpg")));
    await assertFails(uploadString(ref(anon(), "mostre/z.jpg"), "x", "raw", img));
  });
  it("l'amministratore fa tutto", async () => {
    await assertSucceeds(uploadString(ref(admin(), "exhibitions/z.jpg"), "x", "raw", img));
    await assertSucceeds(deleteObject(ref(admin(), "mostre/b.jpg")));
  });
});
