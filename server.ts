import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";
import compression from "compression";
import { initializeApp, cert, getApps, getApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { isLocalDevRequest } from "./src/utils/isLocalDevRequest.ts";
import {
  fetchPreviewDocument,
  fetchPublishedEntityForSeo,
  fetchSeoCatalog,
  fetchWriterRelatedExhibitions,
  getAdminFirestore,
} from "./src/utils/previewServer.ts";
import {
  applySeoHtml,
  composePublicSeo,
  withForeignHreflang,
  EMPTY_CATALOG,
  isNoIndexPath,
  isReversedRedirect,
  pageIdFromSlug,
  pageSlugFromId,
  resolvePublicRedirect,
  resolveSlugLanguageRedirect,
  SITEMAP_PAGE_SKIP,
  sitemapLoc,
  type SeoCatalog,
} from "./src/utils/seoDocument.ts";
import { homeLanguageRedirect } from "./src/utils/lang.ts";
import {
  createWatermarkedImage,
  isAllowedWatermarkSrc,
  parseWatermarkBakeMode,
} from "./src/utils/watermarkImageServer.ts";
import { clearWriterCollectionCache, listWriterCollectionProducts } from "./src/utils/fourthwallCatalog.ts";
import { ingestFourthwallEvent } from "./src/utils/fourthwallIngest.ts";
import {
  buildFourthwallProductName,
  createDraftDesignProduct,
  describeImage,
  downloadStorageImage,
  uploadMediaToFourthwall,
} from "./src/utils/fourthwallPublisher.ts";
import { writerCollectionUrl } from "./src/utils/fourthwallStore.ts";
import { verifyFourthwallSignature } from "./src/utils/fourthwallWebhook.ts";
import { expectedPodSupports, type PodSupporto } from "./src/utils/mostraValidation.ts";
import { getStoreDictionary, isStoreTargetLang, STORE_TARGET_LANGS, translateStoreTexts } from "./src/utils/storeTranslate.ts";
import { rateLimit, requireAdmin, requireSignedIn, userFromRequest } from "./src/utils/apiAuthServer.ts";
import { HONEYPOT_FIELD, checkFormToken, contentSpamReason, issueFormToken, makeLimiter, turnstileSiteKey, verifyTurnstile } from "./src/server/formGuard.ts";
import { registerContractRoutes } from "./src/server/contractRoutes.ts";
import { printPathOf } from "./src/utils/printFile.ts";
import { readPrintFile, registerPrintFileRoutes } from "./src/server/printFiles.ts";
import { removeUnsoldShaoneWorks } from "./src/server/shaoneStoreUpdate.ts";
import { registerMediaRoutes, warmExhibitionMedia } from "./src/server/mediaRoutes.ts";
import { registerOnboardingRoutes } from "./src/server/onboardingRoutes.ts";
import { renderEmailTemplate } from "./src/server/emailTemplates.ts";
import { checkNotify } from "./src/server/notifyPolicy.ts";
import { SUPER_ADMIN_EMAIL } from "./src/constants/admin.ts";
import { adminKnowledge, publicKnowledge, publicRefusal } from "./src/server/chatKnowledge.ts";
import { translateFieldMap, translateFromEnglish, translateToEnglish } from "./src/utils/geminiTranslate.ts";
import { TRANSLATABLE_COLLECTIONS, translateChatConfig, translateDocument } from "./src/server/contentTranslation.ts";

const CANONICAL_ORIGIN = "https://tagtalesgallery.com";
const DEFAULT_OG_IMAGE = `${CANONICAL_ORIGIN}/og-default.jpg`;

dotenv.config();

// Attempt to inject latest keys from AI Studio container
try {
  const devEnvPath = path.resolve(process.cwd(), '../.dev.env.json');
  if (fs.existsSync(devEnvPath)) {
    const devEnv = JSON.parse(fs.readFileSync(devEnvPath, 'utf8'));
    for (const key in devEnv) {
       process.env[key] = devEnv[key];
    }
  }
} catch (e) {
  console.error("Could not load .dev.env.json", e);
}

let aiInstance: GoogleGenAI | null = null;

const getFirebaseConfig = () => {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      return {
        projectId: config.projectId || process.env.FIREBASE_PROJECT_ID || "gen-lang-client-0591253558",
        databaseId: config.firestoreDatabaseId || process.env.FIREBASE_DATABASE_ID || "ai-studio-a2b09391-a17c-4730-a9b9-0ed2e7574168"
      };
    }
  } catch (e) {
    console.error("Could not load firebase-applet-config.json", e);
  }
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || "gen-lang-client-0591253558",
    databaseId: process.env.FIREBASE_DATABASE_ID || "ai-studio-a2b09391-a17c-4730-a9b9-0ed2e7574168"
  };
};

