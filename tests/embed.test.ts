import { describe, expect, it } from 'vitest'
import { betLink, betMessage, EMBED_SOURCE } from '../app/utils/embed'

describe('embed', () => {
  it('สร้างข้อความ bet เป็นรูปเดียวกับเลขที่ชอบ เรียงตามที่แสดงบนจอ', () => {
    expect(betMessage([])).toBeNull()
    expect(betMessage(['ab'])).toBeNull()
    expect(betMessage(['789', '21', '12'])).toEqual({
      source: EMBED_SOURCE,
      type: 'bet',
      placements: [
        { number: '789', codes: [] },
        { number: '21', codes: [] },
        { number: '12', codes: [] },
      ],
    })
    expect(betMessage(['12', 'x', '12'])?.placements).toEqual([{ number: '12', codes: [] }])
  })

  it('สร้างลิงก์หน้าแทงจาก betUrl และรับเฉพาะ http/https', () => {
    const msg = betMessage(['007142', '12'])!
    const link = (betUrl: string) => betLink(`?betUrl=${encodeURIComponent(betUrl)}`, msg)
    const url = new URL(link('https://a.com/bet?ref=abc&numbers=9#slip')!)
    expect(url.origin + url.pathname + url.hash).toBe('https://a.com/bet#slip')
    expect(url.searchParams.get('ref')).toBe('abc')
    expect(url.searchParams.getAll('numbers')).toEqual(['007142,12'])
    expect(betLink('', msg)).toBeNull()
    expect(link('/bet')).toBeNull()
    expect(link('javascript:alert(1)')).toBeNull()
    expect(link('data:text/html,x')).toBeNull()
  })
})
