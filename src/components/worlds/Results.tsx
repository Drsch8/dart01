import { JumpToLatest } from './JumpToLatest'
import { pageUrl, type Championship, type Day, type Match, type Player, type Round, type ScheduledMatch } from '@/lib/championship'

/*
 * The results themselves, shared by the server-rendered page and the
 * in-browser fallback (BrowserResults) so both look the same.
 *
 * Everything runs top to bottom in playing order: the first day of the first
 * round at the top, the final at the bottom. With the page's order of play
 * the matches are grouped by day and session; without it, by round.
 */

export const sectionLabel = 'block font-cond text-[12px] font-semibold tracking-label uppercase text-ink-light'
const roundId = (name: string) => 'round-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const dayId = (date: string) => `day-${date}`

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dateParts = (iso: string) => {
  const d = new Date(iso + 'T12:00:00Z')
  return { day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()], weekday: WEEKDAYS[d.getUTCDay()] }
}

/** Header (53px) plus round bar (41px): where sticky day headers stop. */
const STICKY_TOP = 'top-[94px]'

function PlayerRow({ player, won, decided, walkover }: { player: Player | null; won: boolean; decided: boolean; walkover: boolean }) {
  const dim = decided && !won
  // A seeded player who lost: the upset is printed in red.
  const seeded = !!player?.seed && /^\d+$/.test(player.seed)
  const upset = dim && seeded
  return (
    <div className="flex items-center gap-2.5 px-3 py-2" style={{ borderLeft: `3px solid ${won ? 'var(--finish)' : 'transparent'}` }}>
      <span className={`w-6 shrink-0 text-right font-cond text-[13px] font-semibold ${upset ? 'text-bust' : 'text-ink-light'}`}>{seeded ? player!.seed : ''}</span>
      <span className={`flex-1 min-w-0 truncate font-cond text-[17px] font-semibold tracking-[0.04em] uppercase ${upset ? 'text-bust' : dim ? 'text-[#b3bac5]' : 'text-ink'}`}>
        {player?.name ?? <span className="text-ink-light normal-case tracking-normal font-normal">To be decided</span>}
      </span>
      {player?.avg != null && <span className="shrink-0 font-cond text-[13px] text-ink-light">{player.avg.toFixed(2)}</span>}
      <span className={`w-9 shrink-0 text-right font-num text-[22px] leading-none ${won ? 'text-finish' : dim ? 'text-[#9aa2ae]' : 'text-ink'}`}>
        {walkover ? (won ? <span className="font-cond text-sm font-semibold">W/O</span> : '') : player?.score ?? ''}
      </span>
    </div>
  )
}

function MatchCard({ match, tag }: { match: Match; tag?: string }) {
  const decided = match.winner !== null
  return (
    <div className="border border-rule-strong bg-key">
      {tag && (
        <div className="px-3 pt-1.5 font-cond text-[12px] font-semibold tracking-caps uppercase text-ink-light">{tag}</div>
      )}
      <PlayerRow player={match.a} won={match.winner === 0} decided={decided} walkover={match.walkover} />
      <div className="mx-3 h-px bg-rule-strong" />
      <PlayerRow player={match.b} won={match.winner === 1} decided={decided} walkover={match.walkover} />
    </div>
  )
}

const grid = (n: number) => (n > 2 ? 'md:grid-cols-2 xl:grid-cols-3' : n === 2 ? 'md:grid-cols-2' : 'max-w-xl')

// ── Day by day ──────────────────────────────────────────────────────────────

