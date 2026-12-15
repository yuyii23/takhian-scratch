export const PICKS_KEY = 'takhian-scratch:picks:v1'
export const PICK_MAX_DIGITS = 6
export const PERMUTE_MAX_DIGITS = 3
export const PICK_LIMIT = 60

const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙'

export function cleanDigits(input: string, max = PICK_MAX_DIGITS): string {
  let out = ''
  for (const ch of String(input ?? '')) {
    const thai = THAI_DIGITS.indexOf(ch)
    if (thai >= 0) out += thai
    else if (ch >= '0' && ch <= '9') out += ch
    if (out.length >= max) break
  }
  return out
}

export function reversals(digits: string): string[] {
  if (digits.length > PERMUTE_MAX_DIGITS) {
    const back = [...digits].reverse().join('')
    return back === digits ? [digits] : [digits, back]
  }
  const out: string[] = []
  const walk = (rest: string, acc: string) => {
    if (!rest) {
      if (!out.includes(acc)) out.push(acc)
      return
    }
    for (let i = 0; i < rest.length; i++) walk(rest.slice(0, i) + rest.slice(i + 1), acc + rest[i])
  }
  walk(digits, '')
  return out
}

export function addPicks(list: readonly string[], digits: string, reverse: boolean, limit = PICK_LIMIT): string[] {
  const d = cleanDigits(digits)
  if (!d) return [...list]
  const fresh = (reverse ? reversals(d) : [d]).filter(n => !list.includes(n))
  return [...fresh, ...list].slice(0, limit)
}

export function sanitizePicks(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  for (const v of raw) {
    if (typeof v !== 'string' || !/^\d+$/.test(v) || v.length > PICK_MAX_DIGITS || out.includes(v)) continue
    out.push(v)
    if (out.length >= PICK_LIMIT) break
  }
  return out
}
