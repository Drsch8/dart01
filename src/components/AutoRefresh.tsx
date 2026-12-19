'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Re-reads the page from the server every `seconds` while it is visible, so a
 * results page left open picks up new scores without a manual reload.
 */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter()
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh()
    }, seconds * 1000)
    return () => clearInterval(id)
  }, [router, seconds])
  return null
}
