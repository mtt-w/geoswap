import { createElement } from 'react'
import { Provider } from '@/components/ui'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Route } from './+types/root'
import { ErrorBoundary } from './root'

// A thrown Response, as the router hands it to the boundary.
const routeError = (status: number, data: string) => ({
  status,
  statusText: '',
  internal: false,
  data
})

const renderBoundary = (error: unknown) =>
  renderToString(
    createElement(
      Provider,
      null,
      createElement(ErrorBoundary, {
        error
      } as Route.ErrorBoundaryProps)
    )
  )

describe('root ErrorBoundary', () => {
  it('shows the Null Island page for a 404', () => {
    const html = renderBoundary(routeError(404, 'Not found'))

    expect(html).toContain('Null Island')
    expect(html).toContain('Take me home')
  })

  it('shows the generic error for anything else', () => {
    const html = renderBoundary(routeError(503, 'Down for maintenance'))

    expect(html).not.toContain('Null Island')
    expect(html).toContain('Down for maintenance')
  })
})
