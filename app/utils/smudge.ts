import { mulberry32 } from './rng'

export interface Smudge {
  rot: number
  skew: number
  dx: number
  scale: number
  blur: number
  fadeAngle: number
  keep: number
}

const range = (rnd: () => number, min: number, max: number) => min + rnd() * (max - min)
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d

export function digitSmudges(seed: number, count: number): Smudge[] {
  const rnd = mulberry32(seed ^ 0x9e3779b9)
  const lean = range(rnd, -14, 14)
  return Array.from({ length: Math.max(0, Math.floor(count)) }, () => ({
    rot: round(lean + range(rnd, -20, 20), 1),
    skew: round(range(rnd, -16, 16), 1),
    dx: round(range(rnd, -8, 8), 1),
    scale: round(range(rnd, 0.88, 1.16)),
    blur: round(range(rnd, 0.08, 0.12), 3),
    fadeAngle: Math.round(range(rnd, 0, 360)),
    keep: Math.round(range(rnd, 55, 78)),
  }))
}
