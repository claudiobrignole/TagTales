/**
 * Immagini leggere: il server (`/media/...`) le ridimensiona, le converte in WebP e le conserva.
 * L'originale sta tutto nell'indirizzo, così la rete di distribuzione può tenerle in memoria a lungo.
 */
export const MEDIA_WIDTHS = [160, 480, 800, 1200, 1600] as const;
export type MediaMode = "none" | "both" | "text" | "logo";

const FIREBASE_BUCKET = "gen-lang-client-0591253558";
const STORE_CDN = "cdn.fourthwall.com";

/** Solo le immagini nostre o dello store, solo https, niente formati animati o vettoriali. */
export function isResizable(url?: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.port || parsed.username) return false;
    if (/\.(svg|gif|mp4|webm|mov|m4v)$/i.test(decodeURIComponent(parsed.pathname))) return false;
    if (parsed.hostname === STORE_CDN) return true;
    return parsed.hostname === "firebasestorage.googleapis.com" && parsed.pathname.startsWith(`/v0/b/${FIREBASE_BUCKET}.`) &&
      !/\/o\/(stampe|invoices)(%2F|\/)/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function encodeMediaSrc(url: string): string {
  const binary = Array.from(new TextEncoder().encode(url), (b) => String.fromCharCode(b)).join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeMediaSrc(token: string): string {
  const binary = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

export function mediaUrl(url: string, width: (typeof MEDIA_WIDTHS)[number], mode: MediaMode = "none"): string {
  return isResizable(url) ? `/media/${width}/${mode}/${encodeMediaSrc(url)}.webp` : url;
}

/** Attributi per <img>: il browser sceglie la misura giusta per lo spazio che ha davvero. */
export function mediaImgProps(url: string, mode: MediaMode = "none", loading: "lazy" | "eager" = "lazy", wide = loading === "eager") {
  if (!isResizable(url)) return { src: url };
  return {
    src: mediaUrl(url, 1200, mode),
    srcSet: MEDIA_WIDTHS.slice(1).map((w) => `${mediaUrl(url, w, mode)} ${w}w`).join(", "),
    sizes: `${loading === "lazy" ? "auto, " : ""}${wide ? "100vw" : "(max-width: 768px) 100vw, 50vw"}`,
  };
}
