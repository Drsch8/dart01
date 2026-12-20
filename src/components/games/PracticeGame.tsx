'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ModeNav } from '@/components/ModeNav'
import { PillGroup } from '@/components/PillGroup'
import { recordGame } from '@/lib/history'
import { GAME_INFO, endTurn, newPractice, targetLabel, throwDart, type Hit, type PracticeKind, type PracticeState } from '@/lib/practice'

const SAVE = 'darts-practice-v1'
const NAMES = 'darts-practice-names'
const sectionLabel = 'block font-cond text-[11px] font-semibold tracking-label uppercase text-ink-faint mb-2.5'
const input = 'w-full bg-paper px-3 py-2.5 font-cond text-lg tracking-[0.06em] uppercase text-ink placeholder:text-ink-faint placeholder:normal-case outline-none border-none focus:bg-key'
const COLORS = ['var(--accent)', 'var(--p2)', '#f2c84b', '#36c58b']

/** The Games page: pick a practice game, then play it dart by dart. */
export function PracticeGame() {
  const [game, setGame] = useState<{ id: string; state: PracticeState; undo: PracticeState[] } | null>(null)
  const [loaded, setLoaded] = useState(false)

  // A game in progress survives closing the app.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE) ?? 'null')
      if (saved?.state && !saved.state.finished) setGame(saved)
    } catch {}
    setLoaded(true)
  }, [])
  useEffect(() => {
    if (!loaded) return
    if (game && !game.state.finished) localStorage.setItem(SAVE, JSON.stringify(game))
    else localStorage.removeItem(SAVE)
  }, [game, loaded])

  if (!loaded) return null
  if (!game) return <Setup onStart={(state) => setGame({ id: `${state.kind}-${Date.now()}`, state, undo: [] })} />
  return <Board game={game} setGame={setGame} />
}

function Setup({ onStart }: { onStart: (s: PracticeState) => void }) {
  const [kind, setKind] = useState<PracticeKind>('atc')
  const [count, setCount] = useState(1)
  const [names, setNames] = useState<string[]>(['', '', '', ''])
  const [rounds, setRounds] = useState(7)
  useEffect(() => {
    try {
      const n = JSON.parse(localStorage.getItem(NAMES) ?? 'null')
      if (Array.isArray(n)) setNames([...n, '', '', '', ''].slice(0, 4))
    } catch {}
  }, [])

  function start() {
    const list = names.slice(0, count).map((n, i) => n.trim() || `Player ${i + 1}`)
    localStorage.setItem(NAMES, JSON.stringify(names))
    onStart(newPractice(kind, list, rounds))
  }

  return (
    <div className="flex h-dvh flex-col bg-bg">
      <div className="shrink-0 border-b border-rule px-4 pb-4 pt-6 md:px-12 md:pb-6 md:pt-10">
        <ModeNav current="Games" />
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-5 md:px-12 md:py-8">
        <div className="flex w-full max-w-[460px] flex-col gap-6">
          <div>
            <span className={sectionLabel}>Game</span>
            <div className="flex flex-col gap-0.5">
              {(Object.keys(GAME_INFO) as PracticeKind[]).map((k) => (
                <button key={k} onClick={() => setKind(k)} className={`px-4 py-3 text-left transition-colors ${kind === k ? 'bg-accent text-ink' : 'bg-paper text-ink-light active:bg-rule-strong'}`}>
                  <span className="block font-cond text-[18px] font-bold tracking-caps uppercase">{GAME_INFO[k].title}</span>
                  <span className={`block text-[13px] ${kind === k ? 'text-ink' : 'text-ink-light'}`}>{GAME_INFO[k].rules}</span>
                </button>
              ))}
            </div>
          </div>
          {kind === 'shanghai' && (
            <div>
              <span className={sectionLabel}>Rounds</span>
              <PillGroup numeric options={[{ label: '7', value: 7 }, { label: '20', value: 20 }]} value={rounds} onChange={setRounds} />
            </div>
          )}
          <div>
            <span className={sectionLabel}>Players</span>
            <PillGroup numeric options={[1, 2, 3, 4].map((n) => ({ label: String(n), value: n }))} value={count} onChange={setCount} />
            <div className="mt-3 flex flex-col gap-2">
              {names.slice(0, count).map((n, i) => (
                <div key={i} className="flex" style={{ borderLeft: `4px solid ${COLORS[i]}` }}>
                  <input className={input} placeholder={`Player ${i + 1}`} maxLength={20} value={n} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
                </div>
              ))}
            </div>
          </div>
          <button onClick={start} className="w-full bg-ink py-5 font-cond text-xl font-bold tracking-label uppercase text-bg transition-all active:scale-[0.98] active:opacity-80">
            Throw first dart
          </button>
          <Link href="/players" className="font-cond text-sm font-semibold tracking-caps uppercase text-[#c9ced6] underline-offset-4 hover:underline">
            Player profiles →
          </Link>
        </div>
      </div>
    </div>
  )
}

