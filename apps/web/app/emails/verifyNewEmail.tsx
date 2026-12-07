import { EmailLayout, EmailText, greeting } from './_components/emailLayout'

export interface VerifyNewEmailProps {
  baseUrl: string
  name: string
  url: string
}

// Sent to the new address once the current one has approved the change.
export const VerifyNewEmail = ({ baseUrl, name, url }: VerifyNewEmailProps) => (
  <EmailLayout
    baseUrl={baseUrl}
    preview='Confirm your new email to finish the change.'
    heading='Confirm your new email'
    action={{ label: 'Confirm new email', url }}
    note='The link expires in 1 hour. If you didn’t ask for this, you can ignore this email.'
  >
    <EmailText>{greeting(name)}</EmailText>
    <EmailText>
      Confirm this address to finish changing your GeoSwap email.
    </EmailText>
  </EmailLayout>
)

// Sample data for the React Email preview server (npm run email:dev).
VerifyNewEmail.PreviewProps = {
  baseUrl: 'http://localhost:5174',
  name: 'Ada Lovelace',
  url: 'http://localhost:5174/api/auth/verify-email?token=preview&callbackURL=%2Fapp%2Faccount'
} satisfies VerifyNewEmailProps

export default VerifyNewEmail
