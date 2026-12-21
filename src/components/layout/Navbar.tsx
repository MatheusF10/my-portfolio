import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '../../lib/utils'
import { profile } from '../../content'
import { useSlidingIndicator } from '../../lib/useSlidingIndicator'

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

/** Floating pill navigation, centered at the top of every page. */
export function Navbar() {
  const { pathname } = useLocation()
  const activePath =
    nav.find(([to]) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)))?.[0] ?? null
  const { containerRef, indicatorStyle } = useSlidingIndicator<HTMLUListElement>(activePath)
  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav
        aria-label="Main"
        className="flex max-w-full items-center gap-1 rounded-full border border-border bg-black/60 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
      >
        <NavLink
          to="/"
          aria-label={profile.data.name}
          className="mr-1 hidden size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold tracking-tight sm:flex"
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
      </nav>
    </header>
  )
}
