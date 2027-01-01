import type { PodSupporto } from "./mostraValidation.ts";

const BASE = "https://api.fourthwall.com/open-api/v1.0";

const TEMPLATE_ENV_MAP: Record<PodSupporto, string> = {
  tshirt: "FOURTHWALL_TEMPLATE_TSHIRT",
  felpa: "FOURTHWALL_TEMPLATE_FELPA",
  poster: "FOURTHWALL_TEMPLATE_POSTER",
  tela_51x76: "FOURTHWALL_TEMPLATE_TELA_51X76",
  tela_102x152: "FOURTHWALL_TEMPLATE_TELA_102X152",
};

const SUPPORT_TITLE_SUFFIX: Record<PodSupporto, string> = {
  tshirt: "T-Shirt",
  felpa: "Crewneck Sweatshirt",
  poster: "Poster",
  tela_51x76: "Canvas 20x30",
  tela_102x152: "Canvas 40x60",
};

/** Margini USD di default allineati al listino store TagTales (T-shirt $39, Felpa $54, Poster 24x36" $69). */
export const DEFAULT_PROFIT_MARGIN_USD: Partial<Record<PodSupporto, number>> = {
  tshirt: 23.55,
  felpa: 32.25,
  poster: 51,
};

/** Taglie di default da richiedere alla creazione (per il poster: 24" x 36" = 61x91 cm). */
export const DEFAULT_SUPPORT_SIZES: Partial<Record<PodSupporto, string[]>> = {
  poster: ['24" x 36"'],
};

const ALLOWED_IMAGE_HOSTS = new Set([
  "firebasestorage.googleapis.com",
  "storage.googleapis.com",
]);

type TemplateSpec = {
  productTemplateId: string;
  regionId: string;
};

const templateCache = new Map<string, { at: number; spec: TemplateSpec }>();
const TEMPLATE_CACHE_MS = 15 * 60 * 1000;

function authHeader(): string {
  const username = process.env.FOURTHWALL_API_USER || process.env.FOURTHWALL_API_USERNAME || "";
  const password = process.env.FOURTHWALL_API_PASSWORD || "";
  if (!username || !password) throw new Error("Credenziali Fourthwall non configurate.");
  return "Basic " + Buffer.from(`${username}:${password}`).toString("base64");
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fwFetch(pathname: string, init: RequestInit = {}, retries = 2): Promise<any> {
  const url = pathname.startsWith("http") ? pathname : `${BASE}${pathname}`;
  const headers: Record<string, string> = {
    Authorization: authHeader(),
    Accept: "application/json",
    ...(init.body ? { "Content-Type": "application/json" } : {}),
    ...((init.headers as Record<string, string>) || {}),
  };

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { ...init, headers });
    if (res.status === 429 && attempt < retries) {
      const retryAfter = Number(res.headers.get("retry-after") || "15");
      await sleep(Math.min(Math.max(retryAfter, 5), 60) * 1000);
      continue;
    }
    const text = await res.text();
    let body: any = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    if (!res.ok) {
      const detail = typeof body === "string" ? body.slice(0, 300) : JSON.stringify(body).slice(0, 300);
      throw new Error(`Fourthwall ${res.status} ${pathname}: ${detail}`);
    }
    return body;
  }
}

export function resolveTemplateEnvId(supporto: PodSupporto): string {
  const envName = TEMPLATE_ENV_MAP[supporto];
  const value = (process.env[envName] || "").trim();
  if (!value) {
    throw new Error(`Variabile d'ambiente mancante: ${envName} (necessaria per il supporto "${supporto}").`);
  }
  return value;
}

/**
 * Compone il titolo inglese per Fourthwall includendo sempre la parola chiave del supporto
 * (coerente con classifyFourthwallProduct in fourthwallSplit.ts).
 */
export function buildFourthwallProductName(baseTitleEn: string, writerName: string, supporto: PodSupporto): string {
  const cleanTitle = baseTitleEn.trim() || "Untitled Artwork";
  const suffix = SUPPORT_TITLE_SUFFIX[supporto];
  const lower = cleanTitle.toLowerCase();
  const hasSuffix =
    (supporto === "tshirt" && /t-?shirt|\btee\b/.test(lower)) ||
    (supporto === "felpa" && /sweatshirt|crewneck|hoodie|felpa/.test(lower)) ||
    (supporto === "poster" && /poster/.test(lower)) ||
    ((supporto === "tela_51x76" || supporto === "tela_102x152") && /canvas|tela/.test(lower));
  const byPart = writerName.trim() && !lower.includes(writerName.trim().toLowerCase()) ? ` by ${writerName.trim()}` : "";
  return hasSuffix ? `${cleanTitle}${byPart}` : `${cleanTitle}${byPart} ${suffix}`;
}

