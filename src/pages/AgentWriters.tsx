import React, { useCallback, useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";
import DoubleConfirmDialog from "../components/DoubleConfirmDialog";
import ImageUpload from "../components/ImageUpload";

type WriterRow = {
  id: string;
  uid?: string;
  nickname?: string;
  nomeCompleto?: string;
  paese?: string;
  citta?: string;
  bio?: string;
  fotoProfilo?: string;
  linkInstagram?: string;
  sitoWeb?: string;
  emailContatto?: string;
};

const inputClass =
  "w-full border border-[#EAE3D9] rounded-xl px-4 py-3 bg-white font-['Karla'] focus:outline-none focus:border-[#FF4F00]";

export default function AgentWriters() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [rows, setRows] = useState<WriterRow[]>([]);
  const [pending, setPending] = useState<{ id: string; nickname?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<WriterRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  // Aggiungi o invita un writer (nuovo senza account oppure già registrato su Tag Tales)
  const [addOpen, setAddOpen] = useState(false);
  const [addSaving, setAddSaving] = useState(false);
  const [addForm, setAddForm] = useState({
    nickname: "",
    nomeCompleto: "",
    email: "",
    citta: "",
    paese: "",
  });

  // Scheda writer personale dell'agente (agente che espone anche le proprie opere)
  const [selfOpen, setSelfOpen] = useState(false);
  const [selfSaving, setSelfSaving] = useState(false);
  const [selfForm, setSelfForm] = useState({
    nickname: "",
    nomeCompleto: "",
    citta: "",
    paese: "",
    bio: "",
    fotoProfilo: "",
    linkInstagram: "",
    sitoWeb: "",
  });

  const isSelfWriter = useCallback(
    (row: WriterRow) =>
      Boolean(
        user &&
          (row.uid === user.uid ||
            (user.email && row.emailContatto && row.emailContatto.toLowerCase() === user.email.toLowerCase())),
      ),
    [user],
  );

  const selfWriter = rows.find(isSelfWriter) || null;

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const snap = await getDocs(query(collection(db, "scrittori"), where("agenteId", "==", user.uid)));
      const loaded = snap.docs.map((item) => ({ id: item.id, ...item.data() }) as WriterRow);
      setRows(loaded);
      const inv = await getDocs(
        query(collection(db, "richieste_agente"), where("agenteId", "==", user.uid), where("stato", "==", "in_attesa")),
      );
      setPending(inv.docs.map((d) => ({ id: d.id, nickname: (d.data() as any).nickname })));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const openSelfEditor = () => {
    if (selfWriter) {
      setSelfForm({
        nickname: selfWriter.nickname || "",
        nomeCompleto: selfWriter.nomeCompleto || "",
        citta: selfWriter.citta || "",
        paese: selfWriter.paese || "",
        bio: selfWriter.bio || "",
        fotoProfilo: selfWriter.fotoProfilo || "",
        linkInstagram: selfWriter.linkInstagram || "",
        sitoWeb: selfWriter.sitoWeb || "",
      });
    } else {
      setSelfForm({
        nickname: "",
        nomeCompleto: user?.displayName || "",
        citta: "",
        paese: "",
        bio: "",
        fotoProfilo: "",
        linkInstagram: "",
        sitoWeb: "",
      });
    }
    setMessage("");
    setSelfOpen(true);
  };

  const saveSelfWriter = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selfForm.nickname.trim() || !selfForm.nomeCompleto.trim()) return;
    setSelfSaving(true);
    setMessage("");
    try {
      const method = selfWriter ? "PATCH" : "POST";
      const res = await authFetch("/api/agente/mio-writer", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selfForm),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setMessage(body.error || t("agentWriters.selfSaveError"));
      } else {
        setMessage(selfWriter ? t("agentWriters.selfUpdated") : t("agentWriters.selfCreated"));
        setSelfOpen(false);
        await load();
      }
    } finally {
      setSelfSaving(false);
    }
  };

  const saveNewWriter = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!addForm.nickname.trim() || !addForm.nomeCompleto.trim() || !addForm.email.trim()) return;
    setAddSaving(true);
    setMessage("");
    try {
      const res = await authFetch("/api/agente/artisti", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 202 || body.invito) {
        setMessage(t("agentWriters.addInvited"));
        setAddOpen(false);
        setAddForm({ nickname: "", nomeCompleto: "", email: "", citta: "", paese: "" });
        await load();
      } else if (res.ok) {
        setMessage(body.gia ? t("agentWriters.addAlready") : t("agentWriters.addCreated"));
        setAddOpen(false);
        setAddForm({ nickname: "", nomeCompleto: "", email: "", citta: "", paese: "" });
        await load();
      } else if (body.code === "altro_agente") {
        setMessage(t("agentWriters.addOtherAgent"));
      } else if (body.code === "nome_esistente") {
        setMessage(t("agentWriters.addNameExists"));
      } else {
        setMessage(body.error || t("agentWriters.addError"));
      }
    } finally {
      setAddSaving(false);
    }
  };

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
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">
            {t("agentWriters.title")}
          </h1>
          <p className="text-[#59554E] text-lg mt-4">{t("agentWriters.subtitle")}</p>
        </div>
        {!addOpen && (
          <button
            type="button"
            onClick={() => {
              setMessage("");
              setAddOpen(true);
            }}
            className="px-6 py-3 rounded-full bg-[#FF4F00] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#121212] transition-colors"
          >
            + {t("agentWriters.addButton")}
          </button>
        )}
      </header>

      {/* Sezione: Aggiungi o invita un writer (registrato o non registrato) */}
      {addOpen && (
        <section className="bg-white border-2 border-[#FF4F00]/40 rounded-3xl p-6 space-y-4">
          <div className="space-y-2 max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-['Shamgod'] uppercase leading-[0.85] text-[#121212]">
              {t("agentWriters.addTitle")}
            </h2>
            <p className="text-sm text-[#59554E] leading-relaxed">{t("agentWriters.addHint")}</p>
            <p className="text-sm font-bold text-[#121212] bg-[#FF4F00]/10 border border-[#FF4F00]/30 rounded-2xl px-4 py-3 leading-relaxed">
              {t("agentWriters.addEmailWarning")}
            </p>
          </div>
          <form onSubmit={saveNewWriter} className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("mostraSheet.newArtistNick")} *</span>
              <input
                className={inputClass}
                value={addForm.nickname}
                onChange={(e) => setAddForm({ ...addForm, nickname: e.target.value })}
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.name")} *</span>
              <input
                className={inputClass}
                value={addForm.nomeCompleto}
                onChange={(e) => setAddForm({ ...addForm, nomeCompleto: e.target.value })}
                required
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("login.email")} *</span>
              <input
                type="email"
                className={inputClass}
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.city")}</span>
              <input
                className={inputClass}
                value={addForm.citta}
                onChange={(e) => setAddForm({ ...addForm, citta: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.country")}</span>
              <input
                className={inputClass}
                value={addForm.paese}
                onChange={(e) => setAddForm({ ...addForm, paese: e.target.value })}
              />
            </label>
            <div className="md:col-span-2 flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={addSaving}
                className="px-6 py-2.5 rounded-full bg-[#FF4F00] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#121212] disabled:opacity-50"
              >
                {addSaving ? t("common.loading") : t("agentWriters.addButton")}
              </button>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-5 py-2.5 rounded-full border border-[#121212] text-xs font-bold uppercase tracking-wider"
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Sezione: Agente che è anche writer */}
      <section className="bg-white border border-[#EAE3D9] rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-2xl md:text-3xl font-['Shamgod'] uppercase leading-[0.85] text-[#121212]">
              {t("agentWriters.selfTitle")}
            </h2>
            <p className="text-sm text-[#59554E]">
              {selfWriter ? t("agentWriters.selfActiveHint") : t("agentWriters.selfHint")}
            </p>
          </div>
          {!selfOpen && (
            <button
              type="button"
              onClick={openSelfEditor}
              className="px-5 py-2.5 rounded-full bg-[#121212] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#FF4F00] transition-colors"
            >
              {selfWriter ? t("agentWriters.selfEdit") : t("agentWriters.selfActivate")}
            </button>
          )}
        </div>

        {selfOpen && (
          <form onSubmit={saveSelfWriter} className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#EAE3D9]">
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("mostraSheet.newArtistNick")} *</span>
              <input
                className={inputClass}
                value={selfForm.nickname}
                onChange={(e) => setSelfForm({ ...selfForm, nickname: e.target.value })}
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.name")} *</span>
              <input
                className={inputClass}
                value={selfForm.nomeCompleto}
                onChange={(e) => setSelfForm({ ...selfForm, nomeCompleto: e.target.value })}
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.city")}</span>
              <input
                className={inputClass}
                value={selfForm.citta}
                onChange={(e) => setSelfForm({ ...selfForm, citta: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.country")}</span>
              <input
                className={inputClass}
                value={selfForm.paese}
                onChange={(e) => setSelfForm({ ...selfForm, paese: e.target.value })}
              />
            </label>
            <div className="md:col-span-2">
              <ImageUpload
                label={t("agentProfile.image")}
                value={selfForm.fotoProfilo}
                onChange={(url) => setSelfForm({ ...selfForm, fotoProfilo: url })}
                folder={`scrittori/${user?.uid}`}
                hideMediaPicker
              />
            </div>
            <label className="block md:col-span-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.bio")}</span>
              <textarea
                className={`${inputClass} min-h-[110px]`}
                maxLength={2000}
                value={selfForm.bio}
                onChange={(e) => setSelfForm({ ...selfForm, bio: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.instagram")}</span>
              <input
                className={inputClass}
                value={selfForm.linkInstagram}
                onChange={(e) => setSelfForm({ ...selfForm, linkInstagram: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.website")}</span>
              <input
                className={inputClass}
                value={selfForm.sitoWeb}
                onChange={(e) => setSelfForm({ ...selfForm, sitoWeb: e.target.value })}
                placeholder="https://"
              />
            </label>
            <div className="md:col-span-2 flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={selfSaving}
                className="px-6 py-2.5 rounded-full bg-[#FF4F00] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#121212] disabled:opacity-50"
              >
                {selfSaving ? t("common.loading") : t("common.save")}
              </button>
              <button
                type="button"
                onClick={() => setSelfOpen(false)}
                className="px-5 py-2.5 rounded-full border border-[#121212] text-xs font-bold uppercase tracking-wider"
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        )}
      </section>

      {message ? <p className="text-sm font-bold text-[#121212]">{message}</p> : null}
      {loading ? (
        <p>{t("common.loading")}</p>
      ) : rows.length === 0 && pending.length === 0 ? (
        <p className="text-[#59554E]">{t("agentWriters.empty")}</p>
      ) : (
        <ul className="divide-y divide-[#EAE3D9] bg-white border border-[#EAE3D9] rounded-3xl overflow-hidden">
          {rows.map((row) => {
            const mine = isSelfWriter(row);
            return (
              <li key={row.id} className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold uppercase text-[#121212]">{row.nickname || row.nomeCompleto || row.id}</p>
                    {mine && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FF4F00] text-white text-[11px] font-bold uppercase tracking-wider">
                        {t("agentWriters.selfBadge")}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#59554E] mt-1">
                    {[row.citta, row.paese].filter(Boolean).join(", ") || "—"}
                    {row.emailContatto ? ` · ${row.emailContatto}` : ""}
                  </p>
                </div>
                {mine ? (
                  <button
                    type="button"
                    onClick={openSelfEditor}
                    className="px-4 py-2 rounded-full border border-[#121212] text-xs font-bold uppercase"
                  >
                    {t("agentWriters.selfEdit")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setTarget(row)}
                    className="px-4 py-2 rounded-full border border-[#121212] text-xs font-bold uppercase"
                  >
                    {t("agentWriters.separate")}
                  </button>
                )}
              </li>
            );
          })}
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
