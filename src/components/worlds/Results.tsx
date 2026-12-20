'use client'

import { createContext, useContext, useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { JumpToLatest, jumpScript } from './JumpToLatest'
import { sectionLabel } from './styles'
import { liveState, type LiveState } from '@/lib/live'
import { pageUrl, type Championship, type Day, type Match, type Player, type Round, type ScheduledMatch } from '@/lib/championship'

/*
 * The results themselves, shared by the server-rendered page and the
 * in-browser fallback (BrowserResults) so both look the same.
 *
 * Everything runs top to bottom in playing order: the first day of the first
 * round at the top, the final at the bottom. With the page's order of play
 * the matches are grouped by day and session; without it, by round.
 *
 * Tapping a match opens its stats; tapping a name opens that player's run
 * through the tournament, whose matches open their stats in turn.
 */

/** Winners are marked in the app's player-two blue. */
const WIN = 'var(--p2)'
const roundId = (name: string) => 'round-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const dayId = (date: string) => `day-${date}`

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dateParts = (iso: string) => {
  const d = new Date(iso + 'T12:00:00Z')
  return { day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()], weekday: WEEKDAYS[d.getUTCDay()] }
}
const shortDate = (iso: string) => {
  const { day, month, weekday } = dateParts(iso)
  return `${weekday.slice(0, 3)} ${day} ${month}`
}
const isSeed = (p: Player | null | undefined) => !!p?.seed && /^\d+$/.test(p.seed)

/** Header (53px) plus round bar (41px): where sticky day headers stop. */
const STICKY_TOP = 'top-[94px]'

// ── Matches with their place in the tournament ──────────────────────────────

interface MatchRef {
  id: string
  match: Match
  round: string | null
  no: number | null
  date: string | null
  session: string | null
  time: string | null
  sets: [number, number][]
}

/** Every match in playing order, from the order of play or else from the draw. */
function matchRefs(data: Championship): MatchRef[] {
  if (data.days.length) {
    return data.days.flatMap((d) =>
      d.sessions.flatMap((s) =>
        s.matches.map((m: ScheduledMatch) => ({
          id: `m${m.no}`, match: m, round: m.round, no: m.no, date: d.date, session: s.name, time: s.time, sets: m.sets,
        }))
      )
    )
  }
  return data.rounds.flatMap((r) =>
    r.matches.map((m, i) => ({ id: `${roundId(r.name)}-${i}`, match: m, round: r.name, no: null, date: null, session: null, time: null, sets: [] }))
  )
}

type View = { kind: 'match'; id: string } | { kind: 'player'; name: string }
const Open = createContext<(v: View) => void>(() => {})
/** Numbers of the match on the board now and the one after it. */
const Live = createContext<{ live: number | null; next: number | null }>({ live: null, next: null })

// ── Cards ───────────────────────────────────────────────────────────────────

function PlayerRow({ player, won, decided, walkover }: { player: Player | null; won: boolean; decided: boolean; walkover: boolean }) {
  const open = useContext(Open)
  const dim = decided && !won
  // A seeded player who lost: the upset is printed in red.
  const upset = dim && isSeed(player)
  return (
    <div className="flex items-center gap-2.5 px-3 py-2" style={{ borderLeft: `3px solid ${won ? WIN : 'transparent'}` }}>
      <span className={`w-6 shrink-0 text-right font-cond text-[13px] font-semibold ${upset ? 'text-bust' : 'text-ink-light'}`}>{isSeed(player) ? player!.seed : ''}</span>
      <span className="flex-1 min-w-0">
        {player ? (
          <button
            onClick={(e) => {
              e.stopPropagation()
              open({ kind: 'player', name: player.name })
            }}
            className={`block max-w-full truncate text-left font-cond text-[17px] font-semibold tracking-[0.04em] uppercase underline-offset-4 hover:underline ${upset ? 'text-bust' : dim ? 'text-[#b3bac5]' : 'text-ink'}`}
          >
            {player.name}
          </button>
        ) : (
          <span className="font-cond text-[17px] text-ink-light">To be decided</span>
        )}
      </span>
      {player?.avg != null && <span className="shrink-0 font-cond text-[13px] text-ink-light">{player.avg.toFixed(2)}</span>}
      <span className={`w-9 shrink-0 text-right font-num text-[22px] leading-none ${dim ? 'text-[#9aa2ae]' : 'text-ink'}`} style={won ? { color: WIN } : undefined}>
        {walkover ? (won ? <span className="font-cond text-sm font-semibold">W/O</span> : '') : player?.score ?? ''}
      </span>
    </div>
  )
}

