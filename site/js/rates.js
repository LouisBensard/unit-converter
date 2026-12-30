// Exchange rates: official daily reference rates from central banks, combined by Frankfurter
// (https://frankfurter.dev). Fetched each time the app opens; the last good set is kept for offline use.

const URL = 'https://api.frankfurter.dev/v2/rates?base=USD';
const TIMEOUT_MS = 10_000;
const MIN_RATES = 100;

/** The API's rows → { EUR: { rate, date } }, in units per US dollar. Throws if the set looks broken. */
export function readRates(rows) {
  if (!Array.isArray(rows)) throw new Error('Rates: expected a list');
  const valid = rows.filter((r) => r.base === 'USD' && Number.isFinite(r.rate) && r.rate > 0);
  if (valid.length < rows.length) console.warn(`Rates: kept ${valid.length} of ${rows.length} rows`);
  if (valid.length < MIN_RATES) throw new Error(`Rates: only ${valid.length} usable rows`);
  const rates = Object.fromEntries(valid.map((r) => [r.quote, { rate: r.rate, date: r.date }]));
  rates.USD = { rate: 1 };
  return rates;
}

export async function fetchRates() {
  // The API lets browsers reuse an answer for a day. 'no-cache' makes the browser check for a newer one.
  const res = await fetch(URL, { cache: 'no-cache', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Rates: HTTP ${res.status}`);
  return readRates(await res.json());
}

/** The publication date behind a conversion: the older of the two rates. */
export function rateDate(rates, fromId, toId) {
  return [rates[fromId]?.date, rates[toId]?.date].filter(Boolean).sort()[0] ?? null;
}
