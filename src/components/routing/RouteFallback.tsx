import { useEffect } from 'react'
import { routeLoading } from '../../lib/splash'

/**
 * Shown while a page's code downloads: a slim gradient bar at the top, which only appears if the wait passes 150 ms
 * (CSS delay). On first load the loading screen covers it, and it tells the screen to wait for this route.
 */
export function RouteFallback() {
  useEffect(() => routeLoading(), [])
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left animate-route-progress bg-brand-gradient"
    />
  )
}
