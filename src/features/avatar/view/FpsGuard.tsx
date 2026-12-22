import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'

const WARMUP_FRAMES = 20 // shader compilation and texture upload make the first frames unrepresentative
const SAMPLE_FRAMES = 60
const SLOW_FRAME_S = 1 / 24 // slower than ~24 fps counts as a slow frame
const MAX_SLOW_RATIO = 0.5

/**
 * Samples real frame times right after mount. If most frames are slow the device can't sustain the
 * 3D avatar, so `onSlow` fires once and the caller swaps in the static image.
 */
export function FpsGuard({ onSlow }: { onSlow: () => void }) {
  const state = useRef({ frames: 0, slow: 0, done: false })

  useFrame((_, delta) => {
    const s = state.current
    if (s.done) return
    s.frames++
    if (s.frames <= WARMUP_FRAMES) return
    if (delta > 0.5) return // tab was backgrounded; not a rendering cost
    if (delta > SLOW_FRAME_S) s.slow++
    if (s.frames - WARMUP_FRAMES >= SAMPLE_FRAMES) {
      s.done = true
      if (s.slow / SAMPLE_FRAMES > MAX_SLOW_RATIO) onSlow()
    }
  })

  return null
}
