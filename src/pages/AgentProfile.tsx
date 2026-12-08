import React, { useEffect, useState } from "react";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import ImageUpload from "../components/ImageUpload";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";

type Fiscali = {
  codiceFiscaleOIva?: string;
  indirizzo?: string;
  iban?: string;
  intestatario?: string;
};

const inputClass =
  "w-full border border-[#EAE3D9] rounded-xl px-4 py-3 bg-white font-['Karla'] focus:outline-none focus:border-[#FF4F00]";

export default function AgentProfile() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [nome, setNome] = useState("");
  const [nomeRealta, setNomeRealta] = useState("");
  const [paese, setPaese] = useState("");
  const [citta, setCitta] = useState("");
  const [telefono, setTelefono] = useState("");
  const [linkInstagram, setLinkInstagram] = useState("");
  const [fiscali, setFiscali] = useState<Fiscali>({});
  const [stato, setStato] = useState("");
  // Scheda pubblica (pagina Agenti): immagine, presentazione e contatti scelti dall'agente.
  const [immagine, setImmagine] = useState("");
  const [bio, setBio] = useState("");
  const [emailPubblica, setEmailPubblica] = useState("");
  const [sito, setSito] = useState("");
  const [visibile, setVisibile] = useState(false);
  const [disponibilePerAltri, setDisponibilePerAltri] = useState(true);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "agenti", user.uid)).then((snap) => {
      if (!snap.exists()) {
        setMissing(true);
      } else {
        const data = snap.data();
        setNome(data.nome || "");
        setNomeRealta(data.nomeRealta || "");
        setPaese(data.paese || "");
        setCitta(data.citta || "");
        setTelefono(data.telefono || "");
        setLinkInstagram(data.linkInstagram || "");
        setFiscali(data.datiFiscali || {});
        setStato(data.stato || "");
      }
      getDoc(doc(db, "agenti_pubblici", user.uid)).then((pub) => {
        const p = pub.data() || {};
        setImmagine(p.immagine || "");
        setBio(p.bio || "");
        setEmailPubblica(p.emailPubblica || "");
        setSito(p.sito || "");
        setVisibile(Boolean(p.visibile));
        const rawAvail = p.disponibilePerAltriArtisti ?? snap.data()?.disponibilePerAltriArtisti;
        setDisponibilePerAltri(rawAvail !== false);
        if (p.instagram && !snap.data()?.linkInstagram) setLinkInstagram(p.instagram);
      }).catch(() => {}).finally(() => setLoading(false));
    });
  }, [user]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || missing) return;
    setSaving(true);
    setMessage("");
    try {
      await updateDoc(doc(db, "agenti", user.uid), {
        nome,
        nomeRealta,
        paese,
        citta,
        telefono,
        linkInstagram,
        disponibilePerAltriArtisti: disponibilePerAltri,
        datiFiscali: {
          codiceFiscaleOIva: fiscali.codiceFiscaleOIva || "",
          indirizzo: fiscali.indirizzo || "",
          iban: fiscali.iban || "",
          intestatario: fiscali.intestatario || "",
        },
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, "agenti_pubblici", user.uid), {
        uid: user.uid,
        nome,
        realta: nomeRealta,
        paese,
        citta,
        immagine,
        bio: bio.slice(0, 600),
        emailPubblica: emailPubblica.trim(),
        instagram: linkInstagram.trim(),
        sito: sito.trim(),
        disponibilePerAltriArtisti: disponibilePerAltri,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setMessage(t("agentProfile.saved"));
    } catch (err) {
      console.error(err);
      setMessage(t("agentProfile.saveError"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="font-['Karla']">{t("common.loading")}</p>;

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <header>
        <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">
          {t("agentProfile.title")}
        </h1>
        <p className="text-[#59554E] text-lg mt-4">{t("agentProfile.subtitle")}</p>
      </header>
      {missing ? (
        <p className="text-[#59554E]">{t("agentProfile.missing")}</p>
      ) : (
        <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.name")}</span>
            <input className={inputClass} value={nome} onChange={(e) => setNome(e.target.value)} required />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.reality")}</span>
            <input className={inputClass} value={nomeRealta} onChange={(e) => setNomeRealta(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.country")}</span>
            <input className={inputClass} value={paese} onChange={(e) => setPaese(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.city")}</span>
            <input className={inputClass} value={citta} onChange={(e) => setCitta(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.phone")}</span>
            <input className={inputClass} value={telefono} onChange={(e) => setTelefono(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.instagram")}</span>
            <input className={inputClass} value={linkInstagram} onChange={(e) => setLinkInstagram(e.target.value)} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.taxId")}</span>
            <input className={inputClass} value={fiscali.codiceFiscaleOIva || ""} onChange={(e) => setFiscali({ ...fiscali, codiceFiscaleOIva: e.target.value })} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.address")}</span>
            <input className={inputClass} value={fiscali.indirizzo || ""} onChange={(e) => setFiscali({ ...fiscali, indirizzo: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.iban")}</span>
            <input className={inputClass} value={fiscali.iban || ""} onChange={(e) => setFiscali({ ...fiscali, iban: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.holder")}</span>
            <input className={inputClass} value={fiscali.intestatario || ""} onChange={(e) => setFiscali({ ...fiscali, intestatario: e.target.value })} />
          </label>
          <div className="md:col-span-2 border-t border-[#EAE3D9] pt-6 mt-2 space-y-3">
            <h2 className="font-['Shamgod'] uppercase text-3xl leading-none">{t("agentProfile.publicTitle")}</h2>
            <p className="text-sm text-[#59554E]">
              {!disponibilePerAltri
                ? t("agentProfile.publicOptOutActive")
                : t(visibile ? "agentProfile.publicVisible" : "agentProfile.publicHidden")}
            </p>
            <label className="flex items-start gap-3 p-4 rounded-2xl border border-[#EAE3D9] bg-white cursor-pointer">
              <input
                type="checkbox"
                checked={!disponibilePerAltri}
                onChange={(e) => setDisponibilePerAltri(!e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#FF4F00]"
              />
              <span className="text-sm leading-snug">
                <strong className="block font-bold text-[#121212]">{t("agentProfile.hideFromDirectory")}</strong>
                <span className="text-[#59554E]">{t("agentProfile.hideFromDirectoryHint")}</span>
              </span>
            </label>
          </div>
          <div className="md:col-span-2">
            <ImageUpload label={t("agentProfile.image")} value={immagine} onChange={setImmagine} folder={`agenti/${user?.uid}`} hideMediaPicker />
          </div>
          <label className="block md:col-span-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.bio")}</span>
            <textarea className={`${inputClass} min-h-[120px]`} maxLength={600} value={bio} onChange={(e) => setBio(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.publicEmail")}</span>
            <input type="email" className={inputClass} value={emailPubblica} onChange={(e) => setEmailPubblica(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t("agentProfile.website")}</span>
            <input className={inputClass} value={sito} onChange={(e) => setSito(e.target.value)} placeholder="https://" />
          </label>
          <p className="md:col-span-2 text-xs text-[#59554E]">{t("agentProfile.publicHint")}</p>
          {stato && (
            <p className="md:col-span-2 text-sm text-[#59554E]">
              {t("agentProfile.statusReadOnly")}: {t(`adminAgents.status.${stato}`)}
            </p>
          )}
          <div className="md:col-span-2 flex items-center gap-4">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#121212] text-white font-bold uppercase tracking-wider px-6 py-3 rounded-full disabled:opacity-60"
            >
              {saving ? t("common.loading") : t("common.save")}
            </button>
            {message && <p className="text-sm">{message}</p>}
          </div>
        </form>
      )}
    </div>
  );
}
