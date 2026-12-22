import { describe, expect, it } from 'vitest'
import { readStoredTheme, resolveTheme, THEME_STORAGE_KEY, writeStoredTheme } from './theme'

const memory = (initial: Record<string, string> = {}) => {
  const data = { ...initial }
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
  }
}
const blocked = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
}

describe('resolveTheme', () => {
  it('follows the system preference when nothing is saved', () => {
    expect(resolveTheme(null, true)).toBe('dark')
    expect(resolveTheme(null, false)).toBe('light')
  })
  it('lets an explicit choice win over the system', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
})

describe('stored theme', () => {
  it('round-trips an explicit choice', () => {
    const s = memory()
    writeStoredTheme(s, 'light')
    expect(s.data[THEME_STORAGE_KEY]).toBe('light')
    expect(readStoredTheme(s)).toBe('light')
  })
  it('ignores invalid values', () => {
    expect(readStoredTheme(memory({ [THEME_STORAGE_KEY]: 'sepia' }))).toBeNull()
  })
  it('does not throw when storage is blocked', () => {
    expect(readStoredTheme(blocked)).toBeNull()
    expect(() => writeStoredTheme(blocked, 'dark')).not.toThrow()
    expect(readStoredTheme(undefined)).toBeNull()
  })
})
