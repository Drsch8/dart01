/**
 * PDC World Darts Championship knockout results, read from English Wikipedia.
 *
 * The championship page keeps the whole draw as bracket templates: eight
 * "Section" brackets holding rounds one to four, and a "Finals" bracket with
 * the quarter-finals, semi-finals and final. Volunteers update it within
 * minutes of each match, so it works as a free, live results feed.
 *
 * Everything here is plain parsing of the page's wikitext — no HTML scraping —
 * and it tolerates the page's usual variations: `{{PDCFlag|Name|avg=…}}`,
 * `{{#invoke:DartsRankings|PDCFlag|Name|…}}`, `txt=Name`, wiki links and bold.
 */

export interface Player {
  name: string
  /** "1"–"32", "Q" for an international qualifier, or null. */
  seed: string | null
  /** Three-dart average in this match, when played. */
  avg: number | null
  /** Sets won, when played. */
  score: number | null
}

export interface Match {
  a: Player | null
  b: Player | null
  /** 0 for a, 1 for b, null if not decided yet. */
  winner: 0 | 1 | null
  /** Decided without being played (opponent withdrew or was disqualified). */
  walkover: boolean
}

export interface Round {
  name: string
  /** "best of 5 sets", when the page says. */
  format: string | null
  /** "11–19 December", when the page says. */
  dates: string | null
  matches: Match[]
}

/** A match as the order of play lists it: numbered, with its round. */
export interface ScheduledMatch extends Match {
  no: number
  /** "First round" … "Final", when known. */
  round: string | null
  /** Legs won in each set played, as [player a, player b]. */
  sets: [number, number][]
}

export interface Session {
  /** "Afternoon session". */
  name: string
  /** "12:30 GMT". */
  time: string | null
  matches: ScheduledMatch[]
}

export interface Day {
  /** YYYY-MM-DD. */
  date: string
  sessions: Session[]
}

export interface Championship {
  title: string
  url: string
  edition: number
  /** In playing order: first round first, final last. */
  rounds: Round[]
  /** The order of play day by day, oldest first; empty when the page has none. */
  days: Day[]
  champion: string | null
  played: number
  total: number
  /** When the server last read Wikipedia (ms); absent for browser reads. */
  fetchedAt?: number
}

const API = 'https://en.wikipedia.org/w/api.php'
const pageTitle = (edition: number) => `${edition} PDC World Darts Championship`
export const pageUrl = (edition: number) =>
  `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle(edition).replace(/ /g, '_'))}`

/** Order rounds are shown in when they span several brackets. */
const ROUND_ORDER = ['First round', 'Second round', 'Third round', 'Fourth round', 'Quarter-finals', 'Semi-finals', 'Final']

// ── Wikitext helpers ────────────────────────────────────────────────────────

/** Remove references and comments, which can contain anything. */
function stripNoise(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
}

/** The template call starting at `start` (which points at "{{"), braces balanced. */
function balancedCall(text: string, start: number): string {
  let depth = 0
  for (let i = start; i < text.length - 1; i++) {
    if (text[i] === '{' && text[i + 1] === '{') {
      depth++
      i++
    } else if (text[i] === '}' && text[i + 1] === '}') {
      depth--
      i++
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return text.slice(start)
}

/** Split on "|" that are not inside nested {{…}} or [[…]]. */
export function splitTopLevel(body: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2)
    if (two === '{{' || two === '[[') {
      depth++
      current += two
      i++
    } else if ((two === '}}' || two === ']]') && depth > 0) {
      depth--
      current += two
      i++
    } else if (body[i] === '|' && depth === 0) {
      parts.push(current)
      current = ''
    } else {
      current += body[i]
    }
  }
  parts.push(current)
  return parts
}

function params(call: string): Map<string, string> {
  const inner = call.slice(2, -2)
  const map = new Map<string, string>()
  for (const part of splitTopLevel(inner).slice(1)) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    map.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim())
  }
  return map
}

/** Readable text from a bit of wikitext: links, bold, HTML and entities removed. */
function plain(text: string): string {
  return text
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&amp;/g, '&')
    .trim()
}

/** Player name and average from a team cell. */
export function parseTeam(cell: string): { name: string; avg: number | null } | null {
  let name = ''
  let avg: number | null = null

  const template = cell.match(/\{\{([\s\S]*)\}\}/)
  if (template) {
    const parts = splitTopLevel(template[1]).map((p) => p.trim())
    // {{#invoke:DartsRankings|PDCFlag|Name|…}} has two leading parts, {{PDCFlag|Name|…}} one.
    const positional = parts.filter((p) => !p.includes('='))
    const named = new Map(parts.filter((p) => p.includes('=')).map((p) => [p.slice(0, p.indexOf('=')).trim(), p.slice(p.indexOf('=') + 1).trim()]))
    const skip = positional[0]?.startsWith('#invoke') ? 2 : 1
    name = named.get('txt') || positional[skip] || ''
    const a = parseFloat(named.get('avg') ?? '')
    avg = Number.isFinite(a) ? a : null
  } else {
    name = cell
  }

  name = plain(name)
  return name ? { name, avg } : null
}

