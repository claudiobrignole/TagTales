import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, X } from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";
import { useI18n } from "../contexts/I18nContext";
import { ABOUT_CONTENT } from "../constants/aboutContent";
import { IMAGE_RADIUS, PAGE } from "../constants/theme";
import { toLang } from "../utils/lang";
import { localizedPath } from "../utils/paths";
import { notifyByTemplate } from "../utils/emailService";
import { useFormGuard } from "../components/FormGuard";

const shamgod = "font-['Shamgod'] uppercase leading-[0.8] tracking-normal";
const label = "font-['Karla'] font-bold uppercase tracking-wider";
const inputClass =
  "w-full bg-white border border-[#EAE3D9] rounded-2xl px-4 py-3 font-['Karla'] text-base text-[#121212] focus:outline-none focus:border-[#FF4F00]";

export default function PublicAbout() {
  const { language } = useI18n();
  const lang = toLang(language);
  const copy = ABOUT_CONTENT[lang] || ABOUT_CONTENT.it;

  const [lightbox, setLightbox] = useState<{ src: string; title: string; caption: string } | null>(null);
  const [formData, setFormData] = useState({ name: "", email: "", message: "", gdpr: false });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");
  const { guard, ready, reset, fields } = useFormGuard(lang);
  const { hash } = useLocation();
  const contactRef = useRef<HTMLElement>(null);

  // Dalla pagina Contatti si arriva direttamente al modulo.
  useEffect(() => {
    if (hash !== "#contact") return;
    const timer = setTimeout(() => contactRef.current?.scrollIntoView(), 300);
    return () => clearTimeout(timer);
  }, [hash]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!formData.gdpr) {
      setFormError(copy.contactGdprError);
      return;
    }
    setSubmitting(true);
    try {
      await notifyByTemplate(
        "admin",
        "public_contact_message",
        {
          name: formData.name.trim(),
          email: formData.email.trim(),
          message: formData.message.trim(),
        },
        lang,
        guard,
      );
      setSent(true);
      setFormData({ name: "", email: "", message: "", gdpr: false });
      reset();
    } catch {
      setFormError(copy.contactError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <SEO title={copy.seoTitle} description={copy.seoDescription} />

      {/* 1. HERO — Dark Editorial Band */}
      <section className={`bg-[#121212] text-white ${PAGE.GUTTER} py-16 md:py-24`}>
        <div className="max-w-6xl mx-auto space-y-6 min-w-0">
          <p className={`${label} text-xs md:text-sm text-[#FF4F00]`}>{copy.kicker}</p>
          <h1 className={`${shamgod} text-[80px] md:text-[150px] lg:text-[200px] text-white`}>
            {copy.title}
          </h1>
          <p className="font-['Karla'] text-2xl md:text-3xl font-bold text-[#F2EEE8] max-w-3xl leading-snug pt-2">
            {copy.lead}
          </p>
          <p className="font-['Karla'] text-lg md:text-xl font-normal leading-relaxed text-white/80 max-w-3xl">
            {copy.manifestoIntro}
          </p>
        </div>
      </section>

      {/* 2. LA FILOSOFIA — Da Writer, per Writer */}
      <section className={`bg-[#F2EEE8] text-[#121212] ${PAGE.GUTTER} py-16 md:py-24`}>
        <div className="max-w-6xl mx-auto space-y-10 min-w-0">
          <h2 className={`${shamgod} text-[60px] md:text-[100px] text-[#121212]`}>
            {copy.pillarsTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {copy.pillars.map((pillar, idx) => (
              <article
                key={pillar.title}
                className={`min-w-0 rounded-3xl p-7 border flex flex-col gap-4 ${
                  idx === 1
                    ? "bg-[#FF4F00] text-white border-[#FF4F00]"
                    : "bg-white text-[#121212] border-[#EAE3D9]"
                }`}
              >
                <span
                  className={`${shamgod} text-[54px] md:text-[68px] ${
                    idx === 1 ? "text-white" : "text-[#FF4F00]"
                  }`}
                >
                  {pillar.num}
                </span>
                <h3 className={`${label} text-sm md:text-base`}>{pillar.title}</h3>
                <p
                  className={`font-['Karla'] text-base md:text-lg leading-relaxed ${
                    idx === 1 ? "text-white/95" : "text-[#59554E]"
                  }`}
                >
                  {pillar.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. IL RETAGGIO STORICO — Aelle Hip Hop Magazine (1991–2001) */}
      <section className={`bg-[#121212] text-white ${PAGE.GUTTER} py-16 md:py-24`}>
        <div className="max-w-6xl mx-auto space-y-12 min-w-0">
          <div className="space-y-4 max-w-4xl">
            <p className={`${label} text-xs md:text-sm text-[#FF4F00]`}>{copy.heritageKicker}</p>
            <h2 className={`${shamgod} text-[60px] md:text-[100px] text-white`}>
              {copy.heritageTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-8 space-y-5 font-['Karla'] text-lg md:text-xl font-normal leading-relaxed text-white/85 min-w-0">
              {copy.heritageParagraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
            <aside className="lg:col-span-4 rounded-3xl border border-white/15 bg-white/5 p-6 md:p-7 space-y-4 min-w-0">
              <blockquote className="font-['Karla'] text-base md:text-lg italic leading-relaxed text-white">
                {copy.credoQuote}
              </blockquote>
              <p className={`${label} text-[11px] text-[#FF4F00]`}>{copy.credoAttribution}</p>
              <a
                href={
                  lang === "it"
                    ? "https://aelle.hiphop/aelle-hip-hop-magazine-la-storia/"
                    : "https://aelle.hiphop/en/aelle-hip-hop-magazine-the-history/"
                }
                target="_blank"
                rel="noopener noreferrer"
                className={`${label} inline-flex items-center gap-2 text-xs text-white border border-white/30 rounded-full px-4 py-2.5 hover:bg-[#FF4F00] hover:border-[#FF4F00] transition-colors`}
              >
                {copy.archiveCta}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </aside>
          </div>

          {/* 4 Copertine Storiche di Aelle / AL Magazine */}
          <div className="space-y-6 pt-4 border-t border-white/15">
            <div className="space-y-2">
              <h3 className={`${shamgod} text-[44px] md:text-[64px] text-white`}>
                {copy.coversTitle}
              </h3>
              <p className="font-['Karla'] text-base md:text-lg text-white/70 max-w-2xl">
                {copy.coversSubtitle}
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {copy.covers.map((cover) => (
                <figure key={cover.src} className="group space-y-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setLightbox({ src: cover.src, title: cover.issue, caption: cover.caption })}
                    className={`block w-full overflow-hidden ${IMAGE_RADIUS.MD} border border-white/15 bg-black focus:outline-none focus:ring-2 focus:ring-[#FF4F00]`}
                    aria-label={cover.issue}
                  >
                    <img
                      src={cover.src}
                      alt={`${cover.issue}: ${cover.caption}`}
                      loading="lazy"
                      className="w-full aspect-[900/1273] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                  <figcaption className="space-y-0.5">
                    <span className={`${label} block text-xs text-[#FF4F00]`}>{cover.issue}</span>
                    <span className="font-['Karla'] block text-xs md:text-sm text-white/75 leading-snug">
                      {cover.caption}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. CLAUDIO "SID" BRIGNOLE — Progressione 1989 -> Anni '90 -> Oggi (foto piccole affiancate) */}
      <section className={`bg-[#F2EEE8] text-[#121212] ${PAGE.GUTTER} py-16 md:py-24`}>
        <div className="max-w-6xl mx-auto space-y-10 min-w-0">
          <div className="space-y-4 max-w-3xl">
            <p className={`${label} text-xs md:text-sm text-[#FF4F00]`}>{copy.founderKicker}</p>
            <h2 className={`${shamgod} text-[60px] md:text-[100px] text-[#121212]`}>
              {copy.founderTitle}
            </h2>
            <p className="font-['Karla'] text-lg md:text-xl font-normal leading-relaxed text-[#59554E]">
              {copy.founderIntro}
            </p>
          </div>

          {/* 3 ritratti piccoli in sequenza cronologica per mostrare la progressione */}
          <div className="max-w-2xl grid grid-cols-3 gap-3 sm:gap-5">
            {copy.progression.map((item) => (
              <figure key={item.src} className="space-y-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setLightbox({ src: item.src, title: item.year, caption: item.caption })}
                  className={`block w-full overflow-hidden ${IMAGE_RADIUS.SM} border border-[#EAE3D9] bg-[#EAE3D9] focus:outline-none focus:ring-2 focus:ring-[#FF4F00]`}
                  aria-label={`${item.year}: ${item.caption}`}
                >
                  <img
                    src={item.src}
                    alt={item.caption}
                    loading="lazy"
                    className={`w-full aspect-square object-cover ${item.position} transition-transform duration-300 hover:scale-[1.04]`}
                  />
                </button>
                <figcaption className="space-y-0.5">
                  <span className={`${label} block text-xs text-[#FF4F00]`}>{item.year}</span>
                  <span className="font-['Karla'] block text-xs sm:text-sm text-[#59554E] leading-snug">
                    {item.caption}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>

          {/* CTA verso /apply */}
          <div className="border-t-[3px] border-[#121212] pt-8 flex flex-wrap items-center justify-between gap-4">
            <p className="font-['Karla'] text-lg md:text-xl font-medium text-[#121212]">
              {copy.applyPrompt}
            </p>
            <Link
              to={localizedPath(lang, "/apply")}
              className={`${label} inline-flex items-center justify-center rounded-full px-7 py-4 text-sm bg-[#FF4F00] text-white hover:bg-[#121212] transition-colors`}
            >
              {copy.applyCta}
            </Link>
          </div>
        </div>
      </section>

      {/* 5. CONTATTACI */}
      <section id="contact" ref={contactRef} className={`bg-[#F2EEE8] text-[#121212] ${PAGE.GUTTER} pb-20 scroll-mt-28`}>
        <div className="max-w-3xl mx-auto bg-white border border-[#EAE3D9] rounded-3xl p-6 md:p-10 space-y-6 min-w-0">
          <div className="space-y-2">
            <h2 className={`${shamgod} text-[50px] md:text-[75px] leading-[0.9] text-[#121212]`}>
              {copy.contactTitle}
            </h2>
            <p className="font-['Karla'] text-base md:text-lg text-[#59554E]">{copy.contactSubtitle}</p>
          </div>

          {sent ? (
            <p className="font-['Karla'] text-lg font-bold text-[#121212] bg-[#F2EEE8] rounded-2xl p-5">
              {copy.contactSent}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className={`${label} text-xs text-[#59554E]`}>{copy.contactName} *</span>
                  <input
                    required
                    className={inputClass}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </label>
                <label className="block space-y-1">
                  <span className={`${label} text-xs text-[#59554E]`}>{copy.contactEmail} *</span>
                  <input
                    required
                    type="email"
                    className={inputClass}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className={`${label} text-xs text-[#59554E]`}>{copy.contactMessage} *</span>
                <textarea
                  required
                  rows={4}
                  className={inputClass}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                />
              </label>

              {fields}

              <label className="flex items-start gap-3 font-['Karla'] text-sm text-[#59554E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.gdpr}
                  onChange={(e) => setFormData({ ...formData, gdpr: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#FF4F00]"
                />
                <span>{copy.contactGdpr}</span>
              </label>

              {formError && <p className="font-['Karla'] text-sm font-bold text-[#FF4F00]">{formError}</p>}

              <button
                type="submit"
                disabled={submitting || !ready}
                className={`${label} inline-flex items-center justify-center rounded-full px-7 py-3.5 text-sm bg-[#121212] text-white hover:bg-[#FF4F00] transition-colors disabled:opacity-50`}
              >
                {submitting ? copy.contactSending : copy.contactSend}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Lightbox per copertine Aelle e foto */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-[#121212] rounded-3xl overflow-hidden border border-white/15"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Chiudi"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-[#FF4F00]"
            >
              <X size={20} />
            </button>
            <img
              src={lightbox.src}
              alt={lightbox.caption}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-5 space-y-1">
              <p className={`${label} text-xs text-[#FF4F00]`}>{lightbox.title}</p>
              <p className="font-['Karla'] text-sm md:text-base text-white/85">{lightbox.caption}</p>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
