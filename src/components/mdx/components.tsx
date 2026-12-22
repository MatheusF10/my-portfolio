// oxlint-disable react/only-export-components
import type { ComponentProps, ReactNode } from 'react'

export function Callout({ children }: ComponentProps<'div'>) {
  return (
    <div className="my-4 rounded-2xl border border-brand/40 bg-brand/10 p-4">{children}</div>
  )
}

/** Grid wrapper for <StackGroup> tiles. */
export function TechStack({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="my-6">
      {title && (
        <div className="mb-3 text-sm font-semibold uppercase tracking-wider text-foreground/80">
          {title}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
  )
}

/** One stack category: emoji + label + comma-separated `items` rendered as chips. */
export function StackGroup({ emoji, label, items }: { emoji: string; label: string; items: string }) {
  const list = items.split(',').map((s) => s.trim()).filter(Boolean)
  return (
    <div className="rounded-xl border border-border bg-surface-subtle p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
        <span aria-hidden className="text-lg leading-none">{emoji}</span>
        {label}
      </div>
      <div role="list" className="flex flex-wrap gap-1.5">
        {list.map((item) => (
          <span
            role="listitem"
            key={item}
            className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-muted-foreground"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

export const mdxComponents = {
  Callout,
  TechStack,
  StackGroup,
  img: (props: ComponentProps<'img'>) => (
    <img loading="lazy" className="my-4 rounded-lg" {...props} />
  ),
}