export function pickRenderableRegion(customizableAreas: unknown): string {
  if (!Array.isArray(customizableAreas)) return "front";
  const areas = customizableAreas.filter(
    (a): a is Record<string, unknown> => Boolean(a && typeof a === "object"),
  );
  const renderable = areas.filter(
    (a) => a.available !== false && a.supportsBackendRendering !== false && typeof a.regionId === "string" && a.regionId.trim(),
  );
  const front = renderable.find((a) => /front/i.test(String(a.regionId)) || /front/i.test(String(a.name || "")));
  if (front) return String(front.regionId);
  if (renderable[0]) return String(renderable[0].regionId);
  const anyRegion = areas.find((a) => typeof a.regionId === "string" && a.regionId.trim());
  return anyRegion ? String(anyRegion.regionId) : "front";
}

export async function getTemplateSpec(supporto: PodSupporto): Promise<TemplateSpec> {
  const productTemplateId = resolveTemplateEnvId(supporto);
  const hit = templateCache.get(productTemplateId);
  if (hit && Date.now() - hit.at < TEMPLATE_CACHE_MS) return hit.spec;

  const detail = await fwFetch(`/product-templates/${encodeURIComponent(productTemplateId)}`);
  if (detail?.supportsBackendRendering === false) {
    throw new Error(`Il template Fourthwall ${productTemplateId} non supporta il rendering automatico via API.`);
  }
  const spec: TemplateSpec = {
    productTemplateId,
    regionId: pickRenderableRegion(detail?.customizableAreas),
  };
  templateCache.set(productTemplateId, { at: Date.now(), spec });
  return spec;
}

export function assertAllowedImageUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("URL immagine non valido.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("L'URL immagine deve essere HTTPS.");
  }
  if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Host immagine non consentito: ${parsed.hostname}`);
  }
  return parsed;
}

/** Legge larghezza e altezza da buffer PNG o JPEG senza dipendenze esterne. */
export function readImageDimensions(buffer: Buffer): { width: number; height: number; contentType: "image/png" | "image/jpeg" } {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A, IHDR width@16..19 height@20..23
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
      contentType: "image/png",
    };
  }
  // JPEG signature: FF D8
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof) {
        return {
          height: buffer.readUInt16BE(offset + 5),
          width: buffer.readUInt16BE(offset + 7),
          contentType: "image/jpeg",
        };
      }
      const length = buffer.readUInt16BE(offset + 2);
      if (length < 2) break;
      offset += 2 + length;
    }
  }
  throw new Error("Formato immagine non supportato per Fourthwall (servono PNG o JPEG).");
}

export async function downloadStorageImage(imageUrl: string): Promise<{
  buffer: Buffer;
  width: number;
  height: number;
  contentType: "image/png" | "image/jpeg";
  fileName: string;
}> {
  const parsed = assertAllowedImageUrl(imageUrl);
  const res = await fetch(parsed.toString());
  if (!res.ok) {
    throw new Error(`Impossibile scaricare l'immagine originale (${res.status}).`);
  }
  const arrayBuf = await res.arrayBuffer();
  return describeImage(Buffer.from(arrayBuf));
}

/** Prepara per lo store un'immagine già letta (per esempio il file di stampa privato). */
export function describeImage(buffer: Buffer) {
  const { width, height, contentType } = readImageDimensions(buffer);
  const ext = contentType === "image/png" ? "png" : "jpg";
  return {
    buffer,
    width,
    height,
    contentType,
    fileName: `artwork-${Date.now()}.${ext}`,
  };
}

