import React, { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getDocs(query(collection(db, "scrittori"), where("agenteId", "==", user.uid)))
      .then((snap) => {
        setRows(snap.docs.map((item) => ({ id: item.id, ...item.data() }) as WriterRow));
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <header>
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">
          {t("agentWriters.title")}
        </h1>
        <p className="text-[#59554E] text-lg mt-4">{t("agentWriters.subtitle")}</p>
      </header>
      {loading ? (
        <p>{t("common.loading")}</p>
      ) : rows.length === 0 ? (
        <p className="text-[#59554E]">{t("agentWriters.empty")}</p>
      ) : (
        <ul className="divide-y divide-[#EAE3D9] bg-white border border-[#EAE3D9] rounded-3xl overflow-hidden">
          {rows.map((row) => (
            <li key={row.id} className="p-5">
              <p className="font-bold uppercase text-[#121212]">{row.nickname || row.nomeCompleto || row.id}</p>
              <p className="text-sm text-[#59554E] mt-1">
                {[row.citta, row.paese].filter(Boolean).join(", ") || "—"}
                {row.emailContatto ? ` · ${row.emailContatto}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
