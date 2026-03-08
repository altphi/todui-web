import { createSignal, onCleanup, onMount } from 'solid-js'

const MOBILE_BREAKPOINT = 768

export function useIsMobile(): () => boolean {
  const [isMobile, setIsMobile] = createSignal(window.innerWidth < MOBILE_BREAKPOINT)

  onMount(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mql.addEventListener('change', handler)
    onCleanup(() => mql.removeEventListener('change', handler))
  })

  return isMobile
}
