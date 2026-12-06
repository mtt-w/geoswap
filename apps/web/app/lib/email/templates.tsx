import type { ReactElement } from 'react'
import { ResetPasswordEmail } from '@/emails/resetPassword'
import { VerifyEmail } from '@/emails/verifyEmail'
import { render } from 'react-email'

export interface EmailContent {
  subject: string
  html: string
  text: string
}

interface ActionEmail {
  name: string
  url: string
}

async function renderEmail(
  subject: string,
  email: ReactElement
): Promise<EmailContent> {
  const [html, text] = await Promise.all([
    render(email),
    render(email, { plainText: true })
  ])

  return { subject, html, text }
}

// The logo and footer link resolve against the action link's origin, so a
// local or preview link brings its own assets.
export function verificationEmail({ name, url }: ActionEmail) {
  return renderEmail(
    'Verify your GeoSwap email',
    <VerifyEmail baseUrl={new URL(url).origin} name={name} url={url} />
  )
}

export function passwordResetEmail({ name, url }: ActionEmail) {
  return renderEmail(
    'Reset your GeoSwap password',
    <ResetPasswordEmail baseUrl={new URL(url).origin} name={name} url={url} />
  )
}
