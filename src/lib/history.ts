/**
 * Every finished game, kept on this device (localStorage). Player profiles are
 * built from it, so they work without any server. Records are keyed by id, so
 * saving the same game twice (or undoing a win) stays consistent.
 */
export type GameKind = 'x01' | 'cricket' | 'atc' | 'shanghai' | 'bobs27'

export interface PlayerLine {
  name: string
  /** x01: three-dart average and friends. */
  avg?: number | null
  first9?: number | null
  coPct?: number | null
  checkouts?: number
  attempts?: number
  legs?: number
  t180?: number
  t140?: number
  t100?: number
  darts?: number
  /** Points (cricket, Shanghai, Bob's 27) or darts used (Around the Clock). */
  score?: number
}

export interface GameRecord {
  id: string
  kind: GameKind
  playedAt: string
  /** "501 · best of 3 legs", "Cricket 15–20", … */
  label: string
  players: PlayerLine[]
  /** Name of the winner, null for solo practice. */
  winner: string | null
  /** e.g. "2–1" in sets or legs. */
  result?: string
}

const KEY = 'darts-history-v1'
const EVENT = 'darts-history'

export function loadHistory(): GameRecord[] {
  if (typeof localStorage === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

function store(list: GameRecord[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
  window.dispatchEvent(new Event(EVENT))
}

export function recordGame(rec: GameRecord) {
  const list = loadHistory().filter((r) => r.id !== rec.id)
  list.push(rec)
  list.sort((a, b) => a.playedAt.localeCompare(b.playedAt))
  store(list)
}

export function removeGame(id: string) {
  store(loadHistory().filter((r) => r.id !== id))
}

export function onHistoryChange(fn: () => void) {
  window.addEventListener(EVENT, fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener(EVENT, fn)
    window.removeEventListener('storage', fn)
  }
}

/** Merges an exported file into this device's history. Returns how many were new. */
export function importHistory(json: string): number {
  const incoming = JSON.parse(json) as { games?: GameRecord[] }
  if (!Array.isArray(incoming.games)) throw new Error('Not a darts export')
  const have = new Map(loadHistory().map((r) => [r.id, r]))
  let added = 0
  for (const g of incoming.games) {
    if (g && typeof g.id === 'string' && !have.has(g.id)) {
      have.set(g.id, g)
      added++
    }
  }
  store([...have.values()].sort((a, b) => a.playedAt.localeCompare(b.playedAt)))
  return added
}

export function exportHistory(): string {
  return JSON.stringify({ app: 'darts', version: 1, exportedAt: new Date().toISOString(), games: loadHistory() }, null, 1)
}

// ── Profiles ────────────────────────────────────────────────────────────────

export const isPlaceholder = (name: string) => !name.trim() || /^player \d$/i.test(name.trim())

export interface Profile {
  name: string
  games: number
  wins: number
  losses: number
  /** Last results, newest last: true = won. */
  form: boolean[]
  x01: {
    matches: number
    avg: number | null
    bestAvg: number | null
    first9: number | null
    coPct: number | null
    t180: number
    t140: number
    t100: number
    /** Average per match, oldest first (for the trend line). */
    trend: number[]
  }
  cricket: { matches: number; wins: number }
  best: { atc: number | null; shanghai: number | null; bobs27: number | null }
  opponents: { name: string; won: number; lost: number }[]
  recent: GameRecord[]
}

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d

export function profileOf(name: string, history = loadHistory()): Profile {
  const mine = history.filter((g) => g.players.some((p) => p.name === name))
  const decided = mine.filter((g) => g.winner !== null && g.players.length > 1)
  const x = mine.filter((g) => g.kind === 'x01')
  const lines = x.map((g) => g.players.find((p) => p.name === name)!)
  const sum = (k: keyof PlayerLine) => lines.reduce((s, l) => s + ((l[k] as number) ?? 0), 0)
  const avgs = lines.map((l) => l.avg).filter((a): a is number => a != null)
  const f9 = lines.map((l) => l.first9).filter((a): a is number => a != null)
  const att = sum('attempts')

  const opp = new Map<string, { won: number; lost: number }>()
  for (const g of decided) {
    for (const p of g.players) {
      if (p.name === name || isPlaceholder(p.name)) continue
      const o = opp.get(p.name) ?? { won: 0, lost: 0 }
      if (g.winner === name) o.won++
      else if (g.winner === p.name) o.lost++
      opp.set(p.name, o)
    }
  }
  const bestOf = (kind: GameKind, lowIsBest = false) => {
    const s = mine.filter((g) => g.kind === kind).map((g) => g.players.find((p) => p.name === name)?.score).filter((v): v is number => v != null)
    return s.length ? (lowIsBest ? Math.min(...s) : Math.max(...s)) : null
  }

  return {
    name,
    games: mine.length,
    wins: decided.filter((g) => g.winner === name).length,
    losses: decided.filter((g) => g.winner !== name).length,
    form: decided.slice(-8).map((g) => g.winner === name),
    x01: {
      matches: x.length,
      avg: avgs.length ? round(avgs.reduce((a, b) => a + b, 0) / avgs.length, 2) : null,
      bestAvg: avgs.length ? Math.max(...avgs) : null,
      first9: f9.length ? round(f9.reduce((a, b) => a + b, 0) / f9.length, 2) : null,
      coPct: att ? round((sum('checkouts') / att) * 100) : null,
      t180: sum('t180'),
      t140: sum('t140'),
      t100: sum('t100'),
      trend: avgs,
    },
    cricket: {
      matches: mine.filter((g) => g.kind === 'cricket').length,
      wins: mine.filter((g) => g.kind === 'cricket' && g.winner === name).length,
    },
    best: { atc: bestOf('atc', true), shanghai: bestOf('shanghai'), bobs27: bestOf('bobs27') },
    opponents: [...opp].map(([n, o]) => ({ name: n, ...o })).sort((a, b) => b.won + b.lost - (a.won + a.lost)),
    recent: [...mine].reverse().slice(0, 15),
  }
}

export function allPlayers(history = loadHistory()): string[] {
  const count = new Map<string, number>()
  for (const g of history) for (const p of g.players) if (!isPlaceholder(p.name)) count.set(p.name, (count.get(p.name) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1]).map(([n]) => n)
}
