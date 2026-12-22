import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type TransitionEvent,
} from 'react'
import type { AvatarTraits } from '../../../content/schemas'
import { cn } from '../../../lib/utils'
import { emitAvatarEvent } from '../behavior/avatarEvents'
import { AvatarView } from './AvatarView'

/**
 * One avatar that accompanies the visitor down the home page. Each section places an
 * `AvatarAnchor` (an empty box that reserves the avatar's room); the companion docks the single
 * avatar on the anchor of the section in the middle of the viewport and flies it to the next one.
 *
 * The stage is absolutely positioned in the wrapper, so a docked avatar scrolls with the page with
 * no JS. A flight is FLIP: the stage's box jumps to the new anchor once (one canvas resize) and an
 * inverse transform, transitioned away, carries it there on the compositor.
 */

type Variant = 'hero' | 'section'
interface Anchor {
  el: HTMLElement
  /** Its section (marked `data-avatar-section`): crossing the middle of the viewport makes it current. */
  section: Element
  variant: Variant
}

const AnchorsContext = createContext<((id: string, anchor: Anchor | null) => void) | null>(null)
/** The anchor the avatar is docked at (or flying to). */
const DockedContext = createContext<string | null>(null)

const FLY_MS = 750
/** The current section is the one crossing this band in the middle of the viewport. */
const MIDDLE_BAND = '-45% 0px -45% 0px'
/**
 * The avatar only moves once a section has stayed the current one for this long, so the heading is
 * not pushed around while the visitor is still scrolling past it.
 */
const DWELL_MS = 800
/** Changes of section right after load (deep links, scroll restoration) dock without flying. */
const SETTLE_MS = 800

const looks: Record<Variant, string> = {
  hero: 'overflow-visible rounded-none bg-transparent [mask-image:linear-gradient(to_bottom,black_70%,transparent_96%)]',
  section: 'rounded-full bg-surface-strong ring-1 ring-border',
}

/**
 * The avatar's place in a section; mark the section's root with `data-avatar-section`. A section
 * anchor takes no width until the avatar comes: then it opens, pushing the heading beside it to the
 * right while the avatar flies in, and closes again when the avatar leaves. Its height never
 * changes, so nothing below it moves. `inline={false}` is for a heading centred under the anchor:
 * there is nothing beside it to push, so it keeps its room like the hero's (an opening anchor
 * would drift sideways as it grows from the centre, and the avatar would land off-centre).
 * Renders nothing outside an `AvatarCompanion`.
 */
export function AvatarAnchor({ id, variant = 'section', inline = true }: { id: string; variant?: Variant; inline?: boolean }) {
  const register = useContext(AnchorsContext)
  const docked = useContext(DockedContext)
  const open = variant === 'hero' || !inline || docked === id
  // the measured slot: the avatar's final box, already in place while the anchor opens
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!register || !el) return
    register(id, { el, section: el.closest('[data-avatar-section]') ?? el, variant })
    return () => register(id, null)
  }, [register, id, variant])
  if (!register) return null
  return (
    <div
      aria-hidden
      data-avatar-anchor={id}
      data-open={open || undefined}
      className={cn(
        // Only `width` animates (the gap to the heading is part of it, not a margin): one layout
        // property per frame instead of three, and a single transitionend.
        'relative shrink-0 transition-[width] duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none',
        variant === 'hero'
          ? 'aspect-square w-full'
          : !inline
            ? 'size-20 sm:size-28'
            : cn('h-20 sm:h-28', open ? 'w-24 sm:w-34' : 'w-0'),
      )}
    >
      <div ref={ref} className={cn('absolute top-0 left-0', variant === 'hero' ? 'size-full' : 'size-20 sm:size-28')} />
    </div>
  )
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

