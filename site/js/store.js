// What the app remembers, in localStorage. No account, no server.
// The prefix matters: every app on the same domain shares one localStorage.

const PREFIX = 'unit-converter.';

export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback;
  } catch {
    return fallback; // storage blocked, or a damaged entry
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the app still works, it just won't remember.
  }
}

export const samePair = (a, b) => a.category === b.category && a.from === b.from && a.to === b.to;

/** Add the pair at the end, or take it out if it is already there. */
export function togglePair(favorites, pair) {
  return favorites.some((f) => samePair(f, pair)) ? favorites.filter((f) => !samePair(f, pair)) : [...favorites, pair];
}
