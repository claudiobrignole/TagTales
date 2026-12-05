import { authHeaders } from "./apiAuthClient";

/** Chiede al server di mandare un modello a un destinatario logico: admin, uid:<uid>, agenteDellaMostra:<id>. */
export async function notifyByTemplate(
  to: string,
  templateName: string,
  data: Record<string, unknown> = {},
  language?: string,
  guard?: Record<string, string>,
) {
  const headers = await authHeaders();
  const response = await fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({
      to,
      template: templateName,
      data: { ...data, language: language || data.language || "it" },
      ...(guard ? { guard } : {}),
    }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "Invio email non riuscito");
  }
}
