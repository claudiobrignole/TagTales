import React, { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useI18n } from "../contexts/I18nContext";
import SupportChat from "./SupportChat";

/**
 * Bollino della chat: sul sito pubblico usa le domande per i visitatori,
 * nell'area riservata quelle per writer e agenti. Il testo che risponde è lo stesso.
 */
export default function SupportBubble({ mode = "public", asAdmin = false }: { mode?: "public" | "writers"; asAdmin?: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={t("help.pageTitle", "Assistenza")}
          className="fixed z-[60] inset-x-3 bottom-24 top-[80px] sm:inset-x-auto sm:top-auto sm:right-6 sm:w-[400px] sm:h-[min(640px,calc(100dvh-140px))] bg-white rounded-[28px] border border-[#EAE3D9] shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#121212] text-[#F2EEE8] shrink-0">
            <div className="min-w-0">
              <p className="font-['Shamgod'] uppercase leading-[0.8] text-[28px]">{t("help.pageTitle", "Assistenza")}</p>
              <p className="font-['Karla'] text-xs text-[#D9D3CA] mt-1">{t("help.bubbleSubtitle", "Risponde subito, in tutte le lingue")}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("common.close", "Chiudi")} className="p-2 rounded-full hover:bg-white/10">
              <X size={22} />
            </button>
          </div>
          <div className="flex-1 min-h-0">
            <SupportChat mode={mode} compact maxIcebreakers={4} asAdmin={asAdmin} />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? t("common.close", "Chiudi") : t("help.bubbleOpen", "Apri l'assistenza")}
        className="fixed z-[60] bottom-6 right-6 h-14 w-14 rounded-full bg-[#FF4F00] text-white shadow-xl flex items-center justify-center hover:bg-[#121212] hover:text-[#F2EEE8] transition-colors"
      >
        {open ? <X size={26} /> : <MessageCircle size={26} />}
      </button>
    </>
  );
}
