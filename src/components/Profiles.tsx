'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ModeNav } from '@/components/ModeNav'
import { allPlayers, exportHistory, importHistory, loadHistory, onHistoryChange, profileOf, type GameRecord } from '@/lib/history'

const sectionLabel = 'block font-cond text-[11px] font-semibold tracking-label uppercase text-ink-faint mb-2.5'
const WIN = 'var(--p2)'

function useHistory() {
  const [h, setH] = useState<GameRecord[] | null>(null)
  useEffect(() => {
    setH(loadHistory())
    return onHistoryChange(() => setH(loadHistory()))
  }, [])
  return h
}

function Shell({ children, back }: { children: React.ReactNode; back?: boolean }) {
  return (
    <div className="min-h-dvh bg-bg">
      <div className="sticky top-0 z-10 flex h-[53px] items-center justify-between border-b border-rule-strong bg-bg px-2 md:px-4">
        <ModeNav current="Games" compact />
        {back && <Link href="/players" className="px-2 font-cond text-[13px] font-semibold tracking-caps uppercase text-ink-light">All players</Link>}
      </div>
      <div className="mx-auto flex max-w-3xl flex-col gap-7 px-4 pb-10 pt-6">{children}</div>
    </div>
  )
}

export function PlayerList() {
  const history = useHistory()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  if (!history) return <Shell>{null}</Shell>
  const names = allPlayers(history)

  function download() {
    const blob = new Blob([exportHistory()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `darts-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  async function upload(f: File) {
    try {
      setMsg(`${importHistory(await f.text())} games added.`)
    } catch {
      setMsg('That file is not a darts export.')
    }
  }

  return (
    <Shell>
      <div>
        <span className={sectionLabel}>Player profiles</span>
        <h1 className="font-num text-[44px] leading-none">Players</h1>
        <p className="mt-2 text-sm text-ink-light">Built from every game finished on this device: 501, Cricket and the practice games.</p>
      </div>
      {names.length === 0 ? (
        <p className="text-ink-light">No finished games yet. Play a match and the profiles appear here.</p>
      ) : (
        <div className="flex flex-col gap-0.5">
          {names.map((n) => {
            const p = profileOf(n, history)
            return (
              <Link key={n} href={`/players/${encodeURIComponent(n)}`} className="flex items-center gap-3 bg-paper px-3 py-3 active:bg-key">
                <span className="flex-1 truncate font-cond text-[19px] font-semibold tracking-[0.04em] uppercase">{n}</span>
                <Form form={p.form.slice(-5)} />
                <span className="w-16 text-right font-cond text-sm text-ink-light">{p.games} games</span>
                <span className="w-14 text-right font-num text-[22px] leading-none">{p.x01.avg ?? '—'}</span>
              </Link>
            )
          })}
        </div>
      )}
      <div>
        <span className={sectionLabel}>Backup</span>
        <div className="flex gap-2">
          <button onClick={download} className="border border-rule-strong px-3 py-2 font-cond text-sm font-semibold tracking-caps uppercase">Export games</button>
          <button onClick={() => file.current?.click()} className="border border-rule-strong px-3 py-2 font-cond text-sm font-semibold tracking-caps uppercase">Import</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </div>
        <p className="mt-2 text-xs text-ink-light">Export to keep a copy or move to another phone; importing merges and skips games already here.</p>
        {msg && <p className="mt-1 text-sm">{msg}</p>}
      </div>
    </Shell>
  )
}

function Form({ form }: { form: boolean[] }) {
  return (
    <span className="flex gap-0.5">
      {form.map((w, i) => (
        <span key={i} className="flex h-5 w-5 items-center justify-center font-cond text-[11px] font-bold" style={{ background: w ? WIN : 'var(--rule-strong)', color: w ? '#fff' : 'var(--ink-light)' }}>
          {w ? 'W' : 'L'}
        </span>
      ))}
    </span>
  )
}

function Trend({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const w = 300, h = 70, min = Math.min(...values) - 2, max = Math.max(...values) + 2
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / (max - min)) * h}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-[70px] w-full" preserveAspectRatio="none" aria-label="Average per match">
      <polyline points={pts} fill="none" stroke={WIN} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-paper px-3 py-2.5">
      <div className="font-cond text-[11px] font-semibold tracking-label uppercase text-ink-faint">{label}</div>
      <div className="mt-1 font-num text-[26px] leading-none">{value ?? '—'}</div>
    </div>
  )
}

export function PlayerProfile({ name }: { name: string }) {
  const history = useHistory()
  if (!history) return <Shell back>{null}</Shell>
  const p = profileOf(name, history)

  return (
    <Shell back>
      <div>
        <span className={sectionLabel}>Player</span>
        <h1 className="font-num text-[clamp(2.5rem,9vw,4rem)] leading-[0.9]">{name}</h1>
        <div className="mt-3 flex items-center gap-3">
          <Form form={p.form} />
          <span className="font-cond text-sm tracking-caps uppercase text-ink-light">{p.wins} won · {p.losses} lost · {p.games} games</span>
        </div>
      </div>

      {p.x01.matches > 0 && (
        <section>
          <span className={sectionLabel}>501 / x01 · {p.x01.matches} matches</span>
          <div className="grid grid-cols-2 gap-0.5 sm:grid-cols-4">
            <Stat label="Average" value={p.x01.avg} />
            <Stat label="Best average" value={p.x01.bestAvg} />
            <Stat label="First 9" value={p.x01.first9} />
            <Stat label="Checkout %" value={p.x01.coPct != null ? `${p.x01.coPct}` : null} />
            <Stat label="180s" value={p.x01.t180} />
            <Stat label="140+" value={p.x01.t140} />
            <Stat label="100+" value={p.x01.t100} />
            <Stat label="Cricket" value={p.cricket.matches ? `${p.cricket.wins}/${p.cricket.matches}` : null} />
          </div>
          {p.x01.trend.length > 1 && (
            <div className="mt-3 bg-paper px-3 py-2">
              <div className="font-cond text-[11px] font-semibold tracking-label uppercase text-ink-faint">Average, match by match</div>
              <Trend values={p.x01.trend} />
            </div>
          )}
        </section>
      )}

      {(p.best.atc ?? p.best.shanghai ?? p.best.bobs27) != null && (
        <section>
          <span className={sectionLabel}>Practice bests</span>
          <div className="grid grid-cols-3 gap-0.5">
            <Stat label="Around the Clock" value={p.best.atc != null ? `${p.best.atc} darts` : null} />
            <Stat label="Shanghai" value={p.best.shanghai} />
            <Stat label="Bob's 27" value={p.best.bobs27} />
          </div>
        </section>
      )}

      {p.opponents.length > 0 && (
        <section>
          <span className={sectionLabel}>Head to head</span>
          <div className="flex flex-col gap-0.5">
            {p.opponents.map((o) => (
              <Link key={o.name} href={`/players/${encodeURIComponent(o.name)}`} className="flex items-center gap-3 bg-paper px-3 py-2.5">
                <span className="flex-1 truncate font-cond text-[17px] font-semibold tracking-[0.04em] uppercase">{o.name}</span>
                <span className="font-num text-[22px] leading-none" style={{ color: o.won >= o.lost ? WIN : undefined }}>{o.won}–{o.lost}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <span className={sectionLabel}>Recent games</span>
        {p.recent.length === 0 ? (
          <p className="text-ink-light">No games for this name on this device.</p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {p.recent.map((g) => {
              const others = g.players.filter((x) => x.name !== name).map((x) => x.name).join(', ')
              const won = g.winner === name
              return (
                <div key={g.id} className="flex items-center gap-3 bg-paper px-3 py-2.5" style={{ borderLeft: `3px solid ${g.winner ? (won ? WIN : 'var(--bust)') : 'transparent'}` }}>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-cond text-[16px] font-semibold tracking-[0.04em] uppercase">{others ? `vs ${others}` : 'Solo'}</div>
                    <div className="font-cond text-[12px] tracking-caps uppercase text-ink-light">
                      {g.label} · {new Date(g.playedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                  {g.result && <span className="font-num text-[20px] leading-none">{g.result}</span>}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </Shell>
  )
}
