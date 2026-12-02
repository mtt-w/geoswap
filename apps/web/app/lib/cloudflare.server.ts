import { createContext, RouterContextProvider } from 'react-router'

export const cloudflareContext = createContext<{
  env: CloudflareEnvironment
  ctx: ExecutionContext
}>()

export function createCloudflareContext(
  env: CloudflareEnvironment,
  ctx: ExecutionContext
) {
  const context = new RouterContextProvider()
  context.set(cloudflareContext, { env, ctx })
  return context
}
