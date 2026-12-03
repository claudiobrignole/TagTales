/**
 * Chi puo' mandare quale modello a quale destinatario logico tramite /api/notify.
 * Senza questa tabella un utente registrato potrebbe mandare a qualsiasi altro utente
 * un'email "ufficiale" (contratto da firmare, pagamento eseguito) con testo a sua scelta.
 */

export type NotifySender = { uid: string; isAdmin: boolean } | null;

const PUBLIC_RULES: Record<string, string[]> = {
  admin: ["public_contact_message"],
  agenteDellaMostra: ["original_request"],
};

const SIGNED_IN_RULES: Record<string, string[]> = {
  admin: ["public_contact_message", "chat_message_received", "admin_new_register", "payout_request"],
  agenteDellaMostra: ["original_request"],
  self: ["welcome"],
};

export function targetKind(target: string): "admin" | "agenteDellaMostra" | "uid" | null {
  if (target === "admin") return "admin";
  if (target.startsWith("agenteDellaMostra:") && target.length > "agenteDellaMostra:".length) return "agenteDellaMostra";
  if (target.startsWith("uid:") && target.length > 4) return "uid";
  return null;
}

/** Restituisce null se l'invio e' permesso, altrimenti lo stato HTTP e il messaggio. */
export function checkNotify(
  sender: NotifySender,
  target: string,
  template: string,
): { status: number; error: string } | null {
  const kind = targetKind(target);
  if (!kind) return { status: 400, error: "Destinatario non consentito" };
  if (sender?.isAdmin) return null;

  if (!sender) {
    if (kind === "uid") return { status: 401, error: "Accesso richiesto" };
    return PUBLIC_RULES[kind]?.includes(template) ? null : { status: 403, error: "Modello non consentito" };
  }

  if (kind === "uid") {
    if (target.slice(4) !== sender.uid) return { status: 403, error: "Destinatario non consentito" };
    return SIGNED_IN_RULES.self.includes(template) ? null : { status: 403, error: "Modello non consentito" };
  }
  return SIGNED_IN_RULES[kind]?.includes(template) ? null : { status: 403, error: "Modello non consentito" };
}
