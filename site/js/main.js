import { CATEGORIES, GROUPS } from './units.js';
import { convert, getCategory, getUnit, normalize, searchUnits } from './convert.js';
import { formatMoney, formatNumber, parseAmount, pressKey, separators, showAmount, toNumber } from './amount.js';
import { fetchRates, rateDate } from './rates.js';
import { load, samePair, save, togglePair } from './store.js';
import { categoryIcon } from './icons.js';

const $ = (id) => document.getElementById(id);
const marks = separators();
/** A mouse means a real keyboard: type in the field. Otherwise the on-screen keys do the typing. */
const hasKeyboard = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ------------------------------------------------------------------ State

const validPair = (p) => p && getUnit(p.category, p.from) && getUnit(p.category, p.to);

const defaultPair = (categoryId) => {
  const [from, to] = getCategory(categoryId).pair;
  return { category: categoryId, from, to };
};

/** The last pair used in each category, so coming back to one finds it as you left it. */
const lastPairs = load('pairs', {});
let pair = load('pair', null);
if (!validPair(pair)) pair = defaultPair('currency');
let raw = load('amount', '100');
/** True until the first key after opening the app or changing the pair: that key starts a new amount. */
let fresh = true;
let favorites = load('favorites', []).filter(validPair);
/** Units starred in the picker, as "category.unit". */
const starred = new Set(load('starred', []));

const savedRates = load('rates', null);
let rates = savedRates?.rates ?? {};
let ratesAt = savedRates?.at ?? null;
let ratesState = 'loading';

// ------------------------------------------------------------------ Small helpers

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const svg = (path) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('viewBox', '0 0 24 24');
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = path;
  return node;
};
const star = () => svg('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.05 5.9L12 16.9l-5.25 2.8L7.8 13.8 3.5 9.7l5.9-.8z"/>');

const format = (value, categoryId, unitId) =>
  categoryId === 'currency' ? formatMoney(value, unitId) : formatNumber(value);

const flag = (unit) => el('span', { className: unit.flag.length < 3 ? 'flag flag-letter' : 'flag', textContent: unit.flag, ariaHidden: 'true' });

const dayFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const showDay = (isoDate) => dayFormat.format(new Date(`${isoDate}T00:00:00Z`));

// ------------------------------------------------------------------ Drawing

function setNumber(node, text) {
  if (node.tagName === 'INPUT') node.value = text;
  else node.textContent = text;
  node.style.setProperty('--length', Math.max(text.length, 5)); // the type shrinks to fit (style.css)
}

function drawUnit(button, side) {
  const unit = getUnit(pair.category, pair[side]);
  button.replaceChildren(
    ...(unit.flag ? [flag(unit)] : []),
    el('span', { className: 'unit-symbol', textContent: unit.symbol }),
    el('span', { className: 'unit-name', textContent: unit.name }),
    svg('<path d="M7 10l5 5 5-5"/>'),
  );
  button.setAttribute('aria-label', `${side === 'from' ? 'From' : 'To'}: ${unit.name}. Change`);
}

function drawValues() {
  setNumber($('amount'), showAmount(raw, marks));
  const result = convert(toNumber(raw), pair.category, pair.from, pair.to, rates);
  setNumber($('result'), format(result, pair.category, pair.to));

  const from = getUnit(pair.category, pair.from).symbol;
  const to = getUnit(pair.category, pair.to).symbol;
  const one = convert(1, pair.category, pair.from, pair.to, rates);
  let line = one === null ? '' : `1 ${from} = ${formatNumber(one, pair.category === 'currency' ? 6 : 8)} ${to}`;
  if (pair.category === 'currency') {
    const date = rateDate(rates, pair.from, pair.to);
    if (one === null) line = ratesState === 'loading' ? 'Getting the rates…' : 'No rate for this pair yet';
    else if (date) line += ` · rate of ${showDay(date)}`;
  }
  $('rate-line').textContent = line;

  for (const node of $('favorites').children) drawFavoriteValue(node);
}

function drawFavoriteValue(node) {
  const f = node.pair;
  const shown = f.category === 'temperature' ? raw : raw.replace('-', '');
  const value = convert(toNumber(shown), f.category, f.from, f.to, rates);
  const from = getUnit(f.category, f.from).symbol;
  const to = getUnit(f.category, f.to).symbol;
  node.querySelector('.fav-from').textContent = `${showAmount(shown, marks) || '0'} ${from}`;
  node.querySelector('.fav-to').textContent = `${format(value, f.category, f.to)} ${to}`;
}

