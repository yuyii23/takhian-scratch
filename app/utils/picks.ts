export const PICKS_KEY = 'takhian-scratch:picks:v1'
export const PICK_MAX_DIGITS = 6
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

export function addPicks(list: readonly string[], digits: string, limit = PICK_LIMIT): string[] {
  const d = cleanDigits(digits)
  if (!d || list.includes(d)) return [...list].slice(0, limit)
  return [d, ...list].slice(0, limit)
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
