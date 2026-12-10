import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";
import { useI18n } from "../contexts/I18nContext";
import { localeFor } from "../utils/lang";
import { PAGE } from "../constants/theme";
import ContractText from "../components/ContractText";

type ContractView = {
  id: string;
  titolo: string;
  stato: "in_attesa" | "pronto_per_invio" | "firmato" | "annullato";
  testo: string;
  traduzioni?: Record<string, string>;
  linguaLegale?: string;
  testoVersione: string;
  documentoHash: string;
  ruolo: "tagtales" | "agente" | "artista" | "naito";
  firmato: boolean;
  firmatari: { ruolo: string; nome: string }[];
  firme: Record<string, { nome: string; firmatoAt: string } | null>;
};

const copy = {
  IT: {
    seoTitle: "Firma del contratto",
    loading: "Carico il contratto…",
    invalid: "Questo link non è valido o è scaduto. Scrivi a tagtales@brignole.ch per riceverne uno nuovo.",
    youSignAs: { artista: "Firmi come artista", agente: "Firmi come agente", tagtales: "Firmi per Tag Tales", naito: "Firmi per Naito, che gestisce lo store" },
    version: "Versione del testo",
    fingerprint: "Impronta del documento",
    status: "Firme raccolte",
    notYet: "non ancora firmato",
    name: "Nome e cognome",
    accept: "Ho letto il contratto e lo accetto. Questa firma elettronica ha lo stesso valore della mia firma sul documento.",
    sign: "Firma il contratto",
    signing: "Firmo…",
    done: "Firma registrata. Riceverai il contratto completo quando avranno firmato tutti.",
    already: "Hai già firmato questo contratto.",
    pdf: "Scarica il PDF",
    pdfLater: "Il PDF si può scaricare quando il contratto è firmato da tutti.",
    cancelled: "Questo contratto è stato annullato.",
    error: "La firma non è andata a buon fine",
  },
  EN: {
    seoTitle: "Contract signature",
    loading: "Loading the contract…",
    invalid: "This link is not valid or has expired. Write to tagtales@brignole.ch to receive a new one.",
    youSignAs: { artista: "You sign as the artist", agente: "You sign as the agent", tagtales: "You sign for Tag Tales", naito: "You sign for Naito, which runs the store" },
    version: "Text version",
    fingerprint: "Document fingerprint",
    status: "Signatures collected",
    notYet: "not signed yet",
    name: "Full name",
    accept: "I have read and accept the contract. This electronic signature has the same value as my signature on the document.",
    sign: "Sign the contract",
    signing: "Signing…",
    done: "Signature recorded. You will receive the full contract once everyone has signed.",
    already: "You have already signed this contract.",
    pdf: "Download the PDF",
    pdfLater: "The PDF can be downloaded once everyone has signed the contract.",
    cancelled: "This contract has been cancelled.",
    error: "The signature did not go through",
  },
  FR: {
    seoTitle: "Signature du contrat",
    loading: "Chargement du contrat…",
    invalid: "Ce lien n'est pas valide ou a expiré. Écris à tagtales@brignole.ch pour en recevoir un nouveau.",
    youSignAs: { artista: "Tu signes en tant qu'artiste", agente: "Tu signes en tant qu'agent", tagtales: "Tu signes pour Tag Tales", naito: "Tu signes pour Naito, qui gère le store" },
    version: "Version du texte",
    fingerprint: "Empreinte du document",
    status: "Signatures recueillies",
    notYet: "pas encore signé",
    name: "Nom et prénom",
    accept: "J'ai lu le contrat et je l'accepte. Cette signature électronique a la même valeur que ma signature sur le document.",
    sign: "Signer le contrat",
    signing: "Signature…",
    done: "Signature enregistrée. Tu recevras le contrat complet quand tout le monde aura signé.",
    already: "Tu as déjà signé ce contrat.",
    pdf: "Télécharger le PDF",
    pdfLater: "Le PDF pourra être téléchargé quand tout le monde aura signé le contrat.",
    cancelled: "Ce contrat a été annulé.",
    error: "La signature n'a pas abouti",
  },
  DE: {
    seoTitle: "Vertragsunterzeichnung",
    loading: "Vertrag wird geladen…",
    invalid: "Dieser Link ist ungültig oder abgelaufen. Schreib an tagtales@brignole.ch, um einen neuen zu erhalten.",
    youSignAs: { artista: "Du unterschreibst als Künstler", agente: "Du unterschreibst als Agent", tagtales: "Du unterschreibst für Tag Tales", naito: "Du unterschreibst für Naito, das den Store betreibt" },
    version: "Textversion",
    fingerprint: "Fingerabdruck des Dokuments",
    status: "Gesammelte Unterschriften",
    notYet: "noch nicht unterschrieben",
    name: "Vor- und Nachname",
    accept: "Ich habe den Vertrag gelesen und nehme ihn an. Diese elektronische Unterschrift hat denselben Wert wie meine Unterschrift auf dem Dokument.",
    sign: "Vertrag unterschreiben",
    signing: "Wird unterschrieben…",
    done: "Unterschrift gespeichert. Du erhältst den vollständigen Vertrag, sobald alle unterschrieben haben.",
    already: "Du hast diesen Vertrag bereits unterschrieben.",
    pdf: "PDF herunterladen",
    pdfLater: "Das PDF kann heruntergeladen werden, sobald alle den Vertrag unterschrieben haben.",
    cancelled: "Dieser Vertrag wurde storniert.",
    error: "Die Unterschrift hat nicht geklappt",
  },
  ES: {
    seoTitle: "Firma del contrato",
    loading: "Cargando el contrato…",
    invalid: "Este enlace no es válido o ha caducado. Escribe a tagtales@brignole.ch para recibir uno nuevo.",
    youSignAs: { artista: "Firmas como artista", agente: "Firmas como agente", tagtales: "Firmas por Tag Tales", naito: "Firmas por Naito, que gestiona la tienda" },
    version: "Versión del texto",
    fingerprint: "Huella del documento",
    status: "Firmas recogidas",
    notYet: "aún sin firmar",
    name: "Nombre y apellidos",
    accept: "He leído el contrato y lo acepto. Esta firma electrónica tiene el mismo valor que mi firma en el documento.",
    sign: "Firmar el contrato",
    signing: "Firmando…",
    done: "Firma registrada. Recibirás el contrato completo cuando hayan firmado todos.",
    already: "Ya has firmado este contrato.",
    pdf: "Descargar el PDF",
    pdfLater: "El PDF se podrá descargar cuando todos hayan firmado el contrato.",
    cancelled: "Este contrato ha sido anulado.",
    error: "La firma no se ha completado",
  },
};

