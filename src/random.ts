// Park–Miller generator for repeatable scenes and simulation tests.
export function seededRandom(seed: number) {
  const modulus = 2147483647
  if (!Number.isInteger(seed) || seed < 1 || seed >= modulus) {
    throw new RangeError('Seed must be an integer between 1 and 2147483646')
  }
  return () => {
    seed = seed * 16807 % modulus
    return seed / modulus
  }
}
