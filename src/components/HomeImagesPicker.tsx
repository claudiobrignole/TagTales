import React, { useState } from "react";
import type { HomeImmagini } from "../utils/homeShowcase";

const SLOTS: { key: keyof HomeImmagini; label: string }[] = [
  { key: "originali", label: "Originali" },
  { key: "edizioneLimitata", label: "Edizioni limitate" },
  { key: "abbigliamento", label: "Stampe e abbigliamento" },
];

/**
 * Scheda della mostra (admin): sceglie le tre immagini che la home mostra in "Cosa puoi portare a casa"
 * quando questa è la mostra più recente. Vuoto = scelta automatica.
 */
export default function HomeImagesPicker({ images, value, onChange }: { images: string[]; value: HomeImmagini; onChange: (next: HomeImmagini) => void }) {
  const [active, setActive] = useState<keyof HomeImmagini>("originali");
  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-bold text-[#121212]">Immagini per la home</h3>
        <p className="text-sm text-[#59554E]">Scegli il riquadro, poi clicca un'immagine della mostra. Se lasci vuoto, la home sceglie da sola.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {SLOTS.map((slot) => (
          <div key={slot.key} className={`rounded-2xl border p-2 ${active === slot.key ? "border-[#FF4F00] bg-[#FF4F00]/5" : "border-[#EAE3D9] bg-white"}`}>
            <button type="button" onClick={() => setActive(slot.key)} className="w-full text-left text-xs font-bold uppercase tracking-wider mb-2" aria-pressed={active === slot.key}>
              {slot.label}
            </button>
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EAE3D9] flex items-center justify-center text-xs text-[#59554E]">
              {value[slot.key] ? <img src={value[slot.key]} alt="" className="w-full h-full object-cover object-center" /> : "Automatica"}
            </div>
            {value[slot.key] && (
              <button type="button" onClick={() => onChange({ ...value, [slot.key]: "" })} className="mt-2 text-xs underline text-[#59554E]">
                Torna all'automatica
              </button>
            )}
          </div>
        ))}
      </div>
      {images.length === 0 ? (
        <p className="text-sm text-[#59554E]">La mostra non ha ancora immagini.</p>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2 max-h-[260px] overflow-y-auto bg-white border border-[#EAE3D9] rounded-xl p-2">
          {images.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => onChange({ ...value, [active]: url })}
              className={`aspect-square rounded-lg overflow-hidden border-2 ${Object.values(value).includes(url) ? "border-[#FF4F00]" : "border-transparent"} hover:border-[#121212]`}
              aria-label={`Usa questa immagine per ${SLOTS.find((s) => s.key === active)?.label}`}
            >
              <img src={url} alt="" loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
