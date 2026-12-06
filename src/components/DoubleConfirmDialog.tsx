import React, { useState } from "react";

/**
 * Doppia conferma per le azioni che non si possono annullare (regola 5 di AGENTS.md: niente window.confirm).
 * Prima domanda, poi una seconda più esplicita; l'azione parte solo dopo il secondo sì.
 */
export default function DoubleConfirmDialog({
  open,
  first,
  second,
  confirmLabel,
  cancelLabel,
  continueLabel,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  first: string;
  second: string;
  confirmLabel: string;
  cancelLabel: string;
  continueLabel: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  if (!open) return null;
  const close = () => {
    setStep(1);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-5 font-['Karla']">
        <p className="text-lg text-[#121212]">{step === 1 ? first : second}</p>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={close} disabled={busy} className="rounded-full px-5 py-2 font-bold uppercase tracking-wider text-sm border border-[#EAE3D9]">
            {cancelLabel}
          </button>
          {step === 1 ? (
            <button type="button" onClick={() => setStep(2)} className="rounded-full px-5 py-2 font-bold uppercase tracking-wider text-sm bg-[#121212] text-white">
              {continueLabel}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onConfirm();
                setStep(1);
              }}
              className="rounded-full px-5 py-2 font-bold uppercase tracking-wider text-sm bg-red-700 text-white disabled:opacity-60"
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
