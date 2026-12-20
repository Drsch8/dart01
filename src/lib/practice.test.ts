import { describe, expect, it } from 'vitest'
import { newPractice, throwDart, type Hit } from './practice'

const play = (s: ReturnType<typeof newPractice>, hits: Hit[]) => hits.reduce(throwDart, s)

describe('practice games', () => {
  it('around the clock: 21 hits in 21 darts', () => {
    const s = play(newPractice('atc', ['A']), Array(21).fill(1))
    expect(s.finished).toBe(true)
    expect(s.players[0].score).toBe(21)
  })

  it('shanghai wins at once', () => {
    let s = newPractice('shanghai', ['A', 'B'])
    s = play(s, [1, 2, 3])
    expect(s.finished).toBe(true)
    expect(s.winner).toBe('A')
  })

  it('shanghai scores target × multiplier and ends after the last round', () => {
    let s = newPractice('shanghai', ['A'], 2)
    s = play(s, [3, 0, 0, 2, 2, 0])
    expect(s.finished).toBe(true)
    expect(s.players[0].score).toBe(3 + 4 + 4)
  })

  it("bob's 27: a miss takes the double off, three misses on D1 leave 25", () => {
    let s = newPractice('bobs27', ['A'])
    s = play(s, [0, 0, 0])
    expect(s.players[0].score).toBe(25)
    s = play(s, [1, 1, 0])
    expect(s.players[0].score).toBe(25 + 8)
  })

  it("bob's 27: out at zero", () => {
    let s = newPractice('bobs27', ['A'])
    for (let i = 0; i < 5; i++) s = play(s, [0, 0, 0])
    // 27 - 2 - 4 - 6 - 8 - 10 < 0
    expect(s.players[0].out).toBe(true)
    expect(s.finished).toBe(true)
  })
})
