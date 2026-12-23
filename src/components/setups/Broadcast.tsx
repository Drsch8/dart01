'use client'
import { useMatch, fmt1 } from '@/lib/setups/x01'
import { FinishSheet, NumPad, QUICK, SetupChrome, WinnerSheet, checkoutFor, useEntry } from './shared'

/**
 * Broadcast: the TV graphic. One scoreboard bar with legs and remaining,
 * the checkout route underneath, the visits of the leg, and a keypad.
 */
const NAVY = '#0B1530'
const BAR = '#111D3F'
const GOLD = '#F5C518'

export default function Broadcast() {
  const match = useMatch()
  const { g, players } = match
  const entry = useEntry(match.submit, !match.m.pending && !match.m.winner)
  const active = g.current
  const route = checkoutFor(players[active].remaining)

  return (
    <div className="min-h-dvh text-white font-sans flex flex-col" style={{ background: `radial-gradient(120% 70% at 50% 0%, #1A2B5C 0%, ${NAVY} 60%)` }}>
      <SetupChrome match={match} />
      <div className="flex-1 w-full max-w-[980px] mx-auto px-4 pt-12 md:pt-16 flex flex-col gap-6 md:gap-8">
        <div className="text-center font-cond text-[13px] tracking-[0.25em] uppercase text-white/60">
          Leg {match.legNo} · First to {g.config.legsToWin} · {g.config.startScore} {g.config.outRule === 'double' ? 'double out' : 'single out'}
        </div>

        {/* Scoreboard bar */}
        <div className="rounded-md overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,.45)]">
          <div className="grid grid-cols-[1fr_64px_120px] md:grid-cols-[1fr_88px_180px] text-[11px] font-cond tracking-[0.2em] uppercase text-white/50" style={{ background: '#0A1228' }}>
            <span className="px-4 py-1.5">Player</span><span className="py-1.5 text-center">Legs</span><span className="py-1.5 text-center">Score</span>
          </div>
          {players.map((p, i) => (
            <div key={i} className="grid grid-cols-[1fr_64px_120px] md:grid-cols-[1fr_88px_180px] items-stretch border-t border-white/5" style={{ background: BAR }}>
              <div className="flex items-center gap-3 px-4 py-3 md:py-4 min-w-0">
                <span className="w-0 h-0 border-y-[7px] border-y-transparent border-l-[10px] shrink-0" style={{ borderLeftColor: active === i ? GOLD : 'transparent' }} />
                <span className="font-cond font-semibold text-2xl md:text-4xl uppercase tracking-wide truncate">{p.name}</span>
                <span className="ml-auto hidden md:block text-sm text-white/50 tabular-nums">Ø {fmt1(p.avg)}</span>
              </div>
              <div className="flex items-center justify-center font-num text-3xl md:text-5xl text-white/90" style={{ background: '#16244D' }}>{p.legs}</div>
              <div className="flex items-center justify-center font-num text-4xl md:text-6xl" style={active === i ? { background: GOLD, color: NAVY } : { color: '#fff' }}>{p.remaining}</div>
            </div>
          ))}
          <div className="px-4 py-2 text-center font-cond tracking-[0.15em] uppercase text-sm min-h-9" style={{ background: route ? '#0F5132' : '#0A1228', color: route ? '#D1FADF' : 'rgba(255,255,255,.4)' }}>
            {route ? <>{players[active].name} needs <b className="text-white">{players[active].remaining}</b> · {route}</> : entry.value ? `Scoring ${entry.value}` : `${players[active].name} to throw`}
          </div>
        </div>

        {/* Visits of this leg */}
        <div className="grid grid-cols-2 gap-4 md:gap-8">
          {players.map((p, i) => (
            <div key={i}>
              <div className="font-cond text-[11px] tracking-[0.2em] uppercase text-white/45 mb-2">{p.name} · this leg</div>
              <div className="flex flex-wrap gap-1.5">
                {p.legTurns.length === 0 && <span className="text-white/35 text-sm">No visits yet</span>}
                {p.legTurns.map((s, k) => (
                  <span key={k} className={`font-num text-lg px-2 py-0.5 rounded-sm tabular-nums ${s >= 100 ? 'text-[#0B1530]' : 'text-white/85'}`} style={{ background: s >= 100 ? GOLD : 'rgba(255,255,255,.07)' }}>{s}</span>
                ))}
              </div>
              <div className="mt-3 flex gap-4 text-xs text-white/55 tabular-nums">
                <span>Darts {p.darts}</span><span>First 9 {fmt1(p.first9)}</span><span>100+ {p.tons + p.ton40 + p.ton80}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="mt-auto pb-5 md:pb-8 grid md:grid-cols-[1fr_320px] gap-3 md:gap-6 items-end">
          <div className="grid grid-cols-5 md:grid-cols-3 gap-1.5 order-2 md:order-1">
            {QUICK.slice(0, 9).map((q) => (
              <button key={q} onClick={() => match.submit(q)} className="font-num text-xl md:text-2xl py-2.5 md:py-4 rounded-sm bg-white/[.06] hover:bg-white/10 active:bg-white/20 ">{q}</button>
            ))}
            <button onClick={() => match.submit(0)} className="font-num text-xl md:hidden py-2.5 rounded-sm bg-white/[.06]">0</button>
          </div>
          <div className="order-1 md:order-2">
            <div className="h-12 mb-1.5 rounded-sm flex items-center justify-end px-4 font-num text-3xl tabular-nums" style={{ background: '#0A1228', color: entry.value ? GOLD : 'rgba(255,255,255,.25)' }}>{entry.value || '—'}</div>
            <NumPad entry={entry} theme={{
              grid: 'gap-1.5',
              key: 'font-num text-2xl py-3 rounded-sm bg-white/[.06] hover:bg-white/10 active:bg-white/20',
              del: 'text-xl py-3 rounded-sm bg-white/[.04] text-white/60',
              enter: 'font-cond font-bold tracking-widest py-3 rounded-sm bg-[#F5C518] text-[#0B1530]',
            }} />
          </div>
        </div>
      </div>
      <FinishSheet match={match} panel="rounded-md text-white bg-[#111D3F]" button="font-num text-3xl py-4 rounded-sm bg-white/10" />
      <WinnerSheet match={match} panel="rounded-md text-white bg-[#111D3F]" button="font-cond font-bold uppercase tracking-widest py-3 rounded-sm bg-white/10" />
    </div>
  )
}
