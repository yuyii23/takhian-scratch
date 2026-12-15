import { betMessage, EMBED_SOURCE } from '~/utils/embed'
import { HOST_SOURCE, parseLotteries, parseResult, placeBetMessage } from '~/utils/host'
import type { Bet, BetResult, Lottery } from '~/utils/host'

export function useEmbed() {
  const embedded = useState('takhian-embedded', () => import.meta.client && window.parent !== window)
  // ว่าง = เว็บแม่ไม่ได้ส่งหวยมา ให้ใช้ flow เดิมที่ส่งแค่เลขออกไป
  const lotteries = useState<Lottery[]>('takhian-lotteries', () => [])
  const hostOrigin = useState<string>('takhian-host-origin', () => '')
  const pendingId = useState<string>('takhian-pending-id', () => '')
  const result = useState<BetResult | null>('takhian-bet-result', () => null)

  function post(message: unknown, origin = '*') {
    window.parent.postMessage(message, origin)
  }

  function onMessage(e: MessageEvent) {
    if (e.source !== window.parent || e.data?.source !== HOST_SOURCE) return
    if (e.data.type === 'lotteries') {
      hostOrigin.value = e.origin
      lotteries.value = parseLotteries(e.data.lotteries)
    }
    else if (e.data.type === 'bet-result') {
      const parsed = parseResult(e.data)
      if (!parsed || parsed.requestId !== pendingId.value) return
      pendingId.value = ''
      result.value = parsed
    }
  }

  function start() {
    if (!embedded.value) return
    window.addEventListener('message', onMessage)
    post({ source: EMBED_SOURCE, type: 'ready' })
  }

  function stop() {
    window.removeEventListener('message', onMessage)
  }

  function bet(picks: readonly string[]): boolean {
    if (!embedded.value) return false
    const msg = betMessage(picks)
    if (!msg) return false
    post(msg)
    return true
  }

  function placeBet(lottery: Lottery, bets: Bet[]) {
    if (pendingId.value || !bets.length || !hostOrigin.value) return
    result.value = null
    pendingId.value = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    post(placeBetMessage(pendingId.value, lottery, bets), hostOrigin.value)
  }

  return { embedded, lotteries, pendingId, result, start, stop, bet, placeBet }
}
