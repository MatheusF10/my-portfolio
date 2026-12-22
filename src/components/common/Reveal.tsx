import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { whenSplashGone } from '../../lib/splash'
import { cn } from '../../lib/utils'

/** Fades and lifts its children into view the first time they scroll on screen. */
export function Reveal({ className, style, delay = 0, ...props }: ComponentProps<'div'> & { delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    // Not behind the loading screen: start watching once it leaves.
    let cancelled = false
    void whenSplashGone().then(() => !cancelled && io.observe(el))
    return () => {
      cancelled = true
      io.disconnect()
    }
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms`, ...style }}
      className={cn(
        // Only the two compositor properties (Tailwind's translate is its own property, not transform):
        // the default `transition` also lists filter, colours and shadows, which can force repaints.
        'transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100',
        className,
      )}
      {...props}
    />
  )
}
