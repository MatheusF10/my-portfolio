import { describe, expect, it } from 'vitest'
import { BEARD_MOUTH_SCALE, CLOSED, makeMouthGeometry, MOUTH, mouthShape } from './mouth'

describe('mouth', () => {
  for (const k of [1, BEARD_MOUTH_SCALE]) {
    it(`morphs every part between matching open and closed shapes (k = ${k})`, () => {
      const parts = makeMouthGeometry(k)
      for (const [name, g] of Object.entries(parts)) {
        const pos = g.getAttribute('position')
        const [closed] = g.morphAttributes.position ?? []
        const [closedNormal] = g.morphAttributes.normal ?? []
        expect(closed, name).toBeDefined()
        expect(closed.count, name).toBe(pos.count)
        expect(closedNormal.count, name).toBe(pos.count)
        // a real difference between the two states
        let moved = 0
        for (let i = 0; i < pos.count; i++) moved = Math.max(moved, Math.abs(pos.getY(i) - closed.getY(i)))
        expect(moved, name).toBeGreaterThan(0.001)
      }
    })
  }

  it('closes to a thin line on the same top edge', () => {
    const c = mouthShape(1, CLOSED)
    const o = mouthShape(1)
    expect(c.ht + c.hb).toBeLessThanOrEqual(0.005)
    expect(c.y0 + c.ht).toBeCloseTo(MOUTH.top)
    expect(o.y0 + o.ht).toBeCloseTo(MOUTH.top)
  })
})
