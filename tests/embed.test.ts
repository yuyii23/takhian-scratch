import { describe, expect, it } from 'vitest'
import { betMessage, EMBED_SOURCE } from '../app/utils/embed'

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
})
