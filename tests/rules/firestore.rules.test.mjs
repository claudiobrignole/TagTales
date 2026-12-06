import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, query, where, addDoc } from "firebase/firestore";
import { readFileSync } from "fs";
import { beforeAll, afterAll, beforeEach, describe, it } from "vitest";

let env;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-tt", firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8085 } });
});
afterAll(async () => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/ag1"), { role: "agente", contrattoQuadroId: "qAg1" });
    await setDoc(doc(db, "users/ag2"), { role: "agente" });
    await setDoc(doc(db, "users/w1"), { role: "writer", esenteContrattoQuadro: true });
    await setDoc(doc(db, "users/w3"), { role: "artist", contrattoQuadroId: "qW3" });
    await setDoc(doc(db, "contratti/qAg1"), { tipo: "accordo_quadro", stato: "firmato", titolareUid: "ag1", agenteId: "ag1" });
    await setDoc(doc(db, "contratti/qW3"), { tipo: "fai_da_te", stato: "pronto_per_invio", titolareUid: "w3", artistaId: "w3" });
    await setDoc(doc(db, "mostre/fdt"), { published: false, statoFlusso: "bozza", formula: "fai_da_te", creatoDa: "w1", titolo: "D" });
    await setDoc(doc(db, "agenti/ag1"), { nome: "Giorgia", stato: "attivo", fiducia: false });
    await setDoc(doc(db, "scrittori/w1"), { slug: "shaone", slugLocked: true, published: true, bioBreve: "x" });
    await setDoc(doc(db, "scrittori/w2"), { slug: "nuovo", published: false, agenteId: "ag1" });
    await setDoc(doc(db, "scrittori/w3own"), { slug: "w3", published: false, uid: "w3" });
    await setDoc(doc(db, "richieste_agente/w3own_ag2"), { scrittoreId: "w3own", artistaUid: "w3", agenteId: "ag2", stato: "in_attesa" });
    await setDoc(doc(db, "mostre/pub"), { published: true, titolo: "A" });
    await setDoc(doc(db, "mostre/draftAg"), { published: false, statoFlusso: "bozza", formula: "agente", agenteId: "ag1", creatoDa: "ag1", titolo: "B" });
    await setDoc(doc(db, "mostre/draftOk"), { published: false, statoFlusso: "bozza", formula: "agente", agenteId: "ag1", creatoDa: "ag1", contrattoMostraId: "cOk" });
    await setDoc(doc(db, "contratti/cOk"), { tipo: "mostra", stato: "pronto_per_invio", agenteId: "ag1", mostraId: "draftOk" });
    await setDoc(doc(db, "mostre/draftSteal"), { published: false, statoFlusso: "bozza", formula: "agente", agenteId: "ag1", creatoDa: "ag1", contrattoMostraId: "cOk" });
    await setDoc(doc(db, "contratti/cNew"), { tipo: "mostra", stato: "in_attesa", artistaId: "w1" });
    await setDoc(doc(db, "contratti/cOld"), { stato: "pending", artistaId: "w1" });
    await setDoc(doc(db, "mostre/draftLocked"), { published: false, statoFlusso: "bozza", formula: "agente", agenteId: "ag1", creatoDa: "ag1", contrattoMostraId: "cLocked", titolo: "D" });
    await setDoc(doc(db, "contratti/cLocked"), { tipo: "mostra", stato: "pronto_per_invio", agenteId: "ag1", mostraId: "draftLocked" });
    await setDoc(doc(db, "mostre/draftBook"), { published: false, statoFlusso: "bozza", formula: "agente", agenteId: "ag1", creatoDa: "ag1", libro: { modalita: "spedito", quotaTagTalesEur: 10 } });
    await setDoc(doc(db, "mostre/sent"), { published: false, statoFlusso: "inviata", formula: "agente", agenteId: "ag1", creatoDa: "ag1", titolo: "C" });
    await setDoc(doc(db, "royalties/r1"), { artistId: "w2", agentId: "ag1", feeAmount: 7 });
    await setDoc(doc(db, "royalties/r2"), { artistId: "w1", feeAmount: 9 });
    await setDoc(doc(db, "users/na"), { role: "naito" });
    await setDoc(doc(db, "users/w1b"), { role: "writer", pendingBalance: 600 });
    await setDoc(doc(db, "payouts/p1"), { artistaId: "w1b", ammontare: 600, stato: "In attesa" });
    await setDoc(doc(db, "agenti_pubblici/ag1"), { nome: "Giorgia", visibile: true });
    await setDoc(doc(db, "agenti_pubblici/ag2"), { nome: "Nuovo", visibile: false });
  });
});
const as = (uid) => env.authenticatedContext(uid).firestore();
const anon = () => env.unauthenticatedContext().firestore();

