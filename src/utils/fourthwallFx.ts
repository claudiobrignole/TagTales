/** "YYYY-MM-DD" when `value` is a usable date, otherwise null. */
export function rateDate(value?: string | null): string | null {
  if (!value) return null;
  const day = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}

/**
 * Euros bought by one unit of `currency`, from the ECB reference rate.
 * With `date` (the order date) the rate of that day is used, as the contracts require;
 * without it, the latest rate. EUR is 1.
 */
export async function eurPerUnit(currency: string, date?: string | null): Promise<number | null> {
  const code = currency.trim().toUpperCase();
  if (!code) return null;
  if (code === "EUR") return 1;
  const day = rateDate(date);
  const res = await fetch(
    `https://api.frankfurter.app/${day ?? "latest"}?from=${encodeURIComponent(code)}&to=EUR`,
  );
  if (!res.ok) return null;
  const body = await res.json();
  const rate = Number(body?.rates?.EUR);
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

export async function eurRatesFor(currencies: string[], date?: string | null): Promise<Record<string, number>> {
  const rates: Record<string, number> = {};
  for (const currency of new Set(currencies.map((c) => c.trim().toUpperCase()).filter(Boolean))) {
    const rate = await eurPerUnit(currency, date);
    if (rate != null) rates[currency] = rate;
  }
  return rates;
}
