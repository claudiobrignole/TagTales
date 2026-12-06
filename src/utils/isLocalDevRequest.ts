/**
 * Vero solo per richieste fatte sulla macchina stessa (npm run dev o una copia in locale).
 * Non basta l'intestazione Host, che chi chiama può scrivere come vuole: serve anche una connessione
 * dall'indirizzo locale e nessuna intestazione di un proxy davanti, come quello di Hostinger.
 */
export function isLocalDevRequest(req: {
  get: (name: string) => string | undefined;
  socket?: { remoteAddress?: string | null };
}): boolean {
  const host = (req.get('host') || '').toLowerCase();
  const localHost = host.startsWith('localhost:') || host.startsWith('127.0.0.1:');
  if (!localHost) return false;
  if (req.get('x-forwarded-for') || req.get('x-real-ip') || req.get('forwarded')) return false;
  const remote = req.socket?.remoteAddress || '';
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
}
