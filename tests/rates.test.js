import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { rateDate, readRates } from '../site/js/rates.js';
import { togglePair } from '../site/js/store.js';

const rows = Array.from({ length: 120 }, (_, i) => ({ date: '2026-12-29', base: 'USD', quote: `C${i}`, rate: i + 1 }));

describe('readRates', () => {
  it('indexes the rows by currency and adds the dollar', () => {
    const rates = readRates(rows);
    assert.deepEqual(rates.C4, { rate: 5, date: '2026-12-29' });
    assert.equal(rates.USD.rate, 1);
  });
  it('refuses a set that is too small', () => assert.throws(() => readRates(rows.slice(0, 5)), /only 5/));
  it('drops zero and missing rates', () => {
    const rates = readRates([...rows, { base: 'USD', quote: 'BAD', rate: 0 }, { base: 'USD', quote: 'NUL', rate: null }]);
    assert.ok(!rates.BAD && !rates.NUL);
  });
});

describe('rateDate', () => {
  it('gives the older of the two dates', () =>
    assert.equal(rateDate({ A: { date: '2026-12-29' }, B: { date: '2026-12-24' } }, 'A', 'B'), '2026-12-24'));
});

describe('togglePair', () => {
  const pair = { category: 'length', from: 'km', to: 'mi' };
  it('adds a pair', () => assert.deepEqual(togglePair([], pair), [pair]));
  it('removes a pair that is there, whatever its amount', () =>
    assert.deepEqual(togglePair([{ ...pair, amount: '9' }], { ...pair, amount: '100' }), []));
});
