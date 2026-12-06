import { EmailLayout, EmailText, greeting } from './_components/emailLayout'

export interface ResetPasswordEmailProps {
  baseUrl: string
  name: string
  url: string
}

export const ResetPasswordEmail = ({
  baseUrl,
  name,
  url
}: ResetPasswordEmailProps) => (
  <EmailLayout
    baseUrl={baseUrl}
    preview='Use this link to choose a new GeoSwap password.'
    heading='Reset your password'
    action={{ label: 'Choose a new password', url }}
    note="The link expires in 1 hour and works once. If you didn't ask to reset your password, you can ignore this email and your password stays the same."
  >
    <EmailText>{greeting(name)}</EmailText>
    <EmailText>
      We got a request to reset the password for your GeoSwap account.
    </EmailText>
  </EmailLayout>
)

// Sample data for the React Email preview server (npm run email:dev).
ResetPasswordEmail.PreviewProps = {
  baseUrl: 'http://localhost:5174',
  name: 'Ada Lovelace',
  url: 'http://localhost:5174/api/auth/reset-password/preview?callbackURL=%2Freset-password'
} satisfies ResetPasswordEmailProps

export default ResetPasswordEmail
