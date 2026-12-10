import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { collection, doc, getDoc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import ContractText from "../components/ContractText";
import { db } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";
import { isAdminRole, isAgentRole } from "../utils/roles";
import ImageUpload from "../components/ImageUpload";
import PreviewLinkPanel from "../components/PreviewLinkPanel";
import { buildPreviewUrl, generatePreviewToken } from "../utils/previewAccess";
import {
  OPERA_CATEGORIE,
  POD_SUPPORTI_STAMPA,
  inspectImageFile,
  validateMostraForSubmit,
  type OperaCategoria,
  type OperaDraft,
  type PodSupportoStampa,
} from "../utils/mostraValidation";

type ContractView = {
  id: string;
  stato?: string;
  testo?: string;
  documentoHash?: string;
  firmatari?: { ruolo: string; nome: string; email: string }[];
  firme?: Record<string, { nome?: string; firmatoAt?: string } | null>;
};

const inputClass = "w-full border border-[#EAE3D9] rounded-xl px-4 py-3 bg-white font-['Karla'] focus:outline-none focus:border-[#FF4F00]";

const INTRO_QUILL_MODULES = {
  toolbar: [["bold", "italic"], ["clean"]],
};

const INTRO_QUILL_FORMATS = ["bold", "italic"];

const DEFAULT_UNTITLED_TITLES = new Set([
  "nuova mostra",
  "new exhibition",
  "nouvelle exposition",
  "neue ausstellung",
  "nueva exposición",
]);

function normalizeDraftTitle(raw: unknown): string {
  const s = String(raw || "").trim();
  return DEFAULT_UNTITLED_TITLES.has(s.toLowerCase()) ? "" : s;
}

function exhibitionSlug(title: string, id: string) {
  const base = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `${base || "mostra"}-${id.slice(0, 6).toLowerCase()}`;
}

const emptyOpera = (): OperaDraft => ({
  titolo: "",
  anno: "",
  tecnica: "",
  categoria: "originale",
  immagine: "",
  prezzoNettoEur: "",
  titoloProdotto: "",
  descrizioneProdotto: "",
  supportiStampa: ["poster"],
});

export default function ExhibitionSheet() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, language } = useI18n();
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [formula, setFormula] = useState("");
  const [stato, setStato] = useState("bozza");
  const [note, setNote] = useState("");
  const [titolo, setTitolo] = useState("");
  const [sottotitolo, setSottotitolo] = useState("");
  const [testo, setTesto] = useState("");
  const [scrittoreId, setScrittoreId] = useState("");
  // L'agente aggiunge un artista nuovo da qui: la scheda writer si crea e si collega a lui da sola.
  const [newArtist, setNewArtist] = useState<{ open: boolean; nickname: string; nomeCompleto: string; email: string; busy: boolean; error: string }>({ open: false, nickname: "", nomeCompleto: "", email: "", busy: false, error: "" });
  const [template, setTemplate] = useState("first_line");
  const [videoUrl, setVideoUrl] = useState("");
  const [titoloEdizioni, setTitoloEdizioni] = useState("");
  const [testoStampe, setTestoStampe] = useState("");
  const [titoloAbbigliamento, setTitoloAbbigliamento] = useState("");
  const [cover, setCover] = useState("");
  const [tagImage, setTagImage] = useState("");
  const [immagineGrande, setImmagineGrande] = useState("");
  const [slug, setSlug] = useState("");
  const [previewToken, setPreviewToken] = useState("");
  const [published, setPublished] = useState(false);
  const [opere, setOpere] = useState<OperaDraft[]>([emptyOpera()]);
  const [editionTipo, setEditionTipo] = useState<"fissa" | "a_tempo">("fissa");
  const [tiratura, setTiratura] = useState<number | "">(20);
  const [fineVendita, setFineVendita] = useState("");
  const [libroModo, setLibroModo] = useState("nessuno");
  const [quota, setQuota] = useState<number | undefined>();
  const [quotaInput, setQuotaInput] = useState<number | "">("");
  const [archivio, setArchivio] = useState(false);
  const [adminUser, setAdminUser] = useState(false);
  const [bookProductId, setBookProductId] = useState("");
  const [piano, setPiano] = useState("");
  const [spedisce, setSpedisce] = useState<"agente" | "artista">("artista");
  const [dataPubblicazione, setDataPubblicazione] = useState("");
  const [writers, setWriters] = useState<{ id: string; label: string; email?: string; nome?: string }[]>([]);
  const [contractId, setContractId] = useState("");
  const [contract, setContract] = useState<ContractView | null>(null);
  const [artistaNome, setArtistaNome] = useState("");
  const [artistaEmail, setArtistaEmail] = useState("");
  const [signName, setSignName] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const locked = stato !== "bozza";
  // Dopo la generazione del contratto i contenuti restano fermi (le regole Firestore lo impongono):
  // il contratto firmato deve corrispondere a quello che va online.
  const contentLocked = locked || (!!contractId && !adminUser);

  useEffect(() => {
    if (!user || !id) return;
    const load = async () => {
      const [mostraSnap, userSnap] = await Promise.all([
        getDoc(doc(db, "mostre", id)),
        getDoc(doc(db, "users", user.uid)),
      ]);
      if (!mostraSnap.exists()) {
        setMissing(true);
        setLoading(false);
        return;
      }
      const data = mostraSnap.data();
      const agent = isAgentRole(userSnap.data()?.role);
      setAdminUser(isAdminRole(userSnap.data()?.role, user.email));
      setFormula(String(data.formula || (agent ? "agente" : "fai_da_te")));
      setStato(String(data.statoFlusso || "bozza"));
      setNote(String(data.noteRevisione || ""));
      setTitolo(normalizeDraftTitle(data.titolo));
      setSottotitolo(String(data.sottotitolo || ""));
      setTesto(String(data.testoIntroduttivo || data.testoMostra || ""));
      setScrittoreId(String(data.scrittoreId || ""));
      setTemplate(String(data.template || "first_line"));
      setVideoUrl(String(data.videoUrl || ""));
      setTitoloEdizioni(String(data.titoloEdizioni || ""));
      setTestoStampe(String(data.testoStampe || ""));
      setTitoloAbbigliamento(String(data.titoloAbbigliamento || ""));
      setCover(String(data.immagineCopertina || ""));
      setTagImage(String(data.tagImage || ""));
      setImmagineGrande(String(data.immagineGrande || ""));
      const nextSlug = String(data.slug || "") || exhibitionSlug(String(data.titolo || ""), id);
      const nextToken = String(data.previewToken || "") || generatePreviewToken();
      setSlug(nextSlug);
      setPreviewToken(nextToken);
      setPublished(data.published === true);
      if (!data.slug || !data.previewToken) {
        await updateDoc(doc(db, "mostre", id), {
          ...(data.slug ? {} : { slug: nextSlug }),
          ...(data.previewToken ? {} : { previewToken: nextToken, previewTokenCreatedAt: new Date().toISOString() }),
        });
      }
      setOpere(Array.isArray(data.opereContratto) && data.opereContratto.length ? data.opereContratto : [emptyOpera()]);
      if (data.edizioneLimitata?.tipo === "a_tempo") setEditionTipo("a_tempo");
      if (data.edizioneLimitata?.tiratura) setTiratura(data.edizioneLimitata.tiratura);
      setFineVendita(String(data.edizioneLimitata?.fineVendita || ""));
      setLibroModo(String(data.libro?.modalita || "nessuno"));
      setQuota(typeof data.libro?.quotaTagTalesEur === "number" ? data.libro.quotaTagTalesEur : undefined);
      setQuotaInput(typeof data.libro?.quotaTagTalesEur === "number" ? data.libro.quotaTagTalesEur : "");
      setArchivio(data.archivioDopoFine === true);
      setBookProductId(String(data.libro?.fourthwallProductId || ""));
      setPiano(String(data.pianoComunicazione || ""));
      setSpedisce(data.spedisce === "agente" ? "agente" : "artista");
      setDataPubblicazione(String(data.dataPubblicazione || "").slice(0, 10));
      setContractId(String(data.contrattoMostraId || ""));

      // L'admin vede tutti i writer: prima la lista era vuota e il menu sembrava non funzionare.
      const admin = isAdminRole(userSnap.data()?.role, user.email);
      const writerQuery = admin
        ? collection(db, "scrittori")
        : agent
          ? query(collection(db, "scrittori"), where("agenteId", "==", user.uid))
          : query(collection(db, "scrittori"), where("uid", "==", user.uid));
      const writerSnap = await getDocs(writerQuery);
      const list = writerSnap.docs.map((item) => {
        const row = item.data();
        return {
          id: item.id,
          label: String(row.nickname || row.nomeCompleto || item.id),
          email: String(row.emailContatto || ""),
          nome: String(row.nomeCompleto || row.nickname || ""),
        };
      });
      list.sort((x, y) => x.label.localeCompare(y.label));
      setWriters(list);
      if (!data.scrittoreId && list.length === 1) setScrittoreId(list[0].id);
      setLoading(false);
    };
    load().catch(() => {
      setMissing(true);
      setLoading(false);
    });
  }, [user, id]);

  useEffect(() => {
    if (!contractId) return;
    authFetch(`/api/contracts/${contractId}`)
      .then(async (res) => (res.ok ? res.json() : null))
      .then((body) => body && setContract(body))
      .catch(() => setContract(null));
  }, [contractId]);

  const draft = () => ({
    titolo,
    testoIntroduttivo: testo,
    scrittoreId,
    template,
    immagineCopertina: cover,
    pianoComunicazione: piano,
    spedisce,
    dataPubblicazione,
    libro: { modalita: libroModo },
    edizioneLimitata: { tipo: editionTipo, tiratura, fineVendita },
    opereContratto: opere,
  });

  const save = async () => {
    if (!id || contentLocked) return;
    setBusy(true);
    setMessage("");
    try {
      // Campi del libro con percorso puntato: la quota Tag Tales resta intatta (la fissa solo l'admin).
      const libro: Record<string, unknown> = {
        "libro.modalita": libroModo,
        "libro.fourthwallProductId": bookProductId || "",
      };
      if (adminUser && quotaInput !== "") libro["libro.quotaTagTalesEur"] = Number(quotaInput);
      const nextSlug = slug || exhibitionSlug(titolo, id);
      const nextToken = previewToken || generatePreviewToken();
      if (nextSlug !== slug) setSlug(nextSlug);
      if (nextToken !== previewToken) setPreviewToken(nextToken);
      await updateDoc(doc(db, "mostre", id), {
        ...libro,
        archivioDopoFine: archivio,
        titolo,
        sottotitolo,
        testoIntroduttivo: testo,
        testoMostra: "",
        titoloEdizioni,
        testoStampe,
        titoloAbbigliamento,
        videoUrl: videoUrl.trim(),
        scrittoreId,
        template,
        immagineCopertina: cover,
        tagImage,
        immagineGrande,
        slug: nextSlug,
        previewToken: nextToken,
        opereContratto: opere.map((opera) => ({
          titolo: opera.titolo || "",
          anno: opera.anno || "",
          tecnica: opera.tecnica || "",
          categoria: opera.categoria,
          immagine: opera.immagine || "",
          piena: opera.categoria === "pod_grandi_formati" && opera.piena === true,
          ...(opera.categoria !== "originale"
            ? {
                titoloProdotto: (opera.titoloProdotto || opera.titolo || "").trim(),
                descrizioneProdotto: (opera.descrizioneProdotto || "").trim(),
              }
            : {}),
          ...(opera.categoria === "pod_grandi_formati"
            ? { supportiStampa: Array.isArray(opera.supportiStampa) ? opera.supportiStampa : [] }
            : {}),
          ...(opera.titoloProdottoEn ? { titoloProdottoEn: opera.titoloProdottoEn } : {}),
          ...(opera.descrizioneProdottoEn ? { descrizioneProdottoEn: opera.descrizioneProdottoEn } : {}),
          ...(opera.prodottoStoreId ? { prodottoStoreId: opera.prodottoStoreId } : {}),
          ...(opera.prodottoStoreSlug ? { prodottoStoreSlug: opera.prodottoStoreSlug } : {}),
          ...(Array.isArray(opera.prodottiStore) && opera.prodottiStore.length ? { prodottiStore: opera.prodottiStore } : {}),
          // Misure lette nel browser: servono a riaprire la scheda senza rifare il controllo; il server le rimisura all'invio.
          ...(typeof opera.latoLungo === "number" ? { latoLungo: opera.latoLungo } : {}),
          ...(typeof opera.png === "boolean" ? { png: opera.png } : {}),
          ...(opera.prezzoNettoEur !== "" && opera.prezzoNettoEur !== undefined
            ? { prezzoNettoEur: Number(opera.prezzoNettoEur) }
            : {}),
        })),
        edizioneLimitata:
          editionTipo === "fissa"
            ? { tipo: "fissa", tiratura: Number(tiratura) }
            : { tipo: "a_tempo", fineVendita },
        pianoComunicazione: piano,
        spedisce,
        dataPubblicazione,
        updatedAt: new Date().toISOString(),
      });
      if (adminUser && quotaInput !== "") setQuota(Number(quotaInput));
      setMessage(t("mostraSheet.saved"));
    } catch (error) {
      console.error(error);
      setMessage(t("mostraSheet.saveError"));
    } finally {
      setBusy(false);
    }
  };

  const checkImages = async () => {
    const next = [...opere];
    for (let i = 0; i < next.length; i += 1) {
      if (!next[i].immagine) continue;
      if (next[i].categoria === "originale") continue;
      try {
        const inspected = await inspectImageFile(String(next[i].immagine));
        next[i] = { ...next[i], latoLungo: inspected.latoLungo, png: inspected.png };
      } catch {
        next[i] = { ...next[i], latoLungo: 0, png: false };
      }
    }
    setOpere(next);
    return next;
  };

  const createArtist = async () => {
    setNewArtist((s) => ({ ...s, busy: true, error: "" }));
    try {
      const res = await authFetch("/api/agente/artisti", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: newArtist.nickname, nomeCompleto: newArtist.nomeCompleto, email: newArtist.email }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const key =
          body.code === "altro_agente"
            ? "mostraSheet.newArtistOtherAgent"
            : body.code === "nome_esistente"
              ? "agentWriters.addNameExists"
              : body.code === "esiste"
                ? "mostraSheet.newArtistExists"
                : "mostraSheet.newArtistError";
        setNewArtist((s) => ({ ...s, busy: false, error: t(key) }));
        return;
      }
      if (body.invito) {
        setNewArtist({ open: false, nickname: "", nomeCompleto: "", email: "", busy: false, error: "" });
        setMessage(t("mostraSheet.newArtistInvited"));
        return;
      }
      const row = { id: String(body.id), label: newArtist.nickname, email: newArtist.email.toLowerCase(), nome: newArtist.nomeCompleto };
      setWriters((list) => (list.some((w) => w.id === row.id) ? list : [...list, row].sort((x, y) => x.label.localeCompare(y.label))));
      setScrittoreId(row.id);
      setArtistaNome(newArtist.nomeCompleto);
      setArtistaEmail(newArtist.email.toLowerCase());
      setNewArtist({ open: false, nickname: "", nomeCompleto: "", email: "", busy: false, error: "" });
    } catch {
      setNewArtist((s) => ({ ...s, busy: false, error: t("mostraSheet.newArtistError") }));
    }
  };

  const generateContract = async () => {
    if (!id) return;
    const writer = writers.find((item) => item.id === scrittoreId);
    const nome = artistaNome || writer?.nome || "";
    const email = artistaEmail || writer?.email || "";
    if (!nome || !email) {
      setMessage(t("mostraSheet.needArtist"));
      return;
    }
    if (libroModo !== "nessuno" && typeof quota !== "number") {
      setMessage(t("mostraSheet.needBookFee"));
      return;
    }
    // Il contratto fotografa la scheda: si controlla prima di generarlo, perche' dopo non si modifica.
    const withImagesBefore = await checkImages();
    const problems = validateMostraForSubmit({ ...draft(), opereContratto: withImagesBefore });
    setErrors(problems);
    if (problems.length) return;
    setBusy(true);
    setMessage("");
    try {
      await save();
      const res = await authFetch(`/api/contracts/mostra/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artistaNome: nome, artistaEmail: email }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (Array.isArray(body.problemi) && body.problemi.length) setErrors(body.problemi);
        setMessage(body.code === "non_collegato" ? t("mostraSheet.notLinked") : body.error || t("mostraSheet.contractError"));
        return;
      }
      setContractId(body.id);
      setMessage(t("mostraSheet.contractReady"));
    } finally {
      setBusy(false);
    }
  };

  const signContract = async () => {
    if (!contract?.id || !contract.documentoHash) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await authFetch(`/api/contracts/${contract.id}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: signName,
          accetto: accepted,
          documentoHash: contract.documentoHash,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(body.error || t("mostraSheet.signError"));
        return;
      }
      const fresh = await authFetch(`/api/contracts/${contract.id}`);
      if (fresh.ok) setContract(await fresh.json());
      setMessage(t("mostraSheet.signed"));
    } finally {
      setBusy(false);
    }
  };

  const sendShow = async () => {
    if (!id) return;
    setBusy(true);
    setMessage("");
    const withImages = await checkImages();
    const found = validateMostraForSubmit({ ...draft(), opereContratto: withImages });
    setErrors(found);
    if (found.length) {
      setBusy(false);
      return;
    }
    if (formula === "agente" && contract?.stato !== "pronto_per_invio" && contract?.stato !== "firmato") {
      setMessage(t("mostraSheet.needContract"));
      setBusy(false);
      return;
    }
    if (formula === "fai_da_te" && (!accepted || !signName.trim())) {
      setMessage(t("mostraSheet.needConfirm"));
      setBusy(false);
      return;
    }
    try {
      if (!contentLocked) await save();
      if (formula === "fai_da_te") {
        // Fai da te: l'invio passa dal server, che registra la conferma dell'elenco delle opere
        // come allegato del contratto artista (data, ora, indirizzo, impronta del documento).
        const res = await authFetch(`/api/mostre/${id}/invia-fai-da-te`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nome: signName.trim(), accetto: accepted }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setMessage(data?.code === "quadro" ? t("mostraSheet.needQuadro") : data?.error || t("mostraSheet.sendError"));
          return;
        }
      } else {
        const now = new Date().toISOString();
        await updateDoc(doc(db, "mostre", id), {
          statoFlusso: "inviata",
          inviataAt: now,
          updatedAt: now,
        });
      }
      setStato("inviata");
      setMessage(t("mostraSheet.sent"));
    } catch (error) {
      console.error(error);
      setMessage(t("mostraSheet.sendError"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="font-['Karla']">{t("common.loading")}</p>;
  if (missing) return <p className="font-['Karla']">{t("myExhibitions.missing")}</p>;

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <Link to="/app/mostre" className="text-xs font-bold uppercase tracking-wider text-[#FF4F00]">
        {t("myExhibitions.back")}
      </Link>

      <section className="bg-white border border-[#EAE3D9] rounded-3xl p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("mostraSheet.flow")}</p>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
          <li>1. {t("mostraSheet.stepDraft")} — {t(`myExhibitions.status.${stato}`)}</li>
          {formula === "agente" && <li>2. {t("mostraSheet.stepContract")}</li>}
          {formula === "agente" && (
            <li>
              3. {t("mostraSheet.stepSigns")} — {contract?.stato ? t(`mostraSheet.contractStatus.${contract.stato}`, contract.stato) : "—"}
              {contract?.firme &&
                Object.entries(contract.firme)
                  .filter(([, value]) => value)
                  .map(([role]) => ` · ${role}`)
                  .join("")}
            </li>
          )}
          <li>4. {t("mostraSheet.stepSend")}</li>
          <li>5. {contentLocked ? t("mostraSheet.readOnly") : t("mostraSheet.stillEditable")}</li>
        </ol>
        {note && <p className="text-sm text-[#FF4F00]">{t("mostraSheet.revision")}: {note}</p>}
        {formula === "agente" && !locked && !contractId && (
          <div className="flex flex-col md:flex-row gap-3">
            <input className={`${inputClass} md:flex-1 md:min-w-0`} placeholder={t("mostraSheet.artistName")} value={artistaNome} onChange={(e) => setArtistaNome(e.target.value)} />
            <input className={`${inputClass} md:flex-1 md:min-w-0`} placeholder={t("mostraSheet.artistEmail")} value={artistaEmail} onChange={(e) => setArtistaEmail(e.target.value)} />
            <button type="button" disabled={busy} onClick={generateContract} className="bg-[#121212] text-white font-bold uppercase tracking-wider rounded-full px-6 py-3 whitespace-nowrap shrink-0">
              {t("mostraSheet.generate")}
            </button>
          </div>
        )}
        {contract?.testo && (
          <div className="space-y-3">
            <ContractText
              testo={contract.testo}
              traduzioni={(contract as { traduzioni?: Record<string, string> }).traduzioni}
              legalLang={(contract as { linguaLegale?: string }).linguaLegale}
              language={String(language)}
              className="max-h-80 overflow-auto whitespace-pre-wrap font-['Karla'] text-sm bg-[#F2EEE8] p-4 rounded-2xl"
            />
            {formula === "agente" && !contract.firme?.agente && !locked && (
              <div className="flex flex-col md:flex-row gap-3 items-center">
                <input className={inputClass} placeholder={t("mostraSheet.signName")} value={signName} onChange={(e) => setSignName(e.target.value)} />
                <label className="flex items-center gap-2 text-sm font-bold uppercase">
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                  {t("mostraSheet.accept")}
                </label>
                <button type="button" disabled={busy || !accepted || !signName.trim()} onClick={signContract} className="bg-[#FF4F00] text-white font-bold uppercase tracking-wider rounded-full px-6 py-3 whitespace-nowrap shrink-0">
                  {t("mostraSheet.sign")}
                </button>
              </div>
            )}
          </div>
        )}
        {formula === "fai_da_te" && !locked && (
          <div className="space-y-3 bg-[#F2EEE8] rounded-2xl p-4">
            <p className="text-sm">{t("mostraSheet.confirmIntro")}</p>
            <div className="flex flex-col md:flex-row gap-3 md:items-center">
              <input className={inputClass} placeholder={t("mostraSheet.signName")} value={signName} onChange={(e) => setSignName(e.target.value)} />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                {t("mostraSheet.confirmWorks")}
              </label>
            </div>
          </div>
        )}
        {!locked && (
          <button type="button" disabled={busy} onClick={sendShow} className="bg-[#FF4F00] text-white font-bold uppercase tracking-wider rounded-full px-6 py-3 whitespace-nowrap shrink-0">
            {t("mostraSheet.send")}
          </button>
        )}
        {message && <p className="text-sm">{message}</p>}
        {errors.length > 0 && (
          <ul className="text-sm text-red-700 list-disc pl-5">
            {errors.map((error) => {
              const [kind, rest] = error.split(":");
              const label =
                kind === "count"
                  ? t("mostraSheet.badCount", { category: t(`mostraSheet.categories.${rest}`) })
                  : kind === "field"
                    ? t("mostraSheet.missingField", { field: t(`mostraSheet.fieldNames.${rest}`, rest) })
                    : t(`mostraSheet.workErrors.${kind}`, { index: Number(rest) + 1 });
              return <li key={error}>{label}</li>;
            })}
          </ul>
        )}
      </section>

      <header>
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] uppercase">{titolo || t("myExhibitions.untitled")}</h1>
      </header>

      {slug && previewToken && !published && stato !== "pubblicata" && (
        <div className="space-y-3">
          <PreviewLinkPanel
            type="exhibition"
            slug={slug}
            previewToken={previewToken}
            published={false}
            onRegenerateToken={async (newToken) => {
              setPreviewToken(newToken);
              if (id) await updateDoc(doc(db, "mostre", id), { previewToken: newToken, previewTokenCreatedAt: new Date().toISOString() });
            }}
          />
          <a
            href={buildPreviewUrl("exhibition", slug, previewToken)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex font-bold uppercase tracking-wider text-sm text-[#FF4F00]"
          >
            {t("mostraSheet.openPreview")}
          </a>
        </div>
      )}

      <fieldset disabled={contentLocked} className="space-y-6 disabled:opacity-80">
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.titleField")}</span>
          <input className={inputClass} placeholder={t("myExhibitions.untitled")} value={titolo} onChange={(e) => setTitolo(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.subtitleField")}</span>
          <input className={inputClass} value={sottotitolo} onChange={(e) => setSottotitolo(e.target.value)} />
        </label>
        <div className="block space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider block">{t("mostraSheet.intro")}</span>
          <p className="text-xs text-[#59554E]">{t("mostraSheet.introHint")}</p>
          <div className="exhibition-intro-quill bg-white border border-[#EAE3D9] rounded-xl overflow-hidden font-['Karla']">
            <ReactQuill
              theme="snow"
              value={testo}
              onChange={setTesto}
              readOnly={contentLocked}
              modules={INTRO_QUILL_MODULES}
              formats={INTRO_QUILL_FORMATS}
            />
          </div>
        </div>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.writer")}</span>
          <select className={inputClass} value={scrittoreId} onChange={(e) => setScrittoreId(e.target.value)}>
            <option value="">{t("mostraSheet.pickWriter")}</option>
            {writers.map((writer) => (
              <option key={writer.id} value={writer.id}>{writer.label}</option>
            ))}
          </select>
          {!loading && writers.length === 0 && formula !== "agente" && (
            <span className="mt-1 block text-xs text-[#59554E]">{t("mostraSheet.noWriters")}</span>
          )}
        </label>
        {formula === "agente" && !locked && (
          <div className="rounded-2xl border border-dashed border-[#EAE3D9] p-4 space-y-3">
            {!newArtist.open ? (
              <button type="button" onClick={() => setNewArtist((s) => ({ ...s, open: true }))} className="text-sm font-bold uppercase tracking-wider underline">
                {t("mostraSheet.newArtist")}
              </button>
            ) : (
              <>
                <p className="text-sm text-[#59554E]">{t("mostraSheet.newArtistHint")}</p>
                <p className="text-sm font-bold text-[#121212] bg-[#FF4F00]/10 border border-[#FF4F00]/30 rounded-2xl px-4 py-3 leading-relaxed">
                  {t("agentWriters.addEmailWarning")}
                </p>
                <div className="grid gap-3 md:grid-cols-3">
                  <input className={inputClass} placeholder={t("mostraSheet.newArtistNick")} value={newArtist.nickname} onChange={(e) => setNewArtist((s) => ({ ...s, nickname: e.target.value }))} />
                  <input className={inputClass} placeholder={t("mostraSheet.artistName")} value={newArtist.nomeCompleto} onChange={(e) => setNewArtist((s) => ({ ...s, nomeCompleto: e.target.value }))} />
                  <input type="email" className={inputClass} placeholder={t("mostraSheet.artistEmail")} value={newArtist.email} onChange={(e) => setNewArtist((s) => ({ ...s, email: e.target.value }))} />
                </div>
                {newArtist.error && <p className="text-sm text-red-700">{newArtist.error}</p>}
                <div className="flex gap-3">
                  <button type="button" disabled={newArtist.busy || !newArtist.nickname || !newArtist.nomeCompleto || !newArtist.email} onClick={createArtist} className="bg-[#121212] text-white font-bold uppercase tracking-wider rounded-full px-5 py-2 text-sm disabled:opacity-50">
                    {t("mostraSheet.newArtistSave")}
                  </button>
                  <button type="button" onClick={() => setNewArtist({ open: false, nickname: "", nomeCompleto: "", email: "", busy: false, error: "" })} className="text-sm font-bold uppercase tracking-wider">
                    {t("myExhibitions.deleteCancel")}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.template")}</span>
          <select className={inputClass} value={template} onChange={(e) => setTemplate(e.target.value)}>
            <option value="first_line">{t("mostraSheet.templates.first_line")}</option>
            <option value="classica">{t("mostraSheet.templates.classica")}</option>
            <option value="galleria">{t("mostraSheet.templates.galleria")}</option>
            <option value="racconto">{t("mostraSheet.templates.racconto")}</option>
          </select>
        </label>
        {template === "first_line" && (
          <>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.video")}</span>
              <input className={inputClass} disabled={contentLocked} value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
            </label>
            <ImageUpload label={t("mostraSheet.tag")} value={tagImage} onChange={setTagImage} folder="mostre" hideMediaPicker />
            <p className="-mt-4 text-xs text-[#59554E]">{t("mostraSheet.tagHint")}</p>
            <ImageUpload label={t("mostraSheet.bigImage")} value={immagineGrande} onChange={setImmagineGrande} folder="mostre" hideMediaPicker />
            <p className="-mt-4 text-xs text-[#59554E]">{t("mostraSheet.bigImageHint")}</p>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.editionTitle")}</span>
              <input className={inputClass} disabled={contentLocked} value={titoloEdizioni} onChange={(e) => setTitoloEdizioni(e.target.value)} />
              <span className="mt-1 block text-xs text-[#59554E]">{t("mostraSheet.editionTitleHint")}</span>
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.printsText")}</span>
              <textarea className={`${inputClass} min-h-[100px]`} disabled={contentLocked} value={testoStampe} onChange={(e) => setTestoStampe(e.target.value)} />
              <span className="mt-1 block text-xs text-[#59554E]">{t("mostraSheet.printsTextHint")}</span>
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.apparelTitle")}</span>
              <input className={inputClass} disabled={contentLocked} value={titoloAbbigliamento} onChange={(e) => setTitoloAbbigliamento(e.target.value)} />
              <span className="mt-1 block text-xs text-[#59554E]">{t("mostraSheet.apparelTitleHint")}</span>
            </label>
          </>
        )}
        <ImageUpload label={t("mostraSheet.cover")} value={cover} onChange={setCover} folder="mostre" hideMediaPicker />
        <p className="-mt-4 text-xs text-[#59554E]">{t("mostraSheet.coverHint")}</p>
        <div className="space-y-4">
          {opere.map((opera, index) => (
            <div key={index} className="border border-[#EAE3D9] rounded-3xl p-4 space-y-3 bg-white">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  className={inputClass}
                  placeholder={t("mostraSheet.workTitle")}
                  value={opera.titolo}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setOpere(opere.map((item, i) => {
                      if (i !== index) return item;
                      const syncProductTitle = !item.titoloProdotto || item.titoloProdotto === item.titolo;
                      return { ...item, titolo: nextTitle, ...(syncProductTitle ? { titoloProdotto: nextTitle } : {}) };
                    }));
                  }}
                />
                <input className={inputClass} placeholder={t("mostraSheet.year")} value={opera.anno || ""} onChange={(e) => setOpere(opere.map((item, i) => i === index ? { ...item, anno: e.target.value } : item))} />
                <input className={inputClass} placeholder={t("mostraSheet.technique")} value={opera.tecnica || ""} onChange={(e) => setOpere(opere.map((item, i) => i === index ? { ...item, tecnica: e.target.value } : item))} />
                <select className={inputClass} value={opera.categoria} onChange={(e) => setOpere(opere.map((item, i) => i === index ? { ...item, categoria: e.target.value as OperaCategoria } : item))}>
                  {OPERA_CATEGORIE.map((categoria) => (
                    <option key={categoria} value={categoria}>{t(`mostraSheet.categories.${categoria}`)}</option>
                  ))}
                </select>
                {opera.categoria === "edizione_limitata" && (
                  <input className={inputClass} type="number" placeholder={t("mostraSheet.netPrice")} value={opera.prezzoNettoEur} onChange={(e) => setOpere(opere.map((item, i) => i === index ? { ...item, prezzoNettoEur: e.target.value === "" ? "" : Number(e.target.value) } : item))} />
                )}
                {opera.categoria === "pod_grandi_formati" && (
                  <label className="flex items-center gap-2 text-sm font-bold">
                    <input type="checkbox" checked={opera.piena === true} onChange={(e) => setOpere(opere.map((item, i) => i === index ? { ...item, piena: e.target.checked } : item))} />
                    {t("mostraSheet.fullPage")}
                  </label>
                )}
              </div>
              {opera.categoria !== "originale" && (
                <div className="space-y-3 rounded-2xl bg-[#F2EEE8] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("mostraSheet.storeSection")}</p>
                  <input
                    className={inputClass}
                    placeholder={t("mostraSheet.productTitle")}
                    value={opera.titoloProdotto ?? opera.titolo ?? ""}
                    onChange={(e) => setOpere(opere.map((item, i) => i === index ? { ...item, titoloProdotto: e.target.value } : item))}
                  />
                  <textarea
                    className={`${inputClass} min-h-[90px]`}
                    placeholder={t("mostraSheet.productDescription")}
                    value={opera.descrizioneProdotto || ""}
                    onChange={(e) => setOpere(opere.map((item, i) => i === index ? { ...item, descrizioneProdotto: e.target.value } : item))}
                  />
                  <p className="text-xs text-[#59554E]">{t("mostraSheet.productDescriptionHint")}</p>
                  {opera.categoria === "pod_grandi_formati" && (
                    <div className="space-y-2">
                      <span className="block text-xs font-bold uppercase tracking-wider">{t("mostraSheet.printSupportsLabel")}</span>
                      <div className="flex flex-wrap gap-4">
                        {POD_SUPPORTI_STAMPA.map((supporto: PodSupportoStampa) => {
                          const current = Array.isArray(opera.supportiStampa) ? opera.supportiStampa : [];
                          const checked = current.includes(supporto);
                          return (
                            <label key={supporto} className="flex items-center gap-2 text-sm font-bold">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const nextSupports = e.target.checked
                                    ? Array.from(new Set([...current, supporto]))
                                    : current.filter((item) => item !== supporto);
                                  setOpere(opere.map((item, i) => i === index ? { ...item, supportiStampa: nextSupports } : item));
                                }}
                              />
                              {t(`mostraSheet.supports.${supporto}`)}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {opera.categoria === "pod_abbigliamento" && (
                    <p className="text-xs font-bold text-[#59554E]">{t("mostraSheet.apparelSupportsNote")}</p>
                  )}
                </div>
              )}
              <ImageUpload label={t("mostraSheet.workImage")} value={opera.immagine || ""} onChange={(url) => setOpere(opere.map((item, i) => i === index ? { ...item, immagine: url, latoLungo: undefined, png: undefined } : item))} folder="mostre" hideMediaPicker original />
              {opere.length > 1 && !contentLocked && (
                <button type="button" className="text-xs font-bold uppercase text-red-700" onClick={() => setOpere(opere.filter((_, i) => i !== index))}>
                  {t("mostraSheet.removeWork")}
                </button>
              )}
            </div>
          ))}
          {!contentLocked && (
            <button type="button" className="font-bold uppercase tracking-wider text-sm" onClick={() => setOpere([...opere, emptyOpera()])}>
              {t("mostraSheet.addWork")}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.edition")}</span>
            <select className={inputClass} value={editionTipo} onChange={(e) => setEditionTipo(e.target.value as "fissa" | "a_tempo")}>
              <option value="fissa">{t("mostraSheet.fixed")}</option>
              <option value="a_tempo">{t("mostraSheet.timed")}</option>
            </select>
          </label>
          {editionTipo === "fissa" ? (
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.run")}</span>
              <input className={inputClass} type="number" min={20} max={100} value={tiratura} onChange={(e) => setTiratura(e.target.value === "" ? "" : Number(e.target.value))} />
            </label>
          ) : (
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.endDate")}</span>
              <input className={inputClass} type="date" value={fineVendita.slice(0, 10)} onChange={(e) => setFineVendita(e.target.value)} />
            </label>
          )}
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.book")}</span>
            <select className={inputClass} value={libroModo} onChange={(e) => setLibroModo(e.target.value)}>
              <option value="nessuno">{t("templates.bookMode.nessuno")}</option>
              <option value="spedito">{t("templates.bookMode.spedito")}</option>
              <option value="stampa_su_richiesta">{t("templates.bookMode.stampa_su_richiesta")}</option>
            </select>
          </label>
          {adminUser ? (
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.bookFee")} (EUR)</span>
              <input className={inputClass} type="number" min={0} step="0.01" value={quotaInput} onChange={(e) => setQuotaInput(e.target.value === "" ? "" : Number(e.target.value))} />
            </label>
          ) : (
            <p className="text-sm self-end">
              {t("mostraSheet.bookFee")}: {typeof quota === "number" ? `${quota} EUR` : t("mostraSheet.feePending")}
            </p>
          )}
          <label className="block md:col-span-2 space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider block">{t("mostraSheet.plan")}</span>
            <p className="text-xs text-[#59554E] leading-relaxed">{t("mostraSheet.planHint")}</p>
            <textarea
              className={inputClass}
              rows={3}
              value={piano}
              placeholder={t("mostraSheet.planPlaceholder")}
              onChange={(e) => setPiano(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.ships")}</span>
            <select className={inputClass} value={spedisce} onChange={(e) => setSpedisce(e.target.value as "agente" | "artista")}>
              <option value="agente">{t("mostraSheet.byAgent")}</option>
              <option value="artista">{t("mostraSheet.byArtist")}</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider">{t("mostraSheet.publishDate")}</span>
            <input className={inputClass} type="date" value={dataPubblicazione} onChange={(e) => setDataPubblicazione(e.target.value)} />
          </label>
          <label className="flex items-start gap-3 md:col-span-2 text-sm">
            <input type="checkbox" className="mt-1" checked={archivio} onChange={(e) => setArchivio(e.target.checked)} />
            <span>{t("mostraSheet.archive")}</span>
          </label>
        </div>
        {!contentLocked && (
          <button type="button" disabled={busy} onClick={save} className="bg-[#121212] text-white font-bold uppercase tracking-wider rounded-full px-6 py-3">
            {t("common.save")}
          </button>
        )}
      </fieldset>
    </div>
  );
}
