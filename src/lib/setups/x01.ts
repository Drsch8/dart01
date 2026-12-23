'use client'
import { useCallback, useMemo, useState } from 'react'
import type { GameConfig, GameState, PendingCheckout, LegHistory } from '../../types/game'
import { createInitialGameState, processEnterScore, processCheckout, resetLeg, undoLastTurn } from '../engine'

/**
 * A self-contained X01 match for the alternative setups. Uses the same engine as
 * the main scorer but keeps its state locally, so trying a setup never touches
 * the real game or saves a match.
 */

export interface MatchState {
  game: GameState
  pending: PendingCheckout | null
  /** Before the current pending checkout, for undo. */
  beforePending: GameState | null
  winner: string | null
  /** Every completed turn of the match, for charts. */
  turns: TurnLog[]
  /** Leg-by-leg history of the turn log (index of first turn in each leg). */
  legStarts: number[]
}

export interface TurnLog { player: 0 | 1; score: number; remain: number; leg: number }

export const DEMO_CONFIG: GameConfig = { p1: 'Anna', p2: 'Ben', startScore: 501, outRule: 'double', legsToWin: 3, setsToWin: 1 }

// Two finished legs (one each) and a third in progress, so every setup has something to show.
const DEMO_SCRIPT: (number | [number, 1 | 2 | 3])[] = [
  // leg 1 — Anna starts and wins (checkout 40 with dart 2)
  60, 45, 100, 81, 140, 60, 85, 100, 76, 41, [40, 2],
  // leg 2 — Ben starts and wins (checkout 32 with dart 1)
  100, 60, 140, 100, 60, 85, 81, 45, 88, 60, [32, 1],
  // leg 3 — in progress, Anna to throw
  140, 85, 60, 100, 81, 60,
]

function applyScore(m: MatchState, value: number): MatchState {
  const g = m.game
  const outcome = processEnterScore({ ...g, inputStr: String(value), inputMode: 'score' })
  if (outcome.type === 'invalid') return m
  const leg = m.legStarts.length - 1
  if (outcome.type === 'pending-checkout') {
    return { ...m, pending: outcome.pending, beforePending: g }
  }
  if (outcome.type !== 'ok') return m
  const p = g.current
  return { ...m, game: outcome.state, turns: [...m.turns, { player: p, score: value, remain: g.scores[p] - value, leg }] }
}

function applyCheckout(m: MatchState, darts: 1 | 2 | 3): MatchState {
  if (!m.pending) return m
  const { state, winner, matchWon } = processCheckout(m.pending, darts)
  const leg = m.legStarts.length - 1
  const turns = [...m.turns, { player: winner, score: m.pending.checkoutScore, remain: 0, leg }]
  if (matchWon) {
    return { ...m, game: state, pending: null, beforePending: null, turns, winner: winner === 0 ? state.config.p1 : state.config.p2 }
  }
  return { ...m, game: resetLeg(state), pending: null, beforePending: null, turns, legStarts: [...m.legStarts, turns.length] }
}

export function newMatch(config: GameConfig): MatchState {
  return { game: createInitialGameState(config), pending: null, beforePending: null, winner: null, turns: [], legStarts: [0] }
}

export function demoMatch(): MatchState {
  let m = newMatch(DEMO_CONFIG)
  for (const step of DEMO_SCRIPT) {
    if (Array.isArray(step)) { m = applyScore(m, step[0]); m = applyCheckout(m, step[1]) }
    else m = applyScore(m, step)
  }
  return m
}

/** Which finishing darts are physically possible for a checkout. */
export function possibleFinishDarts(score: number, outRule: 'double' | 'single'): (1 | 2 | 3)[] {
  const out: (1 | 2 | 3)[] = []
  if (outRule === 'double') {
    if (score >= 2 && score <= 50 && score % 2 === 0) out.push(1)
    if (score <= 110) out.push(2)
  } else {
    if (score <= 60) out.push(1)
    if (score <= 120) out.push(2)
  }
  out.push(3)
  return out
}

export function useMatch() {
  const [m, setM] = useState<MatchState>(demoMatch)

  const submit = useCallback((value: number) => {
    setM((cur) => {
      if (cur.winner || cur.pending) return cur
      const next = applyScore(cur, value)
      // Only one finishing dart possible: confirm it straight away.
      if (next.pending) {
        const opts = possibleFinishDarts(next.pending.checkoutScore, next.game.config.outRule)
        if (opts.length === 1) return applyCheckout(next, opts[0])
      }
      return next
    })
  }, [])

  const finish = useCallback((darts: 1 | 2 | 3) => setM((cur) => applyCheckout(cur, darts)), [])

  const undo = useCallback(() => setM((cur) => {
    if (cur.pending) return { ...cur, pending: null, beforePending: null }
    if (cur.game.rounds.length === 0 && !cur.game.currentRound.p0 && !cur.game.currentRound.p1) return cur
    const legTurns = cur.turns.length - cur.legStarts[cur.legStarts.length - 1]
    return { ...cur, game: undoLastTurn(cur.game), turns: legTurns > 0 ? cur.turns.slice(0, -1) : cur.turns }
  }), [])

  const restart = useCallback((config?: Partial<GameConfig>) => setM((cur) => newMatch({ ...cur.game.config, ...config })), [])
  const demo = useCallback(() => setM(demoMatch()), [])

  const derived = useMemo(() => deriveStats(m), [m])
  return { m, g: m.game, submit, finish, undo, restart, demo, ...derived }
}

export interface PlayerLive {
  name: string
  remaining: number
  legs: number
  avg: number
  first9: number
  darts: number
  checkoutPct: number | null
  tons: number
  ton40: number
  ton80: number
  best: number
  legTurns: number[]
  matchTurns: number[]
}

function deriveStats(m: MatchState): { players: [PlayerLive, PlayerLive]; legNo: number; history: LegHistory[] } {
  const g = m.game
  const legStart = m.legStarts[m.legStarts.length - 1]
  const mk = (p: 0 | 1): PlayerLive => {
    const name = p === 0 ? g.config.p1 : g.config.p2
    const st = g.allStats[name]
    const all = m.turns.filter((t) => t.player === p)
    const leg = m.turns.slice(legStart).filter((t) => t.player === p)
    return {
      name,
      remaining: g.scores[p],
      legs: g.legs[p],
      avg: st && st.darts ? (st.scored / st.darts) * 3 : 0,
      first9: st && st.first9darts ? (st.first9scored / st.first9darts) * 3 : 0,
      darts: g.dartsThrown[p],
      checkoutPct: st && st.attempts ? (st.checkouts / st.attempts) * 100 : null,
      tons: st?.tons ?? 0,
      ton40: st?.ton40 ?? 0,
      ton80: st?.ton80 ?? 0,
      best: all.reduce((b, t) => Math.max(b, t.score), 0),
      legTurns: leg.map((t) => t.score),
      matchTurns: all.map((t) => t.score),
    }
  }
  return { players: [mk(0), mk(1)], legNo: m.legStarts.length, history: g.history }
}

export const fmt1 = (n: number) => (n ? n.toFixed(1) : '–')
