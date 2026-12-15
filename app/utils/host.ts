import { EMBED_SOURCE } from './embed'

export const HOST_SOURCE = 'mylotto99'
export const MAX_AMOUNT = 10_000_000

export interface LotteryType {
  digits: number
  code: string
}

export interface Lottery {
  typeId: number
  roundId: number
  nameTh: string
  optionRound: number
  roundDate: string
  closeTime: string
  types: LotteryType[]
}

export interface Bet {
  number: string
  code: string
  amount: number
}

export interface BetResult {
  requestId: string
  status: 'done' | 'cancelled' | 'error'
  message: string
  items: (Bet & { ok: boolean, message: string })[]
}

export type Amounts = Record<string, string>

const TYPE_LABELS: Record<string, string> = { up: 'บน', down: 'ล่าง', last: 'ล่าง', tode: 'โต๊ด', front: 'หน้า' }

export const amountKey = (number: string, code: string) => `${number}:${code}`
export const typeLabel = (code: string) => TYPE_LABELS[code.replace(/\d+$/, '')] ?? code

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

export function parseLotteries(raw: unknown): Lottery[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(isRecord).flatMap((l) => {
    const types = Array.isArray(l.types)
      ? l.types.filter(isRecord)
          .filter(t => typeof t.digits === 'number' && typeof t.code === 'string')
          .map(t => ({ digits: t.digits as number, code: t.code as string }))
      : []
    if (typeof l.typeId !== 'number' || typeof l.roundId !== 'number' || !types.length) return []
    return [{
      typeId: l.typeId,
      roundId: l.roundId,
      nameTh: String(l.nameTh ?? ''),
      optionRound: Number(l.optionRound) || 0,
      roundDate: String(l.roundDate ?? ''),
      closeTime: String(l.closeTime ?? ''),
      types,
    }]
  })
}

export function parseResult(raw: unknown): BetResult | null {
  if (!isRecord(raw) || typeof raw.requestId !== 'string') return null
  if (raw.status !== 'done' && raw.status !== 'cancelled' && raw.status !== 'error') return null
  return {
    requestId: raw.requestId,
    status: raw.status,
    message: String(raw.message ?? ''),
    items: (Array.isArray(raw.items) ? raw.items : []).filter(isRecord).map(i => ({
      number: String(i.number ?? ''),
      code: String(i.code ?? ''),
      amount: Number(i.amount) || 0,
      ok: i.ok === true,
      message: String(i.message ?? ''),
    })),
  }
}

/** แบ่งเลขตามจำนวนหลัก พร้อมประเภทที่หวยนี้รับ (types ว่าง = หวยนี้ไม่รับเลขกี่หลักนั้น) */
export function groupByDigits(picks: readonly string[], lottery: Lottery) {
  return [...new Set(picks.map(n => n.length))].sort((a, b) => a - b).map(digits => ({
    digits,
    numbers: picks.filter(n => n.length === digits),
    codes: [...new Set(lottery.types.filter(t => t.digits === digits).map(t => t.code))],
  }))
}

export function buildBets(picks: readonly string[], lottery: Lottery, amounts: Amounts): Bet[] {
  return groupByDigits(picks, lottery).flatMap(g => g.numbers.flatMap(number => g.codes.flatMap((code) => {
    const raw = amounts[amountKey(number, code)] ?? ''
    const amount = /^\d+$/.test(raw) ? Number(raw) : 0
    return amount > 0 && amount <= MAX_AMOUNT ? [{ number, code, amount }] : []
  })))
}

export function placeBetMessage(requestId: string, lottery: Lottery, bets: Bet[]) {
  return {
    source: EMBED_SOURCE,
    type: 'place-bet' as const,
    requestId,
    typeId: lottery.typeId,
    roundId: lottery.roundId,
    bets,
  }
}
