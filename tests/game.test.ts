import { describe, expect, it } from 'vitest'
import { addStroke, finishRound, HISTORY_LIMIT, initialState, revealRound, sanitizeState, startRound } from '../app/utils/game'

const src = (n: number) => () => n

describe('game state', () => {
  it('เลขไม่เปลี่ยนระหว่างเล่น: startRound ซ้ำได้รอบเดิม', () => {
    const a = startRound(initialState(), 1, src(5))
    const b = startRound(a, 2, src(900))
    expect(b).toBe(a)
    expect(b.current?.number).toBe('000005')
  })

  it('เปิดเผยแล้วบันทึกประวัติครั้งเดียว และขูดต่อไม่ได้', () => {
    let s = startRound(initialState(), 1, src(81))
    s = addStroke(s, [0.1, 0.1, 0.2, 0.2])
    expect(s.current?.strokes).toHaveLength(1)
    s = revealRound(s, 10)
    s = revealRound(s, 11)
    expect(s.history).toHaveLength(1)
    expect(s.history[0]).toEqual({ id: s.current?.id, seq: 1, revealedAt: 10 })
    expect(s.roundCount).toBe(1)
    expect(addStroke(s, [0.5, 0.5])).toBe(s)
    expect(s.current?.strokes).toEqual([[0.1, 0.1, 0.2, 0.2]])
    expect(sanitizeState(JSON.parse(JSON.stringify(s))).current?.strokes).toEqual([[0.1, 0.1, 0.2, 0.2]])
  })

  it('สุ่มใหม่เฉพาะตอนเริ่มรอบใหม่หลังเปิดเผย', () => {
    let s = revealRound(startRound(initialState(), 1, src(1)), 2)
    expect(startRound(s, 3, src(2)).current?.number).toBe('000002')
    s = finishRound(s)
    expect(s.current).toBeNull()
    s = startRound(s, 4, src(321))
    expect(s.current).toMatchObject({ number: '000321', seq: 2, phase: 'scratching' })
  })

  it('finishRound ไม่ทำงานระหว่างขูด', () => {
    const s = startRound(initialState(), 1, src(3))
    expect(finishRound(s)).toBe(s)
  })

  it('จำกัดจำนวนประวัติ', () => {
    let s = initialState()
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) s = finishRound(revealRound(startRound(s, i, src(i)), i))
    expect(s.history).toHaveLength(HISTORY_LIMIT)
    expect(s.roundCount).toBe(HISTORY_LIMIT + 5)
  })

  it('sanitize: round-trip ผ่าน JSON และข้อมูลเสียคืนค่าเริ่มต้น', () => {
    const s = addStroke(startRound(initialState(), 1, src(7)), [0.1, 0.2, 0.3, 0.4])
    expect(sanitizeState(JSON.parse(JSON.stringify(s)))).toEqual(s)
    expect(sanitizeState(null)).toEqual(initialState())
    expect(sanitizeState({ version: 1, current: { ...s.current, number: 7 } }).current).toBeNull()
    expect(sanitizeState({ version: 1, current: { ...s.current, number: '007' } }).current).toBeNull()
    expect(sanitizeState({ version: 1, history: [{ id: 'a', seq: 1, three: '081', two: '81', revealedAt: 5 }] }).history).toEqual([{ id: 'a', seq: 1, revealedAt: 5 }])
    expect(sanitizeState({ version: 1, current: { ...s.current, strokes: [[2, 2], [0.1, 0.1]] } }).current?.strokes).toEqual([[0.1, 0.1]])
  })
})