function parseScore(value: string | undefined): number | null {
  const n = parseInt(plain(value ?? ''), 10)
  return Number.isFinite(n) ? n : null
}

function parseRoundLabel(label: string | undefined): { name: string; format: string | null; dates: string | null } {
  const text = plain((label ?? '').replace(/\{\{nowrap\|(?:1=)?([\s\S]*)\}\}/, '$1'))
  const lines = text.split('\n').map((l) => l.replace(/[()]/g, '').trim()).filter(Boolean)
  return {
    name: lines[0] ?? '',
    format: lines.find((l) => /best of/i.test(l)) ?? null,
    dates: lines.find((l) => /\d/.test(l) && !/best of/i.test(l)) ?? null,
  }
}

/** Matches of one round in one bracket call. Parameters may be "team1" or "team01". */
function roundMatches(p: Map<string, string>, round: number): Match[] {
  const get = (field: string, slot: number) =>
    p.get(`RD${round}-${field}${slot}`) ?? p.get(`RD${round}-${field}${String(slot).padStart(2, '0')}`)

  const matches: Match[] = []
  for (let slot = 1; get('team', slot) !== undefined; slot += 2) {
    const player = (s: number): Player | null => {
      const team = parseTeam(get('team', s) ?? '')
      if (!team) return null
      const seed = plain(get('seed', s) ?? '')
      return { ...team, seed: seed && seed !== '0' ? seed : null, score: parseScore(get('score', s)) }
    }
    const a = player(slot)
    const b = player(slot + 1)
    let winner: Match['winner'] = null
    if (a?.score != null && b?.score != null && a.score !== b.score) winner = a.score > b.score ? 0 : 1
    // A walkover is written as "w/o" in the winner's score cell.
    const wo = (s: number) => /w\/o/i.test(get('score', s) ?? '')
    const walkover = wo(slot) || wo(slot + 1)
    if (walkover) winner = wo(slot) ? 0 : 1
    matches.push({ a, b, winner, walkover })
  }
  return matches
}