export function AvatarCompanion({ traits, children }: { traits: AvatarTraits; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  /** Zero-height marker at the end of the content: visible means the visitor reached the bottom. */
  const bottom = useRef<HTMLDivElement>(null)
  const anchors = useRef(new Map<string, Anchor>())
  const [anchorsVersion, setAnchorsVersion] = useState(0)
  const [current, setCurrent] = useState<string | null>(null)
  const [isStatic, setStatic] = useState(false)
  const [entered, setEntered] = useState<'hero' | 'other' | null>(null)
  const [variant, setVariant] = useState<Variant>('hero')
  const [dockedId, setDockedId] = useState<string | null>(null)
  const reduced = usePrefersReducedMotion()
  const flying = useRef(false)
  const docked = useRef<string | null>(null)
  const mountedAt = useRef(0)

  const register = useCallback((id: string, anchor: Anchor | null) => {
    if (anchor) anchors.current.set(id, anchor)
    else anchors.current.delete(id)
    setAnchorsVersion((v) => v + 1)
  }, [])

  useEffect(() => {
    mountedAt.current = performance.now()
  }, [])

  // Current section: the one crossing the middle band of the viewport; at the very bottom of the
  // page, the last one (a short final section never reaches the middle). Between sections the
  // last current one stays. Past the first placement, a section only becomes current once the
  // section has stayed the crossing one for DWELL_MS (observer-driven, no scroll listener).
  useEffect(() => {
    const ids = new Map<Element, string>()
    for (const [id, a] of anchors.current) ids.set(a.section, id)
    const crossing = new Set<string>()
    let atBottom = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let pending: string | undefined
    // No scroll listener: this only runs when an observer reports a change of intersection, so the
    // dwell timer restarts each time the visitor crosses into another section.
    const decide = () => {
      const order = [...anchors.current.keys()] // anchors register in document order
      const id = atBottom && order.length > 0 ? order.at(-1) : order.find((i) => crossing.has(i))
      if (!id) return
      if (id === pending) return // already on its way
      clearTimeout(timer)
      pending = id
      if (docked.current === null) setCurrent(id)
      else if (id === docked.current) pending = undefined // back on the docked section: cancel the move
      else {
        timer = setTimeout(() => {
          pending = undefined
          setCurrent(id)
        }, DWELL_MS)
      }
    }
    const bottomIo = new IntersectionObserver(([e]) => {
      atBottom = e.isIntersecting
      decide()
    })
    if (bottom.current) bottomIo.observe(bottom.current)
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = ids.get(e.target)
          if (!id) continue
          if (e.isIntersecting) crossing.add(id)
          else crossing.delete(id)
        }
        decide()
      },
      { rootMargin: MIDDLE_BAND },
    )
    for (const section of ids.keys()) io.observe(section)
    return () => {
      clearTimeout(timer)
      io.disconnect()
      bottomIo.disconnect()
    }
  }, [anchorsVersion])

  /** Puts the stage on the current anchor; with `fly`, travels there from where it is now. */
  const place = useCallback(
    (fly: boolean) => {
      const s = stage.current
      const w = wrap.current
      const a = current ? anchors.current.get(current) : undefined
      if (!s || !w || !a) return
      const wr = w.getBoundingClientRect()
      const ar = a.el.getBoundingClientRect()
      const from = s.getBoundingClientRect() // includes a flight in progress
      const left = ar.left - wr.left
      const top = ar.top - wr.top
      s.style.transition = 'none'
      s.style.left = `${left}px`
      s.style.top = `${top}px`
      s.style.width = `${ar.width}px`
      s.style.height = `${ar.height}px`
      s.style.transform = ''
      s.style.visibility = 'visible'
      flying.current = fly && from.width > 0 && ar.width > 0
      if (!flying.current) return
      const k = from.width / ar.width
      s.style.transform = `translate(${from.left - wr.left - left}px, ${from.top - wr.top - top}px) scale(${k})`
      s.getBoundingClientRect() // commit the inverted start before transitioning away from it
      s.style.transition = `transform ${FLY_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`
      s.style.transform = ''
    },
    [current],
  )

  // Dock on the current anchor: the first time in place (the hero plays its entry animation),
  // then by flying, unless motion is reduced or the avatar is the still image.
  useLayoutEffect(() => {
    if (!current || current === docked.current) return
    const first = docked.current === null
    docked.current = current
    if (first) setEntered(current === 'hero' ? 'hero' : 'other')
    setVariant(anchors.current.get(current)?.variant ?? 'section')
    setDockedId(current)
    const settle = performance.now() - mountedAt.current < SETTLE_MS
    place(!first && !settle && !reduced && !isStatic)
    if (!flying.current && !first) emitAvatarEvent('greet')
  }, [current, place, reduced, isStatic])

  // Re-measure when the layout changes (resize, fonts, images, reveal animations), without flying.
  useEffect(() => {
    const w = wrap.current
    if (!w) return
    const remeasure = () => {
      if (!flying.current) place(false)
    }
    const ro = new ResizeObserver(remeasure)
    ro.observe(w)
    // Only an anchor finishing opening/closing moves things; the avatar's own style transitions don't.
    const onTransitionEnd = (e: globalThis.TransitionEvent) => {
      if (e.propertyName === 'width' && e.target instanceof HTMLElement && e.target.dataset.avatarAnchor !== undefined) remeasure()
    }
    w.addEventListener('transitionend', onTransitionEnd)
    return () => {
      ro.disconnect()
      w.removeEventListener('transitionend', onTransitionEnd)
    }
  }, [place])

  const onLanded = (e: TransitionEvent) => {
    if (e.target !== stage.current || e.propertyName !== 'transform' || !flying.current) return
    flying.current = false
    place(false) // the anchor may have moved during the flight
    emitAvatarEvent('greet')
  }

  return (
    <AnchorsContext.Provider value={register}>
      <DockedContext.Provider value={dockedId}>
        <div ref={wrap} className="relative overflow-x-clip">
          {children}
          <div ref={bottom} aria-hidden className="pointer-events-none absolute bottom-0 left-0 h-px w-full" />
          <div
            ref={stage}
            aria-hidden
            data-testid="avatar-companion"
            data-anchor={current ?? undefined}
            onTransitionEnd={onLanded}
            className="pointer-events-none absolute top-0 left-0 z-20 origin-top-left [&_*]:pointer-events-none!"
            style={{ visibility: 'hidden' }}
          >
            <div className={cn('size-full', entered === 'hero' && 'animate-avatar-enter')}>
              <AvatarView
                traits={traits}
                onStaticChange={setStatic}
                className={cn('transition-[background-color,border-radius,box-shadow] duration-500', looks[variant])}
              />
            </div>
          </div>
        </div>
      </DockedContext.Provider>
    </AnchorsContext.Provider>
  )
}
