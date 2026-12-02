// Access-Control-Allow-Origin: * is safe here because these endpoints authorize
// with a bearer token, never a cookie — and Firefox extensions get a random
// per-install origin, so * is the only workable value. Never apply this to the
// cookie-carrying auth routes.
const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400'
}

export function withCors(response: Response): Response {
  for (const [name, value] of Object.entries(corsHeaders)) {
    response.headers.set(name, value)
  }

  return response
}

export function corsPreflightResponse(): Response {
  return withCors(new Response(null, { status: 204 }))
}
