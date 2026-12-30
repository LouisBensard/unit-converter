// Finding units, converting between them, and searching. No DOM here, so Node can test it.

import { CATEGORIES } from './units.js';
import { CURRENCIES } from './currencies.js';

CATEGORIES.find((c) => c.id === 'currency').units = CURRENCIES;

const byId = new Map(CATEGORIES.map((c) => [c.id, { category: c, units: new Map(c.units.map((u) => [u.id, u])) }]));

export const getCategory = (id) => byId.get(id)?.category;
export const getUnit = (categoryId, unitId) => byId.get(categoryId)?.units.get(unitId);

/** Exact zero for results that are only rounding noise, like 32 °F → 5.7e-14 °C. */
const cleanZero = (x) => (Math.abs(x) < 1e-9 ? 0 : x);

function toBase(value, unit) {
  if (unit.inverse) return unit.inverse / value;
  return (value - (unit.offset ?? 0)) * unit.factor;
}

function fromBase(base, unit) {
  if (unit.inverse) return unit.inverse / base;
  return base / unit.factor + (unit.offset ?? 0);
}

/**
 * Convert `value`, or null when there is no answer (no rate yet, or 0 L/100 km).
 * @param {Record<string, { rate: number }>} rates units of each currency per US dollar
 */
export function convert(value, categoryId, fromId, toId, rates = {}) {
  if (fromId === toId) return value;
  if (categoryId === 'currency') {
    const from = rates[fromId]?.rate;
    const to = rates[toId]?.rate;
    return from && to ? (value / from) * to : null;
  }
  const from = getUnit(categoryId, fromId);
  const to = getUnit(categoryId, toId);
  const result = fromBase(toBase(value, from), to);
  if (!Number.isFinite(result)) return null;
  return categoryId === 'temperature' ? cleanZero(result) : result;
}

/** Lower case, no accents, US spelling: "Kilomètres", "kilometres" and "kilometers" all match. */
export function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/µ|μ/g, 'u')
    .replace(/metre/g, 'meter')
    .replace(/litre/g, 'liter')
    .trim();
}

/** 0 is best, null is no match. Symbols are compared before case folding, so "MB" beats "Mbit". */
function score(unit, query) {
  const q = normalize(query);
  if (unit.symbol === query.trim()) return 0;
  if (normalize(unit.symbol) === q) return 1;
  const name = normalize(unit.name);
  const isQuery = (text) => text === q || text === `${q}s`; // "pound" is "Pounds"
  if (isQuery(name)) return 2;
  const words = `${name} ${normalize(unit.words)}`.split(/[\s()/-]+/);
  if (words.some(isQuery)) return 3;
  if (name.startsWith(q)) return 4;
  const all = `${words.join(' ')} ${normalize(unit.symbol)}`;
  // Every typed word must start a word: "us gal" finds "US gallons".
  if (q.split(/\s+/).every((part) => ` ${all}`.includes(` ${part}`))) return 5;
  return null;
}

/**
 * Units that match in any of the categories, best first. Ties keep the list order (most used first).
 * @param {{ category: Category, units: Unit[] }[]} lists
 * @returns {{ category: Category, unit: Unit }[]}
 */
export function searchUnits(lists, query) {
  if (!normalize(query)) return [];
  return lists
    .flatMap(({ category, units }) => units.map((unit) => ({ category, unit, rank: score(unit, query) })))
    .filter((hit) => hit.rank !== null)
    .sort((a, b) => a.rank - b.rank);
}
