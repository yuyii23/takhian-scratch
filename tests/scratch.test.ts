import { describe, expect, it } from 'vitest'
import { digitSmudges } from '../app/utils/smudge'
import { allDigitsVisible, BASE_POWDER, countCoveredIn, DIGIT_THRESHOLD, RUB_ALPHA, digitHeight, digitRegions, SCRATCH_STRENGTH, STAMP_SPACING, stampCount } from '../app/utils/scratch'

const pixels = (alphas: number[]) => {
  const d = new Uint8ClampedArray(alphas.length * 4)
  alphas.forEach((a, i) => { d[i * 4 + 3] = a })
  return d
}

describe('scratch coverage', () => {
  it('จำนวนรอยประทับขึ้นกับระยะลาก และมีอย่างน้อย 1 เสมอ', () => {
    expect(stampCount(0, 3)).toBe(1)
    expect(stampCount(2, 3)).toBe(1)
    expect(stampCount(30, 3)).toBe(10)
    expect(stampCount(10, 0)).toBe(1)
    expect(stampCount(Number.NaN, 3)).toBe(1)
  })

  it('ลูบผ่านรอบเดียวแป้งยังไม่เข้มพอ ลูบซ้ำรอบสองจึงพอ (ค่อย ๆ เข้ม)', () => {
    const left = (1 - SCRATCH_STRENGTH * 0.625) ** (2 / STAMP_SPACING)
    expect((1 - left) * 255).toBeLessThan(RUB_ALPHA)
    expect((1 - left ** 2) * 255).toBeGreaterThanOrEqual(RUB_ALPHA)
    expect(BASE_POWDER).toBeGreaterThan(0)
    expect(BASE_POWDER).toBeLessThan(0.5)
  })

  it('กรอบเลขเรียงแนวตั้ง ไม่ทับกัน และอยู่ในพื้นที่ผงแป้ง', () => {
    const rs = digitRegions(6)
    expect(rs).toHaveLength(6)
    expect(digitHeight(6)).toBeCloseTo(0.78 / 6)
    expect(digitHeight(2)).toBe(0.3)
    rs.forEach((r, i) => {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(1)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.y + r.h).toBeLessThanOrEqual(1)
      if (i > 0) expect(r.y).toBeGreaterThan(rs[i - 1]!.y + rs[i - 1]!.h)
    })
  })

  it('นับ pixel ที่ยังปิดเฉพาะในกรอบ', () => {
    const d = pixels([255, 255, 255, 255, 0, 0, 0, 0])
    expect(countCoveredIn(d, 4, 2, { x: 0, y: 0, w: 1, h: 1 }, 1)).toBe(4)
    expect(countCoveredIn(d, 4, 2, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, 1)).toBe(2)
    expect(countCoveredIn(d, 4, 2, { x: 0, y: 0.5, w: 1, h: 0.5 }, 1)).toBe(0)
    expect(countCoveredIn(pixels([100, 60]), 2, 1, { x: 0, y: 0, w: 1, h: 1 }, 1, 64)).toBe(1)
  })

  it('เปิดเผยเมื่อเห็นเลขครบทุกตัวเท่านั้น', () => {
    expect(allDigitsVisible([1, 1, DIGIT_THRESHOLD - 0.01])).toBe(false)
    expect(allDigitsVisible([DIGIT_THRESHOLD, 0.9, 1])).toBe(true)
    expect(allDigitsVisible([])).toBe(false)
  })
})

describe('digit smudges', () => {
  it('seed เดิมได้หน้าตาเดิม (Refresh แล้วเลขไม่เปลี่ยนรูป) และ seed ต่างกันได้ต่างกัน', () => {
    expect(digitSmudges(123, 3)).toEqual(digitSmudges(123, 3))
    expect(digitSmudges(123, 3)).not.toEqual(digitSmudges(124, 3))
    expect(digitSmudges(5, 0)).toEqual([])
  })

  it('ค่าอยู่ในช่วงที่ยังพออ่านออก', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const m of digitSmudges(seed, 3)) {
        expect(Math.abs(m.rot)).toBeLessThanOrEqual(34)
        expect(Math.abs(m.skew)).toBeLessThanOrEqual(16)
        expect(Math.abs(m.dx)).toBeLessThanOrEqual(8)
        expect(m.blur).toBeGreaterThanOrEqual(0.08)
        expect(m.blur).toBeLessThanOrEqual(0.12)
        expect(m.keep).toBeGreaterThanOrEqual(55)
        expect(m.keep).toBeLessThanOrEqual(78)
      }
    }
  })
})
