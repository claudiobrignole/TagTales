/** Ruoli in users/{uid}.role. "artista" e "artist" restano sinonimi di writer. */

export function isAdminRole(role: string | undefined, email?: string | null): boolean {
  return role === "admin" || email?.toLowerCase() === "claudio@brignole.ch";
}

export function isAgentRole(role: string | undefined): boolean {
  return role === "agente" || role === "agent";
}

export function isWriterRole(role: string | undefined): boolean {
  return role === "writer" || role === "artista" || role === "artist" || !role;
}

/** Naito (Luna Naito): esegue i pagamenti; vede solo pagamenti e vendite dell'amministrazione. */
export function isNaitoRole(role: string | undefined): boolean {
  return role === "naito";
}

/** Chi può aprire le pagine pagamenti e vendite dell'amministrazione. */
export function canManagePayments(role: string | undefined, email?: string | null): boolean {
  return isAdminRole(role, email) || isNaitoRole(role);
}
