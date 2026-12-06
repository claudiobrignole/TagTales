import React from "react";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Guida in PDF dell'area riservata: artisti fai da te o agenti, in italiano o in inglese. */
export default function GuideDownload({ agent }: { agent: boolean }) {
  const { t, i18n } = useTranslation();
  const it = (i18n.language || "it").toLowerCase().startsWith("it");
  const file = agent
    ? it ? "tagtales-guida-agenti-it.pdf" : "tagtales-agent-guide-en.pdf"
    : it ? "tagtales-guida-artisti-it.pdf" : "tagtales-artist-guide-en.pdf";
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
