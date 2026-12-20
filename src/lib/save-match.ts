import type { GameConfig, PlayerStats } from '@/types/game'
import { recordGame, type PlayerLine } from './history'

export interface MatchPayload {
  config: GameConfig
  winner: string
  sets: [number, number]
  allStats: Record<string, PlayerStats>
}

/**
 * Saves a completed match by POSTing to /api/save-match (server-side handler).
 * Keeps Supabase entirely off the client bundle.
 * Silently no-ops if the server isn't configured.
 */
function line(name: string, st: PlayerStats | undefined): PlayerLine {
  if (!st) return { name }
  const r = (n: number) => Math.round(n * 100) / 100
  return {
    name,
    avg: st.darts ? r((st.scored / st.darts) * 3) : null,
    first9: st.first9darts ? r((st.first9scored / st.first9darts) * 3) : null,
    coPct: st.attempts ? r((st.checkouts / st.attempts) * 100) : null,
    checkouts: st.checkouts, attempts: st.attempts, legs: st.legs, darts: st.darts,
    t180: st.ton80, t140: st.ton40, t100: st.tons,
  }
}

export async function saveMatch(payload: MatchPayload): Promise<void> {
  const { config, winner, sets, allStats } = payload
  const bySets = config.setsToWin > 1
  const legs: [number, number] = [allStats[config.p1]?.legs ?? 0, allStats[config.p2]?.legs ?? 0]
  recordGame({
    id: `x01-${Date.now()}`,
    kind: 'x01',
    playedAt: new Date().toISOString(),
    label: `${config.startScore} · ${bySets ? `first to ${config.setsToWin} sets` : `first to ${config.legsToWin} legs`}`,
    players: [line(config.p1, allStats[config.p1]), line(config.p2, allStats[config.p2])],
    winner,
    result: bySets ? `${sets[0]}–${sets[1]}` : `${legs[0]}–${legs[1]}`,
  })
  try {
    await fetch('/api/save-match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch (err) {
    console.error('[saveMatch]', err)
  }
}
