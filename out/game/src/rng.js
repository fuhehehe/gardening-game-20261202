// A tiny seeded random-number generator (mulberry32) so the screenshot scenes
// and the garden's little surprises are exactly repeatable from a seed.
export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from `items` using the seeded random `rand`. */
export function pickRandom(rand, items) {
  return items[Math.floor(rand() * items.length)];
}

/** An integer in [min, max] from the seeded random `rand`. */
export function randomInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}
