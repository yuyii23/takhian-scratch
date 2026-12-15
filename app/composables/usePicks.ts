import { addPicks, PICKS_KEY, sanitizePicks } from '~/utils/picks'

export function usePicks() {
  const picks = useState<string[]>('takhian-picks', () => [])

  function save() {
    try {
      window.localStorage.setItem(PICKS_KEY, JSON.stringify(picks.value))
    }
    catch { return }
  }

  return {
    picks,
    load() {
      try {
        picks.value = sanitizePicks(JSON.parse(window.localStorage.getItem(PICKS_KEY) ?? '[]'))
      }
      catch { picks.value = [] }
    },
    shoot(digits: string, reverse: boolean) {
      picks.value = addPicks(picks.value, digits, reverse)
      save()
    },
    remove(n: string) {
      picks.value = picks.value.filter(p => p !== n)
      save()
    },
    clear() {
      picks.value = []
      save()
    },
  }
}
