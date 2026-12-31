import React, { useState } from "react";
import { useI18n } from "../contexts/I18nContext";
import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";
import { PAGE } from "../constants/theme";
import { getApplyGuideVideo } from "../constants/guideVideos";

type Tipo = "writer" | "agente";

const inputClass =
  "w-full bg-white border border-[#EAE3D9] rounded-2xl px-4 py-3 font-['Karla'] text-base focus:outline-none focus:border-[#FF4F00]";

/**
 * Candidatura per esporre su Tag Tales: writer (formula fai da te) oppure agente
 * (galleria, crew, collettivo). Tag Tales risponde con un ok e un link di registrazione, o con un diniego.
 */
export default function PublicApply() {
  const { t, language } = useI18n();
  const [tipo, setTipo] = useState<Tipo>(() => (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tipo") === "agente" ? "agente" : "writer"));
  const [form, setForm] = useState({ nome: "", nomeArte: "", realta: "", email: "", paese: "", citta: "", link1: "", link2: "", link3: "", messaggio: "", sitoWeb2: "" });
  const [consenso, setConsenso] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/candidature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo,
          nome: form.nome,
          nomeArte: form.nomeArte,
          realta: form.realta,
          email: form.email,
          paese: form.paese,
          citta: form.citta,
          links: [form.link1, form.link2, form.link3].filter(Boolean),
          messaggio: form.messaggio,
          lingua: String(language).toLowerCase(),
          sitoWeb2: form.sitoWeb2,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSent(true);
      } else if (data?.code === "gia_presente") {
        setError(t("apply.errorDuplicate"));
      } else if (Array.isArray(data?.campi)) {
        setError(t("apply.errorFields", { fields: data.campi.map((c: string) => t(`apply.fields.${c}`, c)).join(", ") }));
      } else {
        setError(t("apply.errorGeneric"));
      }
    } catch {
      setError(t("apply.errorGeneric"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <SEO title={t("apply.seoTitle")} description={t("apply.seoDescription")} />
      <div className={`bg-[#F2EEE8] min-h-[calc(100vh-65px)] ${PAGE.GUTTER} ${PAGE.SECTION_Y}`}>
        <div className="max-w-3xl mx-auto space-y-8">
          <header className="space-y-4">
            <h1 className="font-['Shamgod'] uppercase leading-[0.8] tracking-normal text-[60px] md:text-[100px] text-[#121212]">{t("apply.title")}</h1>
            <p className="font-['Karla'] text-lg md:text-xl leading-relaxed text-[#121212]">{t("apply.intro")}</p>
            <ol className="font-['Karla'] text-base text-[#59554E] space-y-1">
              <li>1. {t("apply.step1")}</li>
              <li>2. {t("apply.step2")}</li>
              <li>3. {t("apply.step3")}</li>
              <li>4. {t("apply.step4")}</li>
              <li>5. {t("apply.step5")}</li>
            </ol>
          </header>

          {sent ? (
            <div className="bg-white border border-[#EAE3D9] rounded-3xl p-6 space-y-2">
              <p className="font-['Karla'] font-bold uppercase tracking-wider">{t("apply.sentTitle")}</p>
              <p className="font-['Karla'] text-lg">{t("apply.sentText")}</p>
            </div>
          ) : (
            <form onSubmit={submit} className="bg-white border border-[#EAE3D9] rounded-3xl p-5 md:p-8 space-y-5">
              <fieldset className="space-y-2">
                <legend className="font-['Karla'] font-bold uppercase tracking-wider text-xs mb-2">{t("apply.whoAreYou")}</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(["writer", "agente"] as Tipo[]).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setTipo(value)}
                      className={`text-left rounded-2xl border px-4 py-3 font-['Karla'] ${tipo === value ? "border-[#FF4F00] bg-[#FF4F00]/10" : "border-[#EAE3D9]"}`}
                      aria-pressed={tipo === value}
                    >
                      <span className="block font-bold uppercase tracking-wider text-sm">{t(`apply.type.${value}`)}</span>
                      <span className="block text-sm text-[#59554E]">{t(`apply.typeHint.${value}`)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              {(() => {
                const video = getApplyGuideVideo(tipo, language);
                return (
                  <div className="space-y-2">
                    <span className="block font-['Karla'] font-bold uppercase tracking-wider text-xs text-[#59554E]">
                      {t(`apply.videoLabel.${tipo}`)}
                    </span>
                    <div className="rounded-2xl overflow-hidden bg-[#121212] border border-[#EAE3D9] aspect-video w-full">
                      <video
                        key={`${tipo}-${video.lang}`}
                        className="w-full h-full object-cover"
                        controls
                        playsInline
                        preload="metadata"
                        poster={video.poster}
                      >
                        <source src={video.src} type="video/mp4" />
                        <track
                          kind="subtitles"
                          src={video.vtt}
                          srcLang={video.lang}
                          label={video.lang.toUpperCase()}
                        />
                      </video>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.nome")} *</span>
                  <input required className={inputClass} value={form.nome} onChange={set("nome")} autoComplete="name" />
                </label>
                {tipo === "writer" ? (
                  <label className="block space-y-1">
                    <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.nomeArte")} *</span>
                    <input required className={inputClass} value={form.nomeArte} onChange={set("nomeArte")} />
                  </label>
                ) : (
                  <label className="block space-y-1">
                    <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.realta")} *</span>
                    <input required className={inputClass} value={form.realta} onChange={set("realta")} />
                  </label>
                )}
                <label className="block space-y-1">
                  <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.email")} *</span>
                  <input required type="email" className={inputClass} value={form.email} onChange={set("email")} autoComplete="email" />
                </label>
                <label className="block space-y-1">
                  <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.paese")} *</span>
                  <input required className={inputClass} value={form.paese} onChange={set("paese")} autoComplete="country-name" />
                </label>
                <label className="block space-y-1 md:col-span-2">
                  <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.citta")}</span>
                  <input className={inputClass} value={form.citta} onChange={set("citta")} />
                </label>
              </div>

              <div className="space-y-2">
                <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.links")} *</span>
                <p className="font-['Karla'] text-sm text-[#59554E]">{t(`apply.linksHint.${tipo}`)}</p>
                <input required className={inputClass} placeholder="instagram.com/..." value={form.link1} onChange={set("link1")} />
                <input className={inputClass} placeholder={t("apply.linkPlaceholder")} value={form.link2} onChange={set("link2")} />
                <input className={inputClass} placeholder={t("apply.linkPlaceholder")} value={form.link3} onChange={set("link3")} />
              </div>

              <label className="block space-y-1">
                <span className="font-['Karla'] font-bold uppercase tracking-wider text-xs">{t("apply.fields.messaggio")}</span>
                <textarea rows={4} className={inputClass} value={form.messaggio} onChange={set("messaggio")} placeholder={t(`apply.messageHint.${tipo}`)} />
              </label>

              {/* Campo trappola: nascosto alle persone, lo compilano solo i programmi automatici. */}
              <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label>
                  Sito web
                  <input tabIndex={-1} autoComplete="off" value={form.sitoWeb2} onChange={set("sitoWeb2")} />
                </label>
              </div>

              <label className="flex items-start gap-3 font-['Karla'] text-sm">
                <input type="checkbox" required checked={consenso} onChange={(e) => setConsenso(e.target.checked)} className="mt-1" />
                <span>{t("apply.consent")}</span>
              </label>

              {error && <p className="font-['Karla'] text-sm text-red-700">{error}</p>}

              <button type="submit" disabled={busy || !consenso} className="bg-[#FF4F00] text-white font-['Karla'] font-bold uppercase tracking-wider rounded-full px-6 py-3 disabled:opacity-50">
                {busy ? t("common.loading") : t("apply.submit")}
              </button>
              <p className="font-['Karla'] text-sm text-[#59554E]">{t("apply.free")}</p>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
