import React, { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { isAdminRole } from "../utils/roles";

type AgentRow = {
  id: string;
  nome?: string;
  email?: string;
  stato?: string;
  fiducia?: boolean;
  nomeRealta?: string;
};

type UserRow = { id: string; email?: string; fullName?: string; artistName?: string; role?: string };
type WriterRow = { id: string; nickname?: string; nomeCompleto?: string; agenteId?: string };

const STATI = ["candidato", "attivo", "sospeso", "cessato"] as const;

export default function AdminAgents() {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [writers, setWriters] = useState<WriterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [newUid, setNewUid] = useState("");
  const [newNome, setNewNome] = useState("");
  const [linkWriter, setLinkWriter] = useState("");
  const [linkAgent, setLinkAgent] = useState("");
  const [message, setMessage] = useState("");
  const [pub, setPub] = useState<Record<string, { visibile?: boolean; featured?: boolean }>>({});

  const load = async () => {
    const [agentSnap, userSnap, writerSnap, pubSnap] = await Promise.all([
      getDocs(collection(db, "agenti")),
      getDocs(collection(db, "users")),
      getDocs(collection(db, "scrittori")),
      getDocs(collection(db, "agenti_pubblici")),
    ]);
    setPub(Object.fromEntries(pubSnap.docs.map((d) => [d.id, d.data()])));
    setAgents(agentSnap.docs.map((item) => ({ id: item.id, ...item.data() }) as AgentRow));
    setUsers(
      userSnap.docs
        .map((item) => ({ id: item.id, ...item.data() }) as UserRow)
        .filter((row) => !(row as UserRow & { isDeleted?: boolean }).isDeleted),
    );
    setWriters(writerSnap.docs.map((item) => ({ id: item.id, ...item.data() }) as WriterRow));
  };

  // Scheda pubblica (pagina Agenti e home): visibilità e "in evidenza" le decide l'amministratore.
  const patchPublic = async (agent: AgentRow, patch: { visibile?: boolean; featured?: boolean }) => {
    const now = new Date().toISOString();
    await setDoc(
      doc(db, "agenti_pubblici", agent.id),
      { uid: agent.id, nome: (agent as any).nome || "", realta: (agent as any).nomeRealta || "", ...patch, updatedAt: now, ...(pub[agent.id] ? {} : { createdAt: now }) },
      { merge: true },
    );
    setPub((current) => ({ ...current, [agent.id]: { ...current[agent.id], ...patch } }));
  };

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "users", user.uid)).then(async (snap) => {
      if (!isAdminRole(snap.data()?.role, user.email)) {
        navigate("/app");
        return;
      }
      try {
        await load();
      } finally {
        setLoading(false);
      }
    });
  }, [user, navigate]);

  const createAgent = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newUid || !newNome.trim()) return;
    const account = users.find((row) => row.id === newUid);
    const now = new Date().toISOString();
    await setDoc(doc(db, "agenti", newUid), {
      nome: newNome.trim(),
      email: account?.email || "",
      stato: "candidato",
      fiducia: false,
      createdAt: now,
      updatedAt: now,
    });
    setNewUid("");
    setNewNome("");
    setMessage(t("adminAgents.created"));
    await load();
  };

  const patchAgent = async (id: string, patch: Record<string, unknown>) => {
    await updateDoc(doc(db, "agenti", id), { ...patch, updatedAt: new Date().toISOString() });
    await load();
  };

  const assignWriter = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!linkWriter) return;
    await updateDoc(doc(db, "scrittori", linkWriter), { agenteId: linkAgent || "" });
    setMessage(t("adminAgents.linked"));
    await load();
  };

  if (loading) return <p className="font-['Karla']">{t("common.loading")}</p>;

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <header>
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">
          {t("adminAgents.title")}
        </h1>
        <p className="text-[#59554E] text-lg mt-4">{t("adminAgents.subtitle")}</p>
      </header>
      {message && <p className="text-sm font-bold text-[#121212]">{message}</p>}

      <form onSubmit={createAgent} className="bg-white border border-[#EAE3D9] rounded-3xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <select className="border border-[#EAE3D9] rounded-xl px-3 py-3" value={newUid} onChange={(e) => setNewUid(e.target.value)} required>
          <option value="">{t("adminAgents.pickUser")}</option>
          {users.map((row) => (
            <option key={row.id} value={row.id}>
              {row.artistName || row.fullName || row.email || row.id}
            </option>
          ))}
        </select>
        <input
          className="border border-[#EAE3D9] rounded-xl px-3 py-3"
          placeholder={t("agentProfile.name")}
          value={newNome}
          onChange={(e) => setNewNome(e.target.value)}
          required
        />
        <button type="submit" className="bg-[#FF4F00] text-white font-bold uppercase tracking-wider rounded-full">
          {t("adminAgents.create")}
        </button>
      </form>

      <ul className="space-y-4">
        {agents.map((agent) => (
          <li key={agent.id} className="bg-white border border-[#EAE3D9] rounded-3xl p-5 flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="font-bold uppercase text-[#121212]">{agent.nome || agent.id}</p>
              <p className="text-sm text-[#59554E]">{agent.email}</p>
            </div>
            <select
              className="border border-[#EAE3D9] rounded-xl px-3 py-2"
              value={agent.stato || "candidato"}
              onChange={(e) => patchAgent(agent.id, { stato: e.target.value })}
            >
              {STATI.map((stato) => (
                <option key={stato} value={stato}>
                  {t(`adminAgents.status.${stato}`)}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
              <input
                type="checkbox"
                checked={Boolean(agent.fiducia)}
                onChange={(e) => patchAgent(agent.id, { fiducia: e.target.checked })}
              />
              {t("adminAgents.trust")}
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
              <input type="checkbox" checked={Boolean(pub[agent.id]?.visibile)} onChange={(e) => patchPublic(agent, { visibile: e.target.checked })} />
              Visibile in Agenti
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
              <input type="checkbox" checked={Boolean(pub[agent.id]?.featured)} onChange={(e) => patchPublic(agent, { featured: e.target.checked })} />
              In evidenza in home
            </label>
          </li>
        ))}
      </ul>

      <form onSubmit={assignWriter} className="bg-white border border-[#EAE3D9] rounded-3xl p-6 space-y-4">
        <h2 className="font-['Shamgod'] text-[30px] leading-none uppercase">{t("adminAgents.linkTitle")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select className="border border-[#EAE3D9] rounded-xl px-3 py-3" value={linkWriter} onChange={(e) => setLinkWriter(e.target.value)} required>
            <option value="">{t("adminAgents.pickWriter")}</option>
            {writers.map((row) => (
              <option key={row.id} value={row.id}>
                {row.nickname || row.nomeCompleto || row.id}
              </option>
            ))}
          </select>
          <select className="border border-[#EAE3D9] rounded-xl px-3 py-3" value={linkAgent} onChange={(e) => setLinkAgent(e.target.value)}>
            <option value="">{t("adminAgents.noAgent")}</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.nome || agent.id}
              </option>
            ))}
          </select>
          <button type="submit" className="bg-[#121212] text-white font-bold uppercase tracking-wider rounded-full">
            {t("adminAgents.link")}
          </button>
        </div>
      </form>
    </div>
  );
}
