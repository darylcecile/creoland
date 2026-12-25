import { useEffect, useEffectEvent } from 'react'

// Word controls can be outside the player (for example, in a market item or a caption).
export function useWordInterrupt(active: boolean, interrupt: () => void) {
  const onWord = useEffectEvent(interrupt)
  useEffect(() => {
    if (!active) return
    function onClick(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest('.kreol-word')) onWord()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [active])
}
