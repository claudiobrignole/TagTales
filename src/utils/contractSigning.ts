/**
 * Firma digitale dei contratti (fase B3, dicembre 2026). Solo lato server.
 *
 * Un contratto parte da un testo versionato (contratti_testi), riempito con i dati della mostra.
 * Ogni firmatario firma lo stesso documento, identificato dalla sua impronta SHA-256: se il testo
 * cambia anche di una lettera, l'impronta cambia e la firma viene rifiutata.
 * Il contratto di mostra diventa "pronto per l'invio" quando hanno firmato agente, artista e
 * Naito (che gestisce lo store, vende e paga le quote), e "firmato" quando firma anche Tag Tales,
 * all'approvazione della mostra.
 */
import { createHash, randomBytes } from "node:crypto";
import { isChiusoPerSpostamento } from "./movedContract";

export type ContractRole = "tagtales" | "agente" | "artista" | "naito";

export type ContractType = "accordo_quadro" | "mostra" | "fai_da_te";

export type ContractParty = {
  ruolo: ContractRole;
  nome: string;
  email: string;
  /** Firebase uid, when the party signs while logged in. */
  uid?: string | null;
  /** SHA-256 of the signing link token, when the party signs from an emailed link. */
  tokenHash?: string | null;
  tokenExpiresAt?: string | null;
};

export type Signature = {
  nome: string;
  email: string;
  uid: string | null;
  firmatoAt: string;
  ip: string | null;
  userAgent: string | null;
  /** Fingerprint of the exact document that was signed. */
  documentoHash: string;
  metodo: "accesso" | "link_email";
};

/** in_attesa → pronto_per_invio (agente, artista e Naito) → firmato (anche Tag Tales). */
export type ContractStatus = "in_attesa" | "pronto_per_invio" | "firmato" | "annullato";

export type SignableContract = {
  tipo: ContractType;
  stato: ContractStatus;
  documentoHash: string;
  firmatari: ContractParty[];
  firme: Partial<Record<ContractRole, Signature>>;
  /** Lingua del testo legalmente vincolante ("en" per i contratti nuovi, "it" per i precedenti). */
  linguaLegale?: string;
  /** Impostato quando la mostra passa a un altro agente o al fai da te: il contratto non si firma più. */
  chiusoPerSpostamento?: string | null;
};

export function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** The document every party signs: template filled with the exhibition data. */
export function renderTemplate(template: string, values: Record<string, string | number | null | undefined>): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_match, key: string) => {
    const value = values[key];
    return value == null || String(value).trim() === "" ? "______" : String(value);
  });
}

/** Placeholders a template uses, to warn when data is missing before sending it for signature. */
export function templateKeys(template: string): string[] {
  return Array.from(new Set(Array.from(template.matchAll(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g), (m) => m[1])));
}

export function newSigningToken(daysValid = 21, now = new Date()): { token: string; tokenHash: string; tokenExpiresAt: string } {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(now.getTime() + daysValid * 24 * 60 * 60 * 1000);
  return { token, tokenHash: sha256(token), tokenExpiresAt: expires.toISOString() };
}

/** Party that owns this signing link, or null if the link is unknown or expired. */
export function partyForToken(contract: SignableContract, token: string, now = new Date()): ContractParty | null {
  if (!token) return null;
  const hash = sha256(token);
  const party = contract.firmatari.find((p) => p.tokenHash && p.tokenHash === hash);
  if (!party) return null;
  if (party.tokenExpiresAt && new Date(party.tokenExpiresAt).getTime() < now.getTime()) return null;
  return party;
}

/** Roles whose signatures are required before the next status. */
function statusAfter(contract: SignableContract, firme: SignableContract["firme"]): ContractStatus {
  const required = contract.firmatari.map((p) => p.ruolo);
  const signed = (role: ContractRole) => Boolean(firme[role]);
  if (required.every(signed)) return "firmato";
  // Tag Tales firma sempre per ultima: prima firmano tutte le altre parti.
  if (required.includes("tagtales") && required.filter((r) => r !== "tagtales").every(signed)) return "pronto_per_invio";
  return "in_attesa";
}

export class SigningError extends Error {
  constructor(public code: "annullato" | "gia_firmato" | "non_firmatario" | "documento_cambiato" | "manca_accettazione" | "manca_nome" | "ordine" | "spostato", message: string) {
    super(message);
  }
}

