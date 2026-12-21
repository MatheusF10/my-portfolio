import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

/**
 * Measures the element marked `data-active="true"` inside the container and returns the
 * style for an absolutely positioned "pill" that slides to it. The container must be
 * `relative`. The first measurement is applied without a transition so the pill doesn't
 * fly in from the left on mount.
 */
export function useSlidingIndicator<T extends HTMLElement>(activeKey: string | null) {
  const containerRef = useRef<T>(null)
  const [box, setBox] = useState<{ left: number; width: number } | null>(null)
  const [animate, setAnimate] = useState(false)

  const measure = useCallback(() => {
    const container = containerRef.current
    const active = container?.querySelector<HTMLElement>('[data-active="true"]')
    if (!container || !active) {
      setBox(null)
      return
    }
    setBox((prev) =>
      prev && prev.left === active.offsetLeft && prev.width === active.offsetWidth
        ? prev
        : { left: active.offsetLeft, width: active.offsetWidth },
    )
  }, [])

  useLayoutEffect(() => {
    measure()
    const container = containerRef.current
    const active = container?.querySelector<HTMLElement>('[data-active="true"]')
    if (container && active) {
      // Center the active item inside the scroller (without scrolling the page itself),
      // so neighbours on both sides stay visible and the user sees there is more to reach.
      const left = active.offsetLeft - (container.clientWidth - active.offsetWidth) / 2
      container.scrollTo({
        left: Math.max(0, Math.min(left, container.scrollWidth - container.clientWidth)),
        behavior: animate ? 'smooth' : 'instant',
      })
    }
  }, [activeKey, measure, animate])

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(measure)
    ro.observe(container)
    container.querySelectorAll('[data-active]').forEach((el) => ro.observe(el))
    // Enable the transition only after the first paint with a real position.
    const raf = requestAnimationFrame(() => setAnimate(true))
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [measure])

  const style: CSSProperties = box
    ? {
        width: box.width,
        transform: `translateX(${box.left}px)`,
        opacity: 1,
        transition: animate ? undefined : 'none',
      }
    : { opacity: 0, transition: 'none' }

  return { containerRef, indicatorStyle: style }
}
