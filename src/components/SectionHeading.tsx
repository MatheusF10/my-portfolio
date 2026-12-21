import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

/** Eyebrow → title → description hierarchy used by every home section. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8', className)}>
      <div className="max-w-xl">
        <p className="mb-3 text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">{eyebrow}</p>
        <h2 className="text-gradient text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
        {description && <p className="mt-3 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}
