import type { ReactNode } from 'react'
import { Container } from './Container'

/** Wrapper for inner pages: clears the floating navbar and renders a hierarchical heading. */
export function PageShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Container className="pt-32 pb-8">
      <header className="mb-12 max-w-2xl animate-fade-up">
        {eyebrow && (
          <p className="mb-3 text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">{eyebrow}</p>
        )}
        <h1 className="text-gradient text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        {description && <p className="mt-4 text-lg text-muted-foreground">{description}</p>}
      </header>
      {children}
    </Container>
  )
}
