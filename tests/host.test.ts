import { describe, expect, it } from 'vitest'
import { amountKey, buildBets, groupByDigits, parseLotteries, parseResult, placeBetMessage } from '../app/utils/host'

const raw = {
  typeId: 3, roundId: 300, nameTh: 'ฮานอย', closeTime: '2026-12-16T11:00:00.000Z',
  types: [{ digits: 2, code: 'up2' }, { digits: 2, code: 'down2' }, { digits: 3, code: 'up3' }, { digits: 3, code: 'up3' }],
}
const lottery = parseLotteries([raw])[0]!

describe('host', () => {
  it('ตัดหวยที่ข้อมูลไม่ครบทิ้ง', () => {
    expect(parseLotteries(null)).toEqual([])
    expect(parseLotteries([null, 'x', { typeId: 1 }, { ...raw, types: [] }, { ...raw, roundId: '300' }])).toEqual([])
    expect(lottery.nameTh).toBe('ฮานอย')
  })

  it('แบ่งเลขตามหลักและบอกหลักที่หวยไม่รับ', () => {
    expect(groupByDigits(['007142', '12', '123'], lottery)).toEqual([
      { digits: 2, numbers: ['12'], codes: ['up2', 'down2'] },
      { digits: 3, numbers: ['123'], codes: ['up3'] },
      { digits: 6, numbers: ['007142'], codes: [] },
    ])
  })

  it('สร้างรายการเฉพาะช่องที่ใส่ราคาถูกต้อง และเก็บเลขศูนย์นำหน้า', () => {
    const amounts = {
      [amountKey('07', 'up2')]: '10', [amountKey('07', 'down2')]: '0',
      [amountKey('123', 'up3')]: 'abc', [amountKey('99', 'up2')]: '99999999999', [amountKey('55', 'up2')]: '5',
    }
    const bets = buildBets(['07', '123', '99'], lottery, amounts)
    expect(bets).toEqual([{ number: '07', code: 'up2', amount: 10 }])
    expect(placeBetMessage('a', lottery, bets)).toEqual({
      source: 'takhian-scratch', type: 'place-bet', requestId: 'a', typeId: 3, roundId: 300, bets,
    })
  })

  it('รับผลแทงเฉพาะรูปแบบที่รู้จัก', () => {
    expect(parseResult({ requestId: 'a', status: 'x' })).toBeNull()
    expect(parseResult({ requestId: 'a', status: 'cancelled' })).toEqual({ requestId: 'a', status: 'cancelled', message: '', items: [] })
  })
})
