import React, { useCallback, useEffect, useMemo, useState } from "react";
import { authFetch } from "../utils/apiAuthClient";
import { etichettaTab } from "../utils/candidatureTabs";

type Candidatura = {
  id: string;
  tipo: "writer" | "agente";
  nome: string;
  nomeArte?: string;
  realta?: string;
  email: string;
  paese?: string;
  citta?: string;
  links?: string[];
  messaggio?: string;
  lingua?: string;
  stato: "nuova" | "approvata" | "rifiutata";
  createdAt: string;
  decisaAt?: string;
  messaggioDecisione?: string;
  invitoScadeIl?: string | null;
  invitoUsatoAt?: string | null;
  contratto?: { id: string; stato: string; firme: Record<string, boolean> } | null;
};

type Dialog =
  | { kind: "decisione"; row: Candidatura; esito: "approvata" | "rifiutata" }
  | { kind: "firma"; row: Candidatura; testo: string; documentoHash: string }
  | null;

const FILTRI = [
  ["nuova", "Da valutare"],
  ["approvata", "Approvate"],
  ["rifiutata", "Rifiutate"],
  ["tutte", "Tutte"],
] as const;

const STATO_CONTRATTO: Record<string, string> = {
  in_attesa: "In attesa delle firme",
  pronto_per_invio: "Manca la firma di Tag Tales",
  firmato: "Firmato da tutti",
  annullato: "Annullato",
};

function fase(row: Candidatura): string {
  if (row.stato === "nuova") return "Da valutare";
  if (row.stato === "rifiutata") return "Rifiutata";
  if (!row.invitoUsatoAt) return row.invitoScadeIl && new Date(row.invitoScadeIl) < new Date() ? "Invito scaduto" : "Invito inviato, registrazione da fare";
  if (!row.contratto) return "Registrato";
  return STATO_CONTRATTO[row.contratto.stato] || row.contratto.stato;
}

