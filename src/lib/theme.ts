import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

/** Keep in sync with the inline pre-paint script in index.html. */
export const THEME_STORAGE_KEY = 'theme'
export const THEME_COLORS: Record<Theme, string> = { light: '#fbfbfd', dark: '#0c0c12' }

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

/** The saved explicit choice, or null when absent, invalid or storage is blocked. */
export function readStoredTheme(storage: StorageLike | undefined): Theme | null {
  try {
    const value = storage?.getItem(THEME_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function writeStoredTheme(storage: StorageLike | undefined, theme: Theme): void {
  try {
    storage?.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage blocked (private mode, quota): the choice just applies to this page.
  }
}

/** An explicit choice wins over the system preference. */
export function resolveTheme(stored: Theme | null, systemPrefersDark: boolean): Theme {
  return stored ?? (systemPrefersDark ? 'dark' : 'light')
}

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
}

const getStorage = () => {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function subscribe(listener: () => void) {
  listeners.add(listener)
  const mql = window.matchMedia('(prefers-color-scheme: dark)')
  const onSystemChange = () => {
    // Follow the OS only while the visitor has not chosen explicitly.
    if (readStoredTheme(getStorage()) === null) {
      applyTheme(resolveTheme(null, mql.matches))
      emit()
    }
  }
  mql.addEventListener('change', onSystemChange)
  return () => {
    listeners.delete(listener)
    mql.removeEventListener('change', onSystemChange)
  }
}

const getSnapshot = (): Theme => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')
const getServerSnapshot = (): Theme => 'dark'

/** Current theme plus a setter that applies, persists and broadcasts an explicit choice. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const setTheme = useCallback((next: Theme) => {
    applyTheme(next)
    writeStoredTheme(getStorage(), next)
    emit()
  }, [])
  const toggleTheme = useCallback(() => setTheme(getSnapshot() === 'dark' ? 'light' : 'dark'), [setTheme])
  return { theme, setTheme, toggleTheme }
}
