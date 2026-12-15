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
