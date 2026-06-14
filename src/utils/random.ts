/**
 * A small, deterministic PRNG (Mulberry32). Used by the card engine and AI
 * so that games can be replayed from a seed.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher–Yates shuffle using a supplied RNG function.
 * Returns a NEW array; does not mutate the input.
 */
export function shuffle<T>(items: ReadonlyArray<T>, random: () => number): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = result[i]!;
    result[i] = result[j]!;
    result[j] = tmp;
  }
  return result;
}

/** Pick a uniformly random element using the supplied RNG. */
export function pick<T>(items: ReadonlyArray<T>, random: () => number): T {
  if (items.length === 0) {
    throw new Error("pick(): cannot pick from empty array");
  }
  const idx = Math.floor(random() * items.length);
  return items[idx]!;
}

/** Return a random integer in [min, max] inclusive. */
export function randInt(
  min: number,
  max: number,
  random: () => number,
): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

/** Generate a non-cryptographic seed from the current time + jitter. */
export function makeSeed(): number {
  return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
}