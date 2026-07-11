import { createRequestHandler } from 'react-router'

declare global {
  interface Env {
    FLAGS?: Flagship
    HYPERDRIVE: Hyperdrive
    BETTER_AUTH_SECRET: string
    BETTER_AUTH_URL: string
    OAUTH_PROXY_SECRET: string
    STRIPE_SECRET_KEY: string
    STRIPE_WEBHOOK_SECRET: string
    STRIPE_PRICE_PRO_MONTHLY: string
    STRIPE_PRICE_PRO_ANNUAL: string
    GOOGLE_CLIENT_ID: string
    GOOGLE_CLIENT_SECRET: string
  }

  interface CloudflareEnvironment extends Env {}
}

declare module 'react-router' {
  export interface AppLoadContext {
    cloudflare: {
      env: CloudflareEnvironment
      ctx: ExecutionContext
    }
  }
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