/**
 * Adds one signature. Throws SigningError when it must be refused.
 * Tag Tales signs a contratto di mostra only after agente and artista.
 */
export function addSignature(
  contract: SignableContract,
  role: ContractRole,
  input: { nome: string; email: string; uid?: string | null; accetto: boolean; documentoHash: string; metodo: Signature["metodo"] },
  meta: { ip?: string | null; userAgent?: string | null },
  now = new Date(),
): { firme: SignableContract["firme"]; stato: ContractStatus } {
  if (contract.stato === "annullato") throw new SigningError("annullato", "Contratto annullato");
  if (role === "tagtales" && isChiusoPerSpostamento(contract)) {
    throw new SigningError("spostato", "Questo contratto è chiuso: la mostra è stata spostata e ne è partito un altro");
  }
  if (!contract.firmatari.some((p) => p.ruolo === role)) throw new SigningError("non_firmatario", "Non sei tra i firmatari");
  if (contract.firme[role]) throw new SigningError("gia_firmato", "Hai già firmato");
  if (!input.accetto) throw new SigningError("manca_accettazione", "Serve l'accettazione esplicita");
  if (!input.nome || !input.nome.trim()) throw new SigningError("manca_nome", "Scrivi nome e cognome");
  if (input.documentoHash !== contract.documentoHash) {
    throw new SigningError("documento_cambiato", "Il documento non corrisponde a quello da firmare: ricarica la pagina");
  }
  if (role === "tagtales" && !contract.firmatari.filter((p) => p.ruolo !== "tagtales").every((p) => contract.firme[p.ruolo])) {
    throw new SigningError(
      "ordine",
      contract.tipo === "mostra" ? "Tag Tales firma per ultima, dopo agente, artista e Naito" : "Tag Tales firma per ultima, dopo le altre parti",
    );
  }
  const firme = {
    ...contract.firme,
    [role]: {
      nome: input.nome.trim(),
      email: input.email,
      uid: input.uid ?? null,
      firmatoAt: now.toISOString(),
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ? String(meta.userAgent).slice(0, 300) : null,
      documentoHash: contract.documentoHash,
      metodo: input.metodo,
    } satisfies Signature,
  };
  return { firme, stato: statusAfter(contract, firme) };
}

/** Plain-text summary of the signatures, appended to the archived PDF. */
export function signatureLog(contract: SignableContract): string {
  const isEn = (contract.linguaLegale || "it").toLowerCase().startsWith("en");
  const lines = isEn
    ? ["Electronic Signature Log", `Document SHA-256 fingerprint: ${contract.documentoHash}`, ""]
    : ["Registro delle firme elettroniche", `Impronta SHA-256 del documento: ${contract.documentoHash}`, ""];
  for (const party of contract.firmatari) {
    const s = contract.firme[party.ruolo];
    if (isEn) {
      lines.push(
        s
          ? `${party.ruolo.toUpperCase()}: ${s.nome} <${s.email}>, signed on ${s.firmatoAt} (${s.metodo}), IP ${s.ip ?? "n/a"}`
          : `${party.ruolo.toUpperCase()}: ${party.nome} <${party.email}>, not yet signed`,
      );
    } else {
      lines.push(
        s
          ? `${party.ruolo.toUpperCase()}: ${s.nome} <${s.email}>, firmato il ${s.firmatoAt} (${s.metodo}), IP ${s.ip ?? "n.d."}`
          : `${party.ruolo.toUpperCase()}: ${party.nome} <${party.email}>, non ancora firmato`,
      );
    }
  }
  return lines.join("\n");
}

export const CONTRACT_TRANSLATION_LANGS = ["it", "en", "fr", "de", "es"] as const;

/** Traduzioni di cortesia del contratto, con gli stessi valori del testo legale vincolante. */
export function renderTranslations(
  traduzioni: unknown,
  values: Record<string, string | number | null | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!traduzioni || typeof traduzioni !== "object") return out;
  for (const lang of CONTRACT_TRANSLATION_LANGS) {
    const text = (traduzioni as Record<string, unknown>)[lang];
    if (typeof text === "string" && text.trim()) out[lang] = renderTemplate(text, values);
  }
  return out;
}