function drawFavorites() {
  $('favorites').replaceChildren(
    ...favorites.map((f) => {
      const button = el(
        'button',
        { type: 'button', className: 'fav' },
        el('span', { className: 'fav-from' }),
        el('span', { className: 'fav-to' }),
      );
      button.style.setProperty('--tint', `var(--${getCategory(f.category).color})`);
      button.ariaPressed = String(samePair(f, pair));
      button.addEventListener('click', () => usePair(f));
      return Object.assign(el('li', {}, button), { pair: f });
    }),
  );
  $('favorites-empty').hidden = favorites.length > 0;

  const isSaved = favorites.some((f) => samePair(f, pair));
  const from = getUnit(pair.category, pair.from).symbol;
  const to = getUnit(pair.category, pair.to).symbol;
  $('save-pair').replaceChildren(star(), isSaved ? 'Saved' : `Save ${from} → ${to}`);
  $('save-pair').ariaPressed = String(isSaved);
  $('save-pair').setAttribute('aria-label', `${isSaved ? 'Remove' : 'Save'} ${from} to ${to} ${isSaved ? 'from' : 'as a'} favorite`);
}

function drawChips() {
  const everyday = CATEGORIES.filter((c) => c.group === 0);
  const current = getCategory(pair.category);
  const shown = everyday.includes(current) ? everyday : [current, ...everyday];
  $('chips').replaceChildren(
    ...shown.map((c) => {
      const chip = el('button', { type: 'button', className: 'chip' }, categoryIcon(c.id), c.name);
      if (c === current) chip.setAttribute('aria-current', 'true');
      chip.addEventListener('click', () => useCategory(c.id));
      return chip;
    }),
  );
  $('chips').querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
}

function drawAll() {
  document.documentElement.style.setProperty('--tint', `var(--${getCategory(pair.category).color})`);
  // Only temperatures go below zero, so only they need the sign key.
  const extra = pair.category === 'temperature' ? '±' : '00';
  $('key-extra').dataset.key = extra;
  $('key-extra').textContent = extra;
  $('key-extra').setAttribute('aria-label', extra === '±' ? 'Plus or minus' : 'Double zero');
  drawChips();
  drawUnit($('from-unit'), 'from');
  drawUnit($('to-unit'), 'to');
  drawFavorites();
  drawValues();
}

function drawRates() {
  const time = ratesAt && new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(ratesAt);
  const day = ratesAt && new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(ratesAt);
  const text = {
    loading: 'Updating rates…',
    live: `Rates updated ${time}`,
    failed: ratesAt ? `Offline, rates from ${day}` : 'No rates. Try again',
  }[ratesState];
  $('rates-text').textContent = text;
  $('rates').dataset.state = ratesState;
  $('rates').title = 'Update the exchange rates';
}

// ------------------------------------------------------------------ Changing things

function setAmount(next) {
  raw = next;
  fresh = false;
  save('amount', raw);
  drawValues();
}

function usePair(next) {
  pair = { category: next.category, from: next.from, to: next.to };
  // A minus sign only makes sense for temperatures.
  if (pair.category !== 'temperature' && raw.startsWith('-')) raw = raw.slice(1);
  lastPairs[pair.category] = pair;
  save('pair', pair);
  save('pairs', lastPairs);
  save('amount', raw);
  fresh = true;
  drawAll();
  focusAmount();
}

function useCategory(categoryId) {
  const last = lastPairs[categoryId];
  usePair(validPair(last) ? last : defaultPair(categoryId));
}

/** Put a unit on one side. Picking the unit already on the other side swaps them. */
function useUnit(side, categoryId, unitId) {
  const last = lastPairs[categoryId];
  const base = categoryId === pair.category ? pair : validPair(last) ? last : defaultPair(categoryId);
  const other = side === 'from' ? 'to' : 'from';
  const next = { ...base, [side]: unitId };
  if (base[other] === unitId) next[other] = base[side];
  usePair(next);
}

function swap() {
  $('swap').classList.toggle('turned');
  usePair({ category: pair.category, from: pair.to, to: pair.from });
}

function focusAmount() {
  if (!hasKeyboard) return;
  $('amount').focus({ preventScroll: true });
  $('amount').select();
}

// ------------------------------------------------------------------ Rates

let updating = false;

async function updateRates() {
  if (updating) return;
  updating = true;
  ratesState = 'loading';
  drawRates();
  try {
    rates = await fetchRates();
    ratesAt = Date.now();
    ratesState = 'live';
    save('rates', { at: ratesAt, rates });
  } catch (error) {
    console.warn(error);
    ratesState = 'failed';
  }
  updating = false;
  drawRates();
  drawValues();
}

// ------------------------------------------------------------------ Typing

const amount = $('amount');

