import firebaseConfig from "../../firebase-applet-config.json";

const SUPPORTED_VIDEO_LANGS = new Set(["it", "en", "fr", "de", "es"]);

function storageMediaUrl(objectPath: string): string {
  const bucket = firebaseConfig.storageBucket;
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(objectPath)}?alt=media`;
}

export type GuideVideoRole = "writer" | "agente";

export function getApplyGuideVideo(tipo: GuideVideoRole, language: string): {
  src: string;
  poster: string;
  vtt: string;
  lang: string;
} {
  const role = tipo === "agente" ? "agent" : "writer";
  const normalized = String(language || "it").toLowerCase().slice(0, 2);
  const lang = SUPPORTED_VIDEO_LANGS.has(normalized) ? normalized : "en";
  const base = `guide-video/tagtales-guida-${role}-${lang}-1920x1080`;
  return {
    src: storageMediaUrl(`${base}.mp4`),
    poster: storageMediaUrl(`${base}-poster.jpg`),
    vtt: storageMediaUrl(`${base}.vtt`),
    lang,
  };
}
