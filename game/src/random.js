// A tiny seeded random source (mulberry32) so a run from a seed always
// plays out the same way: the screenshot scenes and the practice runs are
// reproducible, and the live game just picks a fresh seed each run.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function between(random, low, high) {
  return low + random() * (high - low);
}
