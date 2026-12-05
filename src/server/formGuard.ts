/**
 * Difese contro lo spam per i moduli pubblici (contatti del sito e richiesta su un'opera originale).
 *
 * Senza login chiunque può chiamare /api/notify, quindi i controlli stanno sul server:
 * 1. gettone firmato: il modulo lo chiede quando viene mostrato; senza gettone valido l'invio è rifiutato,
 *    e chi lo usa prima di 4 secondi è quasi sempre un programma;
 * 2. campo esca nascosto: le persone non lo vedono, i programmi lo riempiono;
 * 3. Cloudflare Turnstile, solo se sono impostate le chiavi TURNSTILE_SITE_KEY e TURNSTILE_SECRET_KEY;
 * 4. filtri sul contenuto: link nel nome, autopromozione (email e link dello stesso dominio), troppi link;
 * 5. limite di invii per indirizzo IP e per email.
 * Gli invii scartati dai controlli 2, 4 e 5 ricevono comunque una risposta di successo,
 * così chi manda spam non capisce cosa lo ha fermato.
 */
import crypto from "crypto";

const MIN_AGE_MS = 4_000;
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
export const HONEYPOT_FIELD = "website";

function secret(): string {
  const explicit = process.env.FORM_TOKEN_SECRET;
  if (explicit) return explicit;
  // Ricavato da una chiave già presente, così resta uguale anche dopo i riavvii del server.
  const base = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT_BASE || process.env.RESEND_API_KEY || process.env.SMTP_PASS;
  if (base) return crypto.createHash("sha256").update(`tagtales-form-guard:${base}`).digest("hex");
  return fallbackSecret;
}
const fallbackSecret = crypto.randomBytes(32).toString("hex");

function sign(value: string): string {
  return crypto.createHmac("sha256", secret()).update(value).digest("base64url");
}

export function issueFormToken(now = Date.now()): string {
  const nonce = crypto.randomBytes(6).toString("base64url");
  const payload = `${now}.${nonce}`;
  return `${payload}.${sign(payload)}`;
}

export type TokenCheck = "ok" | "missing" | "invalid" | "too_fast" | "expired";

export function checkFormToken(token: unknown, now = Date.now()): TokenCheck {
  if (typeof token !== "string" || !token) return "missing";
  const parts = token.split(".");
  if (parts.length !== 3) return "invalid";
  const [ts, nonce, sig] = parts;
  const expected = sign(`${ts}.${nonce}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return "invalid";
  const age = now - Number(ts);
  if (!Number.isFinite(age) || age < 0) return "invalid";
  if (age < MIN_AGE_MS) return "too_fast";
  if (age > MAX_AGE_MS) return "expired";
  return "ok";
}

const URL_RE = /(https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9-]+\.(com|net|org|io|co|info|biz|xyz|site|online|shop|store|app|top)\b/gi;

function domainOf(value: string): string {
  return value.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#:\s]/)[0];
}

/** Restituisce il motivo per cui il messaggio sembra spam, oppure null. */
export function contentSpamReason(data: { name?: unknown; email?: unknown; message?: unknown }): string | null {
  const name = String(data.name || "");
  const email = String(data.email || "").toLowerCase();
  const message = String(data.message || "");
  if (!name.trim() || !message.trim()) return "vuoto";
  if (name.length > 120 || message.length > 5000) return "troppo lungo";
  if (name.match(URL_RE)) return "link nel nome";
  const links = message.match(URL_RE) || [];
  if (links.length > 3) return "troppi link";
  const emailDomain = email.split("@")[1] || "";
  if (emailDomain && links.some((link) => {
    const d = domainOf(link);
    return d === emailDomain || d.endsWith(`.${emailDomain}`);
  })) return "autopromozione";
  return null;
}

/** Limite semplice in memoria: massimo `max` eventi per chiave nella finestra. */
export function makeLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}

export function turnstileSiteKey(): string | null {
  return process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY ? process.env.TURNSTILE_SITE_KEY : null;
}

export async function verifyTurnstile(token: unknown, ip?: string): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey || !process.env.TURNSTILE_SITE_KEY) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const body = new URLSearchParams({ secret: secretKey, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const json: any = await res.json();
    return json?.success === true;
  } catch (err) {
    console.error("Turnstile verification failed:", err);
    return false;
  }
}

/** Toglie i caratteri HTML dai dati scritti dai visitatori prima di metterli nell'email. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
