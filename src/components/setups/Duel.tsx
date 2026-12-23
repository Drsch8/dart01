'use client'
import { useMatch, fmt1 } from '@/lib/setups/x01'
import { FinishSheet, NumPad, SetupChrome, WinnerSheet, checkoutFor, useEntry, type Match } from './shared'

/**
 * Duel: one device between two players. Each player owns half the screen and
 * a keypad; on a phone the far half is upside down so it reads from across.
 */
const COLORS = [
  { tint: '#D63A26', soft: 'rgba(214,58,38,.14)' },
  { tint: '#2F6FE8', soft: 'rgba(47,111,232,.14)' },
] as const

function Half({ match, i }: { match: Match; i: 0 | 1 }) {
  const { g, players } = match
  const p = players[i]
  const other = players[i === 0 ? 1 : 0]
  const mine = g.current === i && !match.m.winner
  const entry = useEntry(match.submit, mine && !match.m.pending)
  const route = checkoutFor(p.remaining)
  const c = COLORS[i]
  const last = p.legTurns.slice(-3)

  return (
    <section
      className={`relative flex-1 flex flex-col px-4 md:px-8 py-4 md:py-8 transition-opacity duration-300 ${i === 1 ? 'max-md:rotate-180' : ''} ${mine ? '' : 'opacity-45'}`}
      style={{ background: mine ? `linear-gradient(180deg, ${c.soft}, transparent 70%)` : 'transparent' }}
      aria-label={p.name}
    >
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: mine ? c.tint : 'transparent' }} />
      <div className="flex items-baseline justify-between">
        <span className="font-cond font-semibold uppercase tracking-wide text-2xl md:text-3xl">{p.name}</span>
        <span className="font-cond text-sm tracking-[0.15em] uppercase text-white/60">Legs <b className="text-white text-lg">{p.legs}</b> : {other.legs}</span>
      </div>
      <div className="flex items-end justify-between gap-4 mt-1 md:mt-4">
        <span className="font-num leading-none text-[88px] md:text-[168px]" style={{ color: mine ? '#fff' : 'rgba(255,255,255,.75)' }}>{p.remaining}</span>
        <div className="text-right pb-2 md:pb-6 text-sm text-white/60 tabular-nums">
          <div>Ø <b className="text-white">{fmt1(p.avg)}</b></div>
          <div>Darts {p.darts}</div>
          <div className="flex gap-1 justify-end mt-1">{last.map((s, k) => <span key={k} className="font-num text-base px-1.5 bg-white/10 rounded-sm">{s}</span>)}</div>
        </div>
      </div>
      <div className="h-7 md:h-9 flex items-center">
        {route && <span className="text-sm md:text-base font-cond tracking-[0.12em] uppercase px-2.5 py-0.5 rounded-sm" style={{ background: 'rgba(53,198,107,.15)', color: '#7BE3A2' }}>Checkout {route}</span>}
      </div>
      <div className="mt-auto grid grid-cols-[1fr_auto] gap-2 items-stretch">
        <div className="h-11 md:h-14 rounded-md flex items-center justify-end px-4 font-num text-2xl md:text-3xl tabular-nums bg-black/30">{mine ? entry.value || <span className="text-white/25">Score</span> : ''}</div>
        <div className="flex gap-1">
          {[60, 100, 140].map((q) => (
            <button key={q} disabled={!mine} onClick={() => match.submit(q)} className="font-num text-lg md:text-xl px-3 md:px-4 rounded-md bg-white/[.08] active:bg-white/20">{q}</button>
          ))}
        </div>
      </div>
      <div className="mt-2">
        <NumPad entry={entry} disabled={!mine} theme={{
          grid: 'gap-1.5',
          key: 'font-num text-xl md:text-2xl py-2 md:py-3.5 rounded-md bg-white/[.07] active:bg-white/20',
          del: 'text-lg py-2 md:py-3.5 rounded-md text-white/60',
          enter: `font-cond font-bold tracking-widest py-2 md:py-3.5 rounded-md text-white ${i === 0 ? 'bg-[#D63A26]' : 'bg-[#2F6FE8]'}`,
        }} />
      </div>
    </section>
  )
}

export default function Duel() {
  const match = useMatch()
  return (
    <div className="h-dvh flex flex-col-reverse md:flex-row text-white font-sans overflow-hidden" style={{ background: '#0E1116' }}>
      <SetupChrome match={match} middle />
      <Half match={match} i={0} />
      <div className="relative shrink-0 md:w-px h-px md:h-auto bg-white/10">
        <span className="absolute max-md:left-3 md:left-1/2 top-1/2 md:-translate-x-1/2 -translate-y-1/2 font-cond text-[11px] tracking-[0.2em] uppercase bg-[#0E1116] px-3 py-1 text-white/50 whitespace-nowrap border border-white/10 rounded-full">Leg {match.legNo} · first to {match.g.config.legsToWin}</span>
      </div>
      <Half match={match} i={1} />
      <FinishSheet match={match} panel="rounded-xl bg-[#171B22] text-white" button="font-num text-3xl py-4 rounded-md bg-white/10" />
      <WinnerSheet match={match} panel="rounded-xl bg-[#171B22] text-white" button="font-cond font-bold uppercase tracking-wider py-3 rounded-md bg-white/10" />
    </div>
  )
}
