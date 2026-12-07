/** Il contratto precedente di una mostra spostata resta nel database, ma non è più quello da firmare. */
export function isChiusoPerSpostamento(contract: { chiusoPerSpostamento?: unknown } | null | undefined): boolean {
  return Boolean(contract?.chiusoPerSpostamento);
}
