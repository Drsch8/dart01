'use client'
import { useMatch, fmt1, type PlayerLive } from '@/lib/setups/x01'
import { FinishSheet, NumPad, SetupChrome, WinnerSheet, checkoutFor, useEntry } from './shared'

/**
 * Analyst: the numbers while you play. A compact scoreboard and pad on the
 * left; the leg as a chart, scoring bands and match stats on the right.
 */
const BG = '#F3F4F6'
const CARD = '#FFFFFF'
const INK = '#111827'
const MUTE = '#6B7280'
const LINE = '#E5E7EB'
const C = ['#C2410C', '#1D4ED8'] as const

const BANDS: [string, (s: number) => boolean][] = [
  ['<60', (s) => s < 60], ['60–99', (s) => s >= 60 && s < 100], ['100–139', (s) => s >= 100 && s < 140], ['140–179', (s) => s >= 140 && s < 180], ['180', (s) => s >= 180],
]

function Card({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl p-4 ${className}`} style={{ background: CARD, border: `1px solid ${LINE}` }}>
      <h2 className="text-[13px] font-semibold mb-3">{title}</h2>
      {children}
    </section>
  )
}

function LegChart({ players, start }: { players: [PlayerLive, PlayerLive]; start: number }) {
  const W = 560, H = 200, P = 28
  const n = Math.max(6, ...players.map((p) => p.legTurns.length))
  const x = (i: number) => P + (i / n) * (W - P - 8)
  const y = (v: number) => 8 + (1 - v / start) * (H - 8 - 20)
  const series = players.map((p) => {
    let r = start
    return [start, ...p.legTurns.map((s) => (r -= s))]
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Remaining score per visit">
      {Array.from({ length: Math.floor(start / 100) + 1 }, (_, k) => k * 100).map((v) => (
        <g key={v}>
          <line x1={P} x2={W - 8} y1={y(v)} y2={y(v)} stroke={LINE} />
          <text x={P - 6} y={y(v) + 3} fontSize="10" textAnchor="end" fill={MUTE}>{v}</text>
        </g>
      ))}
      {Array.from({ length: n + 1 }, (_, i) => <text key={i} x={x(i)} y={H - 4} fontSize="10" textAnchor="middle" fill={MUTE}>{i}</text>)}
      {series.map((s, k) => (
        <g key={k}>
          <polyline points={s.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={C[k]} strokeWidth="2.5" strokeLinejoin="round" />
          {s.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === s.length - 1 ? 4 : 2.5} fill={i === s.length - 1 ? C[k] : CARD} stroke={C[k]} strokeWidth="2" />)}
        </g>
      ))}
    </svg>
  )
}

export default function Analyst() {
  const match = useMatch()
  const { g, players } = match
  const entry = useEntry(match.submit, !match.m.pending && !match.m.winner)
  const cur = players[g.current]
  const route = checkoutFor(cur.remaining)
  const bandMax = Math.max(1, ...players.flatMap((p) => BANDS.map(([, f]) => p.matchTurns.filter(f).length)))

  const kpis: [string, (p: PlayerLive) => string][] = [
    ['3-dart average', (p) => fmt1(p.avg)],
    ['First 9 average', (p) => fmt1(p.first9)],
    ['Checkout rate', (p) => (p.checkoutPct == null ? '–' : `${Math.round(p.checkoutPct)} %`)],
    ['Highest visit', (p) => String(p.best || '–')],
    ['100+ / 140+ / 180', (p) => `${p.tons + p.ton40 + p.ton80} / ${p.ton40 + p.ton80} / ${p.ton80}`],
  ]

  return (
    <div className="min-h-dvh font-sans" style={{ background: BG, color: INK }}>
      <SetupChrome match={match} tone="light" />
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 pb-6 grid gap-4 md:grid-cols-[340px_1fr]">
        {/* Left: scoreboard and pad */}
        <div className="flex flex-col gap-4 md:sticky md:top-12 self-start w-full">
          <section className="rounded-xl overflow-hidden" style={{ background: CARD, border: `1px solid ${LINE}` }}>
            <div className="px-4 py-2 text-xs flex justify-between" style={{ color: MUTE, borderBottom: `1px solid ${LINE}` }}>
              <span>Leg {match.legNo} · first to {g.config.legsToWin}</span><span>{g.config.startScore} {g.config.outRule === 'double' ? 'DO' : 'SO'}</span>
            </div>
            {players.map((p, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3" style={{ background: g.current === i ? '#F9FAFB' : CARD, borderTop: i ? `1px solid ${LINE}` : undefined }}>
                <span className="w-1 self-stretch rounded-full" style={{ background: g.current === i ? C[i] : 'transparent' }} />
                <div className="min-w-0">
                  <div className="font-semibold truncate">{p.name}</div>
                  <div className="text-xs tabular-nums" style={{ color: MUTE }}>Legs {p.legs} · Ø {fmt1(p.avg)} · {p.darts} darts</div>
                </div>
                <span className="ml-auto font-num text-4xl tabular-nums">{p.remaining}</span>
              </div>
            ))}
            <div className="px-4 py-2 text-xs" style={{ borderTop: `1px solid ${LINE}`, color: route ? '#047857' : MUTE }}>
              {route ? `Checkout ${cur.remaining}: ${route}` : `${cur.name} to throw`}
            </div>
          </section>
          <section className="rounded-xl p-3" style={{ background: CARD, border: `1px solid ${LINE}` }}>
            <div className="h-11 mb-2 rounded-lg flex items-center justify-between px-3" style={{ background: BG }}>
              <span className="text-xs" style={{ color: MUTE }}>{cur.name}</span>
              <span className="font-num text-2xl tabular-nums">{entry.value || <span className="opacity-25">0</span>}</span>
            </div>
            <NumPad entry={entry} theme={{
              grid: 'gap-1.5',
              key: 'font-num text-xl py-2.5 rounded-lg bg-[#F3F4F6] active:bg-[#E5E7EB]',
              del: 'text-lg py-2.5 rounded-lg text-[#6B7280]',
              enter: 'text-sm font-semibold py-2.5 rounded-lg bg-[#111827] text-white',
            }} />
          </section>
        </div>

        {/* Right: analysis */}
        <div className="grid gap-4 lg:grid-cols-2 content-start">
          <Card title="This leg: remaining per visit" className="lg:col-span-2">
            <div className="flex gap-4 text-xs mb-1" style={{ color: MUTE }}>
              {players.map((p, i) => <span key={i} className="flex items-center gap-1.5"><span className="w-3 h-0.5" style={{ background: C[i] }} />{p.name}</span>)}
            </div>
            <LegChart players={players} start={g.config.startScore} />
          </Card>

          <Card title="Match stats">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="text-xs" style={{ color: MUTE }}><th className="text-left font-normal pb-2" />{players.map((p, i) => <th key={i} className="text-right font-semibold pb-2" style={{ color: C[i] }}>{p.name}</th>)}</tr></thead>
              <tbody>
                {kpis.map(([label, f]) => (
                  <tr key={label} style={{ borderTop: `1px solid ${LINE}` }}>
                    <td className="py-2" style={{ color: MUTE }}>{label}</td>
                    {players.map((p, i) => <td key={i} className="py-2 text-right font-medium">{f(p)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card title="Scoring bands (visits)">
            <div className="flex flex-col gap-2.5">
              {BANDS.map(([label, f]) => (
                <div key={label} className="grid grid-cols-[64px_1fr] items-center gap-2 text-xs">
                  <span style={{ color: MUTE }}>{label}</span>
                  <div className="flex flex-col gap-1">
                    {players.map((p, i) => {
                      const n = p.matchTurns.filter(f).length
                      return (
                        <div key={i} className="flex items-center gap-2">
                          <div className="h-2 rounded-full" style={{ width: `${(n / bandMax) * 100}%`, minWidth: n ? 6 : 0, background: C[i] }} />
                          <span className="tabular-nums" style={{ color: MUTE }}>{n}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Legs" className="lg:col-span-2">
            {g.history.length === 0 ? <p className="text-sm" style={{ color: MUTE }}>No leg finished yet.</p> : (
              <table className="w-full text-sm tabular-nums">
                <thead><tr className="text-xs text-left" style={{ color: MUTE }}><th className="font-normal pb-2">Leg</th><th className="font-normal pb-2">Winner</th><th className="font-normal pb-2 text-right">Checkout</th><th className="font-normal pb-2 text-right">Ø {players[0].name}</th><th className="font-normal pb-2 text-right">Ø {players[1].name}</th></tr></thead>
                <tbody>{g.history.map((h, k) => (
                  <tr key={k} style={{ borderTop: `1px solid ${LINE}` }}>
                    <td className="py-2">{k + 1}</td><td className="py-2 font-medium">{h.winner}</td><td className="py-2 text-right">{h.checkoutScore}</td><td className="py-2 text-right">{h.p1avg}</td><td className="py-2 text-right">{h.p2avg}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </Card>
        </div>
      </div>
      <FinishSheet match={match} panel="rounded-xl bg-white text-[#111827] shadow-xl" button="font-num text-2xl py-3 rounded-lg bg-[#F3F4F6]" />
      <WinnerSheet match={match} panel="rounded-xl bg-white text-[#111827] shadow-xl" button="text-sm font-semibold py-3 rounded-lg bg-[#F3F4F6]" />
    </div>
  )
}
