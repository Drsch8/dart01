import type { Metadata } from 'next'
import Link from 'next/link'
import { AutoRefresh } from '@/components/AutoRefresh'
import { BrowserResults } from '@/components/worlds/BrowserResults'
import { Results, sectionLabel } from '@/components/worlds/Results'
import { loadChampionship, newestEdition } from '@/lib/championship'

export const metadata: Metadata = { title: 'World Championship · Darts' }

/** Pages are rebuilt at most every five minutes; the Wikipedia read is cached as long. */
export const revalidate = 300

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
      {ongoing && <AutoRefresh seconds={120} />}

      <div className="sticky top-0 z-20 flex h-[53px] items-center justify-between border-b border-rule bg-bg px-4">
        <h1 className="font-cond text-xs font-semibold tracking-label uppercase text-ink-light">World Championship</h1>
        <Link
          href="/"
          className="border border-rule-strong px-3 py-1.5 font-cond text-[13px] font-semibold tracking-caps uppercase text-ink-light active:border-ink active:text-ink transition-colors"
        >
          Back
        </Link>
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
                  shown === y ? 'border-accent bg-accent text-ink' : 'border-rule-strong text-ink-light active:text-ink'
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
