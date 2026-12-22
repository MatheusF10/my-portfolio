import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '../../lib/utils'
import { profile } from '../../content'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'
import { useTheme } from '../../lib/theme'

const nav = [
  ['/', 'Home'],
  ['/projects', 'Projects'],
  ['/skills', 'Skills'],
  ['/courses', 'Courses'],
  ['/articles', 'Articles'],
] as const

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const toDark = theme === 'light'
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={toDark ? 'Switch to dark theme' : 'Switch to light theme'}
      className="ml-1 flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {toDark ? (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  )
}

/** Floating pill navigation, centered at the top of every page. */
export function Navbar() {
  const { pathname } = useLocation()
  const activePath =
    nav.find(([to]) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)))?.[0] ?? null
  const { containerRef, indicatorStyle } = useSlidingIndicator<HTMLUListElement>(activePath)
  return (
    <header className="fixed inset-x-0 top-4 z-50 flex animate-nav-enter justify-center px-4">
      <nav
        aria-label="Main"
        className="flex max-w-full items-center gap-1 rounded-full border border-border bg-overlay p-1.5 shadow-2xl shadow-overlay-shadow backdrop-blur-xl"
      >
        <NavLink
          to="/"
          aria-label={profile.data.name}
          className="mr-1 hidden size-9 shrink-0 items-center justify-center rounded-full bg-surface-hover text-xs font-bold tracking-tight sm:flex"
        >
          {initials(profile.data.name)}
        </NavLink>
        <ul ref={containerRef} className="relative flex items-center gap-0.5 overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span
            aria-hidden
            style={{ ...indicatorStyle, top: 0, bottom: 0 }}
            className="pointer-events-none absolute left-0 rounded-full bg-primary transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
          {nav.map(([to, label]) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                data-active={to === activePath}
                className={({ isActive }) =>
                  cn(
                    'relative z-10 block whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-300 sm:px-4',
                    isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                  )
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
        <ThemeToggle />
      </nav>
    </header>
  )
}
