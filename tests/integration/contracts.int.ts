/**
 * Prova completa della firma a tre (fase B3) sull'emulatore Firestore.
 * Uso: dalla cartella con firebase-tools (vedi tests/rules/README.md)
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 npx vitest run --config tests/integration/vitest.config.ts
 */
import express from "express";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { registerContractRoutes } from "../../src/server/contractRoutes";

const sent: { to: string; html: string }[] = [];
let base = "";
let server: any;

const app0 = getApps().length ? getApps()[0] : initializeApp({ projectId: "demo-tt" });
const db = getFirestore(app0);

// Fake auth: the bearer token is the uid.
const fakeAuth: any = {
  verifyIdToken: async (token: string) => ({ uid: token, email: token === "admin" ? "claudio@brignole.ch" : `${token}@example.com` }),
  getUser: async (uid: string) => ({ uid, email: `${uid}@example.com`, displayName: uid }),
};

beforeAll(async () => {
  await db.recursiveDelete(db.collection("contratti"));
  await db.collection("users").doc("ag1").set({ role: "agente" });
  await db.collection("agenti").doc("ag1").set({ nome: "Giorgia", email: "giorgia@example.com", stato: "attivo" });
  await db.collection("scrittori").doc("w1").set({ nickname: "Shaone", emailContatto: "shaone@example.com", slug: "shaone" });
  await db.collection("mostre").doc("m1").set({
    titolo: "Skinny",
    formula: "agente",
    agenteId: "ag1",
    creatoDa: "ag1",
    scrittoreId: "w1",
    statoFlusso: "bozza",
    edizioneLimitata: { tipo: "fissa", tiratura: 30 },
    libro: { modalita: "stampa_su_richiesta", quotaTagTalesEur: 8 },
  });
  await db.collection("mostre").doc("m2").set({
    titolo: "Senza quota",
    formula: "agente",
    agenteId: "ag1",
    creatoDa: "ag1",
    scrittoreId: "w1",
    statoFlusso: "bozza",
    libro: { modalita: "spedito" },
  });
  await db.collection("contratti_testi").doc("mostra-0.1").set({
    tipo: "mostra",
    attivo: true,
    versione: "0.1",
    testo: "Contratto di mostra {{mostra.titolo}}. Agente: {{agente.nome}}. Artista: {{artista.nome}} ({{artista.email}}). Edizione: {{mostra.edizioneLimitata}}. Libro: {{mostra.libro}}, quota {{mostra.quotaLibroEur}} euro.",
  });

  const app = express();
  app.use(express.json());
  registerContractRoutes(app, {
    getAuth: async () => fakeAuth,
    getDb: () => db,
    sendEmail: async (to: string, _subject: string, html: string) => {
      sent.push({ to, html });
    },
    siteOrigin: () => "https://tagtalesgallery.com",
  });
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => server?.close());

const call = (path: string, init: RequestInit & { as?: string } = {}) =>
  fetch(base + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.as ? { Authorization: `Bearer ${init.as}` } : {}) },
  });

const tokenFrom = (html: string) => html.match(/\/firma\/([a-f0-9]{64})/)![1];

describe("contratto di mostra a tre firme", () => {
  let contractId = "";

  it("no contract while the book fee is not set by Tag Tales", async () => {
    expect((await call("/api/contracts/mostra/m2", { method: "POST", as: "ag1" })).status).toBe(409);
  });

  it("another agent cannot create the contract, the exhibition's agent can", async () => {
    expect((await call("/api/contracts/mostra/m1", { method: "POST", as: "ag2" })).status).toBe(403);
    const res = await call("/api/contracts/mostra/m1", { method: "POST", as: "ag1" });
    expect(res.status).toBe(201);
    contractId = (await res.json()).id;
    expect((await db.collection("mostre").doc("m1").get()).data()?.contrattoMostraId).toBe(contractId);
    expect(sent.map((m) => m.to).sort()).toEqual(["giorgia@example.com", "luna@naito.work", "shaone@example.com"]);
  });

  it("the artist reads the filled text from the link and signs", async () => {
    const token = tokenFrom(sent.find((m) => m.to === "shaone@example.com")!.html);
    const view = await (await call(`/api/contracts/token/${token}`)).json();
    expect(view.ruolo).toBe("artista");
    expect(view.testo).toContain("Contratto di mostra Skinny. Agente: Giorgia. Artista: Shaone");
    expect(view.testo).toContain("Tiratura fissa di 30 copie");
    expect(view.testo).toContain("quota 8 euro");
    expect(JSON.stringify(view)).not.toContain("tokenHash");

    const bad = await call(`/api/contracts/token/${token}/sign`, { method: "POST", body: JSON.stringify({ nome: "Shaone", accetto: true, documentoHash: "x" }) });
    expect(bad.status).toBe(409);
    const ok = await call(`/api/contracts/token/${token}/sign`, { method: "POST", body: JSON.stringify({ nome: "Mario Rossi", accetto: true, documentoHash: view.documentoHash }) });
    expect((await ok.json()).stato).toBe("in_attesa");
  });

  it("Tag Tales cannot sign before the agent", async () => {
    const view = await (await call(`/api/contracts/${contractId}`, { as: "admin" })).json();
    const res = await call(`/api/contracts/${contractId}/sign`, { method: "POST", as: "admin", body: JSON.stringify({ ruolo: "tagtales", nome: "Claudio Brignole", accetto: true, documentoHash: view.documentoHash }) });
    expect(res.status).toBe(409);
  });

  it("the logged-in agent signs, then Naito from its link, then Tag Tales, and the PDF is available", async () => {
    const view = await (await call(`/api/contracts/${contractId}`, { as: "ag1" })).json();
    const ag = await call(`/api/contracts/${contractId}/sign`, { method: "POST", as: "ag1", body: JSON.stringify({ nome: "Giorgia B.", accetto: true, documentoHash: view.documentoHash }) });
    expect((await ag.json()).stato).toBe("in_attesa");
    const early = await call(`/api/contracts/${contractId}/sign`, { method: "POST", as: "admin", body: JSON.stringify({ ruolo: "tagtales", nome: "Claudio Brignole", accetto: true, documentoHash: view.documentoHash }) });
    expect(early.status).toBe(409);
    const naitoToken = tokenFrom(sent.find((m) => m.to === "luna@naito.work")!.html);
    const naitoView = await (await call(`/api/contracts/token/${naitoToken}`)).json();
    expect(naitoView.ruolo).toBe("naito");
    const nt = await call(`/api/contracts/token/${naitoToken}/sign`, { method: "POST", body: JSON.stringify({ nome: "Luna Naito", accetto: true, documentoHash: naitoView.documentoHash }) });
    expect((await nt.json()).stato).toBe("pronto_per_invio");
    const tt = await call(`/api/contracts/${contractId}/sign`, { method: "POST", as: "admin", body: JSON.stringify({ ruolo: "tagtales", nome: "Claudio Brignole", accetto: true, documentoHash: view.documentoHash }) });
    expect((await tt.json()).stato).toBe("firmato");
    const pdf = await call(`/api/contracts/${contractId}/pdf`, { as: "ag1" });
    expect(pdf.headers.get("content-type")).toContain("application/pdf");
    expect((await call(`/api/contracts/${contractId}`, { as: "stranger" })).status).toBe(404);
  });
});
