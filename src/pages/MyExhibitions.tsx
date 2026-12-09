import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { addDoc, collection, doc, getDoc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { Plus, Trash2 } from "lucide-react";
import DoubleConfirmDialog from "../components/DoubleConfirmDialog";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { isAdminRole, isAgentRole } from "../utils/roles";
import QuadroStatus, { quadroOk, useQuadro } from "../components/QuadroStatus";

type MostraRow = {
  id: string;
  titolo?: string;
  statoFlusso?: string;
  contrattoMostraId?: string;
  eliminata?: boolean;
  formula?: string;
  updatedAt?: string;
};

export default function MyExhibitions() {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [rows, setRows] = useState<MostraRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const quadro = useQuadro(Boolean(user));
  // Si caricano opere solo con il contratto quadro firmato da tutti (lo impongono anche le regole del database).
  const canCreate = isAdmin || quadroOk(quadro);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        const admin = isAdminRole(userDoc.data()?.role, user.email);
        setIsAdmin(admin);
        // L'admin vede anche le bozze di agenti e writer, per fissare la quota sul libro prima del contratto.
        const snap = await getDocs(
          admin
            ? query(collection(db, "mostre"), where("statoFlusso", "==", "bozza"))
            : query(collection(db, "mostre"), where("creatoDa", "==", user.uid)),
        );
        const list = snap.docs.map((item) => ({ id: item.id, ...item.data() }) as MostraRow).filter((row) => !row.eliminata);
        list.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
        setRows(list);
      } catch (err) {
        console.error(err);
        setError(t("myExhibitions.loadError"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, t]);

  const [toDelete, setToDelete] = useState<MostraRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Si cancella solo una bozza senza contratto (l'amministratore qualsiasi bozza). Resta nel database, segnata come eliminata.
  const canDelete = (row: MostraRow) => isAdmin || ((row.statoFlusso || "bozza") === "bozza" && !row.contrattoMostraId);
  const deleteShow = async () => {
    if (!toDelete || !user) return;
    setDeleting(true);
    try {
      const now = new Date().toISOString();
      await updateDoc(doc(db, "mostre", toDelete.id), { eliminata: true, eliminataAt: now, eliminataDa: user.uid, updatedAt: now });
      setRows((current) => current.filter((row) => row.id !== toDelete.id));
      setToDelete(null);
    } catch (err) {
      console.error(err);
      setError(t("myExhibitions.deleteError"));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const createDraft = async () => {
    if (!user || creating) return;
    setCreating(true);
    setError("");
    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      const agent = isAgentRole(userDoc.data()?.role);
      const now = new Date().toISOString();
      const payload: Record<string, unknown> = {
        titolo: "",
        creatoDa: user.uid,
        published: false,
        statoFlusso: "bozza",
        formula: agent ? "agente" : "fai_da_te",
        createdAt: now,
        updatedAt: now,
      };
      if (agent) payload.agenteId = user.uid;
      else payload.scrittoreId = user.uid;
      const created = await addDoc(collection(db, "mostre"), payload);
      navigate(`/app/mostre/${created.id}`);
    } catch (err) {
      console.error(err);
      setError(t("myExhibitions.createError"));
      setCreating(false);
    }
  };

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">
            {t("myExhibitions.title")}
          </h1>
          <p className="text-[#59554E] text-lg mt-4">{t("myExhibitions.subtitle")}</p>
        </div>
        <button
          type="button"
          onClick={createDraft}
          disabled={creating || !canCreate}
          className="inline-flex items-center justify-center gap-2 bg-[#FF4F00] text-white font-['Karla'] font-bold uppercase tracking-wider py-3 px-6 rounded-full hover:bg-[#e04600] disabled:opacity-60"
        >
          <Plus size={18} />
          {creating ? t("common.loading") : t("myExhibitions.create")}
        </button>
      </header>

      {!isAdmin && <QuadroStatus info={quadro} />}

      {error && <p className="text-red-700 font-medium">{error}</p>}

      {loading ? (
        <p>{t("common.loading")}</p>
      ) : rows.length === 0 ? (
        <p className="text-[#59554E]">{t("myExhibitions.empty")}</p>
      ) : (
        <ul className="divide-y divide-[#EAE3D9] bg-white border border-[#EAE3D9] rounded-3xl overflow-hidden">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center">
              <Link to={`/app/mostre/${row.id}`} className="flex-1 min-w-0 flex items-center justify-between gap-4 p-5 hover:bg-[#F2EEE8]">
                <span className="font-bold text-[#121212] uppercase">
                  {row.titolo && !["nuova mostra", "new exhibition", "nouvelle exposition", "neue ausstellung", "nueva exposición"].includes(row.titolo.trim().toLowerCase())
                    ? row.titolo
                    : t("myExhibitions.untitled")}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">
                  {t(`myExhibitions.status.${row.statoFlusso || "bozza"}`)}
                </span>
              </Link>
              {canDelete(row) && (
                <button
                  type="button"
                  onClick={() => setToDelete(row)}
                  className="shrink-0 mx-4 p-2 rounded-full text-[#59554E] hover:text-red-700 hover:bg-red-50"
                  aria-label={t("myExhibitions.delete")}
                  title={t("myExhibitions.delete")}
                >
                  <Trash2 size={18} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <DoubleConfirmDialog
        open={Boolean(toDelete)}
        first={t("myExhibitions.deleteFirst", { title: toDelete?.titolo || t("myExhibitions.untitled") })}
        second={t("myExhibitions.deleteSecond")}
        continueLabel={t("myExhibitions.deleteContinue")}
        confirmLabel={t("myExhibitions.deleteConfirm")}
        cancelLabel={t("myExhibitions.deleteCancel")}
        busy={deleting}
        onConfirm={deleteShow}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
