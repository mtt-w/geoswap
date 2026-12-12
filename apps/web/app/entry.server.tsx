import { logServerError } from '@/lib/logError.server'
import { isbot } from 'isbot'
import { renderToReadableStream } from 'react-dom/server'
import {
  ServerRouter,
  type EntryContext,
  type HandleErrorFunction,
  type RouterContextProvider
} from 'react-router'

export const handleError: HandleErrorFunction = (error, { request }) => {
  if (!request.signal.aborted) {
    logServerError(error, { event: 'Request failed' })
  }
}

export default async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  reactRouterContext: EntryContext,
  _loadContext?: RouterContextProvider
) {
  let status = responseStatusCode

  const body = await renderToReadableStream(
    <ServerRouter context={reactRouterContext} url={request.url} />,
    {
      signal: request.signal,
      onError(error) {
        status = 500

        if (!request.signal.aborted) {
          logServerError(error, { event: 'Render failed' })
        }
      }
    }
  )

  const userAgent = request.headers.get('user-agent')

  if (userAgent && isbot(userAgent)) {
    await body.allReady
  }

  responseHeaders.set('Content-Type', 'text/html')

  return new Response(body, {
    headers: responseHeaders,
    status
  })
}
