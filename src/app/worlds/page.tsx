import type { Metadata } from 'next'
import Link from 'next/link'
import { AutoRefresh } from '@/components/AutoRefresh'
import { ModeNav } from '@/components/ModeNav'
import { BrowserResults } from '@/components/worlds/BrowserResults'
import { Results } from '@/components/worlds/Results'
import { sectionLabel } from '@/components/worlds/styles'
import { loadChampionship, newestEdition } from '@/lib/championship'
import { liveState } from '@/lib/live'

export const metadata: Metadata = { title: 'World Championship · Darts' }

/** Always rendered fresh; the Wikipedia read itself is reused for a minute (see championship.ts). */
export const dynamic = 'force-dynamic'

/**
 * All knockout results of the PDC World Darts Championship on one page,
 * read from Wikipedia. The current edition by default; `?edition=2026` for
 * an earlier one (named by the year of its final).
 */
export default async function WorldsPage({ searchParams }: { searchParams: Promise<{ edition?: string }> }) {
  const { edition: param } = await searchParams
  const requested = param && /^\d{4}$/.test(param) ? Number(param) : undefined
  const data = await loadChampionship(requested)

  const newest = newestEdition()
  const shown = data?.edition ?? requested ?? newest
  const editions = [newest, newest - 1, newest - 2]
  const ongoing = !data || data.played < data.total
  // The tournament is played in London, so its days follow UTC/GMT.
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="min-h-screen bg-bg">
      {ongoing && <AutoRefresh seconds={data && liveState(data.days).running ? 60 : 180} />}

      <div className="sticky top-0 z-20 flex h-[53px] items-center border-b border-rule-strong bg-bg px-2 md:px-4">
        <ModeNav current="Worlds" compact />
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-7 px-4 pt-6 md:px-8">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className={sectionLabel}>PDC World Darts Championship</span>
            <div className="mt-1 font-num text-[clamp(2.75rem,9vw,4.5rem)] leading-[0.9]">
              {shown - 1}/{String(shown).slice(2)}
            </div>
          </div>
          <div className="flex gap-1">
            {editions.map((y) => (
              <Link
                key={y}
                href={y === newest ? '/worlds' : `/worlds?edition=${y}`}
                className={`border px-3 py-1.5 font-cond text-[13px] font-semibold tracking-caps uppercase transition-colors ${
                  shown === y ? 'border-accent bg-accent text-ink' : 'border-rule-strong text-[#c9ced6] active:text-ink'
                }`}
              >
                {y - 1}/{String(y).slice(2)}
              </Link>
            ))}
          </div>
        </header>

        {data ? <Results data={data} today={today} /> : <BrowserResults edition={requested} />}
      </div>
    </div>
  )
}