/** Digits, sign and decimal mark: what stays when the grouping changes. */
const kept = (text) => [...text].filter((ch) => /[\d−-]/.test(ch) || ch === marks.decimal).length;

amount.addEventListener('input', (event) => {
  let text = amount.value;
  let caret = amount.selectionStart;
  // "." and "," both type the decimal mark.
  if ((event.data === '.' || event.data === ',') && event.data !== marks.decimal) {
    text = text.slice(0, caret - 1) + marks.decimal + text.slice(caret);
    caret = caret - 1 + marks.decimal.length;
  }
  const before = kept(text.slice(0, caret));
  // Only the decimal mark can be a mark here: the rest is grouping, which is drawn again.
  const [whole, ...decimals] = text.split(marks.decimal);
  const digits = (s) => s.replace(/\D/g, '');
  const sign = pair.category === 'temperature' && /^\s*[-−]/.test(text) ? '-' : '';
  const plain = sign + digits(whole) + (decimals.length ? `.${digits(decimals.join(''))}` : '');
  setAmount(plain.replace(/^(-?)0+(?=\d)/, '$1').replace(/^(-?)\./, (_, minus) => `${minus}0.`).slice(0, 17));

  let at = 0;
  for (let seen = 0; at < amount.value.length && seen < before; at++) seen += kept(amount.value[at]);
  amount.setSelectionRange(at, at);
});

amount.addEventListener('paste', (event) => {
  event.preventDefault();
  const pasted = parseAmount(event.clipboardData.getData('text'), marks);
  if (/\d/.test(pasted)) setAmount(pair.category === 'temperature' ? pasted : pasted.replace('-', ''));
});

$('keypad').addEventListener('click', (event) => {
  const key = event.target.closest('button')?.dataset.key;
  if (key) setAmount(pressKey(raw, key, fresh));
});

// A keyboard works even when the field has no focus (an iPad with a keyboard, or after a click elsewhere).
document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || $('picker').open || event.target === amount) return;
  const key = { ',': '.', Backspace: 'del', Escape: 'clear' }[event.key] ?? event.key;
  if (!/^(\d|\.|del|clear)$/.test(key)) return;
  event.preventDefault();
  setAmount(pressKey(raw, key, fresh));
});

// ------------------------------------------------------------------ Picker

const picker = $('picker');
const search = $('search');
/** "from" or "to" to pick a unit, "category" to pick what to convert. */
let picking = 'category';

function openPicker(kind) {
  picking = kind;
  $('picker-title').textContent = { from: 'Convert from', to: 'Convert to', category: 'What do you want to convert?' }[kind];
  search.value = '';
  search.placeholder = kind === 'category' ? 'Search every unit and currency' : `Search ${getCategory(pair.category).name.toLowerCase()}, or anything else`;
  search.setAttribute('aria-label', search.placeholder);
  drawPicker();
  picker.showModal();
  $('picker-body').scrollTop = 0;
  if (hasKeyboard) search.focus();
  else picker.focus(); // on a phone, show the list first; the keyboard comes when they tap the search
}

const choose = (side, categoryId, unitId) => {
  picker.close();
  useUnit(side, categoryId, unitId);
};

function unitRow(category, unit, { showCategory = false } = {}) {
  const side = picking === 'to' ? 'to' : 'from';
  const key = `${category.id}.${unit.id}`;
  const main = el(
    'button',
    { type: 'button', className: 'row-main' },
    ...(unit.flag ? [flag(unit)] : []),
    el(
      'span',
      { className: 'row-name', textContent: unit.name },
      ...(showCategory ? [el('small', { textContent: category.name })] : []),
    ),
    el('span', { className: 'row-symbol', textContent: unit.symbol }),
  );
  if (picking !== 'category' && category.id === pair.category && unit.id === pair[side]) main.setAttribute('aria-current', 'true');
  main.addEventListener('click', () => choose(side, category.id, unit.id));

  const toggle = el('button', { type: 'button', className: 'row-star', ariaPressed: String(starred.has(key)) }, star());
  toggle.setAttribute('aria-label', `Keep ${unit.name} at the top`);
  toggle.addEventListener('click', () => {
    if (!starred.delete(key)) starred.add(key);
    save('starred', [...starred]);
    // The list is not drawn again now: rows would jump under the finger.
    for (const node of picker.querySelectorAll(`[data-unit="${key}"] .row-star`)) node.ariaPressed = String(starred.has(key));
  });
  const row = el('li', { className: 'row' }, main, toggle);
  row.dataset.unit = key;
  return row;
}

const section = (title, content) => (content.childElementCount ? [el('h3', { textContent: title }), content] : []);
const list = (rows) => el('ul', { className: 'rows' }, ...rows);

