import React, { useCallback, useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";
import DoubleConfirmDialog from "../components/DoubleConfirmDialog";

type WriterRow = {
  id: string;
  nickname?: string;
  nomeCompleto?: string;
  paese?: string;
  citta?: string;
  emailContatto?: string;
};

export default function AgentWriters() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [rows, setRows] = useState<WriterRow[]>([]);
  const [pending, setPending] = useState<{ id: string; nickname?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<WriterRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const snap = await getDocs(query(collection(db, "scrittori"), where("agenteId", "==", user.uid)));
      setRows(snap.docs.map((item) => ({ id: item.id, ...item.data() }) as WriterRow));
      const inv = await getDocs(query(collection(db, "richieste_agente"), where("agenteId", "==", user.uid), where("stato", "==", "in_attesa")));
      setPending(inv.docs.map((d) => ({ id: d.id, nickname: (d.data() as any).nickname })));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const separate = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/scrittori/${target.id}/separa`, { method: "POST" });
      setMessage(res.ok ? t("agentWriters.separated") : t("agentLink.error"));
      setTarget(null);
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <header>
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">
          {t("agentWriters.title")}
        </h1>
        <p className="text-[#59554E] text-lg mt-4">{t("agentWriters.subtitle")}</p>
      </header>
      {message ? <p className="text-sm font-bold text-[#121212]">{message}</p> : null}
      {loading ? (
        <p>{t("common.loading")}</p>
      ) : rows.length === 0 && pending.length === 0 ? (
        <p className="text-[#59554E]">{t("agentWriters.empty")}</p>
      ) : (
        <ul className="divide-y divide-[#EAE3D9] bg-white border border-[#EAE3D9] rounded-3xl overflow-hidden">
          {rows.map((row) => (
            <li key={row.id} className="p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold uppercase text-[#121212]">{row.nickname || row.nomeCompleto || row.id}</p>
                <p className="text-sm text-[#59554E] mt-1">
                  {[row.citta, row.paese].filter(Boolean).join(", ") || "—"}
                  {row.emailContatto ? ` · ${row.emailContatto}` : ""}
                </p>
              </div>
              <button type="button" onClick={() => setTarget(row)} className="px-4 py-2 rounded-full border border-[#121212] text-xs font-bold uppercase">
                {t("agentWriters.separate")}
              </button>
            </li>
          ))}
          {pending.map((p) => (
            <li key={p.id} className="p-5">
              <p className="font-bold uppercase text-[#121212]">{p.nickname || p.id}</p>
              <p className="text-sm text-[#59554E] mt-1">{t("agentWriters.pending")}</p>
            </li>
          ))}
        </ul>
      )}
      <DoubleConfirmDialog
        open={Boolean(target)}
        first={t("agentWriters.confirm1", { name: target?.nickname || target?.nomeCompleto || "" })}
        second={t("agentWriters.confirm2")}
        confirmLabel={t("agentWriters.separate")}
        cancelLabel={t("common.cancel")}
        continueLabel={t("agentWriters.continue")}
        busy={busy}
        onConfirm={separate}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
