import React, { useState } from "react";
import { useI18n } from "../contexts/I18nContext";
import { notifyByTemplate } from "../utils/emailService";
import { useFormGuard } from "./FormGuard";

export default function OriginalInquiry({ mostraId }: { mostraId: string }) {
  const { t, language } = useI18n();
  const { guard, ready, reset, fields } = useFormGuard(String(language).toLowerCase());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await notifyByTemplate(`agenteDellaMostra:${mostraId}`, "original_request", { name, email, message }, String(language).toLowerCase(), guard);
      setSent(true);
    } catch (err) {
      console.error(err);
      setError(t("publicExtra.inquiryError"));
      reset();
    }
  };

  if (sent) return <p className="font-['Karla'] text-sm">{t("publicExtra.inquirySent")}</p>;

  return (
    <form onSubmit={submit} className="relative space-y-2 font-['Karla'] max-w-md">
      <p className="text-xs font-bold uppercase tracking-wider">{t("publicExtra.inquiry")}</p>
      <input required className="w-full border border-[#EAE3D9] rounded-xl px-3 py-2" placeholder={t("publicExtra.inquiryName")} value={name} onChange={(e) => setName(e.target.value)} />
      <input required type="email" className="w-full border border-[#EAE3D9] rounded-xl px-3 py-2" placeholder={t("publicExtra.inquiryEmail")} value={email} onChange={(e) => setEmail(e.target.value)} />
      <textarea required className="w-full border border-[#EAE3D9] rounded-xl px-3 py-2" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
      {fields}
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={!ready} className="disabled:opacity-50 bg-[#121212] text-white text-xs font-bold uppercase tracking-wider rounded-full px-4 py-2">
        {t("publicExtra.inquirySend")}
      </button>
    </form>
  );
}

export function ShippingNote() {
  const { t } = useI18n();
  return <p className="font-['Karla'] text-sm text-[#59554E] max-w-3xl">{t("publicExtra.shipping")}</p>;
}

export function NotifyMe({ label }: { label: string }) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const response = await fetch("/api/newsletter/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, first_name: label }),
    });
    if (response.ok) setSent(true);
  };

  if (sent) return <p className="text-sm font-['Karla']">{t("publicExtra.notifyDone")}</p>;

  return (
    <form onSubmit={submit} className="flex flex-wrap gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
      <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("publicExtra.notifyEmail")} className="rounded-full px-4 py-2 text-sm text-[#121212]" />
      <button type="submit" className="rounded-full bg-white text-[#121212] px-4 py-2 text-xs font-bold uppercase tracking-wider">
        {t("publicExtra.notify")}
      </button>
    </form>
  );
}
