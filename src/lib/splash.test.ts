import { describe, expect, it } from 'vitest'
import { collectRouteImports, SPLASH_MAX_MS, SPLASH_MIN_MS, splashExitDelay } from './splash'

describe('splashExitDelay', () => {
  it('holds the screen until the minimum when everything is ready early', () => {
    expect(splashExitDelay({ now: 200, readyAt: 200 })).toBe(SPLASH_MIN_MS - 200)
  })
  it('leaves at once when ready between the minimum and the cap', () => {
    expect(splashExitDelay({ now: 1500, readyAt: 1500 })).toBe(0)
  })
  it('waits for the cap while not ready, and never past it', () => {
    expect(splashExitDelay({ now: 1000, readyAt: null })).toBe(SPLASH_MAX_MS - 1000)
    expect(splashExitDelay({ now: SPLASH_MAX_MS + 50, readyAt: null })).toBe(0)
    expect(splashExitDelay({ now: 100, readyAt: SPLASH_MAX_MS + 2000 })).toBe(SPLASH_MAX_MS - 100)
  })
  it('honours custom bounds', () => {
    expect(splashExitDelay({ now: 0, readyAt: 10, min: 300, max: 500 })).toBe(300)
  })
})

describe('collectRouteImports', () => {
  it('finds every page and layout import in a nested routes object', () => {
    const page = (name: string) => ({ path: '/page.tsx', import: () => Promise.resolve(name) })
    const routes = {
      articles: { $slug: { index: page('article') }, index: page('articles') },
      _layout: { path: '/layout.tsx', import: () => Promise.resolve('layout') },
      index: page('home'),
    }
    const imports = collectRouteImports(routes)
    expect(imports).toHaveLength(4)
    return expect(Promise.all(imports.map((load) => load()))).resolves.toEqual(['article', 'articles', 'layout', 'home'])
  })
})
