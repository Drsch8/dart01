'use client'
import { useState } from 'react'
import { useMatch, fmt1 } from '@/lib/setups/x01'
import { FinishSheet, NumPad, SetupChrome, WinnerSheet, checkoutFor, useEntry } from './shared'

/**
 * Quick: one thumb, one tap. The common visits sit as big tiles in the thumb
 * zone; anything else opens the number pad. Nothing else on screen.
 */
const TILES = [0, 26, 41, 45, 60, 81, 85, 100, 121, 140, 180]
const BG = '#F4F5F7'
const INK = '#111827'
const MUTE = '#6B7280'
const ACCENT = '#0F766E'

export default function Quick() {
  const match = useMatch()
  const { g, players } = match
  const [pad, setPad] = useState(false)
  const entry = useEntry((n) => { match.submit(n); setPad(false) }, !match.m.pending && !match.m.winner)
  const cur = players[g.current]
  const opp = players[g.current === 0 ? 1 : 0]
  const route = checkoutFor(cur.remaining)
  const finishable = cur.remaining <= 170 && route

  return (
    <div className="min-h-dvh flex flex-col font-sans" style={{ background: BG, color: INK }}>
      <SetupChrome match={match} tone="light" />
      <div className="w-full max-w-[460px] mx-auto flex-1 flex flex-col px-4 pt-12 pb-4">
        {/* Opponent, small */}
        <div className="flex items-center justify-between rounded-xl bg-white px-4 py-2.5 border border-black/5">
          <span className="text-sm" style={{ color: MUTE }}>{opp.name} · {opp.legs} {opp.legs === 1 ? 'leg' : 'legs'}</span>
          <span className="font-num text-2xl" style={{ color: MUTE }}>{opp.remaining}</span>
        </div>

        {/* Current player, big */}
        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
          <div className="text-sm font-medium" style={{ color: MUTE }}>{cur.name} · {cur.legs} {cur.legs === 1 ? 'leg' : 'legs'} · Ø {fmt1(cur.avg)}</div>
          <div className="font-num leading-none text-[132px] md:text-[160px] mt-1">{cur.remaining}</div>
          <div className="h-8 mt-2">
            {finishable && <span className="inline-block rounded-full px-3 py-1 text-sm font-semibold text-white" style={{ background: ACCENT }}>{route}</span>}
          </div>
          <div className="text-xs mt-2 tabular-nums" style={{ color: MUTE }}>
            Leg {match.legNo} · {cur.legTurns.length ? `this leg ${cur.legTurns.join(' · ')}` : 'first visit'}
          </div>
        </div>

        {/* Thumb zone */}
        <div className="grid grid-cols-4 gap-2">
          {TILES.map((t) => (
            <button key={t} onClick={() => match.submit(t)} disabled={t > cur.remaining}
              className="font-num text-[26px] h-16 rounded-2xl bg-white border border-black/5 shadow-[0_1px_2px_rgba(0,0,0,.05)] active:scale-[.97] active:bg-[#E6F4F1] disabled:opacity-30 transition">
              {t}
            </button>
          ))}
          <button onClick={() => setPad(true)} className="h-16 rounded-2xl text-white text-sm font-semibold" style={{ background: INK }}>Other</button>
        </div>
      </div>

      {pad && (
        <div className="fixed inset-0 z-30 bg-black/30 flex items-end" onClick={() => setPad(false)}>
          <div className="w-full max-w-[460px] mx-auto bg-white rounded-t-3xl p-4 pb-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-baseline justify-between px-1 mb-3">
              <span className="text-sm" style={{ color: MUTE }}>{cur.name} scored</span>
              <span className="font-num text-4xl tabular-nums">{entry.value || <span className="opacity-25">0</span>}</span>
            </div>
            <NumPad entry={entry} theme={{
              grid: 'gap-2',
              key: 'font-num text-2xl h-14 rounded-xl bg-[#F4F5F7] active:bg-[#E6F4F1]',
              del: 'text-xl h-14 rounded-xl text-[#6B7280]',
              enter: 'text-base font-semibold h-14 rounded-xl text-white bg-[#0F766E]',
            }} />
          </div>
        </div>
      )}
      <FinishSheet match={match} panel="rounded-3xl bg-white text-[#111827]" button="font-num text-3xl h-16 rounded-2xl bg-[#F4F5F7]" />
      <WinnerSheet match={match} panel="rounded-3xl bg-white text-[#111827]" button="text-sm font-semibold h-12 rounded-xl bg-[#F4F5F7]" />
    </div>
  )
}
