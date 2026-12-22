import { cn } from '../../lib/utils'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'

export type SegmentedOption<V extends string> = { value: V; label: string }

/**
 * Controlled segmented control: the highlighted pill slides between options instead of
 * jumping. Scrolls horizontally when the options don't fit.
 */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly SegmentedOption<V>[]
  value: V
  onChange: (value: V) => void
  label: string
  className?: string
}) {
  const { containerRef, indicatorStyle } = useSlidingIndicator<HTMLDivElement>(value)

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={label}
      className={cn(
        'relative inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-border bg-surface p-1 [scrollbar-width:none]',
        className,
      )}
    >
      <span
        aria-hidden
        style={{ ...indicatorStyle, top: '0.25rem', bottom: '0.25rem' }}
        className="pointer-events-none absolute left-0 rounded-full bg-primary shadow-md transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      />
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            data-active={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative z-10 shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-300 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
              active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
