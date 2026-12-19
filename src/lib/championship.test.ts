import { describe, expect, it } from 'vitest'
import { parseChampionship, parseSchedule, parseTeam } from './championship'

const PAGE = `
Intro text {{8TeamBracket}} outside the draw is ignored.
==Draw==
===Finals===
{{#invoke:bracket|8TeamBracket
| RD1='''Quarter-finals'''<br />''(best of 9 sets)''<br />1 January
| RD2='''Semi-finals'''<br />''(best of 11 sets)''<br />2 January
| RD3='''Final'''<br />''(best of 13 sets)''<br />3 January
| RD1-seed1 = 1
| RD1-team1 = {{#invoke:DartsRankings|PDCFlag|Luke Littler|avg=100.04}}
| RD1-score1 = 5
| RD1-seed2 = &nbsp;
| RD1-team2 = {{#invoke:DartsRankings|PDCFlag|Krzysztof Ratajski|avg=96.75}}
| RD1-score2 = 0
| RD2-team1 = {{PDCFlag||avg=}}
| RD2-score1 =
| RD2-team2 = {{PDCFlag||avg=}}
| RD2-score2 =
| RD3-team1 = {{PDCFlag||avg=}}
| RD3-team2 = {{PDCFlag||avg=}}
}}
====Section 1====
{{#invoke:bracket|16TeamBracket
| RD1={{nowrap|1='''First round'''<br />''(best of 5 sets)''<br />11–19 December}}<br><ref name="x">{{cite web|title=a|b}}</ref>
| RD1-seed01 = Q
| RD1-team01 = {{PDCFlag|txt=Dawid Herberg|flag=POL|avg=74.10}}
| RD1-score01= 0
| RD1-seed02 = 17
| RD1-team02 = {{PDCFlag|Kevin Doets|avg=84.45}}
| RD1-score02= 3
| RD2-team01 = {{PDCFlag|Jonny Clayton|avg=}}
| RD2-score01= {{nowrap|'''[[Walkover|w/o]]'''}}
| RD2-team02 = {{PDCFlag|Dom Taylor|avg=}}
| RD2-score02= {{Efn|Taylor was ejected.}}
}}
`

describe('parseChampionship', () => {
  const rounds = parseChampionship(PAGE)

  it('orders rounds in playing order, final last', () => {
    expect(rounds.map((r) => r.name)).toEqual(['First round', 'Round 2', 'Quarter-finals', 'Semi-finals', 'Final'])
  })

  it('reads players, seeds, averages, scores and winners', () => {
    const qf = rounds.find((r) => r.name === 'Quarter-finals')!
    expect(qf.format).toBe('best of 9 sets')
    expect(qf.dates).toBe('1 January')
    expect(qf.matches[0]).toEqual({
      a: { name: 'Luke Littler', seed: '1', avg: 100.04, score: 5 },
      b: { name: 'Krzysztof Ratajski', seed: null, avg: 96.75, score: 0 },
      winner: 0,
      walkover: false,
    })
  })

  it('handles zero-padded slots, txt= names and the second player winning', () => {
    const r1 = rounds.find((r) => r.name === 'First round')!
    expect(r1.dates).toBe('11–19 December')
    expect(r1.matches[0].a?.name).toBe('Dawid Herberg')
    expect(r1.matches[0].winner).toBe(1)
  })

  it('treats empty slots as not yet decided', () => {
    const final = rounds.find((r) => r.name === 'Final')!.matches[0]
    expect(final).toEqual({ a: null, b: null, winner: null, walkover: false })
  })

  it('recognises walkovers', () => {
    const wo = rounds.find((r) => r.name === 'Round 2')!.matches[0]
    expect(wo.walkover).toBe(true)
    expect(wo.winner).toBe(0)
  })
})

describe('parseTeam', () => {
  it('reads plain wiki links too', () => {
    expect(parseTeam("'''[[Luke Humphries (darts player)|Luke Humphries]]'''")).toEqual({ name: 'Luke Humphries', avg: null })
  })
})

const SCHEDULE_NEW = `
==Schedule==
Intro.
{{hidden begin|expanded=yes|titlestyle=text-align:center;|title=Friday, 11 December 2026}}
{| class="wikitable" style="text-align: center;"
|+ '''Evening session (19:00 [[Greenwich Mean Time|GMT]])'''
! Match no. !! Round !! Player 1 !! Score !! Player 2
|-
| '''01''' || rowspan="2" | 1 || {{PDCFlag|Joe Cullen|avg=96.96|b=1}} || {{dart score|3|1}} || {{PDCFlag|Tommy Morris|avg=91.54}} || {{dart score|3|2}}
|-
| '''02''' || {{PDCFlag|Cameron Menzies|avg=88.57}} || {{dart score|0|3}} || {{PDCFlag|Jack Drayton|avg=89.84|b=1}} || {{n/a}}
|}
{{hidden end}}

{{hidden begin|expanded=yes|title=Sunday, 3 January 2027}}
{| class="wikitable"
|+ '''Evening session (19:00 [[Greenwich Mean Time|GMT]])'''
|-
| '''127''' || F || style="text-align:center;" |  ||  || style="text-align:center;" |  ||  ||
|}
{{hidden end}}

==Draw==
`

const SCHEDULE_OLD = `
==Schedule==
{{hidden begin|expanded=yes|title=Saturday, 3 January}}
{| class="wikitable"
|+ '''Evening session (20:00 [[Greenwich Mean Time|GMT]])'''
|- style=text-align:center;
| 72 || '''[[Jonny Clayton]]'''  || [[Walkover|w/o]]  || [[Dom Taylor]] ||  colspan=5{{n/a}}
|- style=text-align:center;
| 127 || F || '''[[Luke Littler]]''' 106.02 || {{dart score|7|1}} || [[Gian van Veen]] 99.94 || {{dart score|2|3}}
|}{{hidden end}}
==Draw==
`

describe('parseSchedule', () => {
  it('reads days, sessions, rounds, players and scores', () => {
    const days = parseSchedule(SCHEDULE_NEW, 2027)
    expect(days.map((d) => d.date)).toEqual(['2026-12-11', '2027-01-03'])
    const s = days[0].sessions[0]
    expect(s).toMatchObject({ name: 'Evening session', time: '19:00 GMT' })
    expect(s.matches.map((m) => [m.no, m.round, m.winner])).toEqual([[1, 'First round', 0], [2, 'First round', 1]])
    expect(s.matches[0].a).toEqual({ name: 'Joe Cullen', avg: 96.96, score: 3, seed: null })
    expect(s.matches[0].sets).toEqual([[3, 2]])
    expect(s.matches[1].sets).toEqual([])
    expect(days[1].sessions[0].matches[0]).toMatchObject({ no: 127, round: 'Final', a: null, b: null, winner: null })
  })

  it('reads the older style, fills the year in and takes rounds and seeds from the draw', () => {
    const days = parseSchedule(SCHEDULE_OLD, 2026, parseChampionship(PAGE))
    expect(days[0].date).toBe('2026-01-03')
    const [wo, final] = days[0].sessions[0].matches
    expect(wo).toMatchObject({ no: 72, round: 'Round 2', walkover: true, winner: 0 })
    expect(final).toMatchObject({ round: 'Final', winner: 0 })
    expect(final.a).toEqual({ name: 'Luke Littler', avg: 106.02, score: 7, seed: '1' })
    expect(final.b?.name).toBe('Gian van Veen')
    expect(final.sets).toEqual([[2, 3]])
    expect(wo.sets).toEqual([])
  })
})
