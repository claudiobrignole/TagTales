import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendEmailVerification, signInWithEmailAndPassword, signInWithPopup, signOut } from "firebase/auth";
import { auth } from "../firebase";
import { authFetch } from "../utils/apiAuthClient";
import { useI18n } from "../contexts/I18nContext";
import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";

type Invite = { tipo: "writer" | "agente"; nome: string; nomeArte: string; realta: string; email: string; usato: boolean };

const inputClass = "w-full bg-white border border-[#EAE3D9] rounded-2xl px-4 py-3 font-['Karla'] text-base focus:outline-none focus:border-[#FF4F00]";

/**
 * Pagina del link di invito: la persona ammessa crea l'account (o entra con uno esistente),
 * il server le assegna il ruolo e le manda via email il contratto da firmare.
 */
export default function InviteAccept() {
  const { token = "" } = useParams();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [mode, setMode] = useState<"register" | "login">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch(`/api/inviti/${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("invalid");
        const data = (await res.json()) as Invite;
        setInvite(data);
        setEmail(data.email);
      })
      .catch(() => setInvalid(true));
  }, [token]);

  const accept = async () => {
    const res = await authFetch(`/api/inviti/${encodeURIComponent(token)}/accetta`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || t("invite.errorGeneric"));
    }
    setDone(true);
  };

  const withEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(cred.user).catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      await accept();
    } catch (err: any) {
      const code = String(err?.code || "");
      setError(
        code === "auth/email-already-in-use"
          ? t("invite.errorExists")
          : code === "auth/weak-password"
            ? t("invite.errorWeak")
            : code.startsWith("auth/")
              ? t("invite.errorLogin")
              : err?.message || t("invite.errorGeneric"),
      );
      if (code === "auth/email-already-in-use") setMode("login");
    } finally {
      setBusy(false);
    }
  };

  const withGoogle = async () => {
    setBusy(true);
    setError("");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      await accept();
    } catch (err: any) {
      setError(err?.message || t("invite.errorGeneric"));
      if (auth.currentUser && !done) await signOut(auth).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <SEO title={t("invite.seoTitle")} description={t("invite.seoTitle")} noIndex />
      <div className="bg-[#F2EEE8] min-h-[calc(100vh-65px)] px-4 md:px-[25px] py-10">
        <div className="max-w-xl mx-auto space-y-6 font-['Karla']">
          {invalid && (
            <div className="bg-white border border-[#EAE3D9] rounded-3xl p-6 space-y-2">
              <h1 className="font-['Shamgod'] uppercase leading-[0.8] tracking-normal text-[50px]">{t("invite.invalidTitle")}</h1>
              <p>{t("invite.invalidText")}</p>
            </div>
          )}
          {!invalid && !invite && <p>{t("common.loading")}</p>}
          {invite && done && (
            <div className="bg-white border border-[#EAE3D9] rounded-3xl p-6 space-y-4">
              <h1 className="font-['Shamgod'] uppercase leading-[0.8] tracking-normal text-[50px]">{t("invite.doneTitle")}</h1>
              <p className="text-lg">{t("invite.doneText", { email: invite.email })}</p>
              <button type="button" onClick={() => navigate("/app")} className="bg-[#121212] text-white font-bold uppercase tracking-wider rounded-full px-6 py-3">
                {t("invite.goDashboard")}
              </button>
            </div>
          )}
          {invite && !done && (
            <>
              <header className="space-y-3">
                <h1 className="font-['Shamgod'] uppercase leading-[0.8] tracking-normal text-[60px] md:text-[80px]">
                  {t("invite.welcome", { name: invite.tipo === "agente" ? invite.realta || invite.nome : invite.nomeArte || invite.nome })}
                </h1>
                <p className="text-lg">{t(`invite.intro.${invite.tipo}`)}</p>
                <ol className="text-[#59554E] space-y-1">
                  <li>1. {t("invite.step1")}</li>
                  <li>2. {t(`invite.step2.${invite.tipo}`)}</li>
                  <li>3. {t(`invite.step3.${invite.tipo}`)}</li>
                </ol>
              </header>
              <form onSubmit={withEmail} className="bg-white border border-[#EAE3D9] rounded-3xl p-5 space-y-4">
                <div className="flex gap-2">
                  {(["register", "login"] as const).map((value) => (
                    <button key={value} type="button" onClick={() => setMode(value)} className={`flex-1 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider ${mode === value ? "bg-[#121212] text-white" : "bg-[#F2EEE8]"}`}>
                      {t(`invite.mode.${value}`)}
                    </button>
                  ))}
                </div>
                <label className="block space-y-1">
                  <span className="font-bold uppercase tracking-wider text-xs">{t("apply.fields.email")}</span>
                  <input required type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold uppercase tracking-wider text-xs">{t("invite.password")}</span>
                  <input required type="password" minLength={8} className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "register" ? "new-password" : "current-password"} />
                </label>
                {error && <p className="text-sm text-red-700">{error}</p>}
                <button type="submit" disabled={busy} className="w-full bg-[#FF4F00] text-white font-bold uppercase tracking-wider rounded-full px-6 py-3 disabled:opacity-50">
                  {busy ? t("common.loading") : t(`invite.submit.${mode}`)}
                </button>
                <button type="button" disabled={busy} onClick={withGoogle} className="w-full border border-[#121212] font-bold uppercase tracking-wider rounded-full px-6 py-3 disabled:opacity-50">
                  {t("invite.google")}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
