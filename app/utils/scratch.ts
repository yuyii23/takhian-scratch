export const DIGIT_THRESHOLD = 0.7
export const RUB_ALPHA = 160
export const BASE_POWDER = 0.35
export const RUB_POWDER = 0.65

export const SCRATCH_STRENGTH = 0.12
export const STAMP_SPACING = 0.2
export const MIN_STEP = 3
export const BRUSH_RATIO = 0.17

export function stampCount(dist: number, spacing: number): number {
  if (!(dist > 0) || !(spacing > 0)) return 1
  return Math.max(1, Math.round(dist / spacing))
}

export interface Rect { x: number, y: number, w: number, h: number }

export const DIGIT_TOP = 0.11
export const DIGIT_BOTTOM = 0.89

export function digitHeight(count: number): number {
  return Math.min(0.3, (DIGIT_BOTTOM - DIGIT_TOP) / Math.max(1, Math.floor(count)))
}

export function digitRegions(count: number): Rect[] {
  const n = Math.max(1, Math.floor(count))
  const item = digitHeight(n)
  const gap = Math.max(0, (DIGIT_BOTTOM - DIGIT_TOP - n * item) / (n + 1))
  return Array.from({ length: n }, (_, i) => ({
    x: 0.3,
    y: DIGIT_TOP + gap + i * (item + gap) + item * 0.1,
    w: 0.4,
    h: item * 0.8,
  }))
}

export function countCoveredIn(
  data: ArrayLike<number>, width: number, height: number, rect: Rect, step = 2, alpha = RUB_ALPHA,
): number {
  const st = Math.max(1, Math.floor(step))
  const x0 = Math.max(0, Math.floor(rect.x * width))
  const x1 = Math.min(width, Math.ceil((rect.x + rect.w) * width))
  const y0 = Math.max(0, Math.floor(rect.y * height))
  const y1 = Math.min(height, Math.ceil((rect.y + rect.h) * height))
  let covered = 0
  for (let y = y0; y < y1; y += st) {
    for (let x = x0; x < x1; x += st) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) >= alpha) covered++
    }
  }
  return covered
}

export function allDigitsVisible(rubbed: readonly number[]): boolean {
  return rubbed.length > 0 && rubbed.every(c => c >= DIGIT_THRESHOLD)
}

export function roundCoord(n: number): number {
  return Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000
}
