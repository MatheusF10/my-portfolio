import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AvatarTraits } from '../../../content/schemas'
import { cn } from '../../../lib/utils'
import { smileOnClicks } from '../behavior/avatarEvents'
import { rememberSlowDevice, staticReason } from './capability'
import { StaticAvatar } from './StaticAvatar'

const loadCanvas = () => import('./AvatarCanvas')
const AvatarCanvas = lazy(loadCanvas)

const FADE_MS = 500

/** Any 3D/WebGL/chunk-load failure degrades to the static avatar instead of crashing the page. */
class AvatarErrorBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error('Avatar 3D failed, using static fallback', error)
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * The still is always painted first. The 3D scene is built behind it and only faded in once its shaders are compiled
 * and it has drawn a few frames, so the swap is invisible and the animation never stalls.
 * `onStaticChange` reports whether the still is what stays on screen (no 3D on this device).
 */
export function AvatarView({
  traits,
  className,
  onStaticChange,
}: {
  traits: AvatarTraits
  className?: string
  onStaticChange?: (isStatic: boolean) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  // Static unless the device passes the hardware heuristics; the FPS probe can still demote it.
  const [use3d, setUse3d] = useState(() => staticReason() === null)
  const [ready, setReady] = useState(false)
  const [stillGone, setStillGone] = useState(false)
  const demote = useCallback(() => {
    rememberSlowDevice()
    setUse3d(false)
  }, [])
  const fail = useCallback(() => setUse3d(false), [])
  const onReady = useCallback(() => setReady(true), [])

  useEffect(() => onStaticChange?.(!use3d), [use3d, onStaticChange])
  // The avatar smiles when the visitor clicks a link or button anywhere on the page.
  useEffect(() => smileOnClicks(), [])

  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  // Build the 3D scene right away, behind the still: the entry animation only moves transform/opacity,
  // which the compositor keeps running while the main thread is busy. Fetch the chunk even before React asks.
  useEffect(() => {
    if (use3d) loadCanvas().catch(() => {}) // a failed fetch resurfaces through lazy() and the error boundary
  }, [use3d])

  // Once the 3D avatar has faded in over the still, drop the still (it would ghost behind the idle bob).
  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => setStillGone(true), FADE_MS + 50)
    return () => clearTimeout(timer)
  }, [ready])

  return (
    <div
      ref={ref}
      className={cn('relative aspect-square w-full overflow-hidden rounded-3xl bg-[#c3c8f0]', className)}
      data-testid="avatar"
    >
      {(!use3d || !stillGone) && <StaticAvatar />}
      {use3d && (
        <div
          className="absolute inset-0 transition-opacity ease-out"
          style={{ opacity: ready ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
        >
          <AvatarErrorBoundary onError={fail}>
            <Suspense fallback={null}>
              <AvatarCanvas traits={traits} active={visible} onSlow={demote} onReady={onReady} />
            </Suspense>
          </AvatarErrorBoundary>
        </div>
      )}
    </div>
  )
}
