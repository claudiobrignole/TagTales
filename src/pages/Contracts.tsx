import React, { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";
import { isAdminRole, isAgentRole } from "../utils/roles";
import SignedContractList, { contractStamp, type ListedContract } from "../components/SignedContractList";

/** Contratti del writer o dell'agente. Si firmano dal link email; qui si leggono soltanto. */
export default function Contracts() {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ListedContract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "users", user.uid)).then(async (snap) => {
      const role = snap.data()?.role;
      if (isAdminRole(role, user.email)) {
        navigate("/app/admin/contracts", { replace: true });
        return;
      }
      try {
        const field = isAgentRole(role) ? "agenteId" : "artistaId";
        const snapshot = await getDocs(query(collection(db, "contratti"), where(field, "==", user.uid)));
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
        <p className="text-[#59554E] text-lg mt-4">{t("contracts.readOnlySubtitle")}</p>
      </header>
      <SignedContractList rows={rows} />
    </div>
  );
}
