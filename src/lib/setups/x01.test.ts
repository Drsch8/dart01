import { describe, it, expect } from 'vitest'
import { demoMatch } from './x01'

describe('demo match', () => {
  it('has one leg each and a third in progress', () => {
    const m = demoMatch()
    expect(m.game.legs).toEqual([1, 1])
    expect(m.legStarts.length).toBe(3)
    expect(m.winner).toBeNull()
    expect(m.pending).toBeNull()
    expect(m.game.current).toBe(0)
    expect(m.game.scores).toEqual([501 - 140 - 60 - 81, 501 - 85 - 100 - 60])
  })
})
