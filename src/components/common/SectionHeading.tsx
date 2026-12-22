import type { ReactNode } from 'react'
import { AvatarAnchor } from '../../features/avatar/view/AvatarCompanion'
import { cn } from '../../lib/utils'

/**
 * Eyebrow → title → description hierarchy used by every home section. `avatar` names the anchor
 * the home page's avatar docks at beside the title (see AvatarCompanion).
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  avatar,
  className,
}: {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
  avatar?: string
  className?: string
}) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8', className)}>
      <div className="flex items-center">
        {avatar && <AvatarAnchor id={avatar} />}
        <div className="max-w-xl">
          <p className="mb-3 text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">{eyebrow}</p>
          <h2 className="text-gradient text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
          {description && <p className="mt-3 text-muted-foreground">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}