/** Every round of every bracket on the page, merged by round name. */
export function parseChampionship(wikitext: string): Round[] {
  const text = stripNoise(wikitext)
  const draw = text.search(/^==\s*Draw\s*==/m)
  const scope = draw >= 0 ? text.slice(draw) : text

  const byName = new Map<string, Round>()
  const opener = /\{\{\s*(?:#invoke:\s*bracket\s*\|\s*)?(\d+)TeamBracket/gi
  let m: RegExpExecArray | null
  while ((m = opener.exec(scope))) {
    const call = balancedCall(scope, m.index)
    opener.lastIndex = m.index + call.length
    const p = params(call)
    for (let round = 1; p.has(`RD${round}`) || p.has(`RD${round}-team1`) || p.has(`RD${round}-team01`); round++) {
      const label = parseRoundLabel(p.get(`RD${round}`))
      const name = label.name || `Round ${round}`
      const existing = byName.get(name)
      const matches = roundMatches(p, round)
      if (existing) existing.matches.push(...matches)
      else byName.set(name, { ...label, name, matches })
    }
  }

  const rank = (n: string) => {
    const i = ROUND_ORDER.findIndex((r) => r.toLowerCase() === n.toLowerCase())
    if (i >= 0) return i
    // A round without a label is named by its position in the bracket.
    const unnamed = n.match(/^Round (\d+)$/)
    return unnamed ? Number(unnamed[1]) - 1 : -1
  }
  return [...byName.values()].sort((x, y) => rank(x.name) - rank(y.name))
}

// ── Order of play ───────────────────────────────────────────────────────────

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const ROUND_CODES: Record<string, string> = {
  '1': 'First round', '2': 'Second round', '3': 'Third round', '4': 'Fourth round',
  QF: 'Quarter-finals', SF: 'Semi-finals', F: 'Final',
}

/** Split a table row on "||" outside nested {{…}} and [[…]]. */
function splitCells(line: string): string[] {
  const cells: string[] = []
  let depth = 0
  let current = ''
  for (let i = 0; i < line.length; i++) {
    const two = line.slice(i, i + 2)
    if (two === '{{' || two === '[[') { depth++; current += two; i++ }
    else if ((two === '}}' || two === ']]') && depth > 0) { depth--; current += two; i++ }
    else if (two === '||' && depth === 0) { cells.push(current); current = ''; i++ }
    else current += line[i]
  }
  cells.push(current)
  return cells
}

/** A cell without its leading attributes (`rowspan="4" | 1` → `1`). */
function cellContent(cell: string): string {
  const parts = splitTopLevel(cell)
  if (parts.length > 1 && /=/.test(parts[0]) && !/[{[]/.test(parts[0])) return parts.slice(1).join('|').trim()
  return cell.trim()
}

/** Name, average and bold (= winner) from a schedule cell, in either page style. */
function schedulePlayer(cell: string): { name: string; avg: number | null; bold: boolean } | null {
  const bold = /'''/.test(cell) || /\|\s*b\s*=\s*1/.test(cell)
  if (/PDCFlag/.test(cell)) {
    const team = parseTeam(cell.replace(/'''/g, ''))
    return team ? { ...team, bold } : null
  }
  // Older style: '''[[Luke Littler]]''' 106.02, maybe after a flag template.
  const text = plain(cell.replace(/\{\{[^{}]*\}\}/g, ''))
  if (!text) return null
  const avg = text.match(/\s(\d{2,3}\.\d{1,2})$/)
  const name = (avg ? text.slice(0, avg.index) : text).trim()
  return name ? { name, avg: avg ? parseFloat(avg[1]) : null, bold } : null
}

const pairKey = (a: string, b: string) => [a, b].map((n) => n.toLowerCase()).sort().join('|')

/**
 * The "Schedule" section: one collapsible box per day, one table per session,
 * one row per match. Rounds and seeds the table leaves out come from the draw.
 */
export function parseSchedule(wikitext: string, edition: number, rounds: Round[] = []): Day[] {
  const text = stripNoise(wikitext)
  const start = text.search(/^==\s*Schedule\s*==/m)
  if (start < 0) return []
  const rest = text.slice(start + 2)
  const end = rest.search(/^==[^=]/m)
  const section = end >= 0 ? rest.slice(0, end) : rest

  const roundOf = new Map<string, string>()
  const seedOf = new Map<string, string>()
  for (const r of rounds) {
    for (const m of r.matches) {
      if (m.a && m.b) roundOf.set(pairKey(m.a.name, m.b.name), r.name)
      for (const p of [m.a, m.b]) if (p?.seed) seedOf.set(p.name.toLowerCase(), p.seed)
    }
  }

  const days: Day[] = []
  const boxes = [...section.matchAll(/\{\{\s*hidden begin[^\n]*?title\s*=\s*([^|}\n]+)/gi)]
  boxes.forEach((box, i) => {
    const body = section.slice(box.index! + box[0].length, boxes[i + 1]?.index ?? section.length)
    const d = plain(box[1]).match(/(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?/)
    const month = d ? MONTHS.indexOf(d[2].toLowerCase()) : -1
    if (!d || month < 0) return
    // Titles sometimes leave out the year: December belongs to the year before the final.
    const year = d[3] ? Number(d[3]) : month >= 6 ? edition - 1 : edition
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${d[1].padStart(2, '0')}`

    const sessions: Session[] = []
    for (const table of body.split(/\n\{\|/).slice(1)) {
      const caption = plain(table.match(/^\|\+(.*)$/m)?.[1] ?? '')
      const cap = caption.match(/^(.*?)\s*\((.*)\)\s*$/)
      const session: Session = { name: (cap ? cap[1] : caption) || 'Session', time: cap ? cap[2] : null, matches: [] }
      let lastRound: string | null = null

      for (const line of table.split('\n')) {
        if (!/^\|(?![-+}])/.test(line)) continue
        const cells = splitCells(line.slice(1)).map(cellContent)
        const no = parseInt(plain(cells[0] ?? ''), 10)
        if (!Number.isFinite(no)) continue
        let idx = 1
        const code = plain(cells[1] ?? '').toUpperCase()
        if (/^(?:[1-4]|QF|SF|F)$/.test(code)) {
          lastRound = ROUND_CODES[code]
          idx = 2
        }
        const pa = schedulePlayer(cells[idx] ?? '')
        const pb = schedulePlayer(cells[idx + 2] ?? '')
        const scoreCell = cells[idx + 1] ?? ''
        const sc = scoreCell.match(/dart score\s*\|\s*(\d+)\s*\|\s*(\d+)/i)
        const walkover = /w\/o/i.test(scoreCell)
        const player = (p: typeof pa, score: number | null): Player | null =>
          p ? { name: p.name, avg: p.avg, score, seed: seedOf.get(p.name.toLowerCase()) ?? null } : null
        const a = player(pa, sc ? Number(sc[1]) : null)
        const b = player(pb, sc ? Number(sc[2]) : null)

        let winner: Match['winner'] = null
        if (sc && sc[1] !== sc[2]) winner = Number(sc[1]) > Number(sc[2]) ? 0 : 1
        if (walkover) winner = pb?.bold && !pa?.bold ? 1 : 0
        const round = lastRound ?? (a && b ? roundOf.get(pairKey(a.name, b.name)) ?? null : null)
        // The cells after player b hold one {{dart score|legs a|legs b}} per set.
        const sets: [number, number][] = []
        for (const cell of cells.slice(idx + 3)) {
          const leg = cell.match(/dart score\s*\|\s*(\d+)\s*\|\s*(\d+)/i)
          if (leg) sets.push([Number(leg[1]), Number(leg[2])])
        }
        session.matches.push({ no, round, a, b, winner, walkover, sets })
      }
      if (session.matches.length) sessions.push(session)
    }
    if (sessions.length) days.push({ date, sessions })
  })
  return days.sort((x, y) => x.date.localeCompare(y.date))
}

// ── Fetching ────────────────────────────────────────────────────────────────

/** The newest edition worth showing: from November on, next year's. */
export function newestEdition(now = new Date()): number {
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear()
}

/**
 * The API address for an edition's wikitext. `origin=*` lets a browser read it
 * directly (Wikipedia allows anonymous cross-origin reads).
 */
export function wikitextUrl(edition: number, fromBrowser = false): string {
  return (
    `${API}?action=parse&page=${encodeURIComponent(pageTitle(edition))}` +
    `&prop=wikitext&format=json&formatversion=2&redirects=1${fromBrowser ? '&origin=*' : ''}`
  )
}

/** Wikitext from an API response body, or null for a missing page. */
export function wikitextOf(body: unknown): string | null {
  return (body as { parse?: { wikitext?: string } })?.parse?.wikitext ?? null
}

/** The championship from a page's wikitext, or null when its draw is not out yet. */
export function buildChampionship(edition: number, wikitext: string, requireDraw = true): Championship | null {
  const rounds = parseChampionship(wikitext)
  const all = rounds.flatMap((r) => r.matches)
  const played = all.filter((x) => x.winner !== null).length
  if (requireDraw && played === 0 && !all.some((x) => x.a || x.b)) return null

  const final = rounds.find((r) => r.name.toLowerCase() === 'final')?.matches[0]
  const champion = final && final.winner !== null ? (final.winner === 0 ? final.a : final.b)?.name ?? null : null
  const days = parseSchedule(wikitext, edition, rounds)
  return { title: pageTitle(edition), url: pageUrl(edition), edition, rounds, days, champion, played, total: all.length }
}

/**
 * Wikitext per edition, kept in this server instance for a minute. Next's own
 * fetch cache is not used on purpose: it serves the stale copy to the first
 * visitor after a quiet spell (stale-while-revalidate), so opening the page in
 * the morning showed last night's results. If Wikipedia refuses (it
 * rate-limits busy shared addresses), the last good copy is used instead.
 */
const FRESH_MS = 60_000
const memo = new Map<number, { at: number; text: string }>()

async function fetchWikitext(edition: number): Promise<{ text: string; at: number } | null> {
  const hit = memo.get(edition)
  if (hit && Date.now() - hit.at < FRESH_MS) return hit
  try {
    const res = await fetch(wikitextUrl(edition), {
      headers: { 'User-Agent': 'darts-scorer-app/1.0 (results page)', 'Api-User-Agent': 'darts-scorer-app/1.0' },
      cache: 'no-store',
    })
    const text = res.ok ? wikitextOf(await res.json()) : null
    if (text) {
      const entry = { at: Date.now(), text }
      memo.set(edition, entry)
      return entry
    }
  } catch {
    // fall through to the last good copy
  }
  return hit ?? null
}

/**
 * The championship for an edition, named by the year its final is played
 * (the 2026/27 tournament is "2027"). Without one, the newest edition that
 * has a draw.
 *
 * Returns null when Wikipedia could not be read from the server (it rate-limits
 * busy shared addresses); the page then lets the browser try instead.
 */
/** True from the start of December before the final's year until mid-January. */
function isUnderway(year: number) {
  const now = new Date()
  return now >= new Date(Date.UTC(year - 1, 11, 1)) && now <= new Date(Date.UTC(year, 0, 15))
}

export async function loadChampionship(edition?: number): Promise<Championship | null> {
  const newest = newestEdition()
  const candidates = edition ? [edition] : [newest, newest - 1]
  for (const year of candidates) {
    const got = await fetchWikitext(year)
    if (!got) {
      // The current edition could not be read: let the browser try, rather
      // than silently falling back to last year's tournament.
      if (!edition && year === newest && isUnderway(year)) return null
      continue
    }
    const result = buildChampionship(year, got.text, !edition)
    if (result) return { ...result, fetchedAt: got.at }
  }
  return null
}
