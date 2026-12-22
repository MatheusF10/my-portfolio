/**
 * The avatar's facial expressions over time: a closed-mouth resting face, a smile, a one-eye
 * wink, irregular blinks and the odd spontaneous smile or wink. Pure and three.js-free: feed it
 * the clock and read back how open the mouth is and how open each eye is.
 */

/** `smile`: the visitor activated something. `greet`: the avatar arrived somewhere new. */
export type Trigger = 'smile' | 'wink' | 'greet'

export interface Face {
  /** 0 closed mouth, 1 open smile. */
  open: number
  /** Vertical scale of each eye (1 open, ~0.1 shut), for the eyes at -x and +x. */
  lids: [number, number]
}

export const TIMING = {
  /** How long a smile holds after its last trigger, by what triggered it. */
  hold: { smile: 1.1, greet: 1.4, idle: 1.8 },
  /** Rate (1/s) at which the mouth eases towards open or closed: ~0.25 s to 95 %. */
  ease: 12,
  wink: 0.42,
  blink: 0.16,
  /** Seconds between blinks. */
  blinkEvery: [2.5, 6] as const,
  /** Seconds between spontaneous expressions. */
  idleEvery: [8, 20] as const,
  /** A spontaneous expression waits this long after any other expression. */
  idleQuiet: 4,
  /** Minimum seconds between two arrival greetings. */
  greetCooldown: 4,
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

/** Closed amount of a winking eye over the wink (p in 0..1): quick shut, short hold, reopen. */
const winkCurve = (p: number) => (p < 0.3 ? smooth(0, 0.3, p) : 1 - smooth(0.6, 1, p))

export function createExpressions(rng: () => number = Math.random) {
  const between = ([a, b]: readonly [number, number]) => a + (b - a) * rng()
  let last: number | null = null
  let open = 0
  let smileUntil = -Infinity
  let wink: { side: 0 | 1; start: number } | null = null
  let blinkStart = -Infinity
  let nextBlink = 0
  let nextIdle = 0
  let lastExpression = -Infinity
  let lastGreet = -Infinity

  const winking = (t: number) => wink !== null && t < wink.start + TIMING.wink

  function smile(t: number, hold: number) {
    smileUntil = Math.max(smileUntil, t + hold)
    lastExpression = t
  }

  function startWink(t: number) {
    if (winking(t)) return
    wink = { side: rng() < 0.5 ? 0 : 1, start: t }
    lastExpression = t
  }

  /** Eases the mouth up to `t` towards what was asked so far. */
  function advance(t: number) {
    const dt = Math.min(1, Math.max(0, t - (last ?? t)))
    last = Math.max(t, last ?? t)
    open += ((t < smileUntil ? 1 : 0) - open) * (1 - Math.exp(-TIMING.ease * dt))
  }

  function begin(t: number) {
    last = t
    nextBlink = t + between(TIMING.blinkEvery)
    nextIdle = t + between(TIMING.idleEvery)
  }

  return {
    /** React to something at time `t` (seconds, same clock as `sample`). */
    trigger(kind: Trigger, t: number) {
      if (last === null) begin(t)
      advance(t)
      if (kind === 'smile') smile(t, TIMING.hold.smile)
      else if (kind === 'wink') startWink(t)
      else {
        if (t - lastGreet < TIMING.greetCooldown) return
        lastGreet = t
        if (rng() < 0.5) startWink(t)
        else smile(t, TIMING.hold.greet)
      }
    },

    /** The face at time `t`. Call it once per frame with a non-decreasing `t`. */
    sample(t: number): Face {
      if (last === null) begin(t)

      // Spontaneous expression, held back while another one is recent.
      if (t >= nextIdle) {
        if (t - lastExpression < TIMING.idleQuiet) nextIdle = lastExpression + TIMING.idleQuiet
        else {
          if (rng() < 0.5) smile(t, TIMING.hold.idle)
          else startWink(t)
          nextIdle = t + between(TIMING.idleEvery)
        }
      }

      // Blink, never during a wink.
      if (t >= nextBlink) {
        if (winking(t)) nextBlink = wink!.start + TIMING.wink + 0.4
        else {
          blinkStart = t
          nextBlink = t + between(TIMING.blinkEvery)
        }
      }

      advance(t)

      const blinkP = (t - blinkStart) / TIMING.blink
      const blink = blinkP >= 0 && blinkP < 1 ? Math.sin(Math.PI * blinkP) : 0
      // a smile lifts the cheeks a little: smiling eyes
      const base = (1 - 0.9 * blink) * (1 - 0.12 * open)
      const lids: [number, number] = [base, base]
      if (wink && winking(t)) lids[wink.side] *= 1 - 0.92 * winkCurve((t - wink.start) / TIMING.wink)
      return { open, lids }
    },
  }
}

export type Expressions = ReturnType<typeof createExpressions>
