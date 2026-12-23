'use client'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { getCheckoutSuggestions } from '@/lib/checkouts'
import { possibleFinishDarts, useMatch } from '@/lib/setups/x01'

export type Match = ReturnType<typeof useMatch>

/** Typed-in score with keyboard support (digits, Backspace, Enter). */
export function useEntry(submit: (n: number) => void, enabled = true) {
  const [value, setValue] = useState('')
  const press = useCallback((d: string) => setValue((v) => (v.length >= 3 ? v : v === '0' ? d : v + d)), [])
  const del = useCallback(() => setValue((v) => v.slice(0, -1)), [])
  const enter = useCallback(() => {
    setValue((v) => {
      const n = parseInt(v || '', 10)
      if (!isNaN(n) && n >= 0 && n <= 180) submit(n)
      return ''
    })
  }, [submit])
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (/^[0-9]$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') del()
      else if (e.key === 'Enter') enter()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, press, del, enter])
  return { value, press, del, enter, clear: () => setValue('') }
}
export type Entry = ReturnType<typeof useEntry>

export const checkoutFor = (rem: number) => getCheckoutSuggestions(rem)[0] ?? null

export interface PadTheme { key: string; enter: string; del: string; grid?: string }

/** Plain 3×4 number pad. Each setup passes its own key classes. */
export function NumPad({ entry, theme, disabled }: { entry: Entry; theme: PadTheme; disabled?: boolean }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
  return (
    <div className={`grid grid-cols-3 ${theme.grid ?? 'gap-1'}`} aria-disabled={disabled}>
      {keys.map((k) => (
        <button key={k} disabled={disabled} onClick={() => entry.press(k)} className={theme.key}>{k}</button>
      ))}
      <button disabled={disabled} onClick={entry.del} className={theme.del} aria-label="Delete">⌫</button>
      <button disabled={disabled} onClick={() => entry.press('0')} className={theme.key}>0</button>
      <button disabled={disabled} onClick={entry.enter} className={theme.enter}>OK</button>
    </div>
  )
}

/** Asks which dart finished the leg when more than one was possible. */
export function FinishSheet({ match, panel, button, title }: { match: Match; panel: string; button: string; title?: string }) {
  const p = match.m.pending
  if (!p) return null
  const opts = possibleFinishDarts(p.checkoutScore, match.g.config.outRule)
  const name = p.winner === 0 ? match.g.config.p1 : match.g.config.p2
  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/50 p-4" role="dialog" aria-modal>
      <div className={`w-full max-w-sm p-5 ${panel}`}>
        <div className="text-sm opacity-70">{title ?? 'Checkout'} · {name} · {p.checkoutScore}</div>
        <div className="text-lg font-semibold mt-1">Which dart finished it?</div>
        <div className="grid grid-cols-3 gap-2 mt-4">
          {([1, 2, 3] as const).map((d) => (
            <button key={d} disabled={!opts.includes(d)} onClick={() => match.finish(d)} className={`${button} disabled:opacity-25`}>{d}.</button>
          ))}
        </div>
        <button onClick={match.undo} className="mt-3 w-full text-sm opacity-70 py-2">Back</button>
      </div>
    </div>
  )
}

/** Match over: winner and restart. */
export function WinnerSheet({ match, panel, button }: { match: Match; panel: string; button: string }) {
  if (!match.m.winner) return null
  const [a, b] = match.players
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal>
      <div className={`w-full max-w-sm p-6 text-center ${panel}`}>
        <div className="text-sm opacity-70">Match over</div>
        <div className="text-3xl font-semibold mt-1">{match.m.winner} wins</div>
        <div className="mt-2 opacity-80 tabular-nums">{a.legs} : {b.legs} legs · avg {a.avg.toFixed(1)} / {b.avg.toFixed(1)}</div>
        <div className="grid grid-cols-2 gap-2 mt-5">
          <button onClick={() => match.restart()} className={button}>Rematch</button>
          <button onClick={match.demo} className={`${button} opacity-80`}>Demo match</button>
        </div>
      </div>
    </div>
  )
}

/** Small floating links shared by all setups. */
export function SetupChrome({ match, tone = 'dark', middle = false }: { match: Match; tone?: 'dark' | 'light'; middle?: boolean }) {
  const cls = tone === 'dark' ? 'bg-white/10 text-white/80 hover:bg-white/20' : 'bg-black/5 text-black/60 hover:bg-black/10'
  return (
    <div className={`fixed right-2 z-30 flex gap-1.5 text-[11px] font-medium print:hidden ${middle ? 'max-md:top-1/2 max-md:-translate-y-1/2 md:top-2' : 'top-2'}`}>
      <button onClick={match.undo} className={`px-2.5 py-1 rounded-full ${cls}`}>Undo</button>
      <button onClick={() => match.restart()} className={`px-2.5 py-1 rounded-full ${cls}`}>New match</button>
      <Link href="/setups" className={`px-2.5 py-1 rounded-full ${cls}`}>← Setups</Link>
    </div>
  )
}

export const QUICK = [26, 41, 45, 60, 81, 85, 100, 140, 180]