describe("mostre", () => {
  it("public reads published, not drafts", async () => {
    await assertSucceeds(getDoc(doc(anon(), "mostre/pub")));
    await assertFails(getDoc(doc(anon(), "mostre/draftAg")));
    await assertSucceeds(getDocs(query(collection(anon(), "mostre"), where("published", "==", true))));
  });
  it("agent reads own draft, other agent cannot", async () => {
    await assertSucceeds(getDoc(doc(as("ag1"), "mostre/draftAg")));
    await assertFails(getDoc(doc(as("ag2"), "mostre/draftAg")));
  });
  it("agent creates only own unpublished agent drafts", async () => {
    await assertSucceeds(setDoc(doc(as("ag1"), "mostre/n1"), { creatoDa: "ag1", agenteId: "ag1", formula: "agente", statoFlusso: "bozza", published: false }));
    await assertFails(setDoc(doc(as("ag1"), "mostre/n2"), { creatoDa: "ag1", agenteId: "ag1", formula: "agente", statoFlusso: "bozza", published: true }));
    await assertFails(setDoc(doc(as("ag1"), "mostre/n3"), { creatoDa: "ag1", agenteId: "ag2", formula: "agente", statoFlusso: "bozza", published: false }));
    await assertFails(setDoc(doc(as("ag1"), "mostre/n4"), { creatoDa: "ag1", formula: "fai_da_te", statoFlusso: "bozza", published: false }));
  });
  it("senza contratto quadro firmato non si crea una mostra", async () => {
    await assertFails(setDoc(doc(as("ag2"), "mostre/q1"), { creatoDa: "ag2", agenteId: "ag2", formula: "agente", statoFlusso: "bozza", published: false }));
    await assertFails(setDoc(doc(as("w3"), "mostre/q2"), { creatoDa: "w3", formula: "fai_da_te", statoFlusso: "bozza", published: false }));
  });
  it("la mostra fai da te si invia solo dal server", async () => {
    await assertSucceeds(updateDoc(doc(as("w1"), "mostre/fdt"), { titolo: "D2" }));
    await assertFails(updateDoc(doc(as("w1"), "mostre/fdt"), { statoFlusso: "inviata", inviataAt: "x", updatedAt: "x" }));
  });
  it("writer creates only fai da te drafts", async () => {
    await assertSucceeds(setDoc(doc(as("w1"), "mostre/n5"), { creatoDa: "w1", formula: "fai_da_te", statoFlusso: "bozza", published: false }));
    await assertFails(setDoc(doc(as("w1"), "mostre/n6"), { creatoDa: "w1", formula: "agente", agenteId: "w1", statoFlusso: "bozza", published: false }));
  });
  it("agent edits draft, cannot publish, can submit, cannot edit after submit", async () => {
    await assertSucceeds(updateDoc(doc(as("ag1"), "mostre/draftAg"), { titolo: "B2" }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftAg"), { published: true }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftAg"), { statoFlusso: "approvata" }));
    // Senza contratto firmato da agente e artista la mostra non si invia.
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftAg"), { statoFlusso: "inviata" }));
    await assertSucceeds(updateDoc(doc(as("ag1"), "mostre/draftOk"), { statoFlusso: "inviata" }));
    // Il contratto deve essere proprio di quella mostra, e non si collega dal browser.
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftSteal"), { statoFlusso: "inviata" }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftAg"), { contrattoMostraId: "cOk" }));
    await assertFails(setDoc(doc(as("ag1"), "mostre/n9"), { creatoDa: "ag1", agenteId: "ag1", formula: "agente", statoFlusso: "bozza", published: false, contrattoMostraId: "cOk" }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/sent"), { titolo: "C2" }));
  });
});

