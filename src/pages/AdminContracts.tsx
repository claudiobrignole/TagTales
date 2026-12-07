import React, { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { isAdminRole } from "../utils/roles";
import SignedContractList, { contractStamp, type ListedContract } from "../components/SignedContractList";

/** Lettura dei contratti. Creazione e cancellazione stanno nel flusso di firma, non qui. */
export default function AdminContracts() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ListedContract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "users", user.uid)).then(async (snap) => {
      if (!isAdminRole(snap.data()?.role, user.email)) {
        navigate("/app");
        return;
      }
      try {
        const snapshot = await getDocs(collection(db, "contratti"));
        const data = snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Omit<ListedContract, "id">) }));
        data.sort((a, b) => contractStamp(b).localeCompare(contractStamp(a)));
        setRows(data);
      } finally {
        setLoading(false);
      }
    });
  }, [user, navigate]);

  if (loading) return <p className="font-['Karla']">{t("common.loading")}</p>;

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <header>
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">{t("contracts.title")}</h1>
        <p className="text-[#59554E] text-lg mt-4">{t("contracts.adminReadOnlySubtitle")}</p>
      </header>
      <SignedContractList rows={rows} />
    </div>
  );
}