/** Candidature di writer e agenti: valutazione, invito, firma del contratto quadro per Tag Tales. */
export default function AdminCandidature() {
  const [rows, setRows] = useState<Candidatura[]>([]);
  const [filtro, setFiltro] = useState<(typeof FILTRI)[number][0]>("nuova");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [testo, setTesto] = useState("");
  const [firmaNome, setFirmaNome] = useState("Claudio Brignole");
  const [accetto, setAccetto] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/candidature");
      if (!res.ok) throw new Error("load");
      setRows(await res.json());
    } catch {
      setError("Non riesco a caricare le candidature.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visibili = useMemo(() => (filtro === "tutte" ? rows : rows.filter((r) => r.stato === filtro)), [rows, filtro]);
  const daFirmare = rows.filter((r) => r.contratto?.stato === "pronto_per_invio").length;

  const decidi = async () => {
    if (dialog?.kind !== "decisione") return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/candidature/${dialog.row.id}/decisione`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ esito: dialog.esito, messaggio: testo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Operazione non riuscita");
      setNotice(dialog.esito === "approvata" ? `Approvata: invito inviato a ${dialog.row.email}.` : `Rifiutata: email inviata a ${dialog.row.email}.`);
      setDialog(null);
      setTesto("");
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const reinvia = async (row: Candidatura) => {
    setBusy(true);
    try {
      const res = await authFetch(`/api/candidature/${row.id}/reinvia`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setNotice(res.ok ? `Nuovo invito inviato a ${row.email}.` : data?.error || "Invio non riuscito");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const apriFirma = async (row: Candidatura) => {
    if (!row.contratto) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/contracts/${row.contratto.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Contratto non trovato");
      setAccetto(false);
      setDialog({ kind: "firma", row, testo: data.testo, documentoHash: data.documentoHash });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const firma = async () => {
    if (dialog?.kind !== "firma" || !dialog.row.contratto) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/contracts/${dialog.row.contratto.id}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ruolo: "tagtales", nome: firmaNome, accetto, documentoHash: dialog.documentoHash }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Firma non riuscita");
      setNotice(`Contratto firmato per Tag Tales. ${dialog.row.nome} può caricare le opere.`);
      setDialog(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <header className="space-y-2">
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] uppercase text-[#121212]">Candidature</h1>
        <p className="text-[#59554E] text-lg">
          Writer e agenti che chiedono di esporre. Con l'ok parte un link di registrazione; dopo la registrazione arriva il contratto da firmare, e Tag Tales firma per ultima.
        </p>
        {daFirmare > 0 && <p className="text-[#FF4F00] font-bold">{daFirmare} contratti aspettano la firma di Tag Tales.</p>}
      </header>

      <div className="flex flex-wrap gap-2">
        {FILTRI.map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFiltro(value)} className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider ${filtro === value ? "bg-[#121212] text-white" : "bg-white border border-[#EAE3D9]"}`}>
            {etichettaTab(value, label, rows)}
          </button>
        ))}
      </div>

      {notice && <p className="bg-white border border-[#EAE3D9] rounded-2xl p-4">{notice}</p>}
      {error && <p className="text-red-700">{error}</p>}
      {loading ? (
        <p>Caricamento…</p>
      ) : visibili.length === 0 ? (
        <p className="text-[#59554E]">Nessuna candidatura.</p>
      ) : (
        <ul className="space-y-4">
          {visibili.map((row) => (
            <li key={row.id} className="bg-white border border-[#EAE3D9] rounded-3xl p-5 space-y-3">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#59554E]">
                    {row.tipo === "agente" ? "Agente" : "Writer"} · {new Date(row.createdAt).toLocaleDateString("it-CH")} · lingua {row.lingua || "?"}
                  </p>
                  <p className="text-xl font-bold uppercase">{row.tipo === "agente" ? row.realta : row.nomeArte}</p>
                  <p>
                    {row.nome} · <a className="underline" href={`mailto:${row.email}`}>{row.email}</a> · {[row.citta, row.paese].filter(Boolean).join(", ")}
                  </p>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider rounded-full bg-[#F2EEE8] px-3 py-1 self-start">{fase(row)}</span>
              </div>
              <ul className="space-y-1">
                {(row.links || []).map((link) => (
                  <li key={link}>
                    <a href={link} target="_blank" rel="noopener noreferrer" className="text-[#FF4F00] underline break-all">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
              {row.messaggio && <p className="whitespace-pre-wrap text-[#59554E]">{row.messaggio}</p>}
              {row.contratto && (
                <p className="text-sm">
                  Firme: {[row.tipo === "agente" ? "agente" : "artista", "naito", "tagtales"].map((r) => `${r} ${row.contratto?.firme?.[r] ? "firmato" : "in attesa"}`).join(" · ")}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {row.stato === "nuova" && (
                  <>
                    <button type="button" disabled={busy} onClick={() => { setTesto(""); setDialog({ kind: "decisione", row, esito: "approvata" }); }} className="bg-[#FF4F00] text-white rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider">
                      Approva e invita
                    </button>
                    <button type="button" disabled={busy} onClick={() => { setTesto(""); setDialog({ kind: "decisione", row, esito: "rifiutata" }); }} className="border border-[#121212] rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider">
                      Rifiuta
                    </button>
                  </>
                )}
                {row.stato === "approvata" && !row.invitoUsatoAt && (
                  <button type="button" disabled={busy} onClick={() => reinvia(row)} className="border border-[#121212] rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider">
                    Reinvia l'invito
                  </button>
                )}
                {row.contratto?.stato === "pronto_per_invio" && (
                  <button type="button" disabled={busy} onClick={() => apriFirma(row)} className="bg-[#121212] text-white rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider">
                    Firma per Tag Tales
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {dialog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl p-6 w-full max-w-2xl space-y-4 max-h-[90vh] overflow-auto">
            {dialog.kind === "decisione" ? (
              <>
                <h2 className="text-2xl font-bold uppercase">{dialog.esito === "approvata" ? "Approva e invita" : "Rifiuta la candidatura"}</h2>
                <p>
                  {dialog.esito === "approvata"
                    ? `${dialog.row.nome} riceverà un'email con il link per registrarsi (valido 30 giorni).`
                    : `${dialog.row.nome} riceverà un'email di risposta.`}
                </p>
                <label className="block space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider">Messaggio personale (facoltativo, finisce nell'email)</span>
                  <textarea rows={4} className="w-full border border-[#EAE3D9] rounded-2xl p-3" value={testo} onChange={(e) => setTesto(e.target.value)} />
                </label>
                <div className="flex gap-2 justify-end">
                  <button type="button" onClick={() => setDialog(null)} className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider border border-[#EAE3D9]">
                    Annulla
                  </button>
                  <button type="button" disabled={busy} onClick={decidi} className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider text-white ${dialog.esito === "approvata" ? "bg-[#FF4F00]" : "bg-[#121212]"}`}>
                    {busy ? "Invio…" : dialog.esito === "approvata" ? "Approva e invia l'invito" : "Rifiuta e invia l'email"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold uppercase">Firma per Tag Tales</h2>
                <pre className="max-h-80 overflow-auto whitespace-pre-wrap font-['Karla'] text-sm bg-[#F2EEE8] p-4 rounded-2xl">{dialog.testo}</pre>
                <input className="w-full border border-[#EAE3D9] rounded-2xl p-3" value={firmaNome} onChange={(e) => setFirmaNome(e.target.value)} />
                <label className="flex items-center gap-2 text-sm font-bold uppercase">
                  <input type="checkbox" checked={accetto} onChange={(e) => setAccetto(e.target.checked)} /> Ho letto e firmo per Tag Tales
                </label>
                <div className="flex gap-2 justify-end">
                  <button type="button" onClick={() => setDialog(null)} className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider border border-[#EAE3D9]">
                    Annulla
                  </button>
                  <button type="button" disabled={busy || !accetto || !firmaNome.trim()} onClick={firma} className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#FF4F00] disabled:opacity-50">
                    {busy ? "Firma…" : "Firma"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