/** Hide currencies without a rate, unless there are no rates at all yet. */
const usable = (category) =>
  category.id === 'currency' && Object.keys(rates).length ? category.units.filter((u) => rates[u.id]) : category.units;

function categoryTiles(categories) {
  return el(
    'div',
    { className: 'tiles' },
    ...categories.map((c) => {
      const tile = el('button', { type: 'button', className: 'tile' }, categoryIcon(c.id), c.name);
      tile.style.setProperty('--tint', `var(--${c.color})`);
      if (c.id === pair.category) tile.setAttribute('aria-current', 'true');
      tile.addEventListener('click', () => {
        picker.close();
        useCategory(c.id);
      });
      return tile;
    }),
  );
}

function drawPicker() {
  const query = search.value.trim();
  const current = getCategory(pair.category);
  let content;

  if (query) {
    const others = CATEGORIES.filter((c) => picking === 'category' || c !== current);
    const find = (list) => searchUnits(list.map((c) => ({ category: c, units: usable(c) })), query);
    const here = picking === 'category' ? [] : find([current]).map((hit) => unitRow(hit.category, hit.unit));
    const elsewhere = find(others).slice(0, 40).map((hit) => unitRow(hit.category, hit.unit, { showCategory: true }));
    const categories = picking === 'category' ? CATEGORIES.filter((c) => normalize(c.name).includes(normalize(query))) : [];
    content = [
      ...section('Categories', categoryTiles(categories)),
      ...section(current.name, list(here)),
      ...section(picking === 'category' ? 'Units' : 'In other categories', list(elsewhere)),
    ];
    if (!content.length) content = [el('p', { className: 'empty', textContent: `Nothing matches “${query}”. Try a symbol like km, or a country for its currency.` })];
  } else if (picking === 'category') {
    content = GROUPS.flatMap((title, i) => section(title, categoryTiles(CATEGORIES.filter((c) => c.group === i))));
    content.push(
      el(
        'p',
        { className: 'credit' },
        'Rates are the daily reference rates that central banks publish, collected by ',
        el('a', { href: 'https://frankfurter.dev', target: '_blank', rel: 'noopener', textContent: 'Frankfurter' }),
        '. Your bank or card may charge a different rate.',
      ),
    );
  } else {
    const units = usable(current);
    const top = units.filter((u) => starred.has(`${current.id}.${u.id}`));
    const titles = [...new Set(units.map((u) => u.section ?? (top.length ? `All ${current.name.toLowerCase()} units` : '')))];
    content = [
      ...section('Starred', list(top.map((u) => unitRow(current, u)))),
      ...titles.flatMap((title) =>
        section(title, list(units.filter((u) => !u.section || u.section === title).map((u) => unitRow(current, u)))),
      ),
    ];
    if (!titles[0]) content.shift(); // a single plain list needs no title
  }
  $('picker-body').replaceChildren(...content);
}

search.addEventListener('input', () => {
  drawPicker();
  $('picker-body').scrollTop = 0;
});
search.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  if (hasKeyboard && search.value.trim()) $('picker-body').querySelector('.row-main, .tile')?.click();
  else search.blur();
});
picker.addEventListener('click', (event) => {
  if (event.target === picker) picker.close(); // the backdrop
});
picker.addEventListener('close', () => {
  // iOS moves the page up for the keyboard and can leave it there. The page never scrolls, so put it back.
  setTimeout(() => window.scrollTo(0, 0), 100);
  focusAmount();
});

// ------------------------------------------------------------------ Start

$('open-categories').addEventListener('click', () => openPicker('category'));
$('from-unit').addEventListener('click', () => openPicker('from'));
$('to-unit').addEventListener('click', () => openPicker('to'));
$('picker-close').addEventListener('click', () => picker.close());
$('swap').addEventListener('click', swap);
$('rates').addEventListener('click', updateRates);
$('save-pair').addEventListener('click', () => {
  favorites = togglePair(favorites, pair);
  save('favorites', favorites);
  drawFavorites();
  drawValues();
  const added = favorites.findIndex((f) => samePair(f, pair));
  if (added >= 0) $('favorites').children[added].scrollIntoView({ block: 'nearest' });
});

$('key-point').textContent = marks.decimal;
amount.readOnly = !hasKeyboard; // keeps the phone's keyboard away; the on-screen keys type instead
document.body.classList.toggle('has-keyboard', hasKeyboard);

drawAll();
focusAmount();
updateRates();
// An app opened again from the home screen is often resumed, not reloaded: update then too.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') updateRates();
});
window.addEventListener('online', updateRates);

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
