'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Re-reads the page from the server every `seconds` while it is visible, and
 * at once when the page comes back into view after a minute or more (an app
 * opened from the Home Screen resumes with yesterday's page otherwise).
 */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter()
  const last = useRef(Date.now())
  useEffect(() => {
    const refresh = () => {
      last.current = Date.now()
      router.refresh()
    }
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), seconds * 1000)
    const onShow = () => document.visibilityState === 'visible' && Date.now() - last.current > 60_000 && refresh()
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('pageshow', onShow)
    window.addEventListener('focus', onShow)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('pageshow', onShow)
      window.removeEventListener('focus', onShow)
    }
  }, [router, seconds])
  return null
}
