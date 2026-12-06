import type { EmailContent } from './templates'

// Must stay in step with allowed_sender_addresses on the EMAIL binding in
// wrangler.jsonc, and its domain must be onboarded to Email Sending.
export const emailSender = { email: 'noreply@geoswap.io', name: 'GeoSwap' }

export async function sendEmail(env: Env, to: string, content: EmailContent) {
  if (!env.EMAIL) {
    throw new Error('Missing email binding: EMAIL')
  }

  try {
    await env.EMAIL.send({ from: emailSender, to, ...content })
  } catch (error) {
    // Log only the error code: the message carries a one-time link, and the
    // recipient address is personal data.
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String(error.code)
        : 'unknown'
    console.error('Email send failed', code)
    throw error
  }
}
