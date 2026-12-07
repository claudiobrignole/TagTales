import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Bell, FileSignature, Mail, CreditCard } from "lucide-react";
import { db } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";
import { isChiusoPerSpostamento } from "../utils/movedContract";

type Item = { id: string; label: string; to: string };

/** In cima alla dashboard amministrativa: quello che aspetta una tua azione. */
export default function AdminTodo() {
  const [contracts, setContracts] = useState<Item[]>([]);
  const [shows, setShows] = useState<Item[]>([]);
  const [applications, setApplications] = useState<Item[]>([]);
  const [payouts, setPayouts] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [cSnap, mSnap, pSnap, apps] = await Promise.all([
        getDocs(query(collection(db, "contratti"), where("stato", "==", "pronto_per_invio"))).catch(() => null),
        getDocs(query(collection(db, "mostre"), where("statoFlusso", "==", "inviata"))).catch(() => null),
        getDocs(collection(db, "payouts")).catch(() => null),
        authFetch("/api/candidature").then((r) => (r.ok ? r.json() : [])).catch(() => []),
      ]);
      setContracts(
        (cSnap?.docs || []).filter((d) => !isChiusoPerSpostamento(d.data())).map((d) => {
          const c = d.data();
          return { id: d.id, label: String(c.titolo || d.id), to: c.tipo === "mostra" ? "/app/admin/exhibitions?coda=inviata" : "/app/admin/candidature" };
        }),
      );
      setShows(
        (mSnap?.docs || []).filter((d) => !d.data().eliminata).map((d) => ({ id: d.id, label: String(d.data().titolo || d.id), to: "/app/admin/exhibitions?coda=inviata" })),
      );
      setPayouts(
        (pSnap?.docs || [])
          .filter((d) => String(d.data().stato || "").toLowerCase() !== "pagato")
          .map((d) => ({ id: d.id, label: `${d.data().ammontare ?? d.data().amount ?? ""} €`, to: "/app/admin/payments" })),
      );
      setApplications(
        (Array.isArray(apps) ? apps : [])
          .filter((a: any) => a.stato === "nuova")
          .map((a: any) => ({ id: a.id, label: String(a.tipo === "agente" ? a.realta || a.nome : a.nomeArte || a.nome), to: "/app/admin/candidature" })),
      );
      setLoaded(true);
    };
    load();
  }, []);

  const groups = [
    { key: "c", title: "Contratti da firmare per Tag Tales", icon: FileSignature, items: contracts },
    { key: "m", title: "Mostre da approvare", icon: Bell, items: shows },
    { key: "a", title: "Candidature nuove", icon: Mail, items: applications },
    { key: "p", title: "Richieste di pagamento aperte", icon: CreditCard, items: payouts },
  ];
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <section className="bg-white rounded-3xl border border-[#EAE3D9] p-6 space-y-4">
      <h2 className="font-['Shamgod'] uppercase text-3xl leading-none">Da fare</h2>
      {!loaded ? (
        <p className="text-sm text-[#59554E]">Carico…</p>
      ) : total === 0 ? (
        <p className="text-sm text-[#59554E]">Niente in attesa: nessun contratto da firmare, nessuna mostra da approvare.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {groups.map((g) => (
            <div key={g.key} className={`rounded-2xl p-4 ${g.items.length ? "bg-[#FF4F00] text-white" : "bg-[#F2EEE8] text-[#121212]"}`}>
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs">
                <g.icon size={16} aria-hidden="true" /> {g.title}
                <span className="ml-auto text-2xl leading-none">{g.items.length}</span>
              </div>
              {g.items.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm">
                  {g.items.slice(0, 5).map((item) => (
                    <li key={item.id}>
                      <Link to={item.to} className="underline underline-offset-2 hover:no-underline">{item.label}</Link>
                    </li>
                  ))}
                  {g.items.length > 5 && <li>e altri {g.items.length - 5}</li>}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
