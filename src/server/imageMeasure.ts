/**
 * Misura le immagini delle opere sul server, leggendo il file da Storage.
 * Così i controlli su tele, poster e abbigliamento non dipendono da quello che dice il browser.
 */
import { imageSize } from "image-size";
import { printPathOf } from "../utils/printFile.ts";
import { readPrintFile } from "./printFiles.ts";

export type Measured = { latoLungo: number; png: boolean } | null;

async function readBytes(url: string, maxBytes: number): Promise<Buffer | null> {
  const res = await fetch(url, { headers: { Range: `bytes=0-${maxBytes - 1}` } });
  if (!res.ok && res.status !== 206) return null;
  return Buffer.from(await res.arrayBuffer());
}

export async function measureImage(url: string): Promise<Measured> {
  if (!/^https:\/\//.test(url)) return null;
  return measure((size) => readBytes(url, size));
}

async function measure(read: (size: number) => Promise<Buffer | null>): Promise<Measured> {
  for (const size of [512 * 1024, 64 * 1024 * 1024]) {
    try {
      const buf = await read(size);
      if (!buf) return null;
      const dim = imageSize(buf);
      if (dim.width && dim.height) return { latoLungo: Math.max(dim.width, dim.height), png: dim.type === "png" };
    } catch {
      // Intestazione non ancora completa: si riprova leggendo tutto il file.
    }
  }
  return null;
}

/** Aggiunge alle opere le misure vere; dove non si riesce a leggere il file lascia quelle salvate. */
export async function withMeasuredSizes<T extends { immagine?: string; fileStampa?: string; latoLungo?: number; png?: boolean; categoria?: string }>(opere: T[]): Promise<{ opere: T[]; unmeasured: number[] }> {
  const unmeasured: number[] = [];
  const out = await Promise.all(
    opere.map(async (opera, index) => {
      if (!opera.immagine || !["pod_grandi_formati", "pod_abbigliamento", "edizione_limitata"].includes(String(opera.categoria))) return opera;
      // Il file di stampa vero è privato: nella mostra c'è solo la copia leggera, che non va misurata.
      const printFile = printPathOf(opera);
      const m = printFile ? await measure((size) => readPrintFile(printFile, size)) : await measureImage(opera.immagine);
      if (!m) {
        unmeasured.push(index);
        return opera;
      }
      return { ...opera, latoLungo: m.latoLungo, png: m.png };
    }),
  );
  return { opere: out, unmeasured };
}