function DaySection({ day, today, anchors }: { day: Day; today: string; anchors: string[] }) {
  const { day: dayNo, month, weekday } = dateParts(day.date)
  const matches = day.sessions.flatMap((s) => s.matches)
  const played = matches.filter((m) => m.winner !== null).length
  const rounds = [...new Set(matches.map((m) => m.round).filter(Boolean))]
  const isToday = day.date === today
  const upcoming = day.date > today

  return (
    <section id={dayId(day.date)} className="scroll-mt-[94px]">
      {anchors.map((a) => (
        <span key={a} id={a} className="block scroll-mt-[94px]" />
      ))}
      {/* The date: a solid block that stays in view while its matches scroll past. */}
      <div className={`sticky ${STICKY_TOP} z-[5] -mx-4 bg-bg px-4 pb-2 pt-3 md:-mx-8 md:px-8`}>
        <div className={`flex items-stretch ${isToday ? 'bg-accent-dim' : 'bg-rule-strong'}`}>
          <div className={`flex w-[68px] shrink-0 flex-col items-center justify-center py-1.5 ${isToday ? 'bg-accent' : upcoming ? 'bg-ink-faint' : 'bg-ink'} ${upcoming || isToday ? 'text-ink' : 'text-bg'}`}>
            <span className="font-num text-[30px] leading-none">{dayNo}</span>
            <span className="font-cond text-[12px] font-bold tracking-caps uppercase">{month}</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-0.5 px-3.5 py-2">
            <div className="min-w-0">
              <div className="font-cond text-[19px] font-bold tracking-[0.06em] uppercase text-ink">
                {weekday}
                {isToday && <span className="ml-2 text-[13px] tracking-caps">· Today</span>}
              </div>
              <div className="font-cond text-[13px] font-semibold tracking-[0.06em] uppercase text-[#c9ced6]">{rounds.join(' · ')}</div>
            </div>
            <span className={`font-cond text-xs font-semibold tracking-caps uppercase ${played === matches.length ? 'text-finish' : 'text-[#c9ced6]'}`}>
              {upcoming && played === 0 ? `${matches.length} matches` : `${played}/${matches.length} played`}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 pt-2">
        {day.sessions.map((s, i) => (
          <div key={i}>
            <div className="mb-1.5 flex items-center gap-3">
              <span className="font-cond text-[13px] font-semibold tracking-label uppercase text-ink">
                {s.name}
                {s.time && <span className="text-ink-light"> · {s.time}</span>}
              </span>
              <span className="h-px flex-1 bg-rule-strong" />
            </div>
            <div className={`grid gap-0.5 ${grid(s.matches.length)}`}>
              {s.matches.map((m: ScheduledMatch) => (
                <MatchCard key={m.no} match={m} tag={`Match ${m.no}${m.round && rounds.length > 1 ? ` · ${m.round}` : ''}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// ── By round (when the page has no order of play) ───────────────────────────

function RoundSection({ round }: { round: Round }) {
  const played = round.matches.filter((m) => m.winner !== null).length
  return (
    <section id={roundId(round.name)} className="scroll-mt-[94px]">
      <div className="mb-2.5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-rule-strong pb-2">
        <h2 className="font-num text-[28px] leading-none tracking-[0.01em]">{round.name}</h2>
        <span className="font-cond text-xs tracking-caps uppercase text-ink-light">
          {round.dates && <span className="mr-2 bg-key px-2 py-1 font-semibold text-ink">{round.dates}</span>}
          {round.format && `${round.format} · `}
          <span className={played === round.matches.length ? 'text-finish' : ''}>
            {played}/{round.matches.length} played
          </span>
        </span>
      </div>
      <div className={`grid gap-0.5 ${grid(round.matches.length)}`}>
        {round.matches.map((m, i) => (
          <MatchCard key={i} match={m} />
        ))}
      </div>
    </section>
  )
}

export function Results({ data, today }: { data: Championship; today: string }) {
  const byDay = data.days.length > 0

  // Each round's link goes to the first day it is played on.
  const firstDay = new Map<string, string>()
  for (const d of data.days) for (const s of d.sessions) for (const m of s.matches) {
    if (m.round && !firstDay.has(m.round)) firstDay.set(m.round, d.date)
  }
  const anchorsFor = (date: string) => [...firstDay].filter(([, d]) => d === date).map(([r]) => roundId(r))
  const hasToday = data.days.some((d) => d.date === today)
  // The newest day that has started: today during the tournament, the final afterwards.
  const latest = [...data.days].reverse().find((d) => d.date <= today) ?? data.days[0]

  return (
    <>
      <JumpToLatest target={latest ? dayId(latest.date) : null} />
      <nav className="sticky top-[53px] z-10 -mx-4 flex h-[41px] items-center gap-4 overflow-x-auto border-b border-rule-strong bg-bg px-4 font-cond text-[13px] font-semibold tracking-caps uppercase text-[#c9ced6] md:-mx-8 md:px-8">
        {data.rounds.map((r) => (
          <a key={r.name} href={`#${roundId(r.name)}`} className="shrink-0 hover:text-ink active:text-ink">
            {r.name}
          </a>
        ))}
        {hasToday && (
          <a href={`#${dayId(today)}`} className="shrink-0 bg-accent px-2 py-0.5 text-ink">
            Today
          </a>
        )}
      </nav>

      <div className="font-cond text-sm tracking-caps uppercase text-[#c9ced6]">
        {data.played} of {data.total} matches played{data.played < data.total ? ' · updates automatically' : ''}
      </div>

      {data.champion && (
        <div className="bg-finish-bg px-4 py-4" style={{ borderLeft: '4px solid var(--finish)' }}>
          <span className={sectionLabel}>World Champion</span>
          <div className="mt-1 font-num text-[36px] leading-none text-finish">{data.champion}</div>
        </div>
      )}

      {byDay
        ? data.days.map((d) => <DaySection key={d.date} day={d} today={today} anchors={anchorsFor(d.date)} />)
        : data.rounds.map((r) => <RoundSection key={r.name} round={r} />)}

      <p className="pb-6 font-cond text-xs tracking-[0.06em] text-ink-light">
        Seeds on the left (qualifiers have none); a seed knocked out is shown in red, three-dart averages and sets on the right. Session times in GMT. Results from{' '}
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
