/**
 * A small deterministic random source (mulberry32). Every wave, drift phase and
 * gold-ring chance draws from one of these so a seed replays exactly the same
 * run, which is what makes the screenshot query states reproducible.
 */
export function createSeededRandom(seed) {
  let value = seed >>> 0;
  if (value === 0) value = 0x9e3779b9;

  function next() {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + next() * (max - min);
  }

  function chance(probability) {
    return next() < probability;
  }

  function pick(items) {
    return items[Math.floor(next() * items.length) % items.length];
  }

  return { next, range, chance, pick };
}
