import React, { useCallback, useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { authFetch } from "../utils/apiAuthClient";
import DoubleConfirmDialog from "./DoubleConfirmDialog";

type Invite = { id: string; agenteNome?: string };

/**
 * Area dell'artista: l'agente attuale (con la possibilità di chiudere la collaborazione)
 * e gli inviti degli agenti da accettare o rifiutare. Un solo agente alla volta.
 */
export default function AgentLinkPanel() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [writer, setWriter] = useState<{ id: string; agenteId?: string; agenteNome?: string } | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    try {
      let snap = await getDoc(doc(db, "scrittori", user.uid));
      if (snap.exists()) setWriter({ id: snap.id, ...(snap.data() as any) });
      else {
        const q = await getDocs(query(collection(db, "scrittori"), where("uid", "==", user.uid)));
        setWriter(q.empty ? null : { id: q.docs[0].id, ...(q.docs[0].data() as any) });
      }
      const inv = await getDocs(query(collection(db, "richieste_agente"), where("artistaUid", "==", user.uid), where("stato", "==", "in_attesa")));
      setInvites(inv.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
    } catch {
      // Nessuna scheda writer o permessi mancanti: il riquadro non si mostra.
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const answer = async (id: string, accetta: boolean) => {
    setBusy(true);
    setMessage("");
    try {
      const res = await authFetch(`/api/agente/richieste/${id}/risposta`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accetta }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setMessage(body.code === "ha_agente" ? t("agentLink.hasAgent") : t("agentLink.error"));
      else setMessage(accetta ? t("agentLink.accepted") : t("agentLink.declined"));
      await load();
    } finally {
      setBusy(false);
    }
  };

  const separate = async () => {
    if (!writer) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/scrittori/${writer.id}/separa`, { method: "POST" });
      setMessage(res.ok ? t("agentLink.separated") : t("agentLink.error"));
      setConfirm(false);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (!writer || (!writer.agenteId && invites.length === 0 && !message)) return null;

  return (
    <section className="bg-white rounded-3xl border border-[#EAE3D9] p-6 space-y-4">
      <h2 className="text-2xl font-['Shamgod'] uppercase text-[#121212]">{t("agentLink.title")}</h2>
      {writer.agenteId ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[#121212]">{t("agentLink.current", { name: writer.agenteNome || "" })}</p>
          <button type="button" disabled={busy} onClick={() => setConfirm(true)} className="px-4 py-2 rounded-full border border-[#121212] text-sm font-bold uppercase">
            {t("agentLink.separate")}
          </button>
        </div>
      ) : null}
      {invites.map((inv) => (
        <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE3D9] pt-4">
          <p className="text-[#121212]">{t("agentLink.invite", { name: inv.agenteNome || "" })}</p>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => answer(inv.id, true)} className="px-4 py-2 rounded-full bg-[#FF4F00] text-white text-sm font-bold uppercase">
              {t("agentLink.accept")}
            </button>
            <button type="button" disabled={busy} onClick={() => answer(inv.id, false)} className="px-4 py-2 rounded-full border border-[#121212] text-sm font-bold uppercase">
              {t("agentLink.decline")}
            </button>
          </div>
        </div>
      ))}
      {writer.agenteId && invites.length > 0 ? <p className="text-sm text-[#59554E]">{t("agentLink.oneAtATime")}</p> : null}
      <p className="text-sm text-[#59554E]">{t("agentLink.note")}</p>
      {message ? <p className="text-sm font-bold text-[#121212]">{message}</p> : null}
      <DoubleConfirmDialog
        open={confirm}
        first={t("agentLink.confirm1", { name: writer.agenteNome || "" })}
        second={t("agentLink.confirm2")}
        confirmLabel={t("agentLink.separate")}
        cancelLabel={t("common.cancel")}
        continueLabel={t("agentLink.continue")}
        busy={busy}
        onConfirm={separate}
        onClose={() => setConfirm(false)}
      />
    </section>
  );
}
