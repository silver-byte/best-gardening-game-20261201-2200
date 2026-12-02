// A small seeded random number generator (mulberry32): the same seed gives the same game,
// which is what makes the screenshot scenes repeatable. It also carries a few seeded dice so
// the game's weather and order rotation are deterministic from the same seed.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small helper seeded off the main generator: returns a fresh generator so a scene can roll
// weather and orders without touching the garden's own stream.
export function forkRandom(random) {
  const seed = Math.floor(random() * 0xffffffff);
  return createRandom(seed);
}