function getAi(): GoogleGenAI {
  if (!aiInstance) {
    let apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
    if (apiKey) {
       apiKey = apiKey.replace(/^["']|["']$/g, '');
    }
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

const getSendFoxToken = () => {
  let token = process.env.SENDFOX_ACCESS_TOKEN?.trim() || "";
  if (!token) {
    const base64Token = process.env.SENDFOX_ACCESS_TOKEN_BASE64?.trim();
    if (base64Token) {
      try {
        token = Buffer.from(base64Token, "base64").toString("utf8").trim();
      } catch (e) {
        console.error("Failed to decode SENDFOX_ACCESS_TOKEN_BASE64:", e);
      }
    }
  }
  return token;
};

async function sendEmailThroughSmtpOrService(to: string, subject: string, html: string) {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM || "info@tagtales.gallery";
  const resendApiKey = process.env.RESEND_API_KEY;

  if (resendApiKey) {
    console.log("Attempting to send mail via Resend API...");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: smtpFrom || "onboarding@resend.dev",
        to,
        subject,
        html
      })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend email dispatch failed: ${errText}`);
    }
    console.log("Email dispatched via Resend successfully.");
    return { success: true, provider: "resend" };
  }

  if (smtpHost && smtpUser && smtpPass) {
    console.log(`Attempting to send mail via Nodemailer SMTP (${smtpHost})...`);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465 || process.env.SMTP_SECURE === "true",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      // Sandbox untrusted content paths/URLs (GHSA-p6gq-j5cr-w38f / GHSA-wqvq-jvpq-h66f)
      disableFileAccess: true,
      disableUrlAccess: true,
    });

    await transporter.sendMail({
      from: smtpFrom,
      to,
      subject,
      html,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    console.log("Email sent successfully via SMTP.");
    return { success: true, provider: "smtp" };
  }

  throw new Error("No mail service configured on backend. Please configure either SMTP_HOST/SMTP_USER/SMTP_PASS or RESEND_API_KEY.");
}

let firebaseAdminInitError: string | null = null;

function initFirebaseAdmin(): boolean {
  try {
    if (getApps().length) {
      return true;
    }

    const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    const keyPaths = [
      path.resolve(process.cwd(), "serviceAccountKey.json"),
      path.resolve(process.cwd(), "var/serviceAccountKey.json"),
    ];

    let credentialSource = "";
    let credential;

    if (b64) {
      credential = cert(JSON.parse(Buffer.from(b64, "base64").toString("utf8")));
      credentialSource = "FIREBASE_SERVICE_ACCOUNT_BASE64";
    } else if (raw) {
      credential = cert(JSON.parse(raw));
      credentialSource = "FIREBASE_SERVICE_ACCOUNT_KEY";
    } else {
      const keyPath = keyPaths.find((p) => fs.existsSync(p));
      if (keyPath) {
        credential = cert(JSON.parse(fs.readFileSync(keyPath, "utf8")));
        credentialSource = keyPath;
      }
    }

    if (!credential) {
      firebaseAdminInitError =
        "Nessuna service account trovata. Metti serviceAccountKey.json nella root del progetto.";
      return false;
    }

    initializeApp({ credential });
    console.log(`Firebase Admin inizializzato (${credentialSource})`);
    firebaseAdminInitError = null;
    return true;
  } catch (err: any) {
    firebaseAdminInitError = err?.message || String(err);
    console.warn("Firebase Admin init failed:", firebaseAdminInitError);
    return false;
  }
}

async function getFirebaseAdminAuth() {
  if (!getApps().length && !initFirebaseAdmin()) {
    throw new Error(firebaseAdminInitError || "Firebase Admin non inizializzato");
  }

  return getAuth(getApp());
}

function getPreviewFirestore() {
  if (!getApps().length && !initFirebaseAdmin()) {
    throw new Error(firebaseAdminInitError || "Firebase Admin non inizializzato");
  }
  const { databaseId } = getFirebaseConfig();
  return getAdminFirestore(databaseId);
}

// Access control for /api routes: Firebase ID token in "Authorization: Bearer <token>".
const authDeps = { getAuth: getFirebaseAdminAuth, getDb: getPreviewFirestore };
const adminOnly = requireAdmin(authDeps);
const signedInOnly = requireSignedIn(authDeps);

function toAbsoluteUrl(url: string | undefined): string {
  if (!url?.trim()) return DEFAULT_OG_IMAGE;
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `${CANONICAL_ORIGIN}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

/** /fr/x, /de/x e /es/x seguono le pagine inglesi /en/x (stessi slug). */
function asEnglishPath(reqPath: string): string {
  return reqPath.replace(/^\/(fr|de|es)(?=\/|$)/, "/en");
}

const STATIC_PUBLIC_PATHS = new Set([
  "/",
  "/en",
  "/writers",
  "/en/writers",
  "/exhibitions",
  "/en/exhibitions",
  "/magazine",
  "/en/magazine",
  "/about",
  "/en/about",
  "/agents",
  "/en/agents",
  "/apply",
  "/en/apply",
  "/login",
  "/en/login",
]);

type RouteResolveResult =
  | { kind: "ok"; entity?: Record<string, unknown> | null; entityKind?: "exhibition" | "writer" | "article" | null }
  | { kind: "not_found" }
  | { kind: "spa" };

async function resolvePublicRoute(rawPath: string): Promise<RouteResolveResult> {
  const reqPath = asEnglishPath(rawPath);
  const pathNoSlash = reqPath.replace(/\/$/, "") || "/";

  if (pathNoSlash.startsWith("/app") || pathNoSlash.startsWith("/api")) {
    return { kind: "spa" };
  }

  if (STATIC_PUBLIC_PATHS.has(pathNoSlash)) {
    return { kind: "ok" };
  }

  const infoMatch = pathNoSlash.match(/^\/(?:en\/)?info\/([^/]+)$/);
  if (infoMatch) {
    try {
      const db = getPreviewFirestore();
      const docSnap = await db.collection("pagine").doc(pageIdFromSlug(infoMatch[1])).get();
      if (!docSnap.exists) return { kind: "not_found" };
      const data = docSnap.data() || {};
      if (data.published !== true && data.isPublished !== true) {
        return { kind: "not_found" };
      }
      return { kind: "ok" };
    } catch {
      return { kind: "ok" };
    }
  }

  const exhibitionMatch = pathNoSlash.match(/^\/(?:en\/)?exhibitions\/([^/]+)$/);
  if (exhibitionMatch) {
    try {
      const db = getPreviewFirestore();
      const entity = await fetchPublishedEntityForSeo(db, "mostre", exhibitionMatch[1]);
      if (!entity) return { kind: "not_found" };
      return { kind: "ok", entity, entityKind: "exhibition" };
    } catch {
      return { kind: "ok" };
    }
  }

  const writerMatch = pathNoSlash.match(/^\/(?:en\/)?writers\/([^/]+)$/);
  if (writerMatch) {
    try {
      const db = getPreviewFirestore();
      const entity = await fetchPublishedEntityForSeo(db, "scrittori", writerMatch[1]);
      if (!entity) return { kind: "not_found" };
      return { kind: "ok", entity, entityKind: "writer" };
    } catch {
      return { kind: "ok" };
    }
  }

  const articleMatch = pathNoSlash.match(/^\/(?:en\/)?magazine\/([^/]+)$/);
  if (articleMatch) {
    try {
      const db = getPreviewFirestore();
      const entity = await fetchPublishedEntityForSeo(db, "articoli", articleMatch[1]);
      if (!entity) return { kind: "not_found" };
      return { kind: "ok", entity, entityKind: "article" };
    } catch {
      return { kind: "ok" };
    }
  }

  return { kind: "not_found" };
}

function registerPreviewRoute(
  app: express.Application,
  pathSegment: "exhibition" | "writer" | "article",
  collectionName: "mostre" | "scrittori" | "articoli",
) {
  app.get(`/api/preview/${pathSegment}/:slug`, async (req, res) => {
    try {
      const token = typeof req.query.token === "string" ? req.query.token : undefined;
      const db = getPreviewFirestore();
      const payload = await fetchPreviewDocument(db, collectionName, req.params.slug, token);
      if (!payload) {
        return res.status(404).json({ error: "Not found" });
      }
      res.json(payload);
    } catch (error: any) {
      console.error(`Preview ${pathSegment} error:`, error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });
}

async function startServer() {
  initFirebaseAdmin();

  const app = express();
  // Hostinger/LiteSpeed sits in front of Node — needed for correct host/proto on redirects
  app.set("trust proxy", true);

  const canonicalHost = "tagtalesgallery.com";
  const wwwHost = `www.${canonicalHost}`;

  function requestHost(req: express.Request): string {
    const forwarded = req.get("x-forwarded-host");
    const raw = (forwarded || req.headers.host || "").split(",")[0].trim();
    return raw.split(":")[0].toLowerCase();
  }

  function redirectWwwToCanonical(
    req: express.Request,
    res: express.Response,
  ): boolean {
    if (requestHost(req) !== wwwHost) return false;
    res.redirect(301, `https://${canonicalHost}${req.originalUrl}`);
    return true;
  }

  // Canonical host first — before compression, body parser, and robots/sitemap routes.
  // (If www /robots.txt still returns 200, LiteSpeed is serving a static file before Node:
  // delete orphan robots.txt outside hbuilds/current/ in Hostinger File Manager.)
  app.use((req, res, next) => {
    if (redirectWwwToCanonical(req, res)) return;
    next();
  });

  app.use(compression());
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({
    limit: '10mb',
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    },
  }));

  // Canonical URL hygiene: strip trailing slash (except "/") and /artists → /writers.
  // Apply legacy redirects on the slash-stripped path so old dual-slugs resolve in one hop
  // (e.g. /su-di-noi/ → /about).
  app.use((req, res, next) => {
    const rawPath = req.path || "/";
    const qs = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    if (isReversedRedirect(rawPath)) res.setHeader("Clear-Site-Data", '"cache"');

    if (rawPath.length > 1 && rawPath.endsWith("/")) {
      const stripped = rawPath.replace(/\/+$/, "") || "/";
      const legacyFromStrip = resolvePublicRedirect(stripped);
      return res.redirect(301, `${legacyFromStrip || stripped}${qs}`);
    }

    const artistsMatch = rawPath.match(/^(\/en)?\/artists(\/.*)?$/);
    if (artistsMatch) {
      const prefix = artistsMatch[1] || "";
      const rest = artistsMatch[2] || "";
      return res.redirect(301, `${prefix}/writers${rest}${qs}`);
    }

    if (rawPath === "/coming-soon" || rawPath === "/en/coming-soon") {
      return res.redirect(301, rawPath.startsWith("/en") ? "/en" : "/");
    }

    const legacyTarget = resolvePublicRedirect(rawPath);
    if (legacyTarget) {
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.redirect(301, `${legacyTarget}${qs}`);
    }

    next();
  });

  // SEO files: register early so Hostinger/Passenger never falls through to SPA.
  // If /robots.txt still returns old content or HTML 404, a static file outside
  // Node is intercepting the request (delete orphan robots.txt in File Manager).
  // Common typo: Google/users sometimes request /robot.txt (missing "s")
  app.get(["/robot.txt", "/robot.txt/"], (req, res) => {
    if (redirectWwwToCanonical(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    res.redirect(301, "/robots.txt");
  });

  // Versione della cache immagini: la legge il server, perché la raccolta `settings` è riservata agli admin.
  app.get("/api/cache-version", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    try {
      const snap = await getPreviewFirestore().collection("settings").doc("cache").get();
      res.json({ version: String(snap.data()?.version || "1.0.0") });
    } catch {
      res.json({ version: null });
    }
  });

  app.get(["/robots.txt", "/robots.txt/"], (req, res) => {
    if (redirectWwwToCanonical(req, res)) return;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-TT-Robots", "express");
    res.send(`# Crawler di addestramento di modelli di intelligenza artificiale: esclusi.
# I crawler dei motori di ricerca e degli assistenti di ricerca restano ammessi.
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: anthropic-ai
User-agent: CCBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Bytespider
User-agent: meta-externalagent
User-agent: cohere-ai
User-agent: Diffbot
Disallow: /

User-agent: *
Allow: /
Disallow: /app
Disallow: /api/
Disallow: /login
Disallow: /firma/
Disallow: /en/login
Disallow: /fr/login
Disallow: /de/login
Disallow: /es/login
Sitemap: https://tagtalesgallery.com/sitemap.xml
`);
  });

  app.get(["/sitemap.xml", "/sitemap.xml/"], async (req, res) => {
    if (redirectWwwToCanonical(req, res)) return;
    try {
      let catalog: SeoCatalog = EMPTY_CATALOG;
      const today = new Date().toISOString().split("T")[0];

      try {
        catalog = await fetchSeoCatalog(getPreviewFirestore());
      } catch (err) {
        console.warn(
          "Sitemap: Firebase Admin unavailable, dynamic URLs omitted.",
          err,
        );
      }

      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;

      const addUrl = (
        pathIt: string,
        pathEn: string,
        priority: string = "0.8",
        changefreq: string = "weekly",
        lastmod: string = today,
      ) => {
        const it = sitemapLoc(pathIt);
        const en = sitemapLoc(pathEn);
        const alternates = withForeignHreflang({ it, en });
        const write = (loc: string) => {
          xml += `  <url>\n`;
          xml += `    <loc>${loc}</loc>\n`;
          xml += `    <lastmod>${lastmod}</lastmod>\n`;
          for (const code of ["it", "en", "fr", "de", "es"] as const) {
            xml += `    <xhtml:link rel="alternate" hreflang="${code}" href="${alternates[code]}"/>\n`;
          }
          xml += `    <xhtml:link rel="alternate" hreflang="x-default" href="${alternates.it}"/>\n`;
          xml += `    <changefreq>${changefreq}</changefreq>\n`;
          xml += `    <priority>${priority}</priority>\n`;
          xml += `  </url>\n`;
        };
        write(it);
        write(en);
        write(alternates.fr!);
        write(alternates.de!);
        write(alternates.es!);
      };

      addUrl("/", "/en", "1.0", "weekly", today);
      addUrl("/writers", "/en/writers", "0.9", "weekly", today);
      addUrl("/exhibitions", "/en/exhibitions", "0.9", "weekly", today);
      addUrl("/magazine", "/en/magazine", "0.9", "weekly", today);
      addUrl("/agents", "/en/agents", "0.7", "weekly", today);
      addUrl("/apply", "/en/apply", "0.6", "monthly", today);
      addUrl("/about", "/en/about", "0.6", "monthly", today);

      catalog.writers.forEach((item) => {
        addUrl(`/writers/${item.slugEn}`, `/en/writers/${item.slugEn}`, "0.8", "weekly", item.lastmod || today);
      });
      catalog.exhibitions.forEach((item) => {
        addUrl(`/exhibitions/${item.slugEn}`, `/en/exhibitions/${item.slugEn}`, "0.8", "weekly", item.lastmod || today);
      });
      catalog.articles.forEach((item) => {
        addUrl(`/magazine/${item.slugEn}`, `/en/magazine/${item.slugEn}`, "0.8", "weekly", item.lastmod || today);
      });
      catalog.pages
        .filter((page) => !SITEMAP_PAGE_SKIP.has(page.id))
        .forEach((page) =>
          addUrl(`/info/${pageSlugFromId(page.id)}`, `/en/info/${pageSlugFromId(page.id)}`, "0.7", "monthly", page.lastmod || today),
        );

      xml += `</urlset>`;
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=300");
      res.setHeader("X-TT-Sitemap", "express");
      res.send(xml);
    } catch (error) {
      console.error("Sitemap error:", error);
      res.status(500).send("Error generating sitemap");
    }
  });

  registerMediaRoutes(app);

  // Steganographic + micro-baked watermark proxy for exhibition images
  app.get("/api/media/watermark", async (req, res) => {
    try {
      // Express already decodes query values once — do not decodeURIComponent again
      // (would turn Firebase path %2F into / and break the object URL).
      const src = typeof req.query.src === "string" ? req.query.src.trim() : "";
      if (!src) {
        return res.status(400).json({ error: "Missing src" });
      }
      if (!isAllowedWatermarkSrc(src)) {
        return res.status(400).json({ error: "src host not allowed" });
      }

      const mode = parseWatermarkBakeMode(req.query.mode);
      const { buffer, contentType } = await createWatermarkedImage(src, mode);
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=900, stale-while-revalidate=3600");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.send(buffer);
    } catch (err: any) {
      console.error("Watermark proxy error:", err?.message || err);
      const src = typeof req.query.src === "string" ? req.query.src.trim() : "";
      // Keep <img> usable: redirect to the validated original when processing fails
      if (src && isAllowedWatermarkSrc(src)) {
        return res.redirect(302, src);
      }
      return res.status(502).json({ error: "Unable to watermark image" });
    }
  });

  registerPreviewRoute(app, "exhibition", "mostre");
  registerPreviewRoute(app, "writer", "scrittori");
  registerPreviewRoute(app, "article", "articoli");

  app.get("/api/preview/writer/:slug/exhibitions", async (req, res) => {
    try {
      const token = typeof req.query.token === "string" ? req.query.token : undefined;
      const db = getPreviewFirestore();
      const payload = await fetchWriterRelatedExhibitions(db, req.params.slug, token);
      if (!payload) {
        return res.status(404).json({ error: "Not found" });
      }
      res.json(payload);
    } catch (error: any) {
      console.error("Preview writer exhibitions error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  // Dev-only: mint a Firebase custom token for the super-admin (localhost only).
  app.post("/api/dev/admin-login", async (req, res) => {
    if (!isLocalDevRequest(req)) {
      return res.status(404).json({ error: "Not found" });
    }

    const adminUid = process.env.DEV_ADMIN_UID || "ZVQqmqZ99yPV6vVThQ56v9YjZsK2";
    const adminEmail = process.env.DEV_ADMIN_EMAIL || "claudio@brignole.ch";

    // Account di prova (test simulati, blocco 7 della roadmap): solo indirizzi elencati in DEV_TEST_EMAILS, solo in locale.
    const testEmail = String(req.body?.email || "").trim().toLowerCase();
    if (testEmail) {
      const allowed = String(process.env.DEV_TEST_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
      if (!allowed.includes(testEmail)) return res.status(403).json({ error: "Indirizzo non tra gli account di prova (DEV_TEST_EMAILS)" });
      try {
        const authAdmin = await getFirebaseAdminAuth();
        const user = await authAdmin.getUserByEmail(testEmail);
        const token = await authAdmin.createCustomToken(user.uid);
        return res.json({ method: "customToken", token, email: testEmail });
      } catch (err: any) {
        return res.status(404).json({ error: `Account di prova non trovato: ${err?.message || err}` });
      }
    }

    try {
      const authAdmin = await getFirebaseAdminAuth();
      const token = await authAdmin.createCustomToken(adminUid);
      return res.json({ method: "customToken", token, email: adminEmail });
    } catch (err: any) {
      console.warn("Dev admin custom token failed:", err?.message || err);
    }

    const password = process.env.DEV_ADMIN_PASSWORD;
    if (password) {
      return res.json({ method: "password", email: adminEmail, password });
    }

    return res.status(503).json({
      error:
        "Login dev non configurato. Aggiungi FIREBASE_SERVICE_ACCOUNT_BASE64 (consigliato) o DEV_ADMIN_PASSWORD in .env",
    });
  });

  const resolveNotifyAddress = async (target: string): Promise<string | null> => {
    const db = authDeps.getDb();
    if (target === "admin") return SUPER_ADMIN_EMAIL;
    if (target.startsWith("uid:")) {
      const uid = target.slice(4).trim();
      if (!/^[A-Za-z0-9]{6,128}$/.test(uid)) return null;
      const snap = await db.collection("users").doc(uid).get();
      const fromDoc = String(snap.data()?.email || "").trim();
      if (fromDoc.includes("@")) return fromDoc;
      try {
        const account = await (await getFirebaseAdminAuth()).getUser(uid);
        return account.email || null;
      } catch {
        return null;
      }
    }
    if (target.startsWith("agenteDellaMostra:")) {
      const mostraId = target.slice("agenteDellaMostra:".length).trim();
      if (!mostraId) return null;
      const mostraSnap = await db.collection("mostre").doc(mostraId).get();
      if (!mostraSnap.exists) return null;
      const mostra = mostraSnap.data() || {};
      if (mostra.agenteId) {
        const agent = await db.collection("agenti").doc(String(mostra.agenteId)).get();
        const agentEmail = String(agent.data()?.email || "").trim();
        if (agentEmail.includes("@")) return agentEmail;
        const agentUser = await db.collection("users").doc(String(mostra.agenteId)).get();
        const userEmail = String(agentUser.data()?.email || "").trim();
        return userEmail.includes("@") ? userEmail : null;
      }
      if (mostra.formula === "fai_da_te" && mostra.scrittoreId) {
        const writer = await db.collection("scrittori").doc(String(mostra.scrittoreId)).get();
        const writerEmail = String(writer.data()?.emailContatto || "").trim();
        if (writerEmail.includes("@")) return writerEmail;
        const uid = String(writer.data()?.uid || "");
        if (uid) {
          const writerUser = await db.collection("users").doc(uid).get();
          const userEmail = String(writerUser.data()?.email || "").trim();
          if (userEmail.includes("@")) return userEmail;
        }
      }
      return SUPER_ADMIN_EMAIL;
    }
    return null;
  };

  /** Lingua di chi riceve l'email: quella impostata nella sua area riservata; per l'amministratore sempre l'italiano. */
  const resolveRecipientLanguage = async (target: string): Promise<string | null> => {
    const db = authDeps.getDb();
    const langOf = async (uid: string) => {
      if (!uid) return null;
      const l = String((await db.collection("users").doc(uid).get()).data()?.language || "").toLowerCase();
      return ["it", "en", "fr", "de", "es"].includes(l) ? l : null;
    };
    try {
      if (target === "admin") return "it";
      if (target.startsWith("uid:")) return await langOf(target.slice(4).trim());
      if (target.startsWith("agenteDellaMostra:")) {
        const mostra = (await db.collection("mostre").doc(target.slice("agenteDellaMostra:".length).trim()).get()).data() || {};
        if (mostra.agenteId) return await langOf(String(mostra.agenteId));
        if (mostra.scrittoreId) {
          const writer = (await db.collection("scrittori").doc(String(mostra.scrittoreId)).get()).data() || {};
          return await langOf(String(writer.uid || ""));
        }
      }
    } catch {
      return null;
    }
    return null;
  };

  // Moduli pubblici: gettone firmato da chiedere quando il modulo viene mostrato (vedi src/server/formGuard.ts).
  app.get("/api/form-token", rateLimit(60, 10 * 60 * 1000), (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ token: issueFormToken(), turnstileSiteKey: turnstileSiteKey() });
  });

  const publicFormPerIp = makeLimiter(4, 60 * 60 * 1000);
  const publicFormPerEmail = makeLimiter(3, 24 * 60 * 60 * 1000);

  app.post("/api/notify", rateLimit(20, 10 * 60 * 1000), async (req, res) => {
    try {
      const template = String(req.body?.template || "");
      const target = String(req.body?.to || "");
      let data = req.body?.data && typeof req.body.data === "object" ? req.body.data : {};
      const sender = await userFromRequest(req, authDeps);
      const denied = checkNotify(sender, target, template);
      if (denied) return res.status(denied.status).json({ error: denied.error });

      if (!sender) {
        const guard = req.body?.guard && typeof req.body.guard === "object" ? req.body.guard : {};
        const tokenState = checkFormToken(guard.token);
        if (tokenState === "missing" || tokenState === "invalid") return res.status(400).json({ error: "form_token" });
        if (tokenState === "expired") return res.status(400).json({ error: "form_expired" });
        if (!(await verifyTurnstile(guard.turnstile, req.ip))) return res.status(400).json({ error: "form_check" });
        const spamReason =
          String(guard[HONEYPOT_FIELD] || "").trim() ? "campo esca" :
          tokenState === "too_fast" ? "troppo veloce" :
          contentSpamReason(data) ||
          (!publicFormPerIp(req.ip || "unknown") ? "limite IP" : null) ||
          (!publicFormPerEmail(String(data.email || "").toLowerCase()) ? "limite email" : null);
        if (spamReason) {
          console.warn(`Modulo pubblico scartato (${spamReason}): ${template} da ${String(data.email || "").slice(0, 80)}`);
          return res.json({ success: true });
        }
        // Solo i campi del modulo, accorciati; renderEmailTemplate li trasforma poi in testo semplice.
        data = {
          language: data.language,
          name: String(data.name || "").slice(0, 120),
          email: String(data.email || "").slice(0, 200),
          message: String(data.message || "").slice(0, 5000),
        };
      }
      const address = await resolveNotifyAddress(target);
      if (!address) return res.status(404).json({ error: "Destinatario non trovato" });
      const recipientLanguage = await resolveRecipientLanguage(target);
      const rendered = renderEmailTemplate(template, recipientLanguage || String(data.language || "it"), data);
      if (!rendered) return res.status(400).json({ error: "Modello sconosciuto" });
      const result = await sendEmailThroughSmtpOrService(address, rendered.subject, rendered.html);
      res.json(result);
    } catch (error: any) {
      console.error("Notify error:", error);
      res.status(500).json({ error: "Invio email non riuscito" });
    }
  });

  app.post("/api/send-email", rateLimit(20, 10 * 60 * 1000), async (req, res) => {
    try {
      const { to, subject, html } = req.body;
      if (!to || !subject || !html) {
        return res.status(400).json({ error: "Missing required fields: to, subject, or html" });
      }
      // Senza login solo la galleria. Con login solo l'amministratore.
      // Senza login non si manda più niente da qui: i moduli pubblici passano da /api/notify con i controlli antispam.
      const sender = await userFromRequest(req, authDeps);
      if (!sender) {
        return res.status(401).json({ error: "Accesso richiesto" });
      }
      if (!sender.isAdmin) {
        return res.status(403).json({ error: "Solo amministratore" });
      }

      const result = await sendEmailThroughSmtpOrService(to, subject, html);
      res.json(result);
    } catch (error: any) {
      console.error("Direct sendEmail error in server API:", error);
      res.status(500).json({ error: error.message || "Email send failed" });
    }
  });

  app.post(["/api/newsletter/subscribe", "/api/newsletter/subscribe/"], rateLimit(10, 10 * 60 * 1000), async (req, res) => {
    try {
      const { email, first_name, lists } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      const sendfoxToken = getSendFoxToken();
      if (!sendfoxToken) {
        console.warn("SendFox API Token is not configured. Falling back to local success simulation.");
        return res.json({ 
          success: true, 
          simulated: true, 
          message: "Mailing list subscription simulated successfully (SENDFOX_ACCESS_TOKEN is missing)." 
        });
      }

      // Use default list from environment variables if none passed and configured
      let targetLists = lists;
      if (!targetLists && process.env.SENDFOX_DEFAULT_LIST_ID) {
        const defaultListId = parseInt(process.env.SENDFOX_DEFAULT_LIST_ID, 10);
        if (!isNaN(defaultListId)) {
          targetLists = [defaultListId];
        }
      }

      const bodyPayload: any = {
        email: email,
      };
      if (first_name) {
        bodyPayload.first_name = first_name;
      }
      if (targetLists && Array.isArray(targetLists)) {
        bodyPayload.lists = targetLists;
      }

      const response = await fetch("https://api.sendfox.com/contacts", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${sendfoxToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(bodyPayload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("SendFox API error:", errorText);
        let errorMessage = `SendFox subscription failed: ${errorText}`;
        try {
          const parsed = JSON.parse(errorText);
          errorMessage = parsed.message || (parsed.errors ? Object.values(parsed.errors).flat().join(", ") : errorText);
        } catch (e) {
          // Fallback to text
        }
        return res.status(response.status).json({ success: false, error: errorMessage });
      }

      const data = await response.json();
      res.json({ success: true, data });
    } catch (error: any) {
      console.error("Newsletter subscription error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.get("/api/newsletter/lists", adminOnly, async (req, res) => {
    try {
      const sendfoxToken = getSendFoxToken();
      if (!sendfoxToken) {
        return res.json({ 
          lists: [
            { id: 11, name: "Lista Generale TagTales", contacts_count: 3 },
            { id: 22, name: "Collezionisti Opere Originali", contacts_count: 1 },
            { id: 33, name: "Lista Newsletter Inglese (EN)", contacts_count: 0 }
          ],
          simulated: true 
        });
      }

      const response = await fetch("https://api.sendfox.com/lists", {
        headers: {
          "Authorization": `Bearer ${sendfoxToken}`,
          "Accept": "application/json"
        }
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error("SendFox fetch lists error:", errorData);
        return res.status(response.status).json({ error: "Failed to fetch lists from SendFox" });
      }

      const data = await response.json();
      res.json({ lists: data.data || [], simulated: false });
    } catch (error: any) {
      console.error("Fetch lists error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.get("/api/newsletter/contacts", adminOnly, async (req, res) => {
    try {
      const sendfoxToken = getSendFoxToken();
      if (!sendfoxToken) {
        return res.json({
          contacts: [
            { id: 101, email: "collector.milano@art.it", first_name: "Alessandro", lists: [11, 22], status: "active", created_at: "2026-05-18T10:00:00.000000Z" },
            { id: 102, email: "phase2.legend@graff.ch", first_name: "Phase2 Tribute", lists: [11], status: "active", created_at: "2026-05-19T14:30:00.000000Z" },
            { id: 103, email: "spray_lover@gmail.com", first_name: "Marco", lists: [11], status: "unsubscribed", created_at: "2026-05-15T09:12:00.000000Z" },
            { id: 104, email: "claudio@brignole.ch", first_name: "Claudio", lists: [11, 22], status: "active", created_at: "2026-05-10T12:00:00.000000Z" },
          ],
          simulated: true
        });
      }

      const response = await fetch("https://api.sendfox.com/contacts", {
        headers: {
          "Authorization": `Bearer ${sendfoxToken}`,
          "Accept": "application/json"
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("SendFox fetch contacts error:", errorText);
        return res.status(response.status).json({ error: "Failed to fetch contacts from SendFox" });
      }

      const data = await response.json();
      res.json({ 
        contacts: data.data || [], 
        total: data.total || (data.data ? data.data.length : 0),
        simulated: false 
      });
    } catch (error: any) {
      console.error("Fetch contacts error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.post("/api/newsletter/lists", adminOnly, async (req, res) => {
    try {
      const sendfoxToken = getSendFoxToken();
      const { name } = req.body;
      if (!name) {
        return res.status(400).json({ error: "List name is required" });
      }

      if (!sendfoxToken) {
        return res.json({
          success: true,
          data: { id: Math.floor(Math.random() * 1000) + 100, name: name, contacts_count: 0 },
          simulated: true
        });
      }

      const response = await fetch("https://api.sendfox.com/lists", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${sendfoxToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return res.status(response.status).json({ error: `Failed to create list: ${errorText}` });
      }

      const data = await response.json();
      res.json({ success: true, data });
    } catch (error: any) {
      console.error("Create list error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.get("/api/newsletter/campaigns", adminOnly, async (req, res) => {
    try {
      const sendfoxToken = getSendFoxToken();
      if (!sendfoxToken) {
        return res.json({
          campaigns: [
            { id: 501, name: "Lancio nuova Minimostra: Phase2", subject: "In anteprima le leggende del Writing di New York", status: "Sent", stats: { sent: 154, open_rate: "54%", click_rate: "12%" } },
            { id: 502, name: "Intervista a Rae Martini: Milano Graffiti", subject: "Rae Martini si racconta su TagTales Gallery", status: "Draft" },
          ],
          simulated: true
        });
      }

      const response = await fetch("https://api.sendfox.com/campaigns", {
        headers: {
          "Authorization": `Bearer ${sendfoxToken}`,
          "Accept": "application/json"
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("SendFox fetch campaigns error:", errorText);
        return res.status(response.status).json({ error: "Failed to fetch campaigns" });
      }

      const data = await response.json();
      res.json({ campaigns: data.data || [], simulated: false });
    } catch (error: any) {
      console.error("Fetch campaigns error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.post("/api/newsletter/campaigns", adminOnly, async (req, res) => {
    try {
      const sendfoxToken = getSendFoxToken();
      const { name, subject, body, list_id } = req.body;

      if (!name || !subject || !body) {
        return res.status(400).json({ error: "Name, subject, and body are required to create a campaign." });
      }

      if (!sendfoxToken) {
        return res.json({
          success: true,
          data: { id: Math.floor(Math.random() * 1000) + 1000, name, subject, body, list_id, status: "Draft" },
          simulated: true
        });
      }

      let finalHtml = body;
      if (!finalHtml.includes("{{unsubscribe_url}}")) {
        // Automatically inject mandatory SendFox unsubscribe link
        finalHtml += `<br/><br/><hr style="border:0;border-top:1px solid #eae3d9;margin:20px 0;"/><p style="font-size:11px;color:#666;text-align:center;">Ricevi questa email perché sei iscritto alla newsletter di TagTales Gallery.<br/><a href="{{unsubscribe_url}}" style="color:#ff4f00;text-decoration:underline;">Disiscriviti</a> per non ricevere più comunicazioni.</p>`;
      }

      const response = await fetch("https://api.sendfox.com/campaigns", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${sendfoxToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ 
          title: name, 
          subject: subject, 
          html: finalHtml, 
          from_name: process.env.SENDFOX_FROM_NAME || "TagTales Gallery",
          from_email: process.env.SENDFOX_FROM_EMAIL || "info@tagtales.gallery",
          lists: (() => {
            if (!list_id) return [];
            const parsed = parseInt(list_id, 10);
            return isNaN(parsed) ? [] : [parsed];
          })()
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("SendFox campaign creation failed:", errorText);
        let errorMessage = `Failed to create campaign: ${errorText}`;
        try {
          const parsed = JSON.parse(errorText);
          errorMessage = parsed.message || (parsed.errors ? Object.values(parsed.errors).flat().join(", ") : errorText);
        } catch (e) {
          // Fallback to text
        }
        return res.status(response.status).json({ success: false, error: errorMessage });
      }

      const data = await response.json();
      res.json({ success: true, data });
    } catch (error: any) {
      console.error("Create campaign error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.post("/api/newsletter/automation/suggest", adminOnly, async (req, res) => {
    try {
      const { type, writerName, exhibitionName, topic, extraContext } = req.body;
      const ai = getAi();
      
      let prompt = "";
      if (type === "writer") {
        prompt = `Scrivi una newsletter coinvolgente in lingua italiana per presentare il writer "${writerName}".
Concentrati sulla storia del graffiti writing, lo stile puro, l'energia della cultura hip-hop / street, ed evita espressioni artificiali generiche. 
Argomento e dettagli extra: ${topic || ""} ${extraContext || ""}. 
Assicurati di includere un Oggetto dell'email accattivante (Oggetto: ...) ed un corpo del messaggio con saluti amichevoli nello spirito di TagTales Gallery. Non usare riferimenti a contenuti generati da intelligenze artificiali, solo storie umane ed arte originale.`;
      } else if (type === "exhibition") {
        prompt = `Scrivi una newsletter promozionale per il lancio della mini-mostra "${exhibitionName}" del writer "${writerName}".
La mini-mostra si tiene su TagTales Gallery e contiene opere originali, stampe e poster limited edition.
Argomento e dettagli extra: ${topic || ""} ${extraContext || ""}.
Scrivi in lingua italiana. Includi un Oggetto dell'email d'impatto (Oggetto: ...) e un invito all'azione a visitare la mini-mostra per collezionare pezzi iconici firmati dal writer.`;
      } else {
        prompt = `Scrivi una newsletter speciale in lingua italiana per gli iscritti di TagTales Gallery sull'argomento: "${topic || "Cultura Graffiti"}".
Dettagli extra: ${extraContext || ""}.
Usa uno stile street, autentico e diretto. Includi un Oggetto dell'email (Oggetto: ...) e un corpo dell'email completo.`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      const text = response.text || "";
      res.json({ text });
    } catch (error: any) {
      console.error("Gemini suggestion error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.post("/api/newsletter/automation/report", adminOnly, async (req, res) => {
    try {
      const { contactsCount, listsCount, activeCount, unsubscribeCount, sampleEmails } = req.body;
      const ai = getAi();

      const prompt = `Fornisci un report strategico in formato Markdown (lingua italiana) per analizzare la crescita e l'engagement della mailing list di TagTales Gallery.
Dati correnti:
- Iscritti totali: ${contactsCount}
- Liste attive: ${listsCount}
- Contatti attivi: ${activeCount}
- Disiscritti: ${unsubscribeCount}
- Esempi di iscritti/domini: ${sampleEmails ? sampleEmails.join(", ") : "Nessuno"}

Il report dovrebbe contenere tre sezioni:
1. **Analisi dello Stato Attuale**: un riepilogo critico ma incoraggiante della composizione dei contatti (es. collezionisti vs appassionati).
2. **Strategie ed Idee di Segmentazione**: consiglia come raggruppare i contatti per aumentare le vendite di stampe digitali o quadri originali dei graffiti moderni.
3. **Puntate Ideali della Newsletter**: dai 3 idee pratiche d'invio newsletter con relativi argomenti (es. interviste storiche repentine, offerte lampo firmate).

Ritorna SOLO il testo Markdown strutturato con titoli ed elenchi puntati.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ report: response.text || "" });
    } catch (error: any) {
      console.error("Gemini report error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  app.post("/api/translate", signedInOnly, async (req, res) => {
    try {
      const ai = getAi();
      const fields = req.body?.fields;
      if (fields && typeof fields === "object" && !Array.isArray(fields)) {
        const stringFields: Record<string, string> = {};
        for (const [key, value] of Object.entries(fields)) {
          if (typeof value === "string") stringFields[key] = value;
        }
        const translated = await translateFieldMap(ai, stringFields);
        return res.json({ fields: translated });
      }

      const { text, targetLanguages } = req.body || {};
      if (typeof text !== "string" || !Array.isArray(targetLanguages) || targetLanguages.length === 0) {
        return res.status(400).json({ error: "Missing text or fields to translate" });
      }

      const results: Record<string, string> = {};
      for (const lang of targetLanguages) {
        if (lang !== "en") {
          return res.status(400).json({ error: "Only English translation is supported" });
        }
        results[lang] = await translateToEnglish(ai, text);
      }
      res.json(results);
    } catch (error: any) {
      console.error("Translation error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  // Traduzione dei contenuti in francese, tedesco e spagnolo, in background dopo ogni salvataggio dell'admin.
  /**
   * Hostinger spegne il server dopo 5 minuti senza visite, anche a metà di un lavoro.
   * Finché una traduzione è in corso il server visita se stesso ogni minuto passando dal sito pubblico.
   */
  // Risposta minima servita sempre da Node (non da file statici), usata per tenere acceso il server.
  app.get("/api/keepalive", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ ok: true, jobs: backgroundJobs });
  });
  let backgroundJobs = 0;
  let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
  async function withKeepAlive<T>(job: () => Promise<T>): Promise<T> {
    backgroundJobs++;
    if (!keepAliveTimer) {
      const origin = process.env.SITE_ORIGIN || "https://tagtalesgallery.com";
      keepAliveTimer = setInterval(() => {
        fetch(`${origin}/api/keepalive?t=${Date.now()}`, { cache: "no-store" }).catch(() => {});
      }, 60_000);
    }
    try {
      return await job();
    } finally {
      backgroundJobs--;
      if (!backgroundJobs && keepAliveTimer) {
        clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
    }
  }

  const translateOne = (ai: ReturnType<typeof getAi>, db: ReturnType<typeof getPreviewFirestore>, collection: string, id: string) =>
    collection === "chat_config"
      ? translateChatConfig(db, id, (text, lang) => translateFromEnglish(ai, text, lang)).then((translated) => ({ translated, skipped: [] }))
      : translateDocument(db, collection, id, (text, lang) => translateFromEnglish(ai, text, lang), undefined, (text) => translateToEnglish(ai, text));

  app.post("/api/translate-doc", adminOnly, async (req, res) => {
    const collection = String(req.body?.collection || "");
    const id = String(req.body?.id || "");
    const allowed = (TRANSLATABLE_COLLECTIONS as readonly string[]).includes(collection) || (collection === "chat_config" && ["public", "writers"].includes(id));
    if (!allowed || !id) {
      return res.status(400).json({ error: "Raccolta o documento non validi" });
    }
    res.status(202).json({ ok: true });
    await withKeepAlive(async () => {
      try {
        const result = await translateOne(getAi(), getPreviewFirestore(), collection, id);
        console.log(`[translate-doc] ${collection}/${id}`, result);
      } catch (error) {
        console.error(`[translate-doc] ${collection}/${id} non tradotto:`, error);
      }
    });
  });

  // Traduce in fr, de, es tutti i contenuti pubblicati (si può rilanciare: salta ciò che è già fatto).
  let translateAllRunning = false;
  app.post("/api/translate-all", adminOnly, async (_req, res) => {
    if (translateAllRunning) return res.status(409).json({ error: "Traduzione già in corso" });
    translateAllRunning = true;
    res.status(202).json({ ok: true });
    await withKeepAlive(async () => { try {
      const ai = getAi();
      const db = getPreviewFirestore();
      const report = { iniziatoIl: new Date().toISOString(), tradotti: [] as string[], errori: [] as string[], finitoIl: "" };
      const log = db.collection("sistema").doc("traduzioni");
      await log.set(report);
      for (const collection of TRANSLATABLE_COLLECTIONS) {
        const snap = await db.collection(collection).get();
        for (const doc of snap.docs) {
          // Le pagine statiche non hanno sempre il campo published: si salta solo ciò che è esplicitamente non pubblicato.
          if (doc.data().published === false) continue;
          try {
            const result = await translateOne(ai, db, collection, doc.id);
            console.log(`[translate-all] ${collection}/${doc.id}`, result);
            if (result.translated.length) report.tradotti.push(`${collection}/${doc.id}: ${result.translated.join(",")}`);
          } catch (error) {
            console.error(`[translate-all] ${collection}/${doc.id}:`, error);
            report.errori.push(`${collection}/${doc.id}: ${String(error instanceof Error ? error.message : error).slice(0, 300)}`);
          }
          await log.set(report);
        }
      }
      for (const mode of ["public", "writers"]) {
        try {
          const translated = await translateOne(ai, db, "chat_config", mode);
          if (translated.translated.length) report.tradotti.push(`chat_config/${mode}: ${translated.translated.join(",")}`);
        } catch (error) {
          report.errori.push(`chat_config/${mode}: ${String(error instanceof Error ? error.message : error).slice(0, 300)}`);
        }
      }
      report.finitoIl = new Date().toISOString();
      await log.set(report);
    } catch (error) {
      console.error("[translate-all]", error);
    } finally {
      translateAllRunning = false;
    } });
  });

  // Firma digitale dei contratti (fase B3).
  registerContractRoutes(app, {
    ...authDeps,
    sendEmail: sendEmailThroughSmtpOrService,
    siteOrigin: () => process.env.SITE_ORIGIN || "https://tagtalesgallery.com",
  });

  // Candidature, inviti, contratti quadro e invio delle mostre fai da te.
  registerOnboardingRoutes(app, {
    ...authDeps,
    sendEmail: sendEmailThroughSmtpOrService,
    siteOrigin: () => process.env.SITE_ORIGIN || "https://tagtalesgallery.com",
  });

  // File di stampa privati delle opere caricate da writer e agenti.
  registerPrintFileRoutes(app, authDeps);

  app.post("/api/fourthwall/webhook", (req, res) => {
    const secret = process.env.FOURTHWALL_WEBHOOK_SECRET || "";
    if (!secret) {
      return res.status(503).json({ error: "FOURTHWALL_WEBHOOK_SECRET is not set" });
    }
    const raw = (req as any).rawBody as Buffer | undefined;
    const signature = req.header("x-fourthwall-hmac-sha256") || undefined;
    if (!raw || !verifyFourthwallSignature(raw, signature, secret)) {
      return res.status(401).json({ error: "Invalid signature" });
    }
    res.status(200).json({ ok: true });
    void (async () => {
      try {
        await ingestFourthwallEvent(getPreviewFirestore(), req.body);
      } catch (error) {
        console.error("Fourthwall webhook processing failed:", error instanceof Error ? error.message : error);
      }
    })();
  });

  app.get("/api/fourthwall/collections/:slug/products", async (req, res) => {
    try {
      const slug = String(req.params.slug || "");
      const collectionUrl = writerCollectionUrl(slug);
      if (!collectionUrl) {
        return res.status(404).json({ items: [], collectionUrl: null });
      }
      const items = await listWriterCollectionProducts(slug);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json({ items, collectionUrl });
    } catch (error) {
      console.error("Fourthwall collection error:", error instanceof Error ? error.message : error);
      res.status(502).json({ error: "Fourthwall collection unavailable" });
    }
  });

  app.get("/api/admin/mostre/:id/store", adminOnly, async (req, res) => {
    try {
      const db = getPreviewFirestore();
      const snap = await db.collection("mostre").doc(String(req.params.id)).get();
      if (!snap.exists) return res.status(404).json({ error: "Mostra non trovata" });
      const data = snap.data() || {};
      const opere = Array.isArray(data.opereContratto) ? data.opereContratto : [];
      const works = opere.flatMap((opera: Record<string, any>, index: number) => {
        if (!["edizione_limitata", "pod_grandi_formati", "pod_abbigliamento"].includes(String(opera?.categoria))) return [];
        if (!String(opera?.immagine || "").trim()) return [];
        const supportiAttesi = expectedPodSupports(opera);
        const prodottiStore = Array.isArray(opera.prodottiStore) ? opera.prodottiStore : [];
        return [{
          index,
          titolo: String(opera.titolo || ""),
          categoria: String(opera.categoria),
          titoloProdotto: String(opera.titoloProdotto || opera.titolo || ""),
          descrizioneProdotto: String(opera.descrizioneProdotto || ""),
          titoloProdottoEn: String(opera.titoloProdottoEn || ""),
          descrizioneProdottoEn: String(opera.descrizioneProdottoEn || ""),
          supportiAttesi,
          prodottiStore,
          prodottoStoreId: String(opera.prodottoStoreId || ""),
          prodottoStoreSlug: String(opera.prodottoStoreSlug || ""),
        }];
      });
      const needed = works.reduce((acc, w) => acc + (w.categoria === "edizione_limitata" ? 1 : Math.max(1, w.supportiAttesi.length)), 0);
      if (works.length === 0) {
        res.setHeader("Cache-Control", "no-store");
        return res.json({ needed: 0, found: 0, ok: true, products: [], works: [] });
      }
      const writerId = String(data.scrittoreId || "");
      const writer = writerId ? await db.collection("scrittori").doc(writerId).get() : null;
      const slug = String(writer?.data()?.slug || "").trim();
      if (!slug) {
        res.setHeader("Cache-Control", "no-store");
        return res.json({ needed, found: 0, ok: false, products: [], works });
      }
      const items = await listWriterCollectionProducts(slug);
      const products = items.map((item) => ({
        id: item.id,
        name: item.name,
        url: item.url,
        slug: (item.url.match(/\/products\/([^/?#]+)/) || [])[1] || "",
      }));
      res.setHeader("Cache-Control", "no-store");
      res.json({ needed, found: products.length, ok: products.length >= needed, products, works, writerSlug: slug });
    } catch (error) {
      console.error("Store check failed:", error instanceof Error ? error.message : error);
      res.status(502).json({ error: "Store non raggiungibile" });
    }
  });

  app.post("/api/admin/mostre/:id/store/translate-copy", adminOnly, async (req, res) => {
    try {
      const db = getPreviewFirestore();
      const ref = db.collection("mostre").doc(String(req.params.id));
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: "Mostra non trovata" });
      const data = snap.data() || {};
      const opere: Record<string, any>[] = Array.isArray(data.opereContratto) ? [...data.opereContratto] : [];
      const ai = getAi();
      let translatedCount = 0;

      for (let i = 0; i < opere.length; i++) {
        const opera = opere[i];
        if (!["edizione_limitata", "pod_grandi_formati", "pod_abbigliamento"].includes(String(opera?.categoria))) continue;
        const srcTitle = String(opera.titoloProdotto || opera.titolo || "").trim();
        const srcDesc = String(opera.descrizioneProdotto || "").trim();
        const titoloProdottoEn = srcTitle ? await translateToEnglish(ai, srcTitle, "any") : "";
        const descrizioneProdottoEn = srcDesc ? await translateToEnglish(ai, srcDesc, "any") : "";
        opere[i] = { ...opera, titoloProdottoEn, descrizioneProdottoEn };
        translatedCount += 1;
      }

      await ref.update({ opereContratto: opere, updatedAt: new Date().toISOString() });
      res.json({ ok: true, translatedCount });
    } catch (error) {
      console.error("Store copy translation failed:", error instanceof Error ? error.message : error);
      res.status(502).json({ error: error instanceof Error ? error.message : "Traduzione non riuscita" });
    }
  });

  app.post("/api/admin/mostre/:id/store/save-copy", adminOnly, async (req, res) => {
    try {
      const db = getPreviewFirestore();
      const ref = db.collection("mostre").doc(String(req.params.id));
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: "Mostra non trovata" });
      const updates = Array.isArray(req.body?.items) ? req.body.items : [];
      const data = snap.data() || {};
      const opere: Record<string, any>[] = Array.isArray(data.opereContratto) ? [...data.opereContratto] : [];

      for (const item of updates) {
        const idx = Number(item?.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= opere.length) continue;
        opere[idx] = {
          ...opere[idx],
          ...(typeof item.titoloProdottoEn === "string" ? { titoloProdottoEn: item.titoloProdottoEn.trim() } : {}),
          ...(typeof item.descrizioneProdottoEn === "string" ? { descrizioneProdottoEn: item.descrizioneProdottoEn.trim() } : {}),
        };
      }

      await ref.update({ opereContratto: opere, updatedAt: new Date().toISOString() });
      res.json({ ok: true });
    } catch (error) {
      console.error("Store copy save failed:", error instanceof Error ? error.message : error);
      res.status(500).json({ error: "Salvataggio testi inglesi non riuscito" });
    }
  });

  app.post("/api/admin/mostre/:id/store/create-product", adminOnly, async (req, res) => {
    try {
      const db = getPreviewFirestore();
      const ref = db.collection("mostre").doc(String(req.params.id));
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: "Mostra non trovata" });

      const data = snap.data() || {};
      const opere: Record<string, any>[] = Array.isArray(data.opereContratto) ? [...data.opereContratto] : [];
      const workIndex = Number(req.body?.workIndex);
      const supporto = String(req.body?.supporto || "") as PodSupporto;

      if (!Number.isInteger(workIndex) || workIndex < 0 || workIndex >= opere.length) {
        return res.status(400).json({ error: "Indice opera non valido." });
      }
      const opera = opere[workIndex];
      const allowedSupports = expectedPodSupports(opera);
      if (!allowedSupports.includes(supporto)) {
        return res.status(400).json({ error: `Supporto "${supporto}" non previsto per questa opera.` });
      }

      const existingList: any[] = Array.isArray(opera.prodottiStore) ? [...opera.prodottiStore] : [];
      const already = existingList.find((p) => p?.supporto === supporto && p?.id);
      if (already) {
        return res.json({ ok: true, skipped: true, product: already, imageId: req.body?.imageId || null });
      }

      const writerId = String(data.scrittoreId || "");
      const writerSnap = writerId ? await db.collection("scrittori").doc(writerId).get() : null;
      const writerData = writerSnap?.data() || {};
      const writerSlug = String(writerData.slug || "").trim();
      const writerName = String(writerData.nickname || writerData.nomeCompleto || "").trim();
      if (!writerSlug) {
        return res.status(400).json({ error: "Lo slug del writer manca: impossibile collegare la collezione Fourthwall." });
      }

      const imageUrl = String(opera.immagine || "").trim();
      if (!imageUrl) {
        return res.status(400).json({ error: "Immagine opera mancante." });
      }

      // Usa testi inglesi già salvati, oppure traducili ora con Gemini.
      let titleEn = String(opera.titoloProdottoEn || "").trim();
      let descEn = String(opera.descrizioneProdottoEn || "").trim();
      if (!titleEn || !descEn) {
        const ai = getAi();
        const srcTitle = String(opera.titoloProdotto || opera.titolo || "").trim();
        const srcDesc = String(opera.descrizioneProdotto || "").trim();
        if (!titleEn && srcTitle) titleEn = await translateToEnglish(ai, srcTitle, "any");
        if (!descEn && srcDesc) descEn = await translateToEnglish(ai, srcDesc, "any");
      }

      const productName = buildFourthwallProductName(titleEn || String(opera.titolo || ""), writerName, supporto);
      const productDesc = descEn || String(opera.descrizioneProdotto || "").trim();

      let imageId = typeof req.body?.imageId === "string" && req.body.imageId.trim() ? req.body.imageId.trim() : "";
      if (!imageId) {
        const printFile = printPathOf(opera);
        const img = printFile ? describeImage(await readPrintFile(printFile)) : await downloadStorageImage(imageUrl);
        imageId = await uploadMediaToFourthwall(img);
      }

      const created = await createDraftDesignProduct({
        supporto,
        imageId,
        name: productName,
        description: productDesc,
        writerSlug,
      });

      const record = {
        supporto,
        id: created.id,
        slug: created.slug,
        stato: "bozza" as const,
        createdAt: new Date().toISOString(),
      };
      const nextProducts = [...existingList, record];
      opere[workIndex] = {
        ...opera,
        titoloProdottoEn: titleEn,
        descrizioneProdottoEn: descEn,
        prodottiStore: nextProducts,
        ...(opera.prodottoStoreId ? {} : { prodottoStoreId: created.id, prodottoStoreSlug: created.slug }),
      };

      await ref.update({ opereContratto: opere, updatedAt: new Date().toISOString() });
      clearWriterCollectionCache(writerSlug);

      // Pre-scalda la cache multilingua Gemini dello store (non bloccante).
      void (async () => {
        try {
          const ai = getAi();
          const texts = [productName, productDesc].filter(Boolean);
          for (const lang of STORE_TARGET_LANGS) {
            await translateStoreTexts(db, ai, lang, texts);
          }
        } catch (err) {
          console.warn("Store translation pre-warm skipped:", err instanceof Error ? err.message : err);
        }
      })();

      res.json({ ok: true, skipped: false, product: record, imageId });
    } catch (error) {
      console.error("Fourthwall draft creation failed:", error instanceof Error ? error.message : error);
      res.status(502).json({ error: error instanceof Error ? error.message : "Creazione bozza Fourthwall fallita" });
    }
  });

  const STORE_TRANSLATE_ORIGINS = new Set([
    "https://store.aelle.hiphop",
    "https://tagtalesgallery.com",
    "https://www.tagtalesgallery.com",
    ...(process.env.NODE_ENV !== "production" ? ["http://localhost:3000"] : []),
  ]);
  const storeTranslateLimiter = rateLimit(180, 60_000);

  app.get("/api/store/dictionary/:lang", async (req, res) => {
    const origin = String(req.headers.origin || "");
    if (STORE_TRANSLATE_ORIGINS.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    const lang = String(req.params.lang || "").trim().toLowerCase();
    if (!isStoreTargetLang(lang)) {
      return res.status(400).json({ error: "Unsupported language. Use it, fr, de, or es." });
    }
    let db: any = null;
    try {
      db = getPreviewFirestore();
    } catch {
      db = null;
    }
    const translations = await getStoreDictionary(db, lang);
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({ lang, translations });
  });

  app.options("/api/store/translate", (req, res) => {
    const origin = String(req.headers.origin || "");
    if (STORE_TRANSLATE_ORIGINS.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Max-Age", "86400");
    }
    res.status(204).end();
  });

  app.post("/api/store/translate", storeTranslateLimiter, async (req, res) => {
    const origin = String(req.headers.origin || "");
    if (STORE_TRANSLATE_ORIGINS.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    try {
      const lang = String(req.body?.lang || "").trim().toLowerCase();
      const texts = Array.isArray(req.body?.texts) ? req.body.texts : [];
      if (!isStoreTargetLang(lang)) {
        return res.status(400).json({ error: "Unsupported language. Use it, fr, de, or es." });
      }
      if (texts.length === 0) {
        return res.json({ lang, translations: {} });
      }
      let db: any = null;
      try {
        db = getPreviewFirestore();
      } catch (dbErr) {
        console.warn("Store translate running without Firestore cache:", dbErr instanceof Error ? dbErr.message : dbErr);
      }
      const translations = await translateStoreTexts(db, getAi(), lang, texts);
      res.setHeader("Cache-Control", "no-store");
      res.json({ lang, translations });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error("Store translate error:", msg);
      const code = /GEMINI_API_KEY/i.test(msg) ? "missing_gemini_key" : "gemini_error";
      res.status(502).json({ error: "Translation service unavailable", code });
    }
  });

  app.get("/api/admin/manuale", adminOnly, (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ pubblico: publicKnowledge(), interno: adminKnowledge() });
  });

  app.get(["/api/assistance", "/api/assistance/"], async (req, res) => {
    res.status(405).json({ 
        success: false, 
        error: "The assistance API expects a POST request containing user messages. Received GET instead. This is often caused by your hosting provider's redirect rules (such as HTTP to HTTPS, non-www to www, or trailing slash rewrites) converting the browser's POST request to GET on redirect. Please check your web server URL redirection rules.",
        suggestion: "Please use POST protocol directly or check if SSL/WWW redirection is causing method modification."
    });
  });

  app.post(["/api/assistance", "/api/assistance/"], rateLimit(20, 10 * 60 * 1000), async (req, res) => {
    try {
      const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const messages = rawMessages.slice(-20).map((m: any) => ({
        role: m?.role === "model" || m?.role === "assistant" ? m.role : "user",
        text: typeof m?.text === "string" ? m.text.slice(0, 2000) : "",
        content: typeof m?.content === "string" ? m.content.slice(0, 2000) : "",
      }));
      const language = typeof req.body?.language === "string" ? req.body.language.slice(0, 10) : "it";

      const user = await userFromRequest(req, authDeps);
      const forAdmin = Boolean(user?.isAdmin);
      const facts = forAdmin ? `${publicKnowledge()}\n\n${adminKnowledge()}` : publicKnowledge();
      const gate = forAdmin
        ? "Stai parlando con l'amministratore. Puoi spiegare anche le procedure interne scritte sopra."
        : publicRefusal();

      let systemInstruction = `You are the official assistant for TagTales Gallery. Maintain a professional, authentic tone focused on supporting graffiti culture.
CRITICAL INSTRUCTION: You MUST detect the language of the user's input and reply ENTIRELY in that exact same language. If you cannot recognize the language, use ${language}. The facts below are in Italian: translate them into the user's language. Use "writer" instead of "artist". Do not name the technical provider of the store: say "the store".
If the facts do not contain the answer, say you do not know and suggest writing to tagtales@brignole.ch, in the user's language.

=== COSA SAI ===
${facts}

=== ISTRUZIONE ===
${gate}`;

      const ai = getAi();
      
      const formattedContents = [];
      for (const m of messages) {
         formattedContents.push({
           role: m.role === 'ai' || m.role === 'model' ? 'model' : 'user',
           parts: [{ text: m.text }]
         });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedContents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.3
        }
      });

      res.json({ success: true, text: response.text });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.get("/api/test-gemini", adminOnly, async (req, res) => {
    try {
      const ai = getAi();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: "Hello, world!"
      });
      res.json({ success: true, text: response.text });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message, fullError: e });
    }
  });

  app.get("/api/pagespeed", adminOnly, async (req, res) => {
    try {
      const { url, strategy = "mobile" } = req.query;
      if (!url) {
        return res.status(400).json({ success: false, error: "Missing required parameter: url" });
      }

      const targetUrl = encodeURIComponent(String(url));
      let psiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${targetUrl}&strategy=${strategy}&category=performance`;

      // Utilize dedicated PageSpeed API key, or fallback to the Gemini API Key if it's a standard Google developer key
      const apiKey = process.env.PAGESPEED_API_KEY || 
                     (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.startsWith("AIzaSy") ? process.env.GEMINI_API_KEY : "");
      
      if (apiKey) {
        psiUrl += `&key=${apiKey}`;
      }

      const response = await fetch(psiUrl);
      if (!response.ok) {
        const errDetails = await response.text();
        return res.status(response.status).json({ success: false, error: `Google API Error: ${errDetails}` });
      }

      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("PageSpeed proxy error:", e);
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Prefer dist next to this bundle (Passenger StartupFile=dist/server.js).
    const distBesideBundle = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
    const distFromCwd = path.join(process.cwd(), "dist");
    const distPath = fs.existsSync(path.join(distBesideBundle, "index.html"))
      ? distBesideBundle
      : distFromCwd;

    // index: false — otherwise GET / is served as raw dist/index.html and skips SEO inject.
    app.use(express.static(distPath, {
      index: false,
      redirect: false, // una cartella con lo stesso nome di una pagina non deve deviarla
      maxAge: '1y',
      setHeaders: (res, filePath) => {
        if (path.basename(filePath) === 'sw.js') {
          // Il service worker va sempre riletto, altrimenti gli aggiornamenti del sito non arrivano.
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else if (filePath.endsWith('store-i18n.js')) {
          res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
        } else if (filePath.includes('/assets/') || filePath.endsWith('.woff2') || filePath.endsWith('.woff') || filePath.endsWith('.js') || filePath.endsWith('.css') || filePath.endsWith('.png') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.webp') || filePath.endsWith('.ico') || filePath.endsWith('.svg')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
        }
      }
    }));
    app.get('*', async (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      try {
        let html = await fs.promises.readFile(
          path.join(distPath, 'index.html'),
          'utf8',
        );
        // Home: senza una scelta salvata si va alla lingua del browser, altrimenti all'inglese.
        // I motori di ricerca restano sulla home italiana e trovano le altre lingue con hreflang.
        if (req.path === '/') {
          const target = homeLanguageRedirect(req);
          if (target) {
            res.setHeader('Vary', 'Accept-Language, Cookie');
            return res.redirect(302, target);
          }
        }
        const foreignLang = /^\/(fr|de|es)(\/|$)/.test(req.path);
        const resolved = await resolvePublicRoute(req.path);
        let catalog: SeoCatalog = EMPTY_CATALOG;
        try {
          catalog = await fetchSeoCatalog(getPreviewFirestore());
        } catch (err) {
          console.warn("SEO catalog unavailable", err);
        }

        const foreignPrefix = foreignLang ? req.path.split('/')[1] : '';
        const enRedirect = resolveSlugLanguageRedirect(asEnglishPath(req.path), catalog);
        const slugRedirect = enRedirect && foreignPrefix ? enRedirect.replace(/^\/en(?=\/|$)/, `/${foreignPrefix}`) : enRedirect;
        if (slugRedirect) {
          const qs = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
          return res.redirect(301, `${slugRedirect}${qs}`);
        }

        const entity = resolved.kind === "ok" ? resolved.entity : null;
        const banner =
          (entity?.bannerHero as string) ||
          (entity?.coverImageUrl as string) ||
          (entity?.fotoProfilo as string) ||
          (entity?.immagineCover as string) ||
          (entity?.immagineCopertina as string) ||
          "";
        const seo = composePublicSeo({
          pathname: req.path,
          catalog,
          notFound: resolved.kind === "not_found",
          ogImage: banner ? toAbsoluteUrl(banner) : undefined,
        });
        html = applySeoHtml(html, seo);
        if (seo.status === 404 || isNoIndexPath(req.path) || seo.robots.includes("noindex")) {
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
        }
        if (seo.status === 404) {
          res.status(404);
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
      } catch (e) {
        console.error('Error serving page with SEO', e);
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    if (process.env.NODE_ENV === "production") {
      // Prepara le immagini all'avvio e ogni volta che una mostra viene pubblicata o modificata.
      setTimeout(() => {
        try {
          removeUnsoldShaoneWorks(getPreviewFirestore()).catch((err) => console.warn("Mostra di Shaone:", err?.message || err));
          let warming: Promise<void> = Promise.resolve();
          getPreviewFirestore().collection("mostre").where("published", "==", true).onSnapshot(
            (snap) => {
              const shows = snap.docChanges().filter((c) => c.type !== "removed").map((c): any => ({ id: c.doc.id, ...c.doc.data() })).filter((d) => d.eliminata !== true);
              warming = warming.then(() => warmExhibitionMedia(shows)).catch((err) => console.warn("Preparazione immagini:", err?.message || err));
            },
            (err) => console.warn("Preparazione immagini interrotta:", err?.message || err),
          );
        } catch (err: any) {
          console.warn("Preparazione immagini saltata:", err?.message || err);
        }
      }, 5000);
    }
  });
}

startServer();
