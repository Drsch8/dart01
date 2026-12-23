'use client'
import { useEffect, useRef } from 'react'
import { useMatch, fmt1 } from '@/lib/setups/x01'
import { FinishSheet, NumPad, SetupChrome, WinnerSheet, checkoutFor, useEntry } from './shared'

/**
 * Scoresheet: the board next to the oche, written out. One row per visit,
 * scored and remaining for both players, the open cell is where you type.
 */
const INK = '#1F2328'
const MUTE = '#6B7280'
const LINE = '#E3DED3'
const RED = '#B42318'
const BLUE = '#1D4ED8'

export default function Scoresheet() {
  const match = useMatch()
  const { g, players } = match
  const entry = useEntry(match.submit, !match.m.pending && !match.m.winner)
  const rows = [...g.rounds, ...(g.currentRound.p0 || g.currentRound.p1 ? [g.currentRound] : [])]
  // The open cell is in the last row if it's half filled, otherwise a new row.
  const openRow = g.currentRound.p0 || g.currentRound.p1 ? rows.length - 1 : rows.length
  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => { scrollRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' }) }, [rows.length])

  const head = (i: 0 | 1) => {
    const p = players[i]
    const route = checkoutFor(p.remaining)
    return (
      <th colSpan={2} className="px-3 pt-4 pb-3 text-left align-bottom" style={{ borderBottom: `2px solid ${INK}` }}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold text-[15px] truncate" style={{ color: i === 0 ? RED : BLUE }}>{p.name}</span>
          <span className="text-xs tabular-nums" style={{ color: MUTE }}>{'●'.repeat(p.legs)}{'○'.repeat(Math.max(0, g.config.legsToWin - p.legs))}</span>
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className="font-mono text-[44px] leading-none tabular-nums" style={{ color: g.current === i ? INK : '#9CA3AF' }}>{p.remaining}</span>
          <span className="text-[11px] text-right leading-tight" style={{ color: MUTE }}>Ø {fmt1(p.avg)}<br />{route ?? ''}</span>
        </div>
      </th>
    )
  }

  const cell = (r: number, i: 0 | 1) => {
    const row = rows[r]
    const e = row ? (i === 0 ? row.p0 : row.p1) : null
    const open = r === openRow && g.current === i && !match.m.winner
    if (open) {
      return (
        <>
          <td className="px-3 py-1.5 text-right font-mono tabular-nums" style={{ background: '#FFF7D6', boxShadow: `inset 0 -2px 0 ${INK}` }}>
            <span className={entry.value ? '' : 'opacity-40'}>{entry.value || '…'}</span>
          </td>
          <td className="px-3 py-1.5 text-right font-mono tabular-nums" style={{ color: MUTE, background: '#FFF7D6' }}>
            {entry.value ? Math.max(0, players[i].remaining - +entry.value) : ''}
          </td>
        </>
      )
    }
    return (
      <>
        <td className="px-3 py-1.5 text-right font-mono tabular-nums" style={{ color: e && e.score >= 100 ? (i === 0 ? RED : BLUE) : INK }}>{e ? e.score : ''}</td>
        <td className="px-3 py-1.5 text-right font-mono tabular-nums" style={{ color: MUTE }}>{e ? e.remain : ''}</td>
      </>
    )
  }

  const total = Math.max(rows.length, openRow + 1, 8)
  return (
    <div className="min-h-dvh md:h-dvh font-sans" style={{ background: '#F7F5EF', color: INK }}>
      <div className="h-full flex flex-col md:flex-row md:max-w-[1120px] md:mx-auto md:gap-8 md:px-6">
      <SetupChrome match={match} tone="light" />
      <div className="flex-1 md:overflow-hidden flex flex-col w-full">
        <div className="px-4 md:px-6 pt-12 md:pt-14 pb-2 flex items-baseline justify-between">
          <h1 className="text-lg font-semibold">Leg {match.legNo}</h1>
          <span className="text-xs" style={{ color: MUTE }}>{g.config.startScore} · {g.config.outRule === 'double' ? 'Double out' : 'Single out'} · first to {g.config.legsToWin}</span>
        </div>
        <div ref={scrollRef} className="md:flex-1 overflow-auto px-2 md:px-4 max-h-[46dvh] md:max-h-none">
          <table className="w-full border-collapse text-[15px]" style={{ background: '#FFFDF8', border: `1px solid ${LINE}` }}>
            <thead className="sticky top-0 z-10" style={{ background: '#FFFDF8' }}>
              <tr>
                <th className="w-9" style={{ borderBottom: `2px solid ${INK}` }} />
                {head(0)}<th className="p-0 w-0" style={{ borderBottom: `2px solid ${INK}`, borderLeft: `1px solid ${LINE}` }} />{head(1)}
              </tr>
              <tr className="text-[10px] uppercase tracking-[0.14em]" style={{ color: MUTE }}>
                <th />
                <th className="px-3 py-1 text-right font-medium">Scored</th><th className="px-3 py-1 text-right font-medium">Left</th>
                <th className="p-0 w-0" style={{ borderLeft: `1px solid ${LINE}` }} /><th className="px-3 py-1 text-right font-medium">Scored</th><th className="px-3 py-1 text-right font-medium">Left</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: total }, (_, r) => (
                <tr key={r} style={{ borderTop: `1px solid ${LINE}` }}>
                  <td className="text-center text-[11px] tabular-nums" style={{ color: '#A8A29E' }}>{(r + 1) * 3}</td>
                  {cell(r, 0)}
                  <td className="p-0 w-0" style={{ borderLeft: `1px solid ${LINE}` }} />
                  {cell(r, 1)}
                </tr>
              ))}
            </tbody>
          </table>
          {g.history.length > 0 && (
            <div className="text-xs mt-3 mb-4 px-1 flex flex-wrap gap-x-4 gap-y-1" style={{ color: MUTE }}>
              {g.history.map((h, k) => <span key={k}>Leg {k + 1}: <b style={{ color: INK }}>{h.winner}</b> checkout {h.checkoutScore} (Ø {h.p1avg} / {h.p2avg})</span>)}
            </div>
          )}
        </div>
      </div>
      <aside className="md:w-[320px] px-4 py-3 md:p-4 md:mt-[88px] md:self-start md:rounded-xl md:border flex flex-col gap-2" style={{ borderColor: LINE, background: '#F1EEE6' }}>
        <div className="text-xs" style={{ color: MUTE }}>{players[g.current].name} to throw{checkoutFor(players[g.current].remaining) ? ` · ${checkoutFor(players[g.current].remaining)}` : ''}</div>
        <NumPad entry={entry} theme={{
          grid: 'gap-1.5',
          key: 'font-mono text-xl py-3 md:py-4 rounded-md bg-white border border-[#E3DED3] active:bg-[#FFF7D6]',
          del: 'text-lg py-3 md:py-4 rounded-md text-[#6B7280]',
          enter: 'text-sm font-semibold py-3 md:py-4 rounded-md bg-[#1F2328] text-white',
        }} />
      </aside>
      </div>
      <FinishSheet match={match} panel="rounded-xl bg-white text-[#1F2328] shadow-xl" button="font-mono text-2xl py-3 rounded-md border border-[#E3DED3]" />
      <WinnerSheet match={match} panel="rounded-xl bg-white text-[#1F2328] shadow-xl" button="text-sm font-semibold py-3 rounded-md border border-[#E3DED3]" />
    </div>
  )
}
