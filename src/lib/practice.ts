/**
 * Three practice games, as pure functions over a plain state object.
 *
 * - Around the Clock: hit 1 to 20, then the bull, in order. Fewest darts wins.
 * - Shanghai: round n aims at n (7 or 20 rounds). Single, double and treble of
 *   the number in one turn is a "Shanghai" and wins at once; else most points.
 * - Bob's 27: start on 27, aim at double 1 … double 20, then the bull. Each hit
 *   adds the double's value; a turn without a hit takes it away. At 0 or below
 *   you are out. Most points after the bull wins.
 */
export type PracticeKind = 'atc' | 'shanghai' | 'bobs27'
/** 0 = miss; 1–3 = single/double/treble (Shanghai) or 1 = hit (the others). */
export type Hit = 0 | 1 | 2 | 3

export interface PracticePlayer {
  name: string
  score: number
  /** Index into the target list. */
  step: number
  darts: number
  out: boolean
  done: boolean
}

export interface PracticeState {
  kind: PracticeKind
  rounds: number
  players: PracticePlayer[]
  current: number
  /** Darts thrown in the current turn. */
  turn: Hit[]
  /** Shanghai and Bob's 27: the round in play (0-based). */
  round: number
  finished: boolean
  winner: string | null
  log: string[]
}

export const GAME_INFO: Record<PracticeKind, { title: string; short: string; rules: string }> = {
  atc: { title: 'Around the Clock', short: 'ATC', rules: 'Hit 1 to 20 in order, then the bull. Fewest darts wins.' },
  shanghai: { title: 'Shanghai', short: 'Shanghai', rules: 'Round n: aim at n. Single, double and treble in one turn wins at once. Otherwise most points wins.' },
  bobs27: { title: "Bob's 27", short: "Bob's 27", rules: 'Start on 27. Aim at double 1 to double 20, then the bull. A hit adds its value, a turn without a hit takes it off. Below 1 you are out.' },
}

/** The number aimed at: 1…20 and 25 for the bull. */
export function targetOf(s: PracticeState, p: PracticePlayer): number {
  if (s.kind === 'atc') return p.step < 20 ? p.step + 1 : 25
  if (s.kind === 'shanghai') return s.round + 1
  return s.round < 20 ? s.round + 1 : 25
}
export const targetLabel = (s: PracticeState, p: PracticePlayer) => {
  const t = targetOf(s, p)
  if (s.kind === 'bobs27') return t === 25 ? 'Bull (50)' : `D${t}`
  return t === 25 ? 'Bull' : String(t)
}

export function newPractice(kind: PracticeKind, names: string[], rounds = 7): PracticeState {
  return {
    kind,
    rounds: kind === 'bobs27' ? 21 : kind === 'shanghai' ? rounds : 21,
    players: names.map((name) => ({ name, score: kind === 'bobs27' ? 27 : 0, step: 0, darts: 0, out: false, done: false })),
    current: 0,
    turn: [],
    round: 0,
    finished: false,
    winner: null,
    log: [],
  }
}

const active = (p: PracticePlayer) => !p.out && !p.done

function nextPlayer(s: PracticeState): PracticeState {
  const n = s.players.length
  for (let i = 1; i <= n; i++) {
    const idx = (s.current + i) % n
    const wrapped = s.current + i >= n
    if (s.kind !== 'atc' && wrapped && i <= n) {
      // A new round starts when play passes the last player.
      const round = s.round + 1
      if (round >= s.rounds) return finish({ ...s, turn: [] })
      const first = s.players.findIndex(active)
      if (first < 0) return finish({ ...s, turn: [] })
      return { ...s, round, current: first, turn: [] }
    }
    if (active(s.players[idx])) return { ...s, current: idx, turn: [] }
  }
  return finish({ ...s, turn: [] })
}

function finish(s: PracticeState): PracticeState {
  let winner: string | null = s.winner
  if (!winner && s.players.length > 1) {
    const ranked = [...s.players].sort((a, b) => b.score - a.score)
    winner = ranked[0].score > ranked[1].score ? ranked[0].name : null
  }
  return { ...s, finished: true, winner }
}

export function throwDart(s0: PracticeState, hit: Hit): PracticeState {
  if (s0.finished) return s0
  const players = s0.players.map((p) => ({ ...p }))
  const p = players[s0.current]
  let s: PracticeState = { ...s0, players, turn: [...s0.turn, hit] }
  const target = targetOf(s0, p)
  p.darts++

  if (s.kind === 'atc') {
    if (hit) p.step++
    if (p.step > 20) {
      p.done = true
      p.score = p.darts
      s.log = [...s.log, `${p.name} finished in ${p.darts} darts`]
      // First to finish wins; with several players the round is not played out.
      return finish({ ...s, winner: s.winner ?? (players.length > 1 ? p.name : null) })
    }
  }

  if (s.kind === 'shanghai') {
    p.score += hit * target
    const t = s.turn
    if (t.length === 3 && [1, 2, 3].every((m) => t.includes(m as Hit))) {
      s.log = [...s.log, `${p.name}: Shanghai on ${target}!`]
      return finish({ ...s, winner: p.name, turn: [] })
    }
  }

  if (s.kind === 'bobs27' && s.turn.length === 3) {
    const value = target === 25 ? 50 : target * 2
    const hits = s.turn.filter(Boolean).length
    p.score += hits ? hits * value : -value
    if (p.score <= 0) {
      p.out = true
      s.log = [...s.log, `${p.name} is out on ${targetLabel(s0, p)}`]
    }
  }

  if (s.turn.length < 3) return s
  return nextPlayer(s)
}

/** Ends the turn early (e.g. darts that bounced out are entered as misses). */
export function endTurn(s: PracticeState): PracticeState {
  let next = s
  while (!next.finished && next.turn.length > 0 && next.turn.length < 3 && next.current === s.current) next = throwDart(next, 0)
  return next
}
