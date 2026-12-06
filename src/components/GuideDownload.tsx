import React from "react";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Guida in PDF dell'area riservata: artisti fai da te o agenti, nella lingua dell'area. */
export default function GuideDownload({ agent }: { agent: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || "it").toLowerCase().slice(0, 2);
  const FILES: Record<string, [string, string]> = {
    it: ["tagtales-guida-artisti-it.pdf", "tagtales-guida-agenti-it.pdf"],
    en: ["tagtales-artist-guide-en.pdf", "tagtales-agent-guide-en.pdf"],
    fr: ["tagtales-guide-artistes-fr.pdf", "tagtales-guide-agents-fr.pdf"],
    de: ["tagtales-leitfaden-kuenstler-de.pdf", "tagtales-leitfaden-agenten-de.pdf"],
    es: ["tagtales-guia-artistas-es.pdf", "tagtales-guia-agentes-es.pdf"],
  };
  const file = (FILES[lang] || FILES.en)[agent ? 1 : 0];
  return (
    <a
      href={`/guide/${file}`}
      download
      className="flex items-center justify-between gap-4 bg-white rounded-3xl border border-[#EAE3D9] p-6 hover:border-[#FF4F00] transition-colors"
    >
      <span>
        <span className="block font-bold text-[#121212]">{t(agent ? "guide.agentTitle" : "guide.artistTitle")}</span>
        <span className="block text-sm text-[#59554E]">{t("guide.text")}</span>
      </span>
      <span className="shrink-0 inline-flex items-center gap-2 bg-[#121212] text-white rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider">
        <Download size={16} aria-hidden="true" />
        {t("guide.download")}
      </span>
    </a>
  );
}
