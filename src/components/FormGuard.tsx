import React, { useCallback, useEffect, useRef, useState } from "react";

/**
 * Protezione antispam per i moduli pubblici, da usare insieme a /api/notify.
 * Chiede al server un gettone quando il modulo viene mostrato, aggiunge un campo esca invisibile
 * e, se sul server sono impostate le chiavi di Cloudflare Turnstile, mostra la verifica.
 */
export type FormGuardData = { token: string; website: string; turnstile: string };

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
  }
}

let turnstileScript: Promise<void> | null = null;
function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("turnstile"));
      document.head.appendChild(s);
    });
  }
  return turnstileScript;
}

export function useFormGuard(language = "it") {
  const [token, setToken] = useState("");
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  const [turnstile, setTurnstile] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/form-token", { cache: "no-store" });
      const json = await res.json();
      setToken(String(json.token || ""));
      setSiteKey(json.turnstileSiteKey || null);
    } catch (err) {
      console.error("form-token", err);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!siteKey || !boxRef.current || widgetId.current) return;
    let cancelled = false;
    loadTurnstile()
      .then(() => {
        if (cancelled || !boxRef.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(boxRef.current, {
          sitekey: siteKey,
          language,
          theme: "auto",
          callback: (value: string) => setTurnstile(value),
          "expired-callback": () => setTurnstile(""),
          "error-callback": () => setTurnstile(""),
        });
      })
      .catch((err) => console.error(err));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey, language]);

  const guard: FormGuardData = { token, website, turnstile };
  const ready = Boolean(token) && (!siteKey || Boolean(turnstile));

  /** Da chiamare dopo un errore del server: nuovo gettone e nuova verifica. */
  const reset = useCallback(() => {
    setTurnstile("");
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    refresh();
  }, [refresh]);

  const fields = (
    <>
      {/* Campo esca: fuori dallo schermo e saltato dalla tastiera e dai lettori di schermo. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>
      {siteKey && <div ref={boxRef} className="min-h-[65px]" />}
    </>
  );

  return { guard, ready, reset, fields };
}
