import React, { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";

/**
 * Admin, Mostre: sposta una mostra con agente secondo l'articolo 10.2 del contratto di mostra.
 * Verso un altro agente si genera un nuovo contratto di mostra a quattro firme; verso il fai da te
 * vale il contratto artista già firmato e le quote da quel momento vanno all'artista.
 */
const ERRORS: Record<string, string> = {
  ancora_collegato: "L'artista è ancora collegato a questo agente: prima deve chiudere la collaborazione (o la chiudi tu da Admin, Agenti).",
  altro_agente: "L'artista è collegato a un altro agente: scegli quello, oppure prima va chiusa quella collaborazione.",
  quadro: "Il nuovo agente non ha ancora l'accordo quadro firmato da tutte le parti.",
  serve_account: "L'artista non ha un account: va prima invitato come writer fai da te dalle candidature.",
  serve_contratto_artista: "L'artista non ha ancora firmato il contratto artista fai da te.",
  email_artista: "Nella scheda writer manca l'email dell'artista.",
};

export default function MoveExhibitionDialog({ mostra, onClose, onDone }: { mostra: any | null; onClose: () => void; onDone: () => void }) {
  const [verso, setVerso] = useState<"agente" | "fai_da_te">("agente");
  const [agenti, setAgenti] = useState<{ id: string; nome: string }[]>([]);
  const [agenteId, setAgenteId] = useState("");
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!mostra) return;
    setVerso("agente");
    setAgenteId("");
    setStep(1);
    setMessage("");
    getDocs(collection(db, "agenti"))
      .then((snap) =>
        setAgenti(
          snap.docs
            .filter((d) => d.id !== mostra.agenteId)
            .map((d) => ({ id: d.id, nome: String((d.data() as any).nome || (d.data() as any).email || d.id) }))
            .sort((a, b) => a.nome.localeCompare(b.nome)),
        ),
      )
      .catch(() => setAgenti([]));
  }, [mostra]);

  if (!mostra) return null;

  const submit = async () => {
    setBusy(true);
    setMessage("");
    try {
      const res = await authFetch(`/api/admin/mostre/${mostra.id}/sposta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verso, agenteId: verso === "agente" ? agenteId : undefined }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(ERRORS[body.code] || body.error || "Spostamento non riuscito.");
        setStep(1);
        return;
      }
      setMessage(
        verso === "agente"
          ? "Mostra spostata. Il nuovo contratto di mostra è partito: artista, nuovo agente e Naito hanno ricevuto il link di firma, tu firmi per ultimo da Admin, Contratti."
          : "Mostra passata al fai da te. Da ora le quote vanno all'artista; artista e vecchio agente hanno ricevuto un'email.",
      );
      setStep(3);
      onDone();
    } finally {
      setBusy(false);
    }
  };

  const ready = verso === "fai_da_te" || Boolean(agenteId);
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-white rounded-3xl p-6 space-y-5 font-['Karla']">
        <h2 className="text-2xl font-['Shamgod'] uppercase text-[#121212]">Sposta la mostra</h2>
        <p className="text-sm text-[#59554E]">
          <strong>{mostra.titolo}</strong>. Si usa quando l'artista, dopo aver chiuso la collaborazione con l'agente, chiede per iscritto di proseguire la mostra in un altro modo (articolo 10.2 del contratto di mostra). Le quote maturate finora restano al vecchio agente.
        </p>
        {step === 1 && (
          <div className="space-y-3">
            <label className="flex items-start gap-3">
              <input type="radio" checked={verso === "agente"} onChange={() => setVerso("agente")} className="mt-1" />
              <span>A un altro agente. Parte un nuovo contratto di mostra con quattro firme.</span>
            </label>
            {verso === "agente" && (
              <select value={agenteId} onChange={(e) => setAgenteId(e.target.value)} className="w-full border border-[#EAE3D9] rounded-xl p-3">
                <option value="">Scegli l'agente</option>
                {agenti.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            )}
            <label className="flex items-start gap-3">
              <input type="radio" checked={verso === "fai_da_te"} onChange={() => setVerso("fai_da_te")} className="mt-1" />
              <span>Alla formula fai da te. Vale il contratto artista già firmato; da ora le quote vanno all'artista.</span>
            </label>
          </div>
        )}
        {step === 2 && <p className="text-lg text-[#121212]">Confermi? L'operazione cambia a chi vanno le quote delle vendite future e manda email alle parti.</p>}
        {message && <p className="text-sm font-bold text-[#121212]">{message}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-full px-5 py-2 font-bold uppercase tracking-wider text-sm border border-[#EAE3D9]">
            {step === 3 ? "Chiudi" : "Annulla"}
          </button>
          {step === 1 && (
            <button type="button" disabled={!ready} onClick={() => setStep(2)} className="rounded-full px-5 py-2 font-bold uppercase tracking-wider text-sm bg-[#121212] text-white disabled:opacity-40">
              Continua
            </button>
          )}
          {step === 2 && (
            <button type="button" disabled={busy} onClick={submit} className="rounded-full px-5 py-2 font-bold uppercase tracking-wider text-sm bg-[#FF4F00] text-white">
              Sposta la mostra
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