function Board({ game, setGame }: { game: { id: string; state: PracticeState; undo: PracticeState[] }; setGame: (g: typeof game | null) => void }) {
  const s = game.state
  const info = GAME_INFO[s.kind]
  const cur = s.players[s.current]

  const apply = (next: PracticeState) => {
    setGame({ ...game, state: next, undo: [...game.undo, s].slice(-200) })
    navigator.vibrate?.(15)
    if (next.finished) {
      recordGame({
        id: game.id,
        kind: s.kind,
        playedAt: new Date().toISOString(),
        label: s.kind === 'shanghai' ? `Shanghai · ${s.rounds} rounds` : info.title,
        players: next.players.map((p) => ({ name: p.name, score: s.kind === 'atc' && !p.done ? undefined : p.score, darts: p.darts })),
        winner: next.winner,
        result: next.players.map((p) => p.score).join('–'),
      })
    }
  }
  const undo = () => game.undo.length && setGame({ ...game, state: game.undo.at(-1)!, undo: game.undo.slice(0, -1) })

  const buttons: { label: string; hit: Hit; cls: string }[] =
    s.kind === 'shanghai'
      ? [
          { label: 'Miss', hit: 0, cls: 'bg-paper text-ink-light' },
          { label: 'Single', hit: 1, cls: 'bg-key text-ink' },
          { label: 'Double', hit: 2, cls: 'bg-key text-ink' },
          { label: 'Treble', hit: 3, cls: 'bg-key text-ink' },
        ]
      : [
          { label: 'Miss', hit: 0, cls: 'bg-paper text-ink-light' },
          { label: 'Hit', hit: 1, cls: 'bg-accent text-ink' },
        ]

  const sub =
    s.kind === 'atc' ? 'Darts' : s.kind === 'shanghai' ? `Round ${Math.min(s.round + 1, s.rounds)} of ${s.rounds}` : `Round ${Math.min(s.round + 1, 21)} of 21`

  return (
    <div className="flex h-dvh flex-col bg-bg">
      <div className="flex h-[53px] shrink-0 items-center justify-between border-b border-rule-strong px-4">
        <span className="font-cond text-[15px] font-bold tracking-label uppercase">{info.title}</span>
        <button onClick={() => (s.finished || confirm('Quit this game?')) && setGame(null)} className="border border-rule-strong px-3 py-1 font-cond text-[13px] font-semibold tracking-caps uppercase text-ink-light">
          {s.finished ? 'New game' : 'Quit'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto flex max-w-xl flex-col gap-0.5">
          {s.players.map((p, i) => {
            const on = i === s.current && !s.finished
            return (
              <div key={i} className={`flex items-center gap-3 px-3 py-2.5 ${on ? 'bg-key' : 'bg-paper'}`} style={{ borderLeft: `4px solid ${on ? COLORS[i] : 'transparent'}` }}>
                <Link href={`/players/${encodeURIComponent(p.name)}`} className={`flex-1 truncate font-cond text-[18px] font-semibold tracking-[0.04em] uppercase ${p.out ? 'text-ink-faint line-through' : 'text-ink'}`}>
                  {p.name}
                  {s.winner === p.name && <span className="ml-2 text-[13px]" style={{ color: 'var(--p2)' }}>· Winner</span>}
                </Link>
                <span className="font-cond text-[13px] tracking-caps uppercase text-ink-light">
                  {p.done ? 'done' : p.out ? 'out' : `→ ${targetLabel(s, p)}`}
                </span>
                <span className="w-16 text-right font-num text-[28px] leading-none">{s.kind === 'atc' ? p.darts : p.score}</span>
              </div>
            )
          })}
          <div className="mt-1 text-right font-cond text-[12px] tracking-caps uppercase text-ink-light">{sub}</div>
        </div>

        {!s.finished ? (
          <div className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-2 text-center">
            <span className="font-cond text-[13px] font-semibold tracking-label uppercase" style={{ color: COLORS[s.current] }}>{cur.name}</span>
            <span className="font-num text-[96px] leading-none">{targetLabel(s, cur)}</span>
            <div className="flex gap-2">
              {[0, 1, 2].map((d) => (
                <span key={d} className={`flex h-8 w-14 items-center justify-center font-cond text-sm font-bold uppercase ${d < s.turn.length ? (s.turn[d] ? 'bg-accent text-ink' : 'bg-rule-strong text-ink-light') : 'border border-rule-strong text-ink-faint'}`}>
                  {d < s.turn.length ? (s.turn[d] === 0 ? '–' : s.kind === 'shanghai' ? ['', 'S', 'D', 'T'][s.turn[d]] : '✓') : d + 1}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto mt-6 max-w-xl text-center">
            <div className={sectionLabel}>Game over</div>
            <div className="font-num text-[40px] leading-none" style={{ color: 'var(--p2)' }}>
              {s.winner ?? (s.players.length === 1 ? `${s.kind === 'atc' ? cur.darts + ' darts' : s.players[0].score + ' points'}` : 'Draw')}
            </div>
            {s.log.length > 0 && <p className="mt-2 text-sm text-ink-light">{s.log.at(-1)}</p>}
            <button onClick={() => setGame({ id: `${s.kind}-${Date.now()}`, state: newPractice(s.kind, s.players.map((p) => p.name), s.rounds), undo: [] })} className="mt-5 w-full bg-ink py-4 font-cond text-lg font-bold tracking-label uppercase text-bg">
              Play again
            </button>
          </div>
        )}
      </div>

      {!s.finished && (
        <div className="shrink-0 border-t border-rule-strong px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2">
          <div className="mx-auto grid max-w-xl gap-1" style={{ gridTemplateColumns: `repeat(${buttons.length}, minmax(0,1fr))` }}>
            {buttons.map((b) => (
              <button key={b.label} onClick={() => apply(throwDart(s, b.hit))} className={`py-6 font-cond text-xl font-bold tracking-caps uppercase active:scale-[0.97] ${b.cls}`}>
                {b.label}
              </button>
            ))}
          </div>
          <div className="mx-auto mt-1 grid max-w-xl grid-cols-2 gap-1">
            <button onClick={undo} disabled={!game.undo.length} className="bg-paper py-3 font-cond text-sm font-semibold tracking-caps uppercase text-ink-light disabled:opacity-40">Undo</button>
            <button onClick={() => apply(endTurn(s))} disabled={s.turn.length === 0} className="bg-paper py-3 font-cond text-sm font-semibold tracking-caps uppercase text-ink-light disabled:opacity-40">Rest missed</button>
          </div>
        </div>
      )}
    </div>
  )
}
