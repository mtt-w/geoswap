import { createRequestHandler } from 'react-router'

type Env = Record<string, never>

declare global {
  interface CloudflareEnvironment extends Env {}
}

const requestHandler = createRequestHandler(
  () => import('virtual:react-router/server-build'),
  import.meta.env.MODE
)

export default {
  async fetch(request, env, ctx) {
    return requestHandler(request, {
      cloudflare: { env, ctx }
    })
  }
} satisfies ExportedHandler<CloudflareEnvironment>
