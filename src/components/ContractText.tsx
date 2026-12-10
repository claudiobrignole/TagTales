import React, { useState } from "react";

const LABELS: Record<string, string> = { it: "Italiano", en: "English", fr: "Français", de: "Deutsch", es: "Español" };

const NOTE_BY_LEGAL: Record<string, Record<string, string>> = {
  en: {
    it: "Traduzione di cortesia. Firmi il testo inglese, che prevale in caso di discrepanza.",
    fr: "Traduction de courtoisie. Tu signes le texte anglais, qui prévaut en cas de divergence.",
    de: "Übersetzung zur besseren Lesbarkeit. Du unterschreibst den englischen Text, der bei Abweichungen Vorrang hat.",
    es: "Traducción de cortesía. Firmas el texto en inglés, que prevalece en caso de discrepancia.",
  },
  it: {
    en: "Courtesy translation. You sign the Italian text, which prevails in case of discrepancy.",
    fr: "Traduction de courtoisie. Tu signes le texte italien, qui prévaut en cas de divergence.",
    de: "Übersetzung zur besseren Lesbarkeit. Du unterschreibst den italienischen Text, der bei Abweichungen Vorrang hat.",
    es: "Traducción de cortesía. Firmas el texto italiano, que prevalece en caso de discrepancia.",
  },
};

/** Testo del contratto con le traduzioni di cortesia: si firma sempre il testo in legalLang (inglese per i nuovi contratti). */
export default function ContractText({
  testo,
  traduzioni,
  language,
  legalLang = "it",
  className = "",
}: {
  testo: string;
  traduzioni?: Record<string, string>;
  language: string;
  legalLang?: string;
  className?: string;
}) {
  const baseLang = (legalLang || "it").toLowerCase().slice(0, 2);
  const available = [
    baseLang,
    ...Object.keys(traduzioni || {}).filter((l) => l !== baseLang && Boolean(traduzioni?.[l])),
  ];
  const preferred = language.toLowerCase().slice(0, 2);
  const [lang, setLang] = useState(available.includes(preferred) ? preferred : baseLang);
  const text = lang === baseLang ? testo : traduzioni?.[lang] || testo;
  const note = lang !== baseLang ? NOTE_BY_LEGAL[baseLang]?.[lang] : undefined;
  return (
    <div className="space-y-3">
      {available.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist">
          {available.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={lang === l}
              onClick={() => setLang(l)}
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border ${lang === l ? "bg-[#121212] text-white border-[#121212]" : "bg-white text-[#121212] border-[#EAE3D9]"}`}
            >
              {LABELS[l] || l}
            </button>
          ))}
        </div>
      )}
      {note && <p className="text-sm font-bold text-[#121212]">{note}</p>}
      <div lang={lang} className={className}>{text}</div>
    </div>
  );
}
