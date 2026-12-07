import {
  authPreviewHostnameSuffix,
  isLocationPreviewEnabled
} from '@/lib/featureFlags.server'

import { PREVIEW_TOKEN_TTL_SECONDS } from './constants'
import type { PreviewEnvironment } from './reverseGeocode.server'

// The guards around the homepage location preview. None of them stops a
// determined script on its own (headers can be forged outside a browser);
// together with the per-IP rate limit and the monthly pool they keep the
// preview to GeoSwap's public converter pages and its cost bounded.

// The hosts whose homepage may use the preview, and the budget pool each
// draws on. Anything else, including the Worker's bare workers.dev address,
// gets nothing.
export function previewEnvironmentFor(url: URL): PreviewEnvironment | null {
  const { hostname } = url

  if (hostname === 'geoswap.io') return 'production'
  if (hostname.endsWith(authPreviewHostnameSuffix)) return 'preview'
  if (hostname === 'localhost' || hostname === '127.0.0.1') return 'local'

  return null
}

// The visitor's IP. Cloudflare sets CF-Connecting-IP and overwrites any
// value the client sends. Local development may run without it.
export function previewClientIp(
  request: Request,
  environment: PreviewEnvironment
): string | null {
  const ip = request.headers.get('cf-connecting-ip')?.trim()
  if (ip) return ip
  return environment === 'local' ? 'local' : null
}

// The public pages with the converter: the homepage and /convert.
const previewPagePaths = new Set(['/', '/convert'])

// A same-origin fetch from a public converter page. Browsers set
// Sec-Fetch-Site themselves, so another website cannot call the preview
// through a visitor's browser; the Referer keeps other pages of the site out.
export function isHomepageFetch(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return false

  const referer = request.headers.get('referer')
  if (!referer) return false

  try {
    const from = new URL(referer)
    return (
      from.origin === new URL(request.url).origin &&
      previewPagePaths.has(from.pathname)
    )
  } catch {
    return false
  }
}

const encoder = new TextEncoder()

const hmacKey = (secret: string) =>
  crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )

// The prefix keeps these signatures distinct from anything else signed with
// the same secret.
const tokenMessage = (host: string, ip: string, expires: number) =>
  encoder.encode(`geocode-preview:v1|${host}|${ip}|${expires}`)

const toBase64Url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const fromBase64Url = (value: string): Uint8Array<ArrayBuffer> | null => {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null
  try {
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = new Uint8Array(new ArrayBuffer(binary.length))
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

// A token the homepage loader hands the page: `<expires>.<signature>`,
// signed over the host, the visitor's IP and the expiry. It cannot be moved
// to another host or IP, or used after it expires. The IP is signed, not
// stored in the token.
export async function issuePreviewToken(
  secret: string,
  host: string,
  ip: string,
  now: Date
): Promise<string> {
  const expires = Math.floor(now.getTime() / 1000) + PREVIEW_TOKEN_TTL_SECONDS
  const signature = await crypto.subtle.sign(
    'HMAC',
    await hmacKey(secret),
    tokenMessage(host, ip, expires)
  )
  return `${expires}.${toBase64Url(signature)}`
}

export async function verifyPreviewToken(
  secret: string,
  token: string,
  host: string,
  ip: string,
  now: Date
): Promise<boolean> {
  const match = /^(\d{1,12})\.([A-Za-z0-9_-]{1,128})$/.exec(token)
  if (!match) return false

  const expires = Number(match[1])
  const nowSeconds = now.getTime() / 1000
  // A token from the future was not issued by us.
  if (
    expires <= nowSeconds ||
    expires > nowSeconds + PREVIEW_TOKEN_TTL_SECONDS
  ) {
    return false
  }

  const signature = fromBase64Url(match[2] as string)
  if (!signature) return false

  // crypto.subtle.verify compares in constant time.
  return crypto.subtle.verify(
    'HMAC',
    await hmacKey(secret),
    signature,
    tokenMessage(host, ip, expires)
  )
}

// The token the homepage loader passes to the page, or null when the
// preview is off for this host or environment.
export async function homepagePreviewToken(
  env: Env,
  request: Request,
  now = new Date()
): Promise<string | null> {
  const url = new URL(request.url)
  const environment = previewEnvironmentFor(url)
  if (!environment) return null

  const secret = env.BETTER_AUTH_SECRET?.trim()
  const ip = previewClientIp(request, environment)
  if (!secret || !ip) return null

  if (!(await isLocationPreviewEnabled(env, request))) return null

  return issuePreviewToken(secret, url.host, ip, now)
}
