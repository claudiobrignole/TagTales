import React, { useEffect, useState } from "react";
import { authFetch } from "../utils/apiAuthClient";
import { useI18n } from "../contexts/I18nContext";

export type QuadroInfo = {
  stato: "assente" | "esente" | "in_attesa" | "pronto_per_invio" | "firmato" | "annullato";
  tipo?: "fai_da_te" | "accordo_quadro";
  titolo?: string;
  email?: string;
  firme?: Record<string, boolean>;
};

/** Legge lo stato del contratto quadro dell'utente (contratto artista o accordo quadro agente). */
export function useQuadro(enabled = true) {
  const [info, setInfo] = useState<QuadroInfo | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    authFetch("/api/quadro/mio")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => alive && setInfo(data))
      .catch(() => alive && setInfo(null));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return info;
}

export function quadroOk(info: QuadroInfo | null): boolean {
  return Boolean(info && (info.stato === "firmato" || info.stato === "esente"));
}

/**
 * Riquadro nell'area riservata: finché il contratto quadro non è firmato da tutti spiega
 * a che punto sono le firme e permette di farsi rimandare il link via email.
 */
export default function QuadroStatus({ info }: { info: QuadroInfo | null }) {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (!info || info.stato === "firmato" || info.stato === "esente") return null;

  if (info.stato === "assente") {
    // Account nati prima delle candidature: il contratto si richiede da qui e arriva via email.
    const request = async () => {
      setBusy(true);
      setMessage("");
      try {
        const res = await authFetch("/api/quadro/richiedi", { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setMessage(t("quadro.requested", { email: data.email }));
          setTimeout(() => window.location.reload(), 2500);
        } else {
          setMessage(data?.error || t("quadro.resendError"));
        }
      } finally {
        setBusy(false);
      }
    };
    return (
      <section className="bg-white border border-[#FF4F00] rounded-3xl p-5 font-['Karla'] space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#FF4F00]">{t("quadro.missingTitle")}</p>
        <p className="text-lg">{t("quadro.missingText")}</p>
        <ol className="text-sm text-[#59554E] space-y-1">
          <li>1. {t("quadro.step1")}</li>
          <li>2. {t("quadro.step2")}</li>
          <li>3. {t("quadro.step3")}</li>
        </ol>
        <button type="button" disabled={busy} onClick={request} className="bg-[#FF4F00] text-[#121212] font-bold uppercase tracking-wider rounded-full px-5 py-3 text-xs disabled:opacity-50">
          {t("quadro.request")}
        </button>
        {message && <p className="text-sm">{message}</p>}
      </section>
    );
  }

  const mine = info.tipo === "accordo_quadro" ? "agente" : "artista";
  const roles = [mine, "naito", "tagtales"];
  const resend = async () => {
    setBusy(true);
    setMessage("");
    try {
      const res = await authFetch("/api/quadro/reinvia-link", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setMessage(res.ok ? t("quadro.resent", { email: data.email }) : data?.error || t("quadro.resendError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white border border-[#FF4F00] rounded-3xl p-5 font-['Karla'] space-y-3">
      <p className="text-xs font-bold uppercase tracking-wider text-[#FF4F00]">{t("quadro.title")}</p>
      <p className="text-lg">{info.titolo}</p>
      <p>{info.firme?.[mine] ? t("quadro.waitingOthers") : t("quadro.signFromEmail", { email: info.email })}</p>
      <ul className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wider">
        {roles.map((role) => (
          <li key={role} className={`rounded-full px-3 py-1 ${info.firme?.[role] ? "bg-[#121212] text-white" : "bg-[#F2EEE8]"}`}>
            {t(`quadro.role.${role}`)}: {info.firme?.[role] ? t("quadro.signed") : t("quadro.pending")}
          </li>
        ))}
      </ul>
      {!info.firme?.[mine] && (
        <button type="button" disabled={busy} onClick={resend} className="bg-[#121212] text-white font-bold uppercase tracking-wider rounded-full px-5 py-2 text-xs disabled:opacity-50">
          {t("quadro.resend")}
        </button>
      )}
      {message && <p className="text-sm">{message}</p>}
    </section>
  );
}
