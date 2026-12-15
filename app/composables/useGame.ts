import { addStroke, finishRound, revealRound, startRound, type GameState, type Phase } from '~/utils/game'
import { loadState } from '~/utils/storage'

export function useGame() {
  const state = useState<GameState>('takhian-game', () => loadState())

  const current = computed(() => state.value.current)
  const phase = computed<Phase>(() => state.value.current?.phase ?? 'idle')

  return {
    state,
    current,
    phase,
    begin: () => { state.value = startRound(state.value, Date.now()) },
    commitStroke: (stroke: number[]) => { state.value = addStroke(state.value, stroke) },
    reveal: () => { state.value = revealRound(state.value, Date.now()) },
    newRound: () => { state.value = finishRound(state.value) },
    toggleSound: () => { state.value = { ...state.value, soundOn: !state.value.soundOn } },
    clearHistory: () => { state.value = { ...state.value, history: [] } },
  }
}
