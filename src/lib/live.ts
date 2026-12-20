import type { Day, ScheduledMatch, Session } from './championship'

/**
 * Which matches are on the board right now. Wikipedia has no live feed, so
 * this follows the order of play: in a session that has started, the first
 * match without a winner is being played and the one after it is next.
 * Sessions are timed in GMT, which is also UTC.
 */
export interface LiveState {
  live: ScheduledMatch | null
  next: ScheduledMatch | null
  /** The session `live` belongs to, or the next one today when none is on. */
  session: Session | null
  /** Whether a session is under way, so the page should refresh often. */
  running: boolean
}

const SESSION_HOURS = 6

function startOf(date: string, time: string | null): number | null {
  const m = time?.match(/(\d{1,2})[:.](\d{2})/)
  return m ? Date.parse(`${date}T${m[1].padStart(2, '0')}:${m[2]}:00Z`) : null
}

export function liveState(days: Day[], now = Date.now()): LiveState {
  const today = new Date(now).toISOString().slice(0, 10)
  const day = days.find((d) => d.date === today)
  const none: LiveState = { live: null, next: null, session: null, running: false }
  if (!day) return none

  for (const s of day.sessions) {
    const start = startOf(day.date, s.time)
    const open = s.matches.filter((m) => m.winner === null)
    if (start === null || open.length === 0) continue
    if (now < start) return { live: null, next: open[0], session: s, running: false }
    if (now < start + SESSION_HOURS * 3600_000) {
      return { live: open[0], next: open[1] ?? null, session: s, running: true }
    }
  }
  return none
}
