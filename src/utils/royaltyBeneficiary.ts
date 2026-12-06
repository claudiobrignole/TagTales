/**
 * A chi vanno le quote delle vendite di un writer. Lo store raggruppa i prodotti per writer, non per mostra,
 * quindi si decide per writer guardando le sue mostre pubblicate:
 * - solo mostre con agente, tutte dello stesso agente → l'agente (contratto di mostra);
 * - solo mostre fai da te → il writer;
 * - nessuna mostra pubblicata → l'agente collegato alla scheda, se c'è;
 * - beneficiari diversi (per esempio dopo un cambio di agente, articolo 10.2) → la mostra pubblicata più recente,
 *   con un avviso per l'amministratore, che verifica a mano.
 */
export type WriterRow = { id: string; slug?: string; uid?: string | null; agenteId?: string | null };
export type MostraRow = {
  scrittoreId?: string | null;
  formula?: string | null;
  agenteId?: string | null;
  published?: boolean;
  eliminata?: boolean;
  dataPubblicazione?: string | null;
  createdAt?: string | null;
};

export function royaltyBeneficiaries(writers: WriterRow[], mostre: MostraRow[]) {
  const writerUidBySlug: Record<string, string> = {};
  const agentUidBySlug: Record<string, string> = {};
  const ambiguousSlugs: string[] = [];
  const live = mostre.filter((m) => m.published === true && m.eliminata !== true && m.scrittoreId);
  for (const w of writers) {
    const slug = String(w.slug || "").trim().toLowerCase();
    if (!slug) continue;
    const shows = live
      .filter((m) => m.scrittoreId === w.id || (w.uid && m.scrittoreId === w.uid))
      .sort((a, b) => String(b.dataPubblicazione || b.createdAt || "").localeCompare(String(a.dataPubblicazione || a.createdAt || "")));
    const beneficiaryOf = (m: MostraRow) => (m.formula === "agente" && m.agenteId ? `agent:${m.agenteId}` : "artist");
    let agent = "";
    if (shows.length) {
      const kinds = new Set(shows.map(beneficiaryOf));
      if (kinds.size > 1) ambiguousSlugs.push(slug);
      const first = beneficiaryOf(shows[0]);
      agent = first.startsWith("agent:") ? first.slice(6) : "";
    } else {
      agent = String(w.agenteId || "").trim();
    }
    if (agent) agentUidBySlug[slug] = agent;
    // Un writer senza account si paga solo tramite il suo agente.
    if (w.uid) writerUidBySlug[slug] = String(w.uid);
    else if (agent) writerUidBySlug[slug] = "";
  }
  return { writerUidBySlug, agentUidBySlug, ambiguousSlugs };
}
