import { useEffect } from 'react'
import { useRouteError } from 'react-router-dom'
import { dismissSplash } from '../../lib/splash'

export function RouteError() {
  const error = useRouteError()
  const message = error instanceof Error ? error.message : String(error)
  if (import.meta.env.DEV) console.error(error)
  useEffect(() => void dismissSplash(), [])
  return (
    <div className="p-8 text-center">
      <p>Something went wrong.</p>
      {import.meta.env.DEV && <pre className="mt-4 whitespace-pre-wrap text-left text-xs text-red-400">{message}</pre>}
    </div>
  )
}
