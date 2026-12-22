import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { dismissSplash } from '../../lib/splash'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

export default function Layout() {
  const { pathname, hash } = useLocation()

  // First render: let the loading screen leave once this page (and its fonts / avatar still) is ready.
  useEffect(() => void dismissSplash(), [])

  // New page: start at the top (instantly, so it doesn't look like a scroll animation),
  // unless the URL targets an anchor.
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      {/* Keyed by route so every navigation replays the fade-in. */}
      <main key={pathname} className="flex-1 animate-page-enter">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
