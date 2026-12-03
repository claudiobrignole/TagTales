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
