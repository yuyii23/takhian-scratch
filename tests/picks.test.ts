import { describe, expect, it } from 'vitest'
import { addPicks, cleanDigits, PICK_LIMIT, sanitizePicks } from '../app/utils/picks'

describe('picks', () => {
  it('รับเฉพาะตัวเลข แปลงเลขไทย และตัดไม่เกิน 6 หลัก', () => {
    expect(cleanDigits('1a2 3')).toBe('123')
    expect(cleanDigits('๑๒')).toBe('12')
    expect(cleanDigits('12345')).toBe('12345')
    expect(cleanDigits('12345678')).toBe('123456')
    expect(cleanDigits('abc')).toBe('')
  })

  it('ยิงเลขเข้ารายการ: ใหม่สุดอยู่หน้า ไม่ซ้ำ และไม่เกินจำนวนสูงสุด', () => {
    expect(addPicks([], '12')).toEqual(['12'])
    expect(addPicks(['12'], '12')).toEqual(['12'])
    expect(addPicks(['21'], '12')).toEqual(['12', '21'])
    expect(addPicks(['7'], '')).toEqual(['7'])
    const full = Array.from({ length: PICK_LIMIT }, (_, i) => String(i).padStart(3, '0'))
    const next = addPicks(full, '999')
    expect(next).toHaveLength(PICK_LIMIT)
    expect(next[0]).toBe('999')
  })

  it('ข้อมูลเสียใน LocalStorage ถูกกรองทิ้ง', () => {
    expect(sanitizePicks('x')).toEqual([])
    expect(sanitizePicks(['12', 12, 'ab', '1234567', '12', '007', '123456'])).toEqual(['12', '007', '123456'])
  })
})
