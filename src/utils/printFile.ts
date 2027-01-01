/**
 * File di stampa di writer e agenti: restano nella cartella privata `stampe/`, che le regole di Storage
 * chiudono a tutti. Li legge solo il server. Nella mostra va una copia leggera, `mostre/web-<id>.webp`.
 */
const ID = "[a-f0-9]{24}";
const PRINT_PATH = new RegExp(`^stampe/[\\w-]{1,128}/(${ID})\\.(png|jpg|tif)$`);

/** Percorso in Storage di un indirizzo di download Firebase del nostro archivio, oppure null. */
export function storagePathOf(url?: string | null, bucket = "gen-lang-client-0591253558.firebasestorage.app"): string | null {
  try {
    const parsed = new URL(String(url || ""));
    const prefix = `/v0/b/${bucket}/o/`;
    if (parsed.protocol !== "https:" || parsed.hostname !== "firebasestorage.googleapis.com" || !parsed.pathname.startsWith(prefix)) return null;
    return decodeURIComponent(parsed.pathname.slice(prefix.length));
  } catch {
    return null;
  }
}

/** Il file di stampa vale solo se è la coppia dell'immagine mostrata: nessuno può indicare il file di un altro. */
export function printPathOf(opera: { immagine?: string; fileStampa?: string } | null | undefined): string | null {
  const id = String(opera?.fileStampa || "").match(PRINT_PATH)?.[1];
  return id && storagePathOf(opera?.immagine) === `mostre/web-${id}.webp` ? String(opera?.fileStampa) : null;
}
