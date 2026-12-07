import { EmailLayout, EmailText, greeting } from './_components/emailLayout'

export interface VerifyEmailProps {
  baseUrl: string
  name: string
  url: string
}

export const VerifyEmail = ({ baseUrl, name, url }: VerifyEmailProps) => (
  <EmailLayout
    baseUrl={baseUrl}
    preview='Confirm your email to finish setting up GeoSwap.'
    heading='Confirm your email'
    action={{ label: 'Verify email', url }}
    note="The link expires in 1 hour. If you didn't create a GeoSwap account, you can ignore this email."
  >
    <EmailText>{greeting(name)}</EmailText>
    <EmailText>
      Confirm this is your email address to finish setting up your GeoSwap
      account.
    </EmailText>
  </EmailLayout>
)

// Sample data for the React Email preview server (npm run email:dev).
VerifyEmail.PreviewProps = {
  baseUrl: 'http://localhost:5174',
  name: 'Ada Lovelace',
  url: 'http://localhost:5174/api/auth/verify-email?token=preview&callbackURL=%2Fapp%2Fconvert'
} satisfies VerifyEmailProps

export default VerifyEmail
