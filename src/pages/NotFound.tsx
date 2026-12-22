import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { dismissSplash } from '../lib/splash'
import { useMeta } from '../lib/useMeta'

export default function NotFound() {
  useMeta('Not found')
  // Rendered outside the layout, so it lets the loading screen go itself.
  useEffect(() => void dismissSplash(), [])
  return (
    <div className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-4 p-12 text-center">
      <p className="text-gradient text-7xl font-semibold tracking-tighter">404</p>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Button asChild>
        <Link to="/">Back home</Link>
      </Button>
    </div>
  )
}
