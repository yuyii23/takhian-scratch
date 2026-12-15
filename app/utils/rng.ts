export type RandomSource = () => number

const UINT32_RANGE = 2 ** 32

export const cryptoUint32: RandomSource = () => {
  const buf = new Uint32Array(1)
  globalThis.crypto.getRandomValues(buf)
  return buf[0] ?? 0
}

export function randomInt(maxExclusive: number, source: RandomSource = cryptoUint32): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0 || maxExclusive > UINT32_RANGE) {
    throw new RangeError(`maxExclusive ต้องเป็นจำนวนเต็ม 1..2^32 ได้ ${maxExclusive}`)
  }
  const limit = Math.floor(UINT32_RANGE / maxExclusive) * maxExclusive
  let x: number
  do {
    x = source() >>> 0
  } while (x >= limit)
  return x % maxExclusive
}

export const DIGIT_COUNT = 6

export function isDigits(value: unknown): value is string {
  return typeof value === 'string' && value.length === DIGIT_COUNT && /^\d+$/.test(value)
}

export function generateDigits(source: RandomSource = cryptoUint32): string {
  return randomInt(10 ** DIGIT_COUNT, source).toString().padStart(DIGIT_COUNT, '0')
}

export function hashString(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE
  }
}

export function createId(): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  return `${Date.now().toString(36)}-${cryptoUint32().toString(36)}`
}
