import { describe, expect, it } from 'vitest'
import { parseChampionship, parseTeam } from './championship'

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

  it('orders rounds from the final back to the first round', () => {
    expect(rounds.map((r) => r.name)).toEqual(['Final', 'Semi-finals', 'Quarter-finals', 'Round 2', 'First round'])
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
    const final = rounds[0].matches[0]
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
