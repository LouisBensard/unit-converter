import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { formatMoney, formatNumber, parseAmount, pressKey, separators, showAmount } from '../site/js/amount.js';

const US = separators('en-US');
const FR = separators('fr-FR');
const type = (keys) => keys.reduce((raw, key) => pressKey(raw, key), '');

describe('pressKey', () => {
  it('builds a number', () => assert.equal(type(['1', '2', '.', '5', '0']), '12.50'));
  it('allows one decimal mark', () => assert.equal(type(['1', '.', '.', '5']), '1.5'));
  it('starts with a zero before the mark', () => assert.equal(type(['.', '5']), '0.5'));
  it('drops leading zeros', () => assert.equal(type(['0', '00', '7']), '7'));
  it('changes the sign', () => assert.equal(type(['4', '±', '0']), '-40'));
  it('stops at 15 digits', () => assert.equal(type(Array(20).fill('9')).length, 15));
  it('starts again on the first digit of a fresh amount', () => assert.equal(pressKey('100', '7', true), '7'));
  it('starts a negative number on the sign of a fresh amount', () => assert.equal(pressKey('100', '±', true), '-'));
  it('edits a fresh amount on delete', () => assert.equal(pressKey('100', 'del', true), '10'));
});

describe('showAmount', () => {
  it('groups thousands', () => assert.equal(showAmount('1234567.80', US), '1,234,567.80'));
  it('keeps a trailing mark', () => assert.equal(showAmount('12.', US), '12.'));
  it('does not group decimals', () => assert.equal(showAmount('1.23456', US), '1.23456'));
  it('uses the French marks', () => assert.equal(showAmount('1234.5', FR), `1${FR.group}234,5`));
});

describe('parseAmount', () => {
  for (const [text, marks, expected] of [
    ['$1,234.50', US, '1234.50'],
    ['1,234', US, '1234'],
    ['1.234', US, '1.234'],
    ['1.234,5 €', FR, '1234.5'],
    ['12,5', FR, '12.5'],
    ['1,234,567', US, '1234567'],
    ['-40', US, '-40'],
    ['hello', US, ''],
  ]) {
    it(`reads "${text}"`, () => assert.equal(parseAmount(text, marks), expected));
  }
});

describe('formatNumber', () => {
  const show = (value, digits) => formatNumber(value, digits, 'en-US');
  it('hides rounding noise', () => assert.equal(show(0.1 + 0.2), '0.3'));
  it('keeps exact factors', () => assert.equal(show(1.609344), '1.609344'));
  it('never cuts whole digits', () => assert.equal(show(123456789012), '123,456,789,012'));
  it('uses powers of ten for tiny numbers', () => assert.equal(show(1.602176634e-19), '1.60218 × 10⁻¹⁹'));
  it('shows a dash for no answer', () => assert.equal(show(null), '—'));
});

describe('formatMoney', () => {
  const show = (value, code) => formatMoney(value, code, 'en-US');
  it('shows cents', () => assert.equal(show(1234.5, 'USD'), '1,234.50'));
  it('rounds big yen amounts', () => assert.equal(show(6508.8, 'JPY'), '6,509'));
  it('keeps decimals on small yen amounts', () => assert.equal(show(1.627, 'JPY'), '1.63'));
  it('keeps small amounts readable', () => assert.equal(show(0.0061432, 'USD'), '0.006143'));
  it('handles codes that are not three letters', () => assert.equal(show(2.5, 'USDT'), '2.5'));
});
