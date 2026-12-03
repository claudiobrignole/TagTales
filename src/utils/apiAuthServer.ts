import type { Request, Response, NextFunction } from "express";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import { SUPER_ADMIN_EMAIL } from "../constants/admin.ts";

export type RequestUser = { uid: string; email: string; isAdmin: boolean; role: string };

export type AuthDeps = {
  getAuth: () => Promise<Auth>;
  getDb: () => Firestore;
};

/** Reads the Firebase ID token from "Authorization: Bearer <token>". Null if missing or invalid. */
export async function userFromRequest(req: Request, deps: AuthDeps): Promise<RequestUser | null> {
  const header = req.header("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    const decoded = await (await deps.getAuth()).verifyIdToken(match[1]);
    const email = String(decoded.email || "").toLowerCase();
    let role = "";
    try {
      const snap = await deps.getDb().collection("users").doc(decoded.uid).get();
      role = String(snap.data()?.role || "");
    } catch {
      role = "";
    }
    const isAdmin = email === SUPER_ADMIN_EMAIL || decoded.admin === true || role === "admin";
    return { uid: decoded.uid, email, isAdmin, role };
  } catch {
    return null;
  }
}

/** Express middleware: only signed-in users. Puts the user on res.locals.user. */
export function requireSignedIn(deps: AuthDeps) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = await userFromRequest(req, deps);
    if (!user) return res.status(401).json({ error: "Accesso richiesto" });
    res.locals.user = user;
    next();
  };
}

/** Express middleware: only the administrator. */
export function requireAdmin(deps: AuthDeps) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = await userFromRequest(req, deps);
    if (!user) return res.status(401).json({ error: "Accesso richiesto" });
    if (!user.isAdmin) return res.status(403).json({ error: "Solo amministratore" });
    res.locals.user = user;
    next();
  };
}

/**
 * Small in-memory limiter per IP, enough to stop bulk abuse of public forms.
 * Resets when the server restarts; not shared between processes.
 */
export function rateLimit(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.header("x-forwarded-for") || "unknown";
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= maxRequests) {
      return res.status(429).json({ error: "Troppe richieste, riprova tra qualche minuto" });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

/** Who may receive a public, unauthenticated email (contact form): only the gallery. */
export function isPublicEmailRecipient(to: unknown): boolean {
  const list = Array.isArray(to) ? to : [to];
  return list.length > 0 && list.every((addr) => String(addr || "").trim().toLowerCase() === SUPER_ADMIN_EMAIL);
}
