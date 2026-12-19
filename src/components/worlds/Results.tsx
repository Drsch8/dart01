import { pageUrl, type Championship, type Match, type Player, type Round } from '@/lib/championship'

/*
 * The results themselves, shared by the server-rendered page and the
 * in-browser fallback (BrowserResults) so both look the same.
 */

export const sectionLabel = 'block font-cond text-[11px] font-semibold tracking-label uppercase text-ink-faint'
const roundId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

function PlayerRow({ player, won, decided, walkover }: { player: Player | null; won: boolean; decided: boolean; walkover: boolean }) {
  const dim = decided && !won
  return (
    <div className="flex items-center gap-2.5 px-3 py-2" style={{ borderLeft: `3px solid ${won ? 'var(--finish)' : 'transparent'}` }}>
      <span className="w-6 shrink-0 text-right font-cond text-xs font-semibold text-ink-faint">{player?.seed ?? ''}</span>
      <span className={`flex-1 min-w-0 truncate font-cond text-[17px] font-semibold tracking-[0.04em] uppercase ${dim ? 'text-ink-light' : 'text-ink'}`}>
        {player?.name ?? <span className="text-ink-faint normal-case tracking-normal font-normal">To be decided</span>}
      </span>
      {player?.avg != null && <span className="shrink-0 font-cond text-xs text-ink-faint">{player.avg.toFixed(2)}</span>}
      <span className={`w-7 shrink-0 text-right font-num text-[22px] leading-none ${won ? 'text-finish' : dim ? 'text-ink-faint' : 'text-ink-light'}`}>
        {walkover ? (won ? 'W/O' : '') : player?.score ?? ''}
      </span>
    </div>
  )
}

function MatchCard({ match }: { match: Match }) {
  const decided = match.winner !== null
  return (
    <div className="bg-panel">
      <PlayerRow player={match.a} won={match.winner === 0} decided={decided} walkover={match.walkover} />
      <div className="mx-3 h-px bg-rule" />
      <PlayerRow player={match.b} won={match.winner === 1} decided={decided} walkover={match.walkover} />
    </div>
  )
}

function RoundSection({ round }: { round: Round }) {
  const played = round.matches.filter((m) => m.winner !== null).length
  const wide = round.matches.length > 2
  return (
    <section id={roundId(round.name)} className="scroll-mt-24">
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-num text-[28px] leading-none tracking-[0.01em]">{round.name}</h2>
        <span className="font-cond text-xs tracking-caps uppercase text-ink-light">
          {[round.format, round.dates].filter(Boolean).join(' · ')}
          {' · '}
          <span className={played === round.matches.length ? 'text-finish' : ''}>
            {played}/{round.matches.length} played
          </span>
        </span>
      </div>
      <div className={`grid gap-0.5 ${wide ? 'md:grid-cols-2 xl:grid-cols-3' : round.matches.length === 2 ? 'md:grid-cols-2' : 'max-w-xl'}`}>
        {round.matches.map((m, i) => (
          <MatchCard key={i} match={m} />
        ))}
      </div>
    </section>
  )
}


export function Results({ data }: { data: Championship }) {
  return (
    <>
      <nav className="sticky top-[53px] z-10 -mx-4 flex gap-4 overflow-x-auto border-b border-rule bg-bg px-4 py-2.5 font-cond text-[13px] font-semibold tracking-caps uppercase text-ink-light md:-mx-8 md:px-8">
        {data.rounds.map((r) => (
          <a key={r.name} href={`#${roundId(r.name)}`} className="shrink-0 hover:text-ink active:text-ink">
            {r.name}
          </a>
        ))}
      </nav>

      <div className="font-cond text-sm tracking-caps uppercase text-ink-light">
        {data.played} of {data.total} matches played{data.played < data.total ? ' · updates automatically' : ''}
      </div>

      {data.champion && (
        <div className="bg-finish-bg px-4 py-4" style={{ borderLeft: '4px solid var(--finish)' }}>
          <span className={sectionLabel}>World Champion</span>
          <div className="mt-1 font-num text-[36px] leading-none text-finish">{data.champion}</div>
        </div>
      )}

      {data.rounds.map((r) => (
        <RoundSection key={r.name} round={r} />
      ))}

      <p className="pb-6 font-cond text-xs tracking-[0.06em] text-ink-faint">
        Seeds on the left, three-dart averages and sets on the right. Results from{' '}
        <a href={data.url} className="underline" target="_blank" rel="noreferrer">
          Wikipedia
        </a>{' '}
        (CC BY-SA), refreshed every few minutes.
      </p>
    </>
  )
}

export function SourceLink({ edition }: { edition: number }) {
  return (
    <a href={pageUrl(edition)} className="underline" target="_blank" rel="noreferrer">
      Wikipedia
    </a>
  )
}
