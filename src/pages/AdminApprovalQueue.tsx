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

  const load = async () => {
    const snap = await getDocs(query(collection(db, "mostre"), where("statoFlusso", "==", "inviata")));
    setRows(snap.docs.filter((item) => item.data().eliminata !== true).map((item) => ({ id: item.id, ...item.data() })));
  };

  useEffect(() => {
    load().catch((error) => console.error(error));
  }, []);

  const open = async (row: any) => {
    setSelected(row);
    setChecks([false, false, false, false]);
    setMessage("");
    setContract(null);
    setWriterSlug(undefined);
    if (row.scrittoreId) {
      const writer = await getDoc(doc(db, "scrittori", row.scrittoreId));
      setWriterSlug(writer.data()?.slug);
    }
    if (row.contrattoMostraId) {
      const res = await authFetch(`/api/contracts/${row.contrattoMostraId}`);
      if (res.ok) setContract(await res.json());
    }
  };

  const approve = async () => {
    if (!selected || !user || checks.some((item) => !item)) return;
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
              disabled={busy || checks.some((item) => !item)}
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
