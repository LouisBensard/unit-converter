import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { CATEGORIES } from '../site/js/units.js';
import { convert, getUnit, searchUnits, getCategory } from '../site/js/convert.js';

const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) <= Math.abs(expected) * 1e-6 + 1e-12, `${actual} should be ${expected}`);

const measured = CATEGORIES.filter((c) => c.id !== 'currency');

describe('unit table', () => {
  it('has unique unit ids in each category', () => {
    for (const c of CATEGORIES) assert.equal(new Set(c.units.map((u) => u.id)).size, c.units.length, c.id);
  });

  it('opens every category with two different units that exist', () => {
    for (const c of CATEGORIES) {
      assert.ok(getUnit(c.id, c.pair[0]) && getUnit(c.id, c.pair[1]), c.id);
      assert.notEqual(c.pair[0], c.pair[1], c.id);
    }
  });

  it('converts every unit to every other unit of its category and back', () => {
    for (const c of measured) {
      for (const from of c.units) {
        for (const to of c.units) near(convert(convert(7, c.id, from.id, to.id), c.id, to.id, from.id), 7);
      }
    }
  });
});

describe('known conversions', () => {
  // Published values, not computed from the table.
  const cases = [
    ['length', 1, 'mi', 'km', 1.609344],
    ['length', 1, 'nmi', 'ft', 6076.115486],
    ['length', 1, 'ly', 'au', 63241.07708],
    ['length', 1, 'pc', 'ly', 3.261563777],
    ['mass', 1, 'kg', 'lb', 2.2046226218],
    ['mass', 1, 'st', 'kg', 6.35029318],
    ['mass', 1, 'slug', 'lb', 32.17404856],
    ['mass', 1, 'ozt', 'gr', 480],
    ['volume', 1, 'galuk', 'gal', 1.200949926],
    ['volume', 1, 'cup', 'ml', 236.5882365],
    ['volume', 1, 'cup', 'tbsp', 16],
    ['volume', 1, 'tbsp', 'tsp', 3],
    ['volume', 1, 'ptuk', 'flozuk', 20],
    ['volume', 1, 'tbspuk', 'ml', 17.7581640625],
    ['volume', 1, 'bbl', 'l', 158.987294928],
    ['volume', 1, 'bu', 'pk', 4],
    ['volume', 1, 'acft', 'm3', 1233.48183754752],
    ['area', 1, 'ac', 'ft2', 43560],
    ['area', 1, 'mi2', 'ac', 640],
    ['speed', 100, 'kmh', 'mph', 62.13711922],
    ['speed', 1, 'kn', 'fpm', 101.2685914],
    ['speed', 5, 'minkm', 'kmh', 12],
    ['speed', 5, 'minkm', 'minmi', 8.04672],
    ['data', 1, 'GiB', 'MB', 1073.741824],
    ['datarate', 100, 'Mbps', 'MBs', 12.5],
    ['energy', 1, 'kwh', 'btu', 3412.141633],
    ['energy', 1, 'hph', 'kwh', 0.745699872],
    ['fuel', 30, 'mpg', 'l100', 7.840486111],
    ['fuel', 5, 'l100', 'mpguk', 56.49618727],
    ['fuel', 30, 'mpg', 'g100', 3.333333333],
    ['ev', 15, 'kwh100', 'mikwh', 4.142474660],
    ['ev', 100, 'mpge', 'kwh100mi', 33.705],
    ['power', 1, 'hp', 'w', 745.6998716],
    ['power', 1, 'ps', 'w', 735.49875],
    ['power', 1, 'tr', 'kw', 3.516852842],
    ['pressure', 1, 'atm', 'psi', 14.69594878],
    ['pressure', 29.92, 'inhg', 'hpa', 1013.207481],
    ['angle', 180, 'deg', 'rad', Math.PI],
    ['angle', 90, 'deg', 'nato', 1600],
    ['typography', 12, 'pt', 'px', 16],
    ['typography', 1, 'pica', 'pt', 12],
    ['force', 1, 'pdl', 'lbf', 0.0310809502],
    ['torque', 1, 'lbft', 'nm', 1.355817948],
    ['torque', 1, 'lbft', 'ozin', 192],
    ['density', 1, 'gcm3', 'lbft3', 62.42796058],
    ['density', 1, 'lbgal', 'kgm3', 119.8264273],
    ['flow', 1, 'cfm', 'lmin', 28.316846592],
    ['flow', 1, 'gpm', 'm3h', 0.2271247070],
    ['massflow', 1, 'kgs', 'lbh', 7936.641439],
    ['frequency', 1, 'rads', 'rpm', 9.549296586],
    ['dynvisc', 1, 'lbfts', 'pas', 1.488163944],
    ['luminance', 1, 'fl', 'nit', 3.4262591],
    ['bloodsugar', 100, 'mgdl', 'mmoll', 5.550745],
    ['radioactivity', 1, 'mci', 'mbq', 37],
    ['charge', 1, 'ah', 'c', 3600],
  ];
  for (const [category, value, from, to, expected] of cases) {
    it(`${value} ${category}.${from} = ${expected} ${to}`, () => near(convert(value, category, from, to), expected));
  }
});

describe('temperature', () => {
  for (const [value, from, to, expected] of [
    [100, 'c', 'f', 212],
    [-40, 'c', 'f', -40],
    [32, 'f', 'c', 0],
    [0, 'k', 'c', -273.15],
    [-459.67, 'f', 'k', 0],
    [80, 're', 'c', 100],
    [491.67, 'r', 'c', 0],
  ]) {
    it(`${value} ${from} = ${expected} ${to}`, () => near(convert(value, 'temperature', from, to), expected));
  }
});

describe('no answer', () => {
  it('gives null for 0 L/100 km in mpg', () => assert.equal(convert(0, 'fuel', 'l100', 'mpg'), null));
  it('gives null for a currency without a rate', () => assert.equal(convert(5, 'currency', 'USD', 'EUR', {}), null));
});

describe('currency', () => {
  it('goes through the dollar for pairs without it', () => {
    const rates = { EUR: { rate: 0.8 }, JPY: { rate: 160 } };
    near(convert(10, 'currency', 'EUR', 'JPY', rates), 2000);
  });
});

describe('search', () => {
  const lists = (categories) => categories.map((category) => ({ category, units: category.units }));
  const first = (category, query) => searchUnits(lists([getCategory(category)]), query)[0]?.unit.id;
  it('finds a currency by country', () => assert.equal(first('currency', 'japan'), 'JPY'));
  it('finds the euro by a country that uses it', () => assert.equal(first('currency', 'France'), 'EUR'));
  it('finds a unit by symbol, with case', () => assert.equal(first('data', 'Mbit'), 'Mbit'));
  it('accepts British spelling', () => assert.equal(first('length', 'kilometres'), 'km'));
  it('finds a singular', () => assert.equal(first('length', 'foot'), 'ft'));
  it('finds words in part', () => assert.equal(first('volume', 'us gal'), 'gal'));
  it('puts the weight, then the currency, first for "pound"', () => {
    const top = searchUnits(lists(CATEGORIES), 'pound').slice(0, 2).map((hit) => hit.unit.id);
    assert.deepEqual(top, ['lb', 'GBP']);
  });
  it('finds nothing for nonsense', () => assert.equal(first('length', 'zzz'), undefined));
});

describe('offline cache', () => {
  it('lists every script the app loads', () => {
    const sw = fs.readFileSync('site/sw.js', 'utf8');
    for (const file of fs.readdirSync('site/js')) assert.ok(sw.includes(`'js/${file}'`), file);
  });
});
