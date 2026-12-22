import { describe, expect, it } from 'vitest'
import { createExpressions, TIMING, type Face } from './expressions'

/** Deterministic rng (LCG) so timing tests are reproducible. */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

/** Samples at 60 fps from `from` to `to`, calling `at` for scheduled triggers. */
function run(e: ReturnType<typeof createExpressions>, from: number, to: number, at: (t: number) => void = () => {}) {
  const frames: { t: number; face: Face }[] = []
  for (let t = from; t <= to + 1e-9; t += 1 / 60) {
    at(t)
    frames.push({ t, face: e.sample(t) })
  }
  return frames
}

/** Start times of smiles (mouth crossing half open) and winks (one eye shut, the other open). */
function expressionStarts(frames: { t: number; face: Face }[]) {
  const starts: number[] = []
  let smiling = false
  let winking = false
  for (const { t, face } of frames) {
    const s = face.open > 0.5
    const [l, r] = face.lids
    const w = Math.min(l, r) < 0.3 && Math.max(l, r) > 0.7
    if ((s && !smiling) || (w && !winking)) starts.push(t)
    smiling = s
    winking = w
  }
  return starts
}

describe('expressions', () => {
  it('rests with a closed mouth', () => {
    const e = createExpressions(seeded(1))
    // before any spontaneous expression can happen
    for (const { face } of run(e, 0, TIMING.idleEvery[0] - 0.1)) expect(face.open).toBe(0)
  })

  it('opens into a smile, holds, and closes again', () => {
    const e = createExpressions(seeded(2))
    e.sample(0)
    e.trigger('smile', 0.1)
    const frames = run(e, 0.1, 3)
    const at = (t: number) => frames.find((f) => f.t >= t)!.face.open
    expect(at(0.15)).toBeLessThan(0.6) // eases in, no pop
    expect(at(0.45)).toBeGreaterThan(0.9)
    expect(at(0.1 + TIMING.hold.smile - 0.05)).toBeGreaterThan(0.9)
    expect(at(0.1 + TIMING.hold.smile + 0.5)).toBeLessThan(0.05)
  })

  it('keeps smiling through repeated clicks instead of restarting', () => {
    const e = createExpressions(seeded(3))
    const clicks = [0, 0.5, 1, 1.5]
    const frames = run(e, 0, 4, (t) => {
      for (const c of clicks) if (Math.abs(t - c) < 1 / 120) e.trigger('smile', t)
    })
    for (const { t, face } of frames) if (t > 0.4 && t < 1.5 + TIMING.hold.smile) expect(face.open).toBeGreaterThan(0.9)
    expect(frames.at(-1)!.face.open).toBeLessThan(0.05)
  })

  it('winks one eye while the other stays open', () => {
    const e = createExpressions(seeded(4))
    e.sample(0)
    e.trigger('wink', 0.2)
    const frames = run(e, 0.2, 0.2 + TIMING.wink + 0.1)
    const shut = Math.min(...frames.map((f) => Math.min(...f.face.lids)))
    expect(shut).toBeLessThan(0.2)
    for (const { face } of frames) expect(Math.max(...face.lids)).toBeGreaterThan(0.8)
    expect(Math.min(...frames.at(-1)!.face.lids)).toBeGreaterThan(0.95)
  })

  for (const seed of [5, 6, 7, 8, 9]) {
    it(`smiles or winks on its own, spaced out (seed ${seed})`, () => {
      const e = createExpressions(seeded(seed))
      const starts = expressionStarts(run(e, 0, 30))
      expect(starts.length).toBeGreaterThanOrEqual(1)
      for (let i = 1; i < starts.length; i++) expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(6)
    })
  }

  it('blinks both eyes at irregular intervals, never during a wink', () => {
    const e = createExpressions(seeded(10))
    const frames = run(e, 0, 20, (t) => {
      if (Math.abs(t - 3) < 1 / 120) e.trigger('wink', t)
    })
    const blinks: number[] = []
    let shut = false
    for (const { t, face } of frames) {
      const both = Math.max(...face.lids) < 0.4
      if (both && !shut) blinks.push(t)
      shut = both
    }
    expect(blinks.length).toBeGreaterThanOrEqual(3)
    const gaps = blinks.slice(1).map((b, i) => +(b - blinks[i]).toFixed(2))
    expect(new Set(gaps).size).toBeGreaterThan(1)
    for (const b of blinks) expect(b < 3 || b > 3 + TIMING.wink).toBe(true)
  })

  it('does not greet again within the cooldown', () => {
    const e = createExpressions(seeded(11))
    const frames = run(e, 0, 3.5, (t) => {
      for (const g of [0.1, 1, 2]) if (Math.abs(t - g) < 1 / 120) e.trigger('greet', t)
    })
    expect(expressionStarts(frames)).toHaveLength(1)
  })

  it('does not play a burst of expressions after a long pause', () => {
    const e = createExpressions(seeded(12))
    run(e, 0, 1)
    // e.g. the render loop was paused while the avatar was off-screen
    const frames = run(e, 120, 125)
    expect(expressionStarts(frames).length).toBeLessThanOrEqual(1)
  })
})
