import type { ComponentType } from 'react'
import type { z } from 'zod'

export interface MdxModule {
  default: ComponentType<{ components?: Record<string, unknown> }>
  frontmatter?: unknown
}

export interface Entry<T> {
  slug: string
  data: T
  Body: MdxModule['default']
}

export function slugFromPath(path: string): string {
  return path.split('/').pop()!.replace(/\.mdx$/, '')
}

/** Validate every module's frontmatter; throws naming the file and field. */
export function buildCollection<S extends z.ZodType>(
  modules: Record<string, MdxModule>,
  schema: S,
  opts: { includeDrafts: boolean },
): Entry<z.output<S>>[] {
  const entries = Object.entries(modules).map(([path, mod]) => {
    const parsed = schema.safeParse(mod.frontmatter ?? {})
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
        .join('\n')
      throw new Error(`Invalid frontmatter in ${path}\n${issues}`)
    }
    return { slug: slugFromPath(path), data: parsed.data as z.output<S>, Body: mod.default }
  })
  const visible = entries.filter(
    (e) => opts.includeDrafts || !(e.data as { draft?: boolean }).draft,
  )
  return visible.sort((a, b) => {
    const ra = (a.data as { relevance?: number }).relevance ?? 0
    const rb = (b.data as { relevance?: number }).relevance ?? 0
    if (ra !== rb) return rb - ra
    const da = (a.data as { date?: Date }).date?.getTime() ?? 0
    const db = (b.data as { date?: Date }).date?.getTime() ?? 0
    return db - da || a.slug.localeCompare(b.slug)
  })
}
