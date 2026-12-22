import { MDXProvider } from '@mdx-js/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FileRouterProvider } from 'ts-file-router/react'
import { mdxComponents } from './components/mdx/components'
import { RouteError } from './components/routing/RouteError'
import { RouteFallback } from './components/routing/RouteFallback'
import { prefetchRoutes } from './lib/splash'
import NotFound from './components/routing/NotFound'
import { routes } from './pages/routes'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MDXProvider components={mdxComponents}>
      <FileRouterProvider
        routes={routes}
        basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}
        fallback={<RouteFallback />}
        notFound={<NotFound />}
        errorElement={<RouteError />}
      />
    </MDXProvider>
  </StrictMode>,
)

// Once the loading screen has left, fetch the other pages in idle time so later navigations rarely wait.
prefetchRoutes(routes)
