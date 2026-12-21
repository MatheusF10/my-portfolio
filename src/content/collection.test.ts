import { describe, expect, it } from 'vitest'
import { buildCollection, type MdxModule } from './collection'
import { articleSchema, profileSchema } from './schemas'

const mod = (frontmatter: unknown): MdxModule => ({ default: () => null, frontmatter })

describe('buildCollection', () => {
  it('sorts newest first and hides drafts in production', () => {
    const modules = {
      '/content/articles/a.mdx': mod({ title: 'A', summary: 's', date: '2026-01-01' }),
      '/content/articles/b.mdx': mod({ title: 'B', summary: 's', date: '2026-02-01' }),
      '/content/articles/c.mdx': mod({ title: 'C', summary: 's', date: '2026-03-01', draft: true }),
    }
    const prod = buildCollection(modules, articleSchema, { includeDrafts: false })
    expect(prod.map((e) => e.slug)).toEqual(['b', 'a'])
    const dev = buildCollection(modules, articleSchema, { includeDrafts: true })
    expect(dev.map((e) => e.slug)).toEqual(['c', 'b', 'a'])
  })

  it('names the file and field on invalid frontmatter', () => {
    const modules = { '/content/articles/bad.mdx': mod({ title: 'No date', summary: 's' }) }
    expect(() => buildCollection(modules, articleSchema, { includeDrafts: false })).toThrow(
      /bad\.mdx[\s\S]*date/,
    )
  })

  it('applies avatar defaults', () => {
    const [p] = buildCollection({ '/content/profile.mdx': mod({ name: 'N', headline: 'H' }) }, profileSchema, {
      includeDrafts: false,
    })
    expect(p.data.avatar.hairStyle).toBe('short')
  })
})
