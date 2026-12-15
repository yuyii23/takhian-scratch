import { loadState, saveState, STORAGE_KEY } from '~/utils/storage'

export default defineNuxtPlugin(() => {
  const { state } = useGame()

  watch(state, s => saveState(s), { deep: true })

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) state.value = loadState()
  })
})
