import { createId, generateDigits, isDigits, type RandomSource, cryptoUint32 } from './rng'

export type Phase = 'idle' | 'scratching' | 'revealed'

export interface Round {
  id: string
  seq: number
  number: string
  phase: Exclude<Phase, 'idle'>
  strokes: number[][]
  startedAt: number
  revealedAt: number | null
}

export interface HistoryEntry {
  id: string
  seq: number
  revealedAt: number
}

export interface GameState {
  version: 1
  current: Round | null
  history: HistoryEntry[]
  roundCount: number
  soundOn: boolean
}

export const HISTORY_LIMIT = 100
export const MAX_STROKE_POINTS = 6000

export function initialState(): GameState {
  return { version: 1, current: null, history: [], roundCount: 0, soundOn: true }
}

export function startRound(state: GameState, now: number, source: RandomSource = cryptoUint32): GameState {
  if (state.current?.phase === 'scratching') return state
  return {
    ...state,
    current: {
      id: createId(),
      seq: state.roundCount + 1,
      number: generateDigits(source),
      phase: 'scratching',
      strokes: [],
      startedAt: now,
      revealedAt: null,
    },
  }
}

export function addStroke(state: GameState, stroke: number[]): GameState {
  const cur = state.current
  if (!cur || cur.phase !== 'scratching' || stroke.length < 2) return state
  const used = cur.strokes.reduce((n, s) => n + s.length / 2, 0)
  if (used >= MAX_STROKE_POINTS) return state
  return { ...state, current: { ...cur, strokes: [...cur.strokes, stroke] } }
}

export function revealRound(state: GameState, now: number): GameState {
  const cur = state.current
  if (!cur || cur.phase !== 'scratching') return state
  const entry: HistoryEntry = { id: cur.id, seq: cur.seq, revealedAt: now }
  return {
    ...state,
    current: { ...cur, phase: 'revealed', revealedAt: now },
    history: [entry, ...state.history].slice(0, HISTORY_LIMIT),
    roundCount: state.roundCount + 1,
  }
}

export function finishRound(state: GameState): GameState {
  if (state.current?.phase !== 'revealed') return state
  return { ...state, current: null }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function sanitizeStroke(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length < 2 || v.length % 2 !== 0) return null
  return v.every(n => isNum(n) && n >= 0 && n <= 1) ? (v as number[]) : null
}

function sanitizeRound(v: unknown): Round | null {
  if (!isObj(v)) return null
  const { id, seq, number, phase, strokes, startedAt, revealedAt } = v
  if (typeof id !== 'string' || !isNum(seq) || !isDigits(number) || !isNum(startedAt)) return null
  if (phase !== 'scratching' && phase !== 'revealed') return null
  const cleanStrokes = Array.isArray(strokes)
    ? strokes.map(sanitizeStroke).filter((s): s is number[] => s !== null)
    : []
  return {
    id, seq, number, phase,
    strokes: cleanStrokes,
    startedAt,
    revealedAt: isNum(revealedAt) ? revealedAt : null,
  }
}

function sanitizeEntry(v: unknown): HistoryEntry | null {
  if (!isObj(v)) return null
  const { id, seq, revealedAt } = v
  if (typeof id !== 'string' || !isNum(seq) || !isNum(revealedAt)) return null
  return { id, seq, revealedAt }
}

export function sanitizeState(raw: unknown): GameState {
  const base = initialState()
  if (!isObj(raw) || raw.version !== 1) return base
  const history = Array.isArray(raw.history)
    ? raw.history.map(sanitizeEntry).filter((e): e is HistoryEntry => e !== null).slice(0, HISTORY_LIMIT)
    : []
  return {
    version: 1,
    current: sanitizeRound(raw.current),
    history,
    roundCount: isNum(raw.roundCount) && raw.roundCount >= 0 ? Math.floor(raw.roundCount) : history.length,
    soundOn: typeof raw.soundOn === 'boolean' ? raw.soundOn : base.soundOn,
  }
}
