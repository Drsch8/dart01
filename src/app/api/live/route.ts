import { NextResponse } from 'next/server'
import { loadChampionship } from '@/lib/championship'
import { liveState } from '@/lib/live'

export const dynamic = 'force-dynamic'

const who = (m: { a: { name: string } | null; b: { name: string } | null } | null) =>
  m ? `${m.a?.name ?? 'TBD'} vs ${m.b?.name ?? 'TBD'}` : null

/** A one-line Worlds status for the Apps hub (another site), e.g. "Live: A vs B". */
export async function GET() {
  const data = await loadChampionship()
  const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' }
  if (!data) return NextResponse.json({ line: null }, { headers })
  const s = liveState(data.days)
  const line = s.live
    ? `Live: ${who(s.live)}`
    : s.next && s.session
      ? `Next${s.session.time ? ` ${s.session.time}` : ''}: ${who(s.next)}`
      : data.champion
        ? `World Champion: ${data.champion}`
        : `Worlds: ${data.played}/${data.total} played`
  return NextResponse.json({ line, played: data.played, total: data.total }, { headers })
}
