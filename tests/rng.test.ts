import { describe, expect, it } from 'vitest'
import { DIGIT_COUNT, generateDigits, isDigits, randomInt } from '../app/utils/rng'

const seq = (...vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]! }

describe('rng', () => {
  it('ได้เลข 6 หลัก เก็บ 0 นำหน้าเสมอ', () => {
    expect(DIGIT_COUNT).toBe(6)
    expect(generateDigits(seq(0))).toBe('000000')
    expect(generateDigits(seq(7))).toBe('000007')
    expect(generateDigits(seq(4242))).toBe('004242')
    expect(generateDigits(seq(999999))).toBe('999999')
  })

  it('ตรวจรูปแบบเลข', () => {
    expect(isDigits('012345')).toBe(true)
    expect(isDigits('123')).toBe(false)
    expect(isDigits('12345a')).toBe(false)
    expect(isDigits(123456)).toBe(false)
  })

  it('rejection sampling ทิ้งค่าที่ทำให้เกิด modulo bias', () => {
    expect(randomInt(1000, seq(4294967295, 4294967000, 1234))).toBe(234)
  })

  it('สุ่มจริงได้เลขถูกรูปแบบและกระจายตัว', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 5000; i++) {
      const n = generateDigits()
      expect(isDigits(n)).toBe(true)
      seen.add(n)
    }
    expect(seen.size).toBeGreaterThan(4900)
  })

  it('ปฏิเสธช่วงที่ไม่ถูกต้อง', () => {
    expect(() => randomInt(0)).toThrow(RangeError)
    expect(() => randomInt(1.5)).toThrow(RangeError)
  })
})
