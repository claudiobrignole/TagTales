import React, { useEffect, useState } from "react";
import { notifyByTemplate } from "../utils/emailService";
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";
import ClassicaTemplate from "../components/exhibitionTemplates/ClassicaTemplate";
import GalleriaTemplate from "../components/exhibitionTemplates/GalleriaTemplate";
import RaccontoTemplate from "../components/exhibitionTemplates/RaccontoTemplate";
import ModularExhibitionLayout from "../components/ModularExhibitionLayout";
import { mostraToFirstLineSections } from "../utils/mostraToBlocks";
import { buildPreviewUrl, generatePreviewToken } from "../utils/previewAccess";

const CHECKS = ["handmade", "files", "texts", "coherence"] as const;

export default function AdminApprovalQueue() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [rows, setRows] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [writerSlug, setWriterSlug] = useState<string | undefined>();
  const [contract, setContract] = useState<any | null>(null);
  const [checks, setChecks] = useState<boolean[]>([false, false, false, false]);
  const [reasonOpen, setReasonOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [store, setStore] = useState<{ needed: number; found: number; ok: boolean } | null>(null);
  const [storeProducts, setStoreProducts] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [storeWorks, setStoreWorks] = useState<{ index: number; titolo: string; categoria: string }[]>([]);
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [storeError, setStoreError] = useState("");

  const load = async () => {
    const snap = await getDocs(query(collection(db, "mostre"), where("statoFlusso", "==", "inviata")));
    setRows(snap.docs.filter((item) => item.data().eliminata !== true).map((item) => ({ id: item.id, ...item.data() })));
  };

  useEffect(() => {
    load().catch((error) => console.error(error));
  }, []);

  const open = async (row: any) => {
    setChecks([false, false, false, false]);
    setStore(null);
    setStoreProducts([]);
    setStoreWorks([]);
    setPicked({});
    setStoreError("");
    setMessage("");
    setContract(null);
    setWriterSlug(undefined);
    let current = row;
    const patch: Record<string, string> = {};
    if (!row.previewToken) {
      patch.previewToken = generatePreviewToken();
      patch.previewTokenCreatedAt = new Date().toISOString();
    }
    if (!row.slug) {
      const base = String(row.titolo || "mostra").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
      patch.slug = `${base || "mostra"}-${String(row.id).slice(0, 6).toLowerCase()}`;
    }
    if (Object.keys(patch).length) {
      await updateDoc(doc(db, "mostre", row.id), patch);
      current = { ...row, ...patch };
    }
    setSelected(current);
    if (row.scrittoreId) {
      const writer = await getDoc(doc(db, "scrittori", row.scrittoreId));
      setWriterSlug(writer.data()?.slug);
    }
    if (row.contrattoMostraId) {
      const res = await authFetch(`/api/contracts/${row.contrattoMostraId}`);
      if (res.ok) setContract(await res.json());
    }
  };

  const checkStore = async () => {
    if (!selected) return;
    setBusy(true);
    setStoreError("");
    setStore(null);
    setStoreProducts([]);
    setStoreWorks([]);
    setPicked({});
    try {
      const res = await authFetch(`/api/admin/mostre/${selected.id}/store`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStoreError(body.error || t("adminApproval.storeError"));
        return;
      }
      const products = Array.isArray(body.products) ? body.products : [];
      const works = Array.isArray(body.works) ? body.works : [];
      setStoreProducts(products);
      setStoreWorks(works);
      setPicked(Object.fromEntries(works.filter((work: { prodottoStoreId?: string }) => work.prodottoStoreId).map((work: { index: number; prodottoStoreId: string }) => [work.index, work.prodottoStoreId])));
      setStore({ needed: Number(body.needed || 0), found: Number(body.found || 0), ok: body.ok === true });
    } catch {
      setStoreError(t("adminApproval.storeError"));
    } finally {
      setBusy(false);
    }
  };

  const chosenIds = storeWorks.map((work) => picked[work.index]).filter(Boolean);
  const storeReady = storeWorks.length === 0
    ? Boolean(store)
    : storeWorks.every((work) => picked[work.index] && storeProducts.some((product) => product.id === picked[work.index]))
      && new Set(chosenIds).size === chosenIds.length;

  const approve = async () => {
    if (!selected || !user || checks.some((item) => !item) || !storeReady) return;
    setBusy(true);
    setMessage("");
    try {
      if (selected.formula === "agente") {
        if (!contract?.documentoHash) {
          setMessage(t("adminApproval.missingContract"));
          setBusy(false);
          return;
        }
        const signed = await authFetch(`/api/contracts/${contract.id}/sign`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ruolo: "tagtales",
            nome: "Claudio Brignole",
            accetto: true,
            documentoHash: contract.documentoHash,
          }),
        });
        if (!signed.ok) {
          const body = await signed.json().catch(() => ({}));
          setMessage(body.error || t("adminApproval.signError"));
          setBusy(false);
          return;
        }
      }
      const year = new Date().getFullYear();
      const sigilloNumero = `TT-${year}-${String(selected.id).slice(0, 6).toUpperCase()}`;
      let agentePubblico: { nome?: string; realta?: string } | undefined;
      if (selected.agenteId) {
        const agent = await getDoc(doc(db, "agenti", selected.agenteId));
        if (agent.exists()) {
          agentePubblico = { nome: agent.data().nome || "", realta: agent.data().nomeRealta || "" };
        }
      }
      const now = new Date().toISOString();
      if (storeWorks.length) {
        const opere = Array.isArray(selected.opereContratto) ? selected.opereContratto : [];
        const linked = opere.map((opera: Record<string, unknown>, index: number) => {
          const product = storeProducts.find((item) => item.id === picked[index]);
          if (!product) return opera;
          return { ...opera, prodottoStoreId: product.id, prodottoStoreSlug: product.slug };
        });
        await updateDoc(doc(db, "mostre", selected.id), { opereContratto: linked, updatedAt: now });
      }
      // Una mostra eliminata nel frattempo non si pubblica.
      if ((await getDoc(doc(db, "mostre", selected.id))).data()?.eliminata === true) {
        await load();
        return;
      }
      await updateDoc(doc(db, "mostre", selected.id), {
        statoFlusso: "pubblicata",
        published: true,
        approvataAt: now,
        approvataDa: user.uid,
        sigilloNumero,
        ...(agentePubblico ? { agentePubblico } : {}),
        updatedAt: now,
      });
      const productId = selected.libro?.fourthwallProductId;
      const fee = selected.libro?.quotaTagTalesEur;
      if (productId && typeof fee === "number") {
        await setDoc(doc(db, "fourthwall_product_config", String(productId)), { bookPlatformFeeEur: fee }, { merge: true });
      }
      // Email a chi ha creato la mostra, nella sua lingua (la sceglie il server).
      const recipients = Array.from(new Set([selected.creatoDa, selected.agenteId].filter(Boolean))) as string[];
      await Promise.allSettled(recipients.map((uid) => notifyByTemplate(`uid:${uid}`, "mostra_pubblicata", {
        titolo: selected.titolo || "",
        sigillo: sigilloNumero,
        link: `${window.location.origin}/exhibitions/${selected.slug || selected.id}`,
      })));
      setSelected(null);
      setMessage(t("adminApproval.published"));
      await load();
    } catch (error) {
      console.error(error);
      setMessage(t("adminApproval.publishError"));
    } finally {
      setBusy(false);
    }
  };

  const returnDraft = async () => {
    if (!selected || !reason.trim()) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, "mostre", selected.id), {
        statoFlusso: "bozza",
        noteRevisione: reason.trim(),
        updatedAt: new Date().toISOString(),
      });
      const recipients = Array.from(new Set([selected.creatoDa, selected.agenteId].filter(Boolean))) as string[];
      await Promise.allSettled(recipients.map((uid) => notifyByTemplate(`uid:${uid}`, "mostra_da_correggere", {
        titolo: selected.titolo || "",
        motivo: reason.trim(),
      })));
      setReason("");
      setReasonOpen(false);
      setSelected(null);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const Template =
    selected?.template === "galleria" ? GalleriaTemplate : selected?.template === "racconto" ? RaccontoTemplate : ClassicaTemplate;

  return (
    <div className="space-y-6">
      {message && <p className="font-bold">{message}</p>}
      {rows.length === 0 ? (
        <p className="text-[#59554E]">{t("adminApproval.empty")}</p>
      ) : (
        <ul className="divide-y divide-[#EAE3D9] bg-white border border-[#EAE3D9] rounded-3xl overflow-hidden">
          {rows.map((row) => (
            <li key={row.id}>
              <button type="button" className="w-full text-left p-4 font-bold uppercase hover:bg-[#F2EEE8]" onClick={() => open(row)}>
                {row.titolo || row.id}
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <div className="space-y-6 border border-[#EAE3D9] rounded-3xl p-4 bg-[#F2EEE8]">
          <h2 className="font-['Shamgod'] text-[30px] leading-none uppercase">{selected.titolo}</h2>
          <div className="bg-white rounded-3xl overflow-hidden">
            {selected.template === "first_line" ? (
              <div>
                {selected.immagineCopertina && <img src={selected.immagineCopertina} alt="" className="w-full max-h-[60vh] object-cover" />}
                <h1 className="font-['Shamgod'] uppercase text-[60px] md:text-[120px] leading-[0.8] px-[25px] md:px-[50px] py-8">{selected.titolo}</h1>
                {mostraToFirstLineSections(selected, {
                  originali: t("templates.originals", "Opere originali"),
                  edizioni: t("templates.editions", "Stampe in edizione limitata"),
                  stampe: t("templates.prints", "Tele e poster"),
                  abbigliamento: t("templates.apparel", "T-shirt e felpe"),
                }).map((section) => (
                  <ModularExhibitionLayout key={section.key} blocks={section.blocks} writerSlugs={writerSlug ? [writerSlug] : []} />
                ))}
              </div>
            ) : (
              <Template mostra={selected} writerSlug={writerSlug} t={(key: string, fallback?: string) => t(key, fallback || key)} />
            )}
          </div>
          <p className="text-sm">
            {t("adminApproval.contract")}: {contract ? `${contract.tipo || "—"} · ${contract.stato}` : t("adminApproval.noContract")}
          </p>
          {selected.libro?.fourthwallProductId && (
            <p className="text-sm">
              {/* Alla pubblicazione questa quota va nella configurazione del prodotto Fourthwall indicato: controlla che sia davvero il libro. */}
              Libro: prodotto dello store <strong>{String(selected.libro.fourthwallProductId)}</strong>, quota Tag Tales{" "}
              <strong>{typeof selected.libro.quotaTagTalesEur === "number" ? `${selected.libro.quotaTagTalesEur} EUR` : "non fissata"}</strong>
            </p>
          )}
          {selected.archivioDopoFine === true && <p className="text-sm">Archivio dopo la fine del contratto: sì</p>}
          {contract?.testo && (
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-sm bg-white p-4 rounded-2xl">{contract.testo}</pre>
          )}
          {selected.slug && selected.previewToken && (
            <a href={buildPreviewUrl("exhibition", selected.slug, selected.previewToken)} target="_blank" rel="noreferrer" className="inline-flex font-bold uppercase tracking-wider text-sm text-[#FF4F00]">
              {t("adminApproval.openPreview")}
            </a>
          )}
          <div className="space-y-2">
            <button type="button" onClick={checkStore} disabled={busy} className="border border-[#121212] font-bold uppercase tracking-wider rounded-full px-5 py-3 disabled:opacity-50">
              {t("adminApproval.storeCheck")}
            </button>
            {storeError && <p className="text-sm text-red-700">{storeError}</p>}
            {store && (
              <p className="text-sm">
                {store.needed === 0
                  ? t("adminApproval.storeNone")
                  : store.ok
                    ? t("adminApproval.storeOk", { found: store.found, needed: store.needed })
                    : t("adminApproval.storeMissing", { found: store.found, needed: store.needed })}
              </p>
            )}
            {storeWorks.length > 0 && storeProducts.length > 0 && (
              <ul className="space-y-3">
                {storeWorks.map((work) => (
                  <li key={work.index} className="grid gap-1">
                    <span className="text-sm font-bold uppercase">{work.titolo || t(`mostraSheet.categories.${work.categoria}`)}</span>
                    <select
                      className="border border-[#EAE3D9] rounded-xl px-3 py-2 bg-white"
                      value={picked[work.index] || ""}
                      onChange={(e) => setPicked((current) => ({ ...current, [work.index]: e.target.value }))}
                    >
                      <option value="">{t("adminApproval.storePick")}</option>
                      {storeProducts.map((product) => (
                        <option key={product.id} value={product.id}>{product.name}</option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <ul className="space-y-2">
            {CHECKS.map((key, index) => (
              <li key={key}>
                <label className="flex items-center gap-3 font-bold">
                  <input
                    type="checkbox"
                    checked={checks[index]}
                    onChange={(e) => setChecks(checks.map((item, i) => (i === index ? e.target.checked : item)))}
                  />
                  {t(`adminApproval.checks.${key}`)}
                </label>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy || checks.some((item) => !item) || !storeReady}
              onClick={approve}
              className="bg-[#FF4F00] text-white font-bold uppercase tracking-wider rounded-full px-5 py-3 disabled:opacity-50"
            >
              {t("adminApproval.approve")}
            </button>
            <button type="button" onClick={() => setReasonOpen(true)} className="border border-[#121212] font-bold uppercase tracking-wider rounded-full px-5 py-3">
              {t("adminApproval.return")}
            </button>
          </div>
        </div>
      )}

      {reasonOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 lg:left-64">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md space-y-4">
            <h3 className="font-['Shamgod'] text-[30px] leading-none uppercase">{t("adminApproval.return")}</h3>
            <textarea className="w-full border border-[#EAE3D9] rounded-xl p-3" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("adminApproval.reason")} />
            <div className="flex gap-3">
              <button type="button" onClick={() => setReasonOpen(false)} className="flex-1 py-3 rounded-full bg-[#EAE3D9] font-bold uppercase">
                {t("common.cancel")}
              </button>
              <button type="button" disabled={!reason.trim() || busy} onClick={returnDraft} className="flex-1 py-3 rounded-full bg-[#121212] text-white font-bold uppercase disabled:opacity-50">
                {t("adminApproval.confirmReturn")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
