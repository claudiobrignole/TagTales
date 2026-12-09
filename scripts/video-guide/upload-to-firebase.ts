/**
 * Carica i 10 video guida 16:9 (writer + agent × 5 lingue) su Firebase Storage (`guide-video/`),
 * insieme ai poster JPG (frame a t=2s) e ai sottotitoli WebVTT convertiti dagli SRT.
 *
 * Uso:
 *   node scripts/video-guide/upload-to-firebase.ts
 */
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(__dirname, "out");
const BUCKET_NAME = "gen-lang-client-0591253558.firebasestorage.app";

const require = createRequire(import.meta.url);
const FFMPEG_BIN: string =
  process.env.FFMPEG_PATH ||
  (() => {
    try {
      return require("/Users/claudio2/.gemini/antigravity/brain/e002d307-5121-44b7-8a36-87270b14d417/scratch/video-tools/node_modules/ffmpeg-static");
    } catch {
      return "ffmpeg";
    }
  })();

const saPath = path.join(ROOT, "serviceAccountKey.json");
const serviceAccount = JSON.parse(fs.readFileSync(saPath, "utf8"));
if (!getApps().length) {
  initializeApp({
    credential: cert(serviceAccount),
    storageBucket: BUCKET_NAME,
  });
}

const bucket = getStorage().bucket(BUCKET_NAME);

function srtToVtt(srt: string): string {
  const body = srt.replace(/\r\n/g, "\n").replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${body.trim()}\n`;
}

async function uploadFile(localPath: string, destPath: string, contentType: string) {
  await bucket.upload(localPath, {
    destination: destPath,
    metadata: {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
}

async function main() {
  const langs = ["it", "en", "fr", "de", "es"] as const;
  const roles = ["writer", "agent"] as const;

  for (const lang of langs) {
    for (const role of roles) {
      const base = `tagtales-guida-${role}-${lang}-1920x1080`;
      const mp4Path = path.join(OUT_DIR, `${base}.mp4`);
      const srtPath = path.join(OUT_DIR, `${base}.srt`);
      if (!fs.existsSync(mp4Path)) {
        throw new Error(`File mancante: ${mp4Path}`);
      }

      // 1. Poster JPG (frame nitido a t=2.2s, 1280×720)
      const posterPath = path.join(OUT_DIR, `${base}-poster.jpg`);
      execFileSync(
        FFMPEG_BIN,
        ["-y", "-ss", "2.2", "-i", mp4Path, "-vframes", "1", "-vf", "scale=1280:720", "-q:v", "3", posterPath],
        { stdio: "pipe" },
      );

      // 2. WebVTT dai sottotitoli SRT
      const vttPath = path.join(OUT_DIR, `${base}.vtt`);
      if (fs.existsSync(srtPath)) {
        fs.writeFileSync(vttPath, srtToVtt(fs.readFileSync(srtPath, "utf8")), "utf8");
      }

      console.log(`⬆️  Carico ${base} (MP4 + poster + VTT)...`);
      await uploadFile(mp4Path, `guide-video/${base}.mp4`, "video/mp4");
      await uploadFile(posterPath, `guide-video/${base}-poster.jpg`, "image/jpeg");
      if (fs.existsSync(vttPath)) {
        await uploadFile(vttPath, `guide-video/${base}.vtt`, "text/vtt; charset=utf-8");
      }
    }
  }

  console.log("\n✅ Tutti i 10 video guida (+ poster + VTT) caricati su Firebase Storage!");
}

main().catch((err) => {
  console.error("ERRORE UPLOAD:", err);
  process.exit(1);
});
