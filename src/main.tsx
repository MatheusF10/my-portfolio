import { MDXProvider } from '@mdx-js/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FileRouterProvider } from 'ts-file-router/react'
import { mdxComponents } from './components/mdx/components'
import { RouteError } from './components/RouteError'
import NotFound from './pages/NotFound'
import { routes } from './pages/routes'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MDXProvider components={mdxComponents}>
      <FileRouterProvider
        routes={routes}
        basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}
        fallback={<p className="p-8 text-center">Loading…</p>}
        notFound={<NotFound />}
        errorElement={<RouteError />}
      />
    </MDXProvider>
  </StrictMode>,
)
