import { initialState, sanitizeState, type GameState } from './game'

export const STORAGE_KEY = 'takhian-scratch:v1'

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  }
  catch {
    return null
  }
}

export function loadState(): GameState {
  const s = storage()
  if (!s) return initialState()
  try {
    const raw = s.getItem(STORAGE_KEY)
    return raw ? sanitizeState(JSON.parse(raw)) : initialState()
  }
  catch {
    return initialState()
  }
}

export function saveState(state: GameState): void {
  const s = storage()
  if (!s) return
  try {
    s.setItem(STORAGE_KEY, JSON.stringify(state))
  }
  catch {
    try {
      const slim: GameState = state.current ? { ...state, current: { ...state.current, strokes: [] } } : state
      s.setItem(STORAGE_KEY, JSON.stringify(slim))
    }
    catch { return }
  }
}