describe("mostre: quota libro e contenuti fermi dopo il contratto", () => {
  it("l'agente non fissa la quota Tag Tales sul libro", async () => {
    await assertSucceeds(updateDoc(doc(as("ag1"), "mostre/draftBook"), { "libro.modalita": "stampa_su_richiesta" }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftBook"), { "libro.quotaTagTalesEur": 0 }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftBook"), { libro: { modalita: "spedito" } }));
    await assertFails(setDoc(doc(as("ag1"), "mostre/n10"), { creatoDa: "ag1", agenteId: "ag1", formula: "agente", statoFlusso: "bozza", published: false, libro: { quotaTagTalesEur: 0 } }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftBook"), { agentePubblico: { nome: "X" } }));
  });
  it("dopo il contratto si puo' solo inviare", async () => {
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftLocked"), { titolo: "D2" }));
    await assertSucceeds(updateDoc(doc(as("ag1"), "mostre/draftLocked"), { statoFlusso: "inviata" }));
  });
});

describe("scrittori", () => {
  it("writer edits bio but not slug or agent", async () => {
    await assertSucceeds(updateDoc(doc(as("w1"), "scrittori/w1"), { bioBreve: "y" }));
    await assertFails(updateDoc(doc(as("w1"), "scrittori/w1"), { slug: "altro" }));
    await assertFails(updateDoc(doc(as("w1"), "scrittori/w1"), { agenteId: "ag1" }));
  });
  it("agent reads unpublished writer it represents only", async () => {
    await assertSucceeds(getDoc(doc(as("ag1"), "scrittori/w2")));
    await assertFails(getDoc(doc(as("ag2"), "scrittori/w2")));
  });
});

describe("royalties and agenti", () => {
  it("agent reads only its royalties", async () => {
    await assertSucceeds(getDoc(doc(as("ag1"), "royalties/r1")));
    await assertFails(getDoc(doc(as("ag1"), "royalties/r2")));
    await assertSucceeds(getDocs(query(collection(as("ag1"), "royalties"), where("agentId", "==", "ag1"))));
  });
  it("agent edits own profile but not trust status", async () => {
    await assertSucceeds(updateDoc(doc(as("ag1"), "agenti/ag1"), { nome: "Giorgia B." }));
    await assertFails(updateDoc(doc(as("ag1"), "agenti/ag1"), { fiducia: true }));
    await assertFails(getDoc(doc(as("ag2"), "agenti/ag1")));
  });
  it("a user cannot make itself an agent", async () => {
    await assertFails(updateDoc(doc(as("w1"), "users/w1"), { role: "agente" }));
  });
  it("profili: ruolo, contratto quadro ed esenzione li imposta solo il server", async () => {
    await assertFails(setDoc(doc(as("nuovo"), "users/nuovo"), { email: "x@x.com", role: "artist" }));
    await assertFails(setDoc(doc(as("nuovo"), "users/nuovo"), { email: "x@x.com", esenteContrattoQuadro: true }));
    await assertSucceeds(setDoc(doc(as("nuovo"), "users/nuovo"), { email: "x@x.com", language: "it" }));
    await assertFails(updateDoc(doc(as("w3"), "users/w3"), { contrattoQuadroId: "qAg1" }));
    await assertFails(updateDoc(doc(as("ag2"), "users/ag2"), { esenteContrattoQuadro: true }));
    await assertSucceeds(updateDoc(doc(as("w3"), "users/w3"), { fullName: "W3" }));
  });
});

describe("candidature", () => {
  it("si creano solo dal server", async () => {
    await assertFails(addDoc(collection(anon(), "candidature"), { nome: "x" }));
    await assertFails(getDocs(collection(as("w1"), "candidature")));
  });
});

describe("mail", () => {
  it("visitors can queue mail only to the gallery", async () => {
    await assertSucceeds(addDoc(collection(anon(), "mail"), { to: "claudio@brignole.ch", message: { subject: "s" } }));
    await assertFails(addDoc(collection(anon(), "mail"), { to: "victim@example.com", message: { subject: "s" } }));
    await assertSucceeds(addDoc(collection(as("w1"), "mail"), { to: "someone@example.com", message: { subject: "s" } }));
  });
});

describe("contratti", () => {
  it("new contracts cannot be signed from the browser, legacy ones still can", async () => {
    await assertFails(updateDoc(doc(as("w1"), "contratti/cNew"), { stato: "signed", signedBy: "x" }));
    await assertSucceeds(updateDoc(doc(as("w1"), "contratti/cOld"), { stato: "signed", signedBy: "x" }));
  });
  it("contract templates are admin only", async () => {
    await assertFails(getDoc(doc(as("ag1"), "contratti_testi/t1")));
  });
});


describe("naito, agenti pubblici, eliminazione", () => {
  it("Naito legge pagamenti e vendite, segna il bonifico, tocca solo il saldo", async () => {
    await assertSucceeds(getDocs(collection(as("na"), "payouts")));
    await assertSucceeds(getDocs(collection(as("na"), "royalties")));
    await assertSucceeds(updateDoc(doc(as("na"), "payouts/p1"), { stato: "Pagato" }));
    await assertSucceeds(updateDoc(doc(as("na"), "users/w1b"), { pendingBalance: 0 }));
    await assertFails(updateDoc(doc(as("na"), "users/w1b"), { role: "admin" }));
    await assertFails(setDoc(doc(as("na"), "mostre/x"), { titolo: "no" }));
    await assertFails(getDocs(collection(as("w1"), "payouts")));
  });
  it("le schede agente si vedono solo se visibili; l'agente non si mette in evidenza da solo", async () => {
    await assertSucceeds(getDocs(query(collection(anon(), "agenti_pubblici"), where("visibile", "==", true))));
    await assertFails(getDoc(doc(anon(), "agenti_pubblici/ag2")));
    await assertSucceeds(getDoc(doc(as("ag2"), "agenti_pubblici/ag2")));
    await assertSucceeds(updateDoc(doc(as("ag1"), "agenti_pubblici/ag1"), { bio: "ciao" }));
    await assertFails(updateDoc(doc(as("ag1"), "agenti_pubblici/ag1"), { featured: true }));
    await assertFails(updateDoc(doc(as("ag2"), "agenti_pubblici/ag2"), { visibile: true }));
    await assertFails(updateDoc(doc(as("ag2"), "agenti_pubblici/ag1"), { bio: "no" }));
  });
  it("chi crea una bozza senza contratto la può eliminare; con il contratto no", async () => {
    await assertSucceeds(updateDoc(doc(as("ag1"), "mostre/draftAg"), { eliminata: true, eliminataAt: "x", eliminataDa: "ag1", updatedAt: "x" }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/draftLocked"), { eliminata: true, updatedAt: "x" }));
    await assertFails(updateDoc(doc(as("ag1"), "mostre/pub"), { featured: true }));
  });
  it("un artista legge e modifica la propria scheda ma non il legame con l'agente; gli inviti li vedono solo le due parti", async () => {
    await assertSucceeds(getDoc(doc(as("w3"), "scrittori/w3own")));
    await assertSucceeds(updateDoc(doc(as("w3"), "scrittori/w3own"), { bioBreve: "ciao" }));
    await assertFails(updateDoc(doc(as("w3"), "scrittori/w3own"), { agenteId: "ag2" }));
    await assertFails(getDoc(doc(as("w1"), "scrittori/w3own")));
    await assertSucceeds(getDocs(query(collection(as("w3"), "richieste_agente"), where("artistaUid", "==", "w3"), where("stato", "==", "in_attesa"))));
    await assertSucceeds(getDoc(doc(as("ag2"), "richieste_agente/w3own_ag2")));
    await assertFails(getDoc(doc(as("ag1"), "richieste_agente/w3own_ag2")));
    await assertFails(updateDoc(doc(as("w3"), "richieste_agente/w3own_ag2"), { stato: "accettata" }));
  });
});
