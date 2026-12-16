import { betLink, betMessage, EMBED_SOURCE } from '~/utils/embed'

export function useEmbed() {
  const embedded = useState('takhian-embedded', () => import.meta.client && window.parent !== window)

  function post(message: unknown) {
    window.parent.postMessage(message, '*')
  }

  function start() {
    if (embedded.value) post({ source: EMBED_SOURCE, type: 'ready' })
  }

  function bet(picks: readonly string[]): boolean {
    if (!embedded.value) return false
    const msg = betMessage(picks)
    if (!msg) return false
    const link = betLink(window.location.search, msg)
    if (link && window.top) window.top.location.href = link
    else post(msg)
    return true
  }

  return { embedded, start, bet }
}