export default function PublicContractSign() {
  const { token = "" } = useParams();
  const { language: siteLanguage } = useI18n();
  const [params] = useSearchParams();
  // Il link dell'email porta la lingua di chi firma (?lang=fr): pagina e contratto si aprono in quella lingua.
  const urlLang = String(params.get("lang") || "").toLowerCase();
  const language = ["it", "en", "fr", "de", "es"].includes(urlLang) ? urlLang : String(siteLanguage).toLowerCase();
  const code = language.toUpperCase() as keyof typeof copy;
  const t = copy[code] || copy.EN;
  const [contract, setContract] = useState<ContractView | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "invalid">("loading");
  const [nome, setNome] = useState("");
  const [accetto, setAccetto] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = async () => {
    try {
      const res = await fetch(`/api/contracts/token/${encodeURIComponent(token)}`);
      if (!res.ok) return setState("invalid");
      setContract(await res.json());
      setState("ready");
    } catch {
      setState("invalid");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract || sending) return;
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/contracts/token/${encodeURIComponent(token)}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, accetto, documentoHash: contract.documentoHash }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ kind: "error", text: `${t.error}: ${body.error || res.status}` });
      } else {
        setMessage({ kind: "ok", text: t.done });
        await load();
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <PublicLayout>
      <SEO title={t.seoTitle} description={t.seoTitle} noIndex />
      <div className={`bg-[#F8F6F3] min-h-[calc(100vh-65px)] ${PAGE.GUTTER} ${PAGE.SECTION_Y}`}>
        <div className="max-w-3xl mx-auto w-full min-w-0 space-y-8">
          {state === "loading" && <p className="font-['Karla'] text-lg">{t.loading}</p>}
          {state === "invalid" && <p className="font-['Karla'] text-lg text-[#121212]">{t.invalid}</p>}
          {state === "ready" && contract && (
            <>
              <h1 className="font-['Shamgod'] uppercase text-[50px] md:text-[75px] leading-[0.9] tracking-normal text-[#121212]">
                {contract.titolo}
              </h1>
              <p className="font-['Karla'] font-bold uppercase tracking-wider text-sm text-[#FF4F00]">
                {t.youSignAs[contract.ruolo]}
              </p>

              <div className="bg-white border border-[#EAE3D9] rounded-xl p-5 md:p-8">
                <ContractText
                  testo={contract.testo}
                  traduzioni={contract.traduzioni}
                  legalLang={contract.linguaLegale}
                  language={String(language)}
                  className="font-['Karla'] text-base leading-relaxed whitespace-pre-wrap break-words text-[#121212]"
                />
              </div>

              <div className="font-['Karla'] text-sm text-[#59554E] space-y-1 break-words">
                <p>{t.version}: {contract.testoVersione}</p>
                <p>{t.fingerprint}: <span className="font-mono">{contract.documentoHash}</span></p>
                <p className="font-bold uppercase tracking-wider pt-3">{t.status}</p>
                {contract.firmatari.map((p) => (
                  <p key={p.ruolo}>
                    {p.ruolo}: {p.nome}{" "}
                    {contract.firme[p.ruolo]
                      ? `(${new Date(contract.firme[p.ruolo]!.firmatoAt).toLocaleString(localeFor(language))})`
                      : `(${t.notYet})`}
                  </p>
                ))}
              </div>

              {contract.stato === "annullato" && <p className="font-['Karla'] text-lg">{t.cancelled}</p>}

              {contract.stato !== "annullato" && contract.firmato && (
                <p className="font-['Karla'] text-lg text-[#121212]">{t.already}</p>
              )}

              {contract.stato !== "annullato" && !contract.firmato && (
                <form onSubmit={submit} className="bg-white border border-[#EAE3D9] rounded-xl p-5 md:p-8 space-y-5">
                  <label className="block">
                    <span className="block font-['Karla'] font-bold uppercase tracking-wider text-sm mb-2">{t.name}</span>
                    <input
                      type="text"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      autoComplete="name"
                      className="w-full bg-white border border-[#EAE3D9] rounded-xl px-4 py-3 font-['Karla'] focus:outline-none focus:ring-2 focus:ring-[#FF4F00]/20 focus:border-[#FF4F00]"
                    />
                  </label>
                  <label className="flex gap-3 items-start font-['Karla'] text-base">
                    <input type="checkbox" checked={accetto} onChange={(e) => setAccetto(e.target.checked)} className="mt-1" />
                    <span>{t.accept}</span>
                  </label>
                  <button
                    type="submit"
                    disabled={!accetto || !nome.trim() || sending}
                    className="font-['Karla'] font-bold uppercase tracking-wider bg-[#121212] text-white rounded-xl px-6 py-3 disabled:opacity-40"
                  >
                    {sending ? t.signing : t.sign}
                  </button>
                </form>
              )}

              {message && (
                <p className={`font-['Karla'] text-base ${message.kind === "ok" ? "text-green-700" : "text-red-700"}`}>{message.text}</p>
              )}

              {contract.stato === "firmato" ? (
                <a
                  href={`/api/contracts/token/${encodeURIComponent(token)}/pdf?lang=${encodeURIComponent(String(language))}`}
                  className="inline-block font-['Karla'] font-bold uppercase tracking-wider text-sm underline"
                >
                  {t.pdf}
                </a>
              ) : (
                <p className="font-['Karla'] text-sm text-[#59554E]">{t.pdfLater}</p>
              )}
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
