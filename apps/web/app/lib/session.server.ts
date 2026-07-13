import { createAuth } from './auth.server'

export function getSession(request: Request, env: Env) {
  return createAuth(env).api.getSession({
    headers: request.headers
  })
}