function MatchCard({ match, id, tag, no }: { match: Match; id: string; tag?: string; no?: number }) {
  const open = useContext(Open)
  const live = useContext(Live)
  const isLive = no != null && live.live === no
  const isNext = no != null && live.next === no
  const decided = match.winner !== null
  const go = () => open({ kind: 'match', id })
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go())}
      className={`cursor-pointer border bg-key transition-colors hover:border-ink-faint active:bg-paper ${isLive ? 'border-bust shadow-[0_0_0_1px_var(--bust)]' : 'border-rule-strong'}`}
    >
      {(tag || isLive || isNext) && (
        <div className="flex items-center gap-2 px-3 pt-1.5 font-cond text-[12px] font-semibold tracking-caps uppercase text-ink-light">
          {isLive && (
            <span className="flex items-center gap-1 bg-bust px-1.5 text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Live
            </span>
          )}
          {isNext && <span className="border border-ink-faint px-1.5 text-ink">Up next</span>}
          {tag}
        </div>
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
            <span className="font-cond text-xs font-semibold tracking-caps uppercase text-[#c9ced6]">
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
              {s.matches.map((m) => (
                <MatchCard key={m.no} no={m.no} id={`m${m.no}`} match={m} tag={`Match ${m.no}${m.round && rounds.length > 1 ? ` · ${m.round}` : ''}`} />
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
          {played}/{round.matches.length} played
        </span>
      </div>
      <div className={`grid gap-0.5 ${grid(round.matches.length)}`}>
        {round.matches.map((m, i) => (
          <MatchCard key={i} id={`${roundId(round.name)}-${i}`} match={m} />
        ))}
      </div>
    </section>
  )
}

// ── Pop-ups ─────────────────────────────────────────────────────────────────

const legsOf = (sets: [number, number][]) => sets.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0])

function Compare({ label, a, b, aText, bText, higherWins = true }: { label: string; a: number | null; b: number | null; aText?: string; bText?: string; higherWins?: boolean }) {
  if (a == null && b == null) return null
  const max = Math.max(a ?? 0, b ?? 0, 1)
  const aBest = a != null && b != null && a !== b && (a > b) === higherWins
  const bBest = a != null && b != null && a !== b && (b > a) === higherWins
  return (
    <div className="py-2.5">
      <div className="mb-1.5 text-center font-cond text-[12px] font-semibold tracking-label uppercase text-ink-light">{label}</div>
      <div className="grid grid-cols-[3.5rem_1fr_1fr_3.5rem] items-center gap-2">
        <span className={`font-num text-[20px] leading-none ${aBest ? '' : 'text-ink'}`} style={aBest ? { color: WIN } : undefined}>{aText ?? a ?? '–'}</span>
        <div className="flex h-2 justify-end bg-panel">
          <div style={{ width: `${((a ?? 0) / max) * 100}%`, background: aBest ? WIN : 'var(--ink-faint)' }} />
        </div>
        <div className="flex h-2 bg-panel">
          <div style={{ width: `${((b ?? 0) / max) * 100}%`, background: bBest ? WIN : 'var(--ink-faint)' }} />
        </div>
        <span className={`text-right font-num text-[20px] leading-none ${bBest ? '' : 'text-ink'}`} style={bBest ? { color: WIN } : undefined}>{bText ?? b ?? '–'}</span>
      </div>
    </div>
  )
}

function NameButton({ player, won, align }: { player: Player | null; won: boolean; align: 'left' | 'right' }) {
  const open = useContext(Open)
  if (!player) return <span className={`font-cond text-lg text-ink-light ${align === 'right' ? 'text-right' : ''}`}>To be decided</span>
  return (
    <button onClick={() => open({ kind: 'player', name: player.name })} className={`min-w-0 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <span className="block font-cond text-[12px] font-semibold tracking-label uppercase text-ink-light">{isSeed(player) ? `Seed ${player.seed}` : 'Qualifier'}</span>
      <span className="block font-cond text-[20px] font-bold leading-tight tracking-[0.03em] uppercase underline decoration-rule-strong underline-offset-4" style={won ? { color: WIN } : undefined}>
        {player.name}
      </span>
    </button>
  )
}

function MatchView({ r }: { r: MatchRef }) {
  const m = r.match
  const decided = m.winner !== null
  const [legsA, legsB] = legsOf(r.sets)
  const winner = m.winner === 0 ? m.a : m.winner === 1 ? m.b : null
  const loser = m.winner === 0 ? m.b : m.winner === 1 ? m.a : null

  return (
    <div className="flex flex-col gap-5">
      <div className="font-cond text-[13px] font-semibold tracking-caps uppercase text-[#c9ced6]">
        {[r.no != null && `Match ${r.no}`, r.round].filter(Boolean).join(' · ')}
        {r.date && (
          <span className="block text-ink-light">
            {shortDate(r.date)}
            {r.session && ` · ${r.session}`}
            {r.time && ` · ${r.time}`}
          </span>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <NameButton player={m.a} won={m.winner === 0} align="left" />
        <div className="pb-0.5 text-center font-num text-[40px] leading-none">
          {m.walkover ? (
            <span className="font-cond text-lg font-bold">W/O</span>
          ) : decided ? (
            <>
              <span style={m.winner === 0 ? { color: WIN } : undefined}>{m.a?.score}</span>
              <span className="px-1.5 text-ink-faint">–</span>
              <span style={m.winner === 1 ? { color: WIN } : undefined}>{m.b?.score}</span>
            </>
          ) : (
            <span className="font-cond text-lg font-bold text-ink-light">vs</span>
          )}
        </div>
        <NameButton player={m.b} won={m.winner === 1} align="right" />
      </div>

      <div className="font-cond text-[15px] tracking-[0.04em] text-[#c9ced6]">
        {m.walkover && winner
          ? `${winner.name} advanced on a walkover.`
          : decided && winner && loser
            ? `${winner.name} won ${winner.score}–${loser.score} in sets${legsA + legsB ? `, ${Math.max(legsA, legsB)}–${Math.min(legsA, legsB)} in legs` : ''}.`
            : 'Not played yet.'}
        {decided && isSeed(loser) && <span className="text-bust"> Seed {loser!.seed} knocked out.</span>}
      </div>

      {decided && !m.walkover && (
        <div className="divide-y divide-rule-strong border-y border-rule-strong">
          <Compare label="Three-dart average" a={m.a?.avg ?? null} b={m.b?.avg ?? null} aText={m.a?.avg?.toFixed(2)} bText={m.b?.avg?.toFixed(2)} />
          <Compare label="Sets" a={m.a?.score ?? null} b={m.b?.score ?? null} />
          {r.sets.length > 0 && <Compare label="Legs" a={legsA} b={legsB} />}
        </div>
      )}

      {r.sets.length > 0 && (
        <div>
          <span className={sectionLabel}>Set by set · legs</span>
          <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(4.2rem,1fr))] gap-1">
            {r.sets.map(([x, y], i) => (
              <div key={i} className="bg-panel px-2 py-1.5 text-center">
                <div className="font-cond text-[11px] font-semibold tracking-caps uppercase text-ink-light">Set {i + 1}</div>
                <div className="font-num text-[20px] leading-tight">
                  <span style={x > y ? { color: WIN } : undefined}>{x}</span>
                  <span className="px-1 text-ink-faint">–</span>
                  <span style={y > x ? { color: WIN } : undefined}>{y}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function PlayerView({ name, refs, champion }: { name: string; refs: MatchRef[]; champion: string | null }) {
  const open = useContext(Open)
  const mine = refs.filter((r) => r.match.a?.name === name || r.match.b?.name === name)
  const side = (r: MatchRef): 0 | 1 => (r.match.a?.name === name ? 0 : 1)
  const me = (r: MatchRef) => (side(r) === 0 ? r.match.a : r.match.b)
  const them = (r: MatchRef) => (side(r) === 0 ? r.match.b : r.match.a)

  const played = mine.filter((r) => r.match.winner !== null)
  const wins = played.filter((r) => r.match.winner === side(r))
  const lost = played.find((r) => r.match.winner !== side(r))
  const next = mine.find((r) => r.match.winner === null)
  const avgs = played.map((r) => me(r)?.avg).filter((a): a is number => a != null)
  const legs = played.reduce(([w, l], r) => {
    const [a, b] = legsOf(r.sets)
    return side(r) === 0 ? [w + a, l + b] : [w + b, l + a]
  }, [0, 0])
  const seed = mine.map(me).find((p) => isSeed(p))?.seed

  const status =
    champion === name ? { text: 'World Champion', color: WIN }
    : lost ? { text: `Out in the ${lost.round?.toLowerCase() ?? 'draw'} against ${them(lost)?.name ?? '?'}`, color: isSeed(me(lost)) ? 'var(--bust)' : 'var(--ink-light)' }
    : next ? { text: `Still in · next: ${next.round ?? 'match'}${them(next) ? ` against ${them(next)!.name}` : ''}`, color: 'var(--ink)' }
    : { text: 'Still in', color: 'var(--ink)' }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <span className={sectionLabel}>{seed ? `Seed ${seed}` : 'Qualifier'}</span>
        <div className="font-num text-[34px] leading-none">{name}</div>
        <div className="mt-2 font-cond text-[15px] font-semibold tracking-[0.04em]" style={{ color: status.color }}>{status.text}</div>
      </div>

      <div className="grid grid-cols-4 gap-1">
        {[
          ['Won', `${wins.length}/${played.length}`],
          ['Avg', avgs.length ? (avgs.reduce((s, a) => s + a, 0) / avgs.length).toFixed(2) : '–'],
          ['Best', avgs.length ? Math.max(...avgs).toFixed(2) : '–'],
          ['Legs', legs[0] + legs[1] ? `${legs[0]}–${legs[1]}` : '–'],
        ].map(([label, value]) => (
          <div key={label} className="bg-panel px-2 py-2 text-center">
            <div className="font-cond text-[11px] font-semibold tracking-caps uppercase text-ink-light">{label}</div>
            <div className="font-num text-[19px] leading-tight">{value}</div>
          </div>
        ))}
      </div>

      <div>
        <span className={sectionLabel}>All matches · tap for stats</span>
        <div className="mt-2 flex flex-col gap-0.5">
          {mine.map((r) => {
            const mySide = side(r)
            const decided = r.match.winner !== null
            const won = r.match.winner === mySide
            const opp = them(r)
            return (
              <button
                key={r.id}
                onClick={() => open({ kind: 'match', id: r.id })}
                className="grid grid-cols-[2.2rem_1fr_auto] items-center gap-3 border border-rule-strong bg-key px-3 py-2.5 text-left hover:border-ink-faint"
              >
                <span
                  className="grid h-8 w-8 place-items-center font-cond text-[14px] font-bold"
                  style={{ background: !decided ? 'var(--rule-strong)' : won ? WIN : 'var(--bust)', color: 'var(--ink)' }}
                >
                  {!decided ? '–' : won ? 'W' : 'L'}
                </span>
                <span className="min-w-0">
                  <span className="block font-cond text-[12px] font-semibold tracking-caps uppercase text-ink-light">
                    {[r.round, r.date && shortDate(r.date)].filter(Boolean).join(' · ')}
                  </span>
                  <span className="block truncate font-cond text-[17px] font-semibold uppercase tracking-[0.03em]">
                    vs {opp?.name ?? 'to be decided'}
                    {isSeed(opp) && <span className="ml-1.5 text-[13px] text-ink-light">({opp!.seed})</span>}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-num text-[20px] leading-none">
                    {r.match.walkover ? 'W/O' : decided ? `${me(r)?.score}–${opp?.score}` : ''}
                  </span>
                  {me(r)?.avg != null && <span className="font-cond text-[12px] text-ink-light">{me(r)!.avg!.toFixed(2)}</span>}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Sheet({ stack, setStack, refs, champion }: { stack: View[]; setStack: (s: View[]) => void; refs: MatchRef[]; champion: string | null }) {
  const view = stack.at(-1)!
  const byId = useMemo(() => new Map(refs.map((r) => [r.id, r])), [refs])
  const close = () => setStack([])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setStack([])
    window.addEventListener('keydown', onKey)
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      html.style.overflow = before
    }
  }, [setStack])

  let body: ReactNode = null
  if (view.kind === 'match') {
    const r = byId.get(view.id)
    body = r ? <MatchView r={r} /> : null
  } else {
    body = <PlayerView name={view.name} refs={refs} champion={champion} />
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 md:items-center md:p-6" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full flex-col border-t-2 bg-paper md:max-w-lg md:border-2"
        style={{ borderColor: WIN }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-rule-strong px-4 py-2.5">
          {stack.length > 1 ? (
            <button onClick={() => setStack(stack.slice(0, -1))} className="font-cond text-[14px] font-semibold tracking-caps uppercase text-[#c9ced6] hover:text-ink">
              ← Back
            </button>
          ) : (
            <span className="font-cond text-[13px] font-semibold tracking-label uppercase text-ink-light">{view.kind === 'match' ? 'Match stats' : 'Player'}</span>
          )}
          <button onClick={close} className="border border-rule-strong px-3 py-1 font-cond text-[13px] font-semibold tracking-caps uppercase text-[#c9ced6] hover:text-ink">
            Close
          </button>
        </div>
        <div className="overflow-y-auto px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">{body}</div>
      </div>
    </div>
  )
}

// ── Page ────────────────────────────────────────────────────────────────────

/** The match on the board now, or when the next session starts, above the days. */
function LiveBanner({ state }: { state: LiveState }) {
  const open = useContext(Open)
  const m = state.live ?? state.next
  if (!m || !state.session) return null
  const sets = state.live?.sets ?? []
  const won = sets.reduce((acc, [a, b]) => [acc[0] + (a > b ? 1 : 0), acc[1] + (b > a ? 1 : 0)], [0, 0])
  return (
    <button
      onClick={() => open({ kind: 'match', id: `m${m.no}` })}
      className={`flex flex-col gap-1 border-l-4 px-4 py-3 text-left ${state.live ? 'border-bust bg-[rgba(232,64,47,0.12)]' : 'border-ink-faint bg-key'}`}
    >
      <span className="flex flex-wrap items-center gap-x-2 font-cond text-[12px] font-semibold tracking-label uppercase text-[#c9ced6]">
        {state.live ? (
          <>
            <span className="h-2 w-2 animate-pulse rounded-full bg-bust" /> Now playing · {state.session.name.replace(/ session$/i, "")}
          </>
        ) : (
          <>Next · {state.session.name}{state.session.time ? ` · ${state.session.time}` : ''}</>
        )}
        {m.round && <span>· {m.round}</span>}
      </span>
      <span className="font-cond text-[20px] font-bold tracking-[0.04em] uppercase text-ink">
        {m.a?.name ?? 'TBD'} <span className="text-ink-light">vs</span> {m.b?.name ?? 'TBD'}
        {state.live && sets.length > 0 && <span className="ml-2 font-num text-[22px] text-bust">{won[0]}–{won[1]}</span>}
      </span>
      {state.live && state.next && (
        <span className="font-cond text-[13px] tracking-[0.04em] uppercase text-ink-light">
          Then: {state.next.a?.name ?? 'TBD'} vs {state.next.b?.name ?? 'TBD'}
        </span>
      )}
    </button>
  )
}

export function Results({ data, today }: { data: Championship; today: string }) {
  const byDay = data.days.length > 0
  // The clock only starts after hydration, so server and browser markup agree.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  const live = useMemo(() => (now ? liveState(data.days, now) : null), [data.days, now])
  const stamp = now && data.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null
  const refs = useMemo(() => matchRefs(data), [data])
  const [stack, setStack] = useState<View[]>([])
  const open = (v: View) => {
    const top = stack.at(-1)
    if (top && JSON.stringify(top) === JSON.stringify(v)) return
    setStack([...stack, v])
  }

  // Each round's link goes to the first day it is played on.
  const firstDay = new Map<string, string>()
  for (const d of data.days) for (const s of d.sessions) for (const m of s.matches) {
    if (m.round && !firstDay.has(m.round)) firstDay.set(m.round, d.date)
  }
  const anchorsFor = (date: string) => [...firstDay].filter(([, d]) => d === date).map(([r]) => roundId(r))
  const hasToday = data.days.some((d) => d.date === today)
  // The newest day that has started: today during the tournament, the final afterwards.
  const latest = [...data.days].reverse().find((d) => d.date <= today) ?? data.days[0]
  const target = latest ? dayId(latest.date) : null

  return (
    <Open.Provider value={open}>
    <Live.Provider value={{ live: live?.live?.no ?? null, next: live?.next?.no ?? null }}>
      <JumpToLatest target={target} />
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
        {data.played} of {data.total} matches played
        {data.played < data.total ? ` · updates automatically${stamp ? ` · as of ${stamp}` : ''}` : ''}
      </div>

      {live && <LiveBanner state={live} />}

      {data.champion && (
        <button
          onClick={() => open({ kind: 'player', name: data.champion! })}
          className="px-4 py-4 text-left"
          style={{ borderLeft: `4px solid ${WIN}`, background: 'rgba(47, 111, 232, 0.14)' }}
        >
          <span className={sectionLabel}>World Champion</span>
          <div className="mt-1 font-num text-[36px] leading-none" style={{ color: WIN }}>{data.champion}</div>
        </button>
      )}

      {byDay
        ? data.days.map((d) => <DaySection key={d.date} day={d} today={today} anchors={anchorsFor(d.date)} />)
        : data.rounds.map((r) => <RoundSection key={r.name} round={r} />)}

      {/* Scrolls to the latest day as soon as the HTML arrives, before React loads. */}
      {target && <script dangerouslySetInnerHTML={{ __html: jumpScript(target) }} />}

      <p className="pb-6 font-cond text-xs tracking-[0.06em] text-ink-light">
        Tap a match for its stats, a name for all of that player&apos;s matches. Seeds on the left (qualifiers have none); a seed
        knocked out is shown in red. Session times in GMT. Results from{' '}
        <a href={data.url} className="underline" target="_blank" rel="noreferrer">
          Wikipedia
        </a>{' '}
        (CC BY-SA), refreshed every few minutes.
      </p>

      {stack.length > 0 && <Sheet stack={stack} setStack={setStack} refs={refs} champion={data.champion} />}
    </Live.Provider>
    </Open.Provider>
  )
}

export function SourceLink({ edition }: { edition: number }) {
  return (
    <a href={pageUrl(edition)} className="underline" target="_blank" rel="noreferrer">
      Wikipedia
    </a>
  )
}
