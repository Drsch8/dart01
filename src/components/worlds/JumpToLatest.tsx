'use client'

import { useEffect } from 'react'

/** Inline script for the server-rendered page: scrolls before React has even loaded. */
export const jumpScript = (target: string) =>
  `(function(){if(location.hash)return;var e=document.getElementById(${JSON.stringify(target)});if(e)e.scrollIntoView({block:'start'})})()`

/**
 * Scrolls to the most recent match day when the page opens. The inline script
 * does it at once on a full page load; this covers arriving by an in-app link
 * or via the browser fallback, where that script does not run. Skipped when
 * the address points somewhere (#round-…), when the page is already scrolled
 * (by the script, or by the reader), and after the first time.
 */
export function JumpToLatest({ target }: { target: string | null }) {
  useEffect(() => {
    if (!target || window.location.hash || window.scrollY > 0) return
    document.getElementById(target)?.scrollIntoView({ block: 'start' })
    // Only on mount: a refresh with new results must not move the reader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
