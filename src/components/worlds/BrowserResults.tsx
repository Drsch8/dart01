'use client'

import { useEffect, useState } from 'react'
import { buildChampionship, newestEdition, wikitextOf, wikitextUrl, type Championship } from '@/lib/championship'
import { Results, SourceLink } from './Results'

/**
 * Used when the server could not read Wikipedia (it rate-limits busy shared
 * addresses): the visitor's browser asks Wikipedia itself, from its own
 * address, and parses the same wikitext.
 */
export function BrowserResults({ edition }: { edition?: number }) {
  const [data, setData] = useState<Championship | null>(null)
  const [state, setState] = useState<'loading' | 'failed'>('loading')

  useEffect(() => {
    let live = true
    const load = async () => {
      const newest = newestEdition()
      for (const year of edition ? [edition] : [newest, newest - 1]) {
        try {
          const res = await fetch(wikitextUrl(year, true))
          const wikitext = res.ok ? wikitextOf(await res.json()) : null
          const result = wikitext ? buildChampionship(year, wikitext, !edition) : null
          if (result) {
            if (live) setData(result)
            return
          }
        } catch {
          // Try the next candidate, then give up.
        }
      }
      if (live) setState('failed')
    }
    void load()
    return () => {
      live = false
    }
  }, [edition])

  if (data) return <Results data={data} today={new Date().toISOString().slice(0, 10)} />
  return (
    <p className="text-sm text-ink-light">
      {state === 'loading' ? (
        'Loading results …'
      ) : (
        <>
          The results could not be loaded right now. They come from <SourceLink edition={edition ?? newestEdition()} /> — try
          again in a moment.
        </>
      )}
    </p>
  )
}
