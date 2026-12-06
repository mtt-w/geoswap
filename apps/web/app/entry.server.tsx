import { appSessionContext } from '@/lib/appUser.server'
import { logServerError } from '@/lib/logError.server'
import { isbot } from 'isbot'
import { renderToReadableStream } from 'react-dom/server'
import {
  ServerRouter,
  type EntryContext,
  type HandleErrorFunction,
  type RouterContextProvider
} from 'react-router'

// The signed-in user's account id, on pages under the app layout, so an error
// there can be traced to their requests. Other pages have no session.
const signedInUserId = (
  context: Readonly<RouterContextProvider> | undefined
) => {
  try {
    return context?.get(appSessionContext).userId
  } catch {
    return undefined
  }
}

// React Router's own handler, logging through logServerError so a failed
// query in a loader or action doesn't print its parameters.
export const handleError: HandleErrorFunction = (
  error,
  { request, context }
) => {
  if (!request.signal.aborted) {
    logServerError(error, {
      event: 'Request failed',
      userId: signedInUserId(context)
    })
  }
}

export default async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  reactRouterContext: EntryContext,
  loadContext?: RouterContextProvider
) {
  let status = responseStatusCode

  const body = await renderToReadableStream(
    <ServerRouter context={reactRouterContext} url={request.url} />,
    {
      signal: request.signal,
      onError(error) {
        status = 500

        if (!request.signal.aborted) {
          logServerError(error, {
            event: 'Render failed',
            userId: signedInUserId(loadContext)
          })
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
