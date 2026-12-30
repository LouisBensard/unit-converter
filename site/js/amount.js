// The typed amount, and how numbers are shown. No DOM here, so Node can test it.
//
// The amount is kept as a plain string such as "-1234.5" ("." is always the decimal mark), so
// "1.50" and a trailing "." survive while typing. It is shown with the reader's own separators.

const MAX_DIGITS = 15;

/** The decimal and group marks of a locale, e.g. "." and "," in the US, "," and " " in France. */
export function separators(locale) {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234567.8);
  const mark = (type, fallback) => parts.find((p) => p.type === type)?.value ?? fallback;
  return { decimal: mark('decimal', '.'), group: mark('group', ',') };
}

export const toNumber = (raw) => Number(raw) || 0;

/**
 * The amount after one key: a digit, "00", ".", "±", "del" or "clear".
 * With `fresh`, the amount is an earlier one, and the first digit or sign starts a new amount.
 */
export function pressKey(raw, key, fresh = false) {
  if (key === 'clear') return '';
  if (key === 'del') return raw.slice(0, -1);
  const start = fresh ? '' : raw;
  if (key === '±') return start.startsWith('-') ? start.slice(1) : `-${start}`;
  if (key === '.') {
    if (start.includes('.')) return start;
    return /\d$/.test(start) ? `${start}.` : `${start}0.`;
  }
  const next = (start + key).replace(/^(-?)0+(?=\d)/, '$1');
  return next.replace(/\D/g, '').length > MAX_DIGITS ? start : next;
}

/** "-1234.5" → "-1,234.5" */
export function showAmount(raw, { decimal, group }) {
  const [, sign, whole, rest] = raw.match(/^(-?)(\d*)(.*)$/);
  return sign + whole.replace(/\B(?=(\d{3})+$)/g, group) + rest.replace('.', decimal);
}

/** Text from the field or the clipboard → "-1234.5". Understands "$1,234.50", "1 234,5" and "1.234,5". */
export function parseAmount(text, { decimal, group }) {
  const sign = /^[^\d]*[-−]/.test(text) ? '-' : '';
  let body = text.replace(/[^\d.,]/g, '');
  const marks = [...body.matchAll(/[.,]/g)].map((m) => m[0]);
  let point = null;
  if (new Set(marks).size === 2) point = marks.at(-1); // "1.234,5": the last mark is the decimal one
  else if (marks.length === 1) {
    const looksGrouped = /^\d{1,3}[.,]\d{3}$/.test(body) && marks[0] !== decimal;
    point = looksGrouped && marks[0] === group ? null : marks[0];
  }
  if (point) {
    const at = body.lastIndexOf(point);
    body = `${body.slice(0, at).replace(/[.,]/g, '') || '0'}.${body.slice(at + 1)}`;
  } else {
    body = body.replace(/[.,]/g, '');
  }
  const digits = body.replace(/^0+(?=\d)/, '').slice(0, MAX_DIGITS + 1);
  return digits ? sign + digits : sign;
}

const SUPERSCRIPT = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

/** Very big and very small numbers: "1.6 × 10⁻¹⁹". */
function scientific(value, digits, locale) {
  const [mantissa, exponent] = value.toExponential(digits - 1).split('e');
  const power = [...String(Number(exponent))].map((ch) => SUPERSCRIPT[ch]).join('');
  return `${new Intl.NumberFormat(locale, { maximumSignificantDigits: digits }).format(Number(mantissa))} × 10${power}`;
}

/** A converted value, to at most `digits` significant digits (whole numbers are never cut). */
export function formatNumber(value, digits = 8, locale = undefined) {
  if (value === null) return '—';
  const size = Math.abs(value);
  if (size !== 0 && (size < 1e-6 || size >= 1e15)) return scientific(value, Math.min(digits, 6), locale);
  const options = size >= 10 ** (digits - 1) ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: digits };
  return new Intl.NumberFormat(locale, options).format(value);
}

/** Money: cents when they matter, more decimals below 1 so small amounts don't show as 0.00. */
export function formatMoney(value, code, locale = undefined) {
  if (value === null) return '—';
  if (!/^[A-Z]{3}$/.test(code)) return formatNumber(value, 8, locale);
  const size = Math.abs(value);
  if (size !== 0 && size < 1) return formatNumber(value, 4, locale);
  if (size >= 1e15) return formatNumber(value, 6, locale);
  const cents = new Intl.NumberFormat(locale, { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits;
  // Yen and won have no cents: show decimals only for small amounts, where they matter.
  const most = cents === 0 && size < 100 ? 2 : cents;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: cents, maximumFractionDigits: most }).format(value);
}
