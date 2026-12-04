export const SUPER_ADMIN_EMAIL = 'claudio@brignole.ch';
export const SUPER_ADMIN_UID = 'ZVQqmqZ99yPV6vVThQ56v9YjZsK2';

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  return email?.toLowerCase() === SUPER_ADMIN_EMAIL;
}

/**
 * Naito, ditta individuale di Luna Naito: gestisce Aelle + Tag Tales Store, vende e paga le quote.
 * Il numero d'impresa si aggiunge quando sarà attivo.
 */
export const NAITO = {
  nome: "Naito, ditta individuale di Luna Naito",
  indirizzo: "Via Monte Carmen 10, CH-6900 Lugano, Svizzera",
  email: "luna@naito.work",
  numeroImpresa: "",
} as const;
