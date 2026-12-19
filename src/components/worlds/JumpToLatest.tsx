'use client'

import { useEffect } from 'react'

/**
 * On opening the page, scrolls to the most recent match day so the newest
 * results are in view straight away. Skipped when the address already points
 * somewhere (#round-…) and after the first time, so auto-refreshes and
 * manual scrolling are left alone.
 */
export function JumpToLatest({ target }: { target: string | null }) {
  useEffect(() => {
    if (!target || window.location.hash) return
    document.getElementById(target)?.scrollIntoView({ block: 'start' })
    // Only on mount: a refresh with new results must not move the reader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
