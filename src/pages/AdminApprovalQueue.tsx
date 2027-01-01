import React, { useEffect, useState } from "react";
import { notifyByTemplate } from "../utils/emailService";
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";
import ModularExhibitionLayout from "../components/ModularExhibitionLayout";
import { printPathOf } from "../utils/printFile";
import { mediaImgProps } from "../utils/mediaUrl";
import { mostraToFirstLineSections } from "../utils/mostraToBlocks";
import { buildPreviewUrl, generatePreviewToken } from "../utils/previewAccess";

const CHECKS = ["handmade", "files", "texts", "coherence"] as const;

type StoreWork = {
  index: number;
  titolo: string;
  categoria: string;
  titoloProdotto?: string;
  descrizioneProdotto?: string;
  titoloProdottoEn?: string;
  descrizioneProdottoEn?: string;
  supportiAttesi?: string[];
  prodottiStore?: { supporto: string; id: string; slug: string; stato: string; createdAt: string }[];
  prodottoStoreId?: string;
  prodottoStoreSlug?: string;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const MANUAL_ONLY_POD_SUPPORTS = new Set(["tela_51x76", "tela_102x152"]);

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
  const [storeWorks, setStoreWorks] = useState<StoreWork[]>([]);
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [copyEdits, setCopyEdits] = useState<Record<number, { titoloProdottoEn: string; descrizioneProdottoEn: string }>>({});
  const [storeProgress, setStoreProgress] = useState("");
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
    setCopyEdits({});
    setStoreProgress("");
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

  const downloadPrintFile = async (index: number) => {
    const res = await authFetch(`/api/admin/mostre/${selected?.id}/file-stampa/${index}`);
    if (res.ok) window.location.assign((await res.json()).url);
    else setStoreError(t("upload.failed"));
  };

  const checkStore = async () => {
    if (!selected) return;
    setBusy(true);
    setStoreError("");
    try {
      const res = await authFetch(`/api/admin/mostre/${selected.id}/store`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStoreError(body.error || t("adminApproval.storeError"));
        return;
      }
      const products = Array.isArray(body.products) ? body.products : [];
      const works: StoreWork[] = Array.isArray(body.works) ? body.works : [];
      setStoreProducts(products);
      setStoreWorks(works);
      setPicked(
        Object.fromEntries(
          works
            .filter((work) => work.prodottoStoreId)
            .map((work) => [work.index, String(work.prodottoStoreId)]),
        ),
      );
      setCopyEdits(
        Object.fromEntries(
          works.map((work) => [
            work.index,
            {
              titoloProdottoEn: work.titoloProdottoEn || "",
              descrizioneProdottoEn: work.descrizioneProdottoEn || "",
            },
          ]),
        ),
      );
      setStore({ needed: Number(body.needed || 0), found: Number(body.found || 0), ok: body.ok === true });
    } catch {
      setStoreError(t("adminApproval.storeError"));
    } finally {
      setBusy(false);
    }
  };

  const saveEnglishCopy = async () => {
    if (!selected || storeWorks.length === 0) return;
    const items = storeWorks.map((work) => ({
      index: work.index,
      titoloProdottoEn: copyEdits[work.index]?.titoloProdottoEn ?? work.titoloProdottoEn ?? "",
      descrizioneProdottoEn: copyEdits[work.index]?.descrizioneProdottoEn ?? work.descrizioneProdottoEn ?? "",
    }));
    const res = await authFetch(`/api/admin/mostre/${selected.id}/store/save-copy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || "Salvataggio testi inglesi fallito.");
    }
  };

  const translateStoreCopy = async () => {
    if (!selected) return;
    setBusy(true);
    setStoreError("");
    setStoreProgress(t("adminApproval.translatingCopy"));
    try {
      const res = await authFetch(`/api/admin/mostre/${selected.id}/store/translate-copy`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStoreError(body.error || t("adminApproval.storeError"));
        return;
      }
      setStoreProgress("");
      await checkStore();
    } catch {
      setStoreError(t("adminApproval.storeError"));
    } finally {
      setStoreProgress("");
      setBusy(false);
    }
  };

  const createMissingPodDrafts = async () => {
    if (!selected) return;
    setBusy(true);
    setStoreError("");
    try {
      await saveEnglishCopy();
      const tasks: { workIndex: number; supporto: string }[] = [];
      for (const work of storeWorks) {
        if (work.categoria !== "pod_grandi_formati" && work.categoria !== "pod_abbigliamento") continue;
        const existingSupports = new Set((work.prodottiStore || []).map((p) => p.supporto));
        for (const supporto of work.supportiAttesi || []) {
          if (MANUAL_ONLY_POD_SUPPORTS.has(supporto)) continue;
          if (!existingSupports.has(supporto)) {
            tasks.push({ workIndex: work.index, supporto });
          }
        }
      }
      if (tasks.length === 0) {
        setStoreProgress(t("adminApproval.draftsDone", { created: 0, skipped: storeWorks.length }));
        setBusy(false);
        return;
      }

      let created = 0;
      let skipped = 0;
      const errors: string[] = [];
      const uploadedImageByWork = new Map<number, string>();

      for (let i = 0; i < tasks.length; i++) {
        const task = tasks[i];
        setStoreProgress(t("adminApproval.creatingDrafts", { current: i + 1, total: tasks.length }));
        const res = await authFetch(`/api/admin/mostre/${selected.id}/store/create-product`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workIndex: task.workIndex,
            supporto: task.supporto,
            imageId: uploadedImageByWork.get(task.workIndex) || undefined,
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          errors.push(`${task.supporto}: ${body.error || res.status}`);
          continue;
        }
        if (body.imageId) uploadedImageByWork.set(task.workIndex, String(body.imageId));
        if (body.skipped) {
          skipped += 1;
        } else {
          created += 1;
          // Rispetta il limite Fourthwall di 5 creazioni/minuto tra una chiamata e la successiva.
          if (i < tasks.length - 1) await sleep(13000);
        }
      }

      setStoreProgress(t("adminApproval.draftsDone", { created, skipped }));
      if (errors.length) {
        setStoreError(t("adminApproval.draftsPartialError", { errors: errors.join(" · ") }));
      }
      await checkStore();
    } catch (err) {
      setStoreError(err instanceof Error ? err.message : t("adminApproval.storeError"));
    } finally {
      setBusy(false);
    }
  };

  const liveProductIds = new Set(storeProducts.map((product) => product.id));
  const editionWorks = storeWorks.filter((work) => work.categoria === "edizione_limitata");
  const podWorks = storeWorks.filter((work) => work.categoria === "pod_grandi_formati" || work.categoria === "pod_abbigliamento");
  const chosenEditionIds = editionWorks.map((work) => picked[work.index]).filter(Boolean);
  const editionsReady =
    editionWorks.every((work) => picked[work.index] && liveProductIds.has(picked[work.index])) &&
    new Set(chosenEditionIds).size === chosenEditionIds.length;
  const podsReady = podWorks.every((work) => {
    const supports = work.supportiAttesi || [];
    const createdBySupport = new Map((work.prodottiStore || []).map((p) => [p.supporto, p.id]));
    const allSupportsLive =
      supports.length > 0 && supports.every((sup) => {
        const pid = createdBySupport.get(sup);
        return Boolean(pid && liveProductIds.has(pid));
      });
    const manualPickedLive = Boolean(picked[work.index] && liveProductIds.has(picked[work.index]));
    return allSupportsLive || manualPickedLive;
  });
  const storeReady = storeWorks.length === 0 ? Boolean(store) : Boolean(store) && editionsReady && podsReady;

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
              <div>
                {selected.immagineCopertina && <img {...mediaImgProps(selected.immagineCopertina, "none", "eager")} alt="" className="w-full max-h-[60vh] object-cover" />}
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
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={checkStore} disabled={busy} className="border border-[#121212] font-bold uppercase tracking-wider rounded-full px-5 py-3 disabled:opacity-50">
                {t("adminApproval.storeCheck")}
              </button>
              {storeWorks.length > 0 && (
                <button type="button" onClick={translateStoreCopy} disabled={busy} className="border border-[#121212] bg-white font-bold uppercase tracking-wider rounded-full px-5 py-3 disabled:opacity-50">
                  {t("adminApproval.translateCopy")}
                </button>
              )}
              {podWorks.length > 0 && (
                <button type="button" onClick={createMissingPodDrafts} disabled={busy} className="bg-[#121212] text-white font-bold uppercase tracking-wider rounded-full px-5 py-3 disabled:opacity-50">
                  {t("adminApproval.createDrafts")}
                </button>
              )}
            </div>
            {storeProgress && <p className="text-sm font-bold text-[#121212]">{storeProgress}</p>}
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
            {storeWorks.length > 0 && (
              <ul className="space-y-4">
                {storeWorks.map((work) => {
                  const isPod = work.categoria === "pod_grandi_formati" || work.categoria === "pod_abbigliamento";
                  const edit = copyEdits[work.index] || { titoloProdottoEn: "", descrizioneProdottoEn: "" };
                  return (
                    <li key={work.index} className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold uppercase">
                          {work.titolo || t(`mostraSheet.categories.${work.categoria}`)} · {t(`mostraSheet.categories.${work.categoria}`)}
                        </span>
                      </div>
                      {printPathOf(selected.opereContratto?.[work.index]) && (
                        <button type="button" onClick={() => downloadPrintFile(work.index)} className="text-xs font-bold uppercase tracking-wider text-[#FF4F00]">
                          {t("adminApproval.printFile")}
                        </button>
                      )}
                      {work.descrizioneProdotto && (
                        <p className="text-xs text-[#59554E] whitespace-pre-wrap">{work.descrizioneProdotto}</p>
                      )}
                      {isPod && (
                        <div className="space-y-2">
                          <div className="flex flex-wrap gap-2">
                            {(work.supportiAttesi || []).map((supporto) => {
                              const isManualCanvas = MANUAL_ONLY_POD_SUPPORTS.has(supporto);
                              const rec = (work.prodottiStore || []).find((p) => p.supporto === supporto);
                              const isLive = Boolean(rec && liveProductIds.has(rec.id));
                              const badgeClass = isLive
                                ? "bg-emerald-100 text-emerald-900"
                                : isManualCanvas
                                  ? "bg-orange-100 text-orange-900"
                                  : rec
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-[#EAE3D9] text-[#59554E]";
                              const badgeLabel = isLive
                                ? t("adminApproval.publishedBadge")
                                : isManualCanvas
                                  ? t("adminApproval.canvasManualBadge")
                                  : rec
                                    ? t("adminApproval.draftBadge")
                                    : t("adminApproval.missingBadge");
                              return (
                                <span key={supporto} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${badgeClass}`}>
                                  {t(`mostraSheet.supports.${supporto}`, supporto)} — {badgeLabel}
                                </span>
                              );
                            })}
                          </div>
                          {(work.supportiAttesi || []).some((s) => MANUAL_ONLY_POD_SUPPORTS.has(s)) && (
                            <p className="text-xs text-orange-800">{t("adminApproval.canvasManualHint")}</p>
                          )}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <input
                              className="border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm bg-white"
                              placeholder={t("adminApproval.englishTitleLabel")}
                              value={edit.titoloProdottoEn}
                              onChange={(e) =>
                                setCopyEdits((cur) => ({
                                  ...cur,
                                  [work.index]: { ...edit, titoloProdottoEn: e.target.value },
                                }))
                              }
                            />
                            <textarea
                              className="border border-[#EAE3D9] rounded-xl px-3 py-2 text-sm bg-white"
                              rows={2}
                              placeholder={t("adminApproval.englishDescLabel")}
                              value={edit.descrizioneProdottoEn}
                              onChange={(e) =>
                                setCopyEdits((cur) => ({
                                  ...cur,
                                  [work.index]: { ...edit, descrizioneProdottoEn: e.target.value },
                                }))
                              }
                            />
                          </div>
                        </div>
                      )}
                      {!isPod && (
                        <p className="text-xs text-[#59554E]">{t("adminApproval.manualEditionHint")}</p>
                      )}
                      {storeProducts.length > 0 && (
                        <select
                          className="w-full border border-[#EAE3D9] rounded-xl px-3 py-2 bg-white"
                          value={picked[work.index] || ""}
                          onChange={(e) => setPicked((current) => ({ ...current, [work.index]: e.target.value }))}
                        >
                          <option value="">{t("adminApproval.storePick")}</option>
                          {storeProducts.map((product) => (
                            <option key={product.id} value={product.id}>{product.name}</option>
                          ))}
                        </select>
                      )}
                    </li>
                  );
                })}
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
