export const EMBED_SOURCE = 'takhian-scratch'

export interface Placement {
  number: string
  codes: string[]
}

export interface BetMessage {
  source: typeof EMBED_SOURCE
  type: 'bet'
  placements: Placement[]
}

export function betMessage(picks: readonly string[]): BetMessage | null {
  const numbers = picks.filter((n, i) => /^\d+$/.test(n) && picks.indexOf(n) === i)
  if (!numbers.length) return null
  return {
    source: EMBED_SOURCE,
    type: 'bet',
    placements: numbers.map(number => ({ number, codes: [] })),
  }
}

export function betLink(search: string, message: BetMessage): string | null {
  try {
    const url = new URL(new URLSearchParams(search).get('betUrl') ?? '')
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    url.searchParams.set('numbers', message.placements.map(p => p.number).join(','))
    return url.href
  }
  catch { return null }
}
