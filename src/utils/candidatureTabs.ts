type Riga = {
  stato: string;
  contratto?: { stato: string } | null;
};

/** Contratto ancora aperto: firme delle parti, oppure l'ultima firma di Tag Tales. */
export function aspettaFirme(row: Riga): boolean {
  return row.stato === "approvata" && (row.contratto?.stato === "in_attesa" || row.contratto?.stato === "pronto_per_invio");
}

/** Etichetta del tab. Su Approvate, accanto al totale, quante hanno un contratto ancora da firmare. */
export function etichettaTab(value: string, label: string, rows: Riga[]): string {
  const n = value === "tutte" ? rows.length : rows.filter((r) => r.stato === value).length;
  if (value !== "approvata") return `${label} (${n})`;
  const firme = rows.filter(aspettaFirme).length;
  return firme > 0 ? `${label} (${n}, ${firme} in attesa di firme)` : `${label} (${n})`;
}