export async function uploadMediaToFourthwall(image: {
  buffer: Buffer;
  width: number;
  height: number;
  contentType: "image/png" | "image/jpeg";
  fileName: string;
}): Promise<string> {
  const size = image.buffer.length;
  const ticket = await fwFetch("/media/upload-url", {
    method: "POST",
    body: JSON.stringify({
      fileName: image.fileName,
      contentType: image.contentType,
      size,
    }),
  });
  const uploadUrl = String(ticket?.uploadUrl || "");
  const fileUrl = String(ticket?.fileUrl || "");
  if (!uploadUrl || !fileUrl) {
    throw new Error("Fourthwall non ha restituito uploadUrl/fileUrl.");
  }

  // PUT diretto su Google Cloud Storage: MAI inviare l'header Authorization di Fourthwall.
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": image.contentType,
      "x-goog-content-length-range": `0,${size}`,
    },
    body: new Uint8Array(image.buffer),
  });
  if (!putRes.ok) {
    throw new Error(`Upload binario su Fourthwall GCS fallito (${putRes.status}).`);
  }

  const registered = await fwFetch("/media/images", {
    method: "POST",
    body: JSON.stringify({
      fileUrl,
      width: image.width,
      height: image.height,
    }),
  });
  const imageId = String(registered?.id || "");
  if (!imageId) {
    throw new Error("Fourthwall non ha restituito imageId dopo la registrazione media.");
  }
  return imageId;
}

export function mergeCollectionProductIds(existingIds: string[], newProductId: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of [...existingIds, newProductId]) {
    const clean = String(id || "").trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export async function addProductToWriterCollection(writerSlug: string, productId: string): Promise<void> {
  const cleanSlug = writerSlug.trim().toLowerCase();
  if (!cleanSlug) throw new Error("Slug writer mancante.");

  let collection: any = null;
  try {
    collection = await fwFetch(`/collections/${encodeURIComponent(cleanSlug)}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes("404")) throw err;
  }

  let collectionId = String(collection?.id || "");
  if (!collectionId) {
    const created = await fwFetch("/collections", {
      method: "POST",
      body: JSON.stringify({ name: cleanSlug }),
    });
    collectionId = String(created?.id || cleanSlug);
  }

  // Leggi tutti gli ID esistenti per non sovrascrivere mai la collezione del writer.
  const existingIds: string[] = [];
  for (let page = 0; page < 20; page++) {
    const body = await fwFetch(`/collections/${encodeURIComponent(collectionId)}/products?page=${page}&size=100`);
    const list = Array.isArray(body) ? body : body?.results || body?.items || body?.products || [];
    for (const row of list) {
      if (row?.id) existingIds.push(String(row.id));
    }
    if (list.length < 100) break;
  }

  const merged = mergeCollectionProductIds(existingIds, productId);
  await fwFetch(`/collections/${encodeURIComponent(collectionId)}/products`, {
    method: "PUT",
    body: JSON.stringify({ offerIds: merged }),
  });
}

export async function createDraftDesignProduct(params: {
  supporto: PodSupporto;
  imageId: string;
  name: string;
  description: string;
  writerSlug: string;
}): Promise<{ id: string; slug: string }> {
  const spec = await getTemplateSpec(params.supporto);
  const profitMargin = DEFAULT_PROFIT_MARGIN_USD[params.supporto];
  const sizes = DEFAULT_SUPPORT_SIZES[params.supporto];

  const basePayload: Record<string, unknown> = {
    type: "design",
    productTemplateId: spec.productTemplateId,
    name: params.name,
    description: params.description,
    publishOnCreate: false,
    ...(typeof profitMargin === "number" ? { profitMargin } : {}),
    regions: [
      {
        region: spec.regionId,
        imageId: params.imageId,
        placementStrategy: "AUTO",
      },
    ],
  };

  let created: any;
  try {
    created = await fwFetch("/products", {
      method: "POST",
      body: JSON.stringify({
        ...basePayload,
        ...(sizes?.length ? { sizes } : {}),
      }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (sizes?.length && /CUSTOMIZATION_OPTION_DO_NOT_EXISTS|size/i.test(msg)) {
      created = await fwFetch("/products", {
        method: "POST",
        body: JSON.stringify(basePayload),
      });
    } else {
      throw err;
    }
  }

  const id = String(created?.productId || created?.id || "");
  if (!id) {
    throw new Error("Fourthwall non ha restituito productId alla creazione del prodotto.");
  }

  // Recupera lo slug del prodotto appena creato se non è già nella risposta POST.
  let slug = String(created?.slug || "");
  if (!slug) {
    try {
      const detail = await fwFetch(`/products/${encodeURIComponent(id)}`);
      slug = String(detail?.slug || "");
    } catch {
      slug = "";
    }
  }

  await addProductToWriterCollection(params.writerSlug, id);
  return { id, slug };
}